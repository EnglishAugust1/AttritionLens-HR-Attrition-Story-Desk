import * as XLSX from 'xlsx';
import { EmployeeRecord, REQUIRED_COLUMNS } from '../types/hr';

export interface ParseResult {
  records: EmployeeRecord[];
  warnings: string[];
}

function normalizeHeaderKey(key: string): string {
  return key.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

function parseExcelOrStringDate(raw: unknown): string {
  if (raw === null || raw === undefined || raw === '') return '';
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const y = raw.getFullYear();
    const m = String(raw.getMonth() + 1).padStart(2, '0');
    const d = String(raw.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }
  const str = String(raw).trim();
  if (!str) return '';

  // Direct YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;

  // Try parsing common date strings (e.g., 2025/05/14, 14-May-2025, MM/DD/YYYY)
  const d = new Date(str);
  if (!Number.isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return str;
}

function toNum(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  const cleaned = String(val ?? '')
    .replace(/,/g, '')
    .trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeYesNo(val: unknown): 'Yes' | 'No' {
  const s = String(val ?? '')
    .trim()
    .toLowerCase();
  if (s === 'yes' || s === 'y' || s === 'true' || s === '1') return 'Yes';
  return 'No';
}

export async function parseEmployeeSpreadsheet(file: File): Promise<ParseResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('The uploaded file contains no worksheets.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: true,
  });

  if (rawRows.length === 0) {
    throw new Error('The uploaded file has no data rows.');
  }

  // Build normalized key lookup from first row
  const firstRowKeys = Object.keys(rawRows[0]);
  const normalizedToActual = new Map<string, string>();
  for (const k of firstRowKeys) {
    normalizedToActual.set(normalizeHeaderKey(k), k);
  }

  const missingColumns: string[] = [];
  const columnMap = new Map<string, string>();
  for (const required of REQUIRED_COLUMNS) {
    const norm = normalizeHeaderKey(required);
    const actual = normalizedToActual.get(norm);
    if (!actual) {
      missingColumns.push(required);
    } else {
      columnMap.set(required, actual);
    }
  }

  if (missingColumns.length > 0) {
    throw new Error(
      `Missing required column${missingColumns.length > 1 ? 's' : ''}: ${missingColumns.join(
        ', '
      )}. Please ensure your file matches the 21-column schema.`
    );
  }

  const warnings: string[] = [];
  let outsideWindowCount = 0;

  const records: EmployeeRecord[] = rawRows.map((row, idx) => {
    const get = (col: string) => row[columnMap.get(col) ?? col];
    const attrition = normalizeYesNo(get('Attrition'));
    const exitDate = attrition === 'Yes' ? parseExcelOrStringDate(get('Exit_Date')) : '';

    if (
      attrition === 'Yes' &&
      exitDate &&
      (exitDate < '2025-04-01' || exitDate > '2026-03-31')
    ) {
      outsideWindowCount += 1;
    }

    const rawExitType = String(get('Exit_Type') ?? '').trim();
    const exitType =
      attrition === 'Yes'
        ? rawExitType.toLowerCase().startsWith('invol')
          ? 'Involuntary'
          : rawExitType.toLowerCase().startsWith('vol')
          ? 'Voluntary'
          : rawExitType || 'Voluntary'
        : '';

    const exitReason =
      attrition === 'Yes' ? String(get('Exit_Reason') ?? '').trim() || 'Unspecified' : '';

    return {
      Employee_ID: String(get('Employee_ID') ?? '').trim() || `ROW-${idx + 1}`,
      Department: String(get('Department') ?? '').trim() || 'Unspecified',
      Job_Level: String(get('Job_Level') ?? '').trim() || 'Unspecified',
      Location: String(get('Location') ?? '').trim() || 'Unspecified',
      Gender: String(get('Gender') ?? '').trim() || 'Unspecified',
      Age: toNum(get('Age'), 0),
      Tenure_Years: toNum(get('Tenure_Years'), 0),
      Annual_CTC_Lakh: toNum(get('Annual_CTC_Lakh'), 0),
      Work_Mode: String(get('Work_Mode') ?? '').trim() || 'Unspecified',
      Commute_Minutes: toNum(get('Commute_Minutes'), 0),
      Overtime: normalizeYesNo(get('Overtime')),
      Job_Satisfaction: toNum(get('Job_Satisfaction'), 3),
      Work_Life_Balance: toNum(get('Work_Life_Balance'), 3),
      Manager_Rating: toNum(get('Manager_Rating'), 3),
      Performance_Rating: toNum(get('Performance_Rating'), 3),
      Years_Since_Promotion: toNum(get('Years_Since_Promotion'), 0),
      Training_Hours: toNum(get('Training_Hours'), 0),
      Attrition: attrition,
      Exit_Date: exitDate,
      Exit_Type: exitType,
      Exit_Reason: exitReason,
    };
  });

  if (outsideWindowCount > 0) {
    warnings.push(
      `${outsideWindowCount} exit record${
        outsideWindowCount > 1 ? 's have' : ' has'
      } Exit_Date outside Apr 1, 2025 – Mar 31, 2026.`
    );
  }

  return { records, warnings };
}

export function exportRecordsAsXlsx(records: EmployeeRecord[], filename: string): void {
  const worksheet = XLSX.utils.json_to_sheet(records, {
    header: [...REQUIRED_COLUMNS],
  });
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'HR_Attrition_FY25_26');
  XLSX.writeFile(workbook, filename);
}

export function exportRecordsAsCsv(records: EmployeeRecord[], filename: string): void {
  const worksheet = XLSX.utils.json_to_sheet(records, {
    header: [...REQUIRED_COLUMNS],
  });
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
