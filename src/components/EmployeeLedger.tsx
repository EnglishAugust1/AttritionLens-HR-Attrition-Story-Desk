import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  X,
} from 'lucide-react';
import { EmployeeRecord, REQUIRED_COLUMNS } from '../types/hr';
import { exportRecordsAsCsv, exportRecordsAsXlsx } from '../utils/spreadsheet';

interface EmployeeLedgerProps {
  records: EmployeeRecord[];
  selectedMonth: string | null;
  onClearMonth: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

type SortKey = keyof EmployeeRecord;

const NUMERIC_COLS = new Set<SortKey>([
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Commute_Minutes',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
]);

export const EmployeeLedger: React.FC<EmployeeLedgerProps> = ({
  records,
  selectedMonth,
  onClearMonth,
  searchQuery,
  onSearchChange,
}) => {
  const [sortKey, setSortKey] = React.useState<SortKey>('Attrition');
  const [sortDir, setSortDir] = React.useState<'asc' | 'desc'>('desc');
  const [page, setPage] = React.useState(1);
  const [inspected, setInspected] = React.useState<EmployeeRecord | null>(null);
  const pageSize = 15;

  const monthFiltered = React.useMemo(() => {
    if (!selectedMonth) return records;
    return records.filter(
      (r) => r.Attrition === 'Yes' && r.Exit_Date.startsWith(selectedMonth)
    );
  }, [records, selectedMonth]);

  const sortedRecords = React.useMemo(() => {
    const copy = [...monthFiltered];
    copy.sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      let cmp = 0;
      if (typeof va === 'number' && typeof vb === 'number') {
        cmp = va - vb;
      } else {
        cmp = String(va ?? '').localeCompare(String(vb ?? ''));
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [monthFiltered, sortKey, sortDir]);

  React.useEffect(() => {
    setPage(1);
  }, [monthFiltered.length, sortKey, sortDir, searchQuery, selectedMonth]);

  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = sortedRecords.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleSort = (col: SortKey) => {
    if (sortKey === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(col);
      setSortDir(NUMERIC_COLS.has(col) || col === 'Attrition' ? 'desc' : 'asc');
    }
  };

  return (
    <section
      id="employee-ledger"
      className="scroll-mt-24 bg-white border border-slate-200 rounded-lg"
    >
      {/* Header Toolbar */}
      <div className="p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
            <span>21-Column Employee Ledger</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{sortedRecords.length} records</span>
            {selectedMonth && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-indigo-700 font-semibold">
                  Month Focus: {selectedMonth}
                </span>
                <button
                  type="button"
                  onClick={onClearMonth}
                  className="text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                >
                  Show all months
                </button>
              </>
            )}
          </div>
          <h2 className="font-display text-lg font-semibold text-slate-900 mt-1">
            Individual Records & Exit Details
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search ID, dept, reason..."
              aria-label="Search employee records"
              className="h-10 w-full sm:w-60 pl-9 pr-8 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-indigo-600"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() =>
              exportRecordsAsCsv(sortedRecords, 'attritionlens_cohort.csv')
            }
            disabled={sortedRecords.length === 0}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>

          <button
            type="button"
            onClick={() =>
              exportRecordsAsXlsx(sortedRecords, 'attritionlens_cohort.xlsx')
            }
            disabled={sortedRecords.length === 0}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* High-Density 21-Column Table */}
      {pageRows.length === 0 ? (
        <div className="py-14 px-6 text-center text-sm text-slate-500">
          No employee rows match the current filters or search query.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                {REQUIRED_COLUMNS.map((col, idx) => {
                  const isNumeric = NUMERIC_COLS.has(col);
                  const isSorted = sortKey === col;
                  return (
                    <th
                      key={col}
                      scope="col"
                      className={`h-10 px-3 text-xs font-semibold text-slate-600 whitespace-nowrap select-none ${
                        isNumeric ? 'text-right' : 'text-left'
                      } ${
                        idx === 0
                          ? 'sticky left-0 z-10 bg-slate-50 border-r border-slate-200'
                          : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSort(col)}
                        className={`inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ${
                          isNumeric ? 'flex-row-reverse' : ''
                        }`}
                      >
                        <span>{col}</span>
                        {isSorted ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="w-3 h-3 text-slate-900" />
                          ) : (
                            <ArrowDown className="w-3 h-3 text-slate-900" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-300" />
                        )}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {pageRows.map((row) => (
                <tr
                  key={row.Employee_ID}
                  onClick={() => setInspected(row)}
                  className="h-10 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  {REQUIRED_COLUMNS.map((col, idx) => {
                    const isNumeric = NUMERIC_COLS.has(col);
                    const val = row[col];

                    let display: React.ReactNode =
                      val === '' || val === null || val === undefined
                        ? '—'
                        : String(val);

                    if (col === 'Annual_CTC_Lakh') {
                      display = `₹${Number(val).toFixed(1)}L`;
                    } else if (
                      col === 'Tenure_Years' ||
                      col === 'Years_Since_Promotion'
                    ) {
                      display = Number(val).toFixed(1);
                    } else if (col === 'Attrition') {
                      display = (
                        <span
                          className={
                            val === 'Yes'
                              ? 'font-semibold text-red-700'
                              : 'text-slate-600'
                          }
                        >
                          {String(val)}
                        </span>
                      );
                    }

                    return (
                      <td
                        key={col}
                        className={`px-3 whitespace-nowrap ${
                          isNumeric
                            ? 'text-right font-mono tabular-nums text-slate-700'
                            : col === 'Employee_ID' || col === 'Exit_Date'
                            ? 'font-mono tabular-nums text-slate-900 font-medium'
                            : 'text-slate-700'
                        } ${
                          idx === 0
                            ? 'sticky left-0 z-10 bg-white border-r border-slate-200'
                            : ''
                        }`}
                      >
                        {display}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Footer */}
      <div className="px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <div className="tabular-nums">
          Showing{' '}
          {sortedRecords.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}–
          {Math.min(currentPage * pageSize, sortedRecords.length)} of{' '}
          {sortedRecords.length} employees · Click any row to inspect full record
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={currentPage <= 1}
            className="inline-flex items-center gap-1 h-8 px-2.5 border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Prev
          </button>
          <span className="font-mono tabular-nums text-slate-700 px-1">
            {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage >= totalPages}
            className="inline-flex items-center gap-1 h-8 px-2.5 border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Slide-over Record Inspector Drawer */}
      {inspected && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/35"
            onClick={() => setInspected(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label={`Employee record ${inspected.Employee_ID}`}
            className="relative z-10 w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col"
          >
            <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500">
                  {inspected.Department} · {inspected.Job_Level}
                </div>
                <h3 className="font-mono text-lg font-semibold text-slate-900 mt-0.5">
                  {inspected.Employee_ID}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspected(null)}
                aria-label="Close inspector"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 divide-y divide-slate-100">
              {REQUIRED_COLUMNS.map((col) => {
                const val = inspected[col];
                const formatted =
                  val === '' || val === null || val === undefined
                    ? '—'
                    : col === 'Annual_CTC_Lakh'
                    ? `₹${Number(val).toFixed(1)} Lakh`
                    : col === 'Commute_Minutes'
                    ? `${val} min`
                    : String(val);

                return (
                  <div
                    key={col}
                    className="py-2.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="text-slate-500 font-mono text-xs">
                      {col}
                    </span>
                    <span
                      className={`font-medium text-right tabular-nums ${
                        col === 'Attrition' && val === 'Yes'
                          ? 'text-red-700 font-semibold'
                          : 'text-slate-900'
                      }`}
                    >
                      {formatted}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
