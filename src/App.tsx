import React from 'react';
import {
  AlertCircle,
  FileSpreadsheet,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { DriversAndCohorts } from './components/DriversAndCohorts';
import { EmployeeLedger } from './components/EmployeeLedger';
import {
  ExecutiveNarrativeCard,
  KpiCardsStrip,
} from './components/ExecutiveBrief';
import { FilterBar } from './components/FilterBar';
import { VisualAnalyticsGrid } from './components/VisualAnalyticsGrid';
import { SYNTHETIC_HR_DATASET } from './data/syntheticDataset';
import {
  DatasetMeta,
  EmployeeRecord,
  FilterState,
  REQUIRED_COLUMNS,
} from './types/hr';
import {
  applyFilters,
  DEFAULT_FILTERS,
  FY_END,
  FY_START,
} from './utils/analytics';
import {
  exportRecordsAsXlsx,
  parseEmployeeSpreadsheet,
} from './utils/spreadsheet';

const STORY_NAV = [
  { id: 'executive-brief', label: 'KPIs' },
  { id: 'visual-analytics', label: 'Visual Analytics' },
  { id: 'story-desk', label: 'Executive Story Desk' },
  { id: 'cohort-drivers', label: 'Cohort Deep-Dive' },
  { id: 'employee-ledger', label: 'Employee Ledger' },
];

export default function App() {
  const [records, setRecords] = React.useState<EmployeeRecord[]>(
    SYNTHETIC_HR_DATASET
  );
  const [datasetMeta, setDatasetMeta] = React.useState<DatasetMeta>({
    sourceName: 'Built-in FY 2025–26 Sample',
    isCustom: false,
    loadedAt: 'Pre-loaded',
    totalRows: SYNTHETIC_HR_DATASET.length,
    warnings: [],
  });
  const [filters, setFilters] = React.useState<FilterState>(DEFAULT_FILTERS);
  const [selectedMonth, setSelectedMonth] = React.useState<string | null>(null);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  const [showSchema, setShowSchema] = React.useState(false);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const filteredRecords = React.useMemo(
    () => applyFilters(records, filters),
    [records, filters]
  );

  const activeFilterCount = React.useMemo(() => {
    let count = 0;
    if (filters.department !== 'All') count++;
    if (filters.jobLevel !== 'All') count++;
    if (filters.location !== 'All') count++;
    if (filters.workMode !== 'All') count++;
    if (filters.gender !== 'All') count++;
    if (filters.overtime !== 'All') count++;
    if (filters.attrition !== 'All') count++;
    if (filters.exitType !== 'All') count++;
    if (filters.dateFrom !== FY_START || filters.dateTo !== FY_END) count++;
    if (filters.searchQuery.trim() !== '') count++;
    return count;
  }, [filters]);

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSelectedMonth(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setIsUploading(true);
    try {
      const result = await parseEmployeeSpreadsheet(file);
      setRecords(result.records);
      setFilters(DEFAULT_FILTERS);
      setSelectedMonth(null);
      setDatasetMeta({
        sourceName: file.name,
        isCustom: true,
        loadedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        totalRows: result.records.length,
        warnings: result.warnings,
      });
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Unable to parse spreadsheet. Check that it is a valid .xlsx or .csv file.'
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRestoreSample = () => {
    setRecords(SYNTHETIC_HR_DATASET);
    setFilters(DEFAULT_FILTERS);
    setSelectedMonth(null);
    setUploadError(null);
    setDatasetMeta({
      sourceName: 'Built-in FY 2025–26 Sample',
      isCustom: false,
      loadedAt: 'Pre-loaded',
      totalRows: SYNTHETIC_HR_DATASET.length,
      warnings: [],
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Clean Executive Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              AttritionLens: HR Attrition Story Desk
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              FY 2025–26 Executive Exit &amp; Retention Analytics · Apr 1, 2025 – Mar 31, 2026 ·{' '}
              <span className="text-slate-700 font-medium">
                {datasetMeta.sourceName} ({datasetMeta.totalRows} employees)
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {datasetMeta.isCustom && (
              <button
                type="button"
                onClick={handleRestoreSample}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 text-indigo-600" />
                <span>Restore 150 Sample</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSchema((s) => !s)}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-600" />
              <span>21-Col Schema</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Upload HR Dataset (.xlsx / .csv)"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="inline-flex items-center gap-2 h-10 px-4 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 shadow-xs"
            >
              <Upload className="w-4 h-4" />
              <span>
                {isUploading
                  ? 'Parsing File...'
                  : 'Upload HR Dataset (.xlsx / .csv)'}
              </span>
            </button>
          </div>
        </div>

        {/* Clean Chapter Sub-Navigation Bar */}
        <div className="border-t border-slate-100 bg-slate-50/70">
          <nav
            aria-label="Story Desk Chapters"
            className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-6 overflow-x-auto h-11 text-xs font-medium text-slate-600"
          >
            {STORY_NAV.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0 py-2"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
        {/* Upload Error Banner */}
        {uploadError && (
          <div
            role="alert"
            className="bg-rose-50 border border-rose-200 rounded-lg p-4 flex items-start justify-between gap-3 text-sm text-rose-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Spreadsheet import failed</p>
                <p className="text-rose-700 mt-0.5">{uploadError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setUploadError(null)}
              aria-label="Dismiss error"
              className="p-1 text-rose-600 hover:text-rose-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Upload Warning Banner */}
        {datasetMeta.warnings.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start justify-between gap-3 text-sm text-amber-900">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                {datasetMeta.warnings.map((w, i) => (
                  <p key={i}>{w}</p>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setDatasetMeta((prev) => ({ ...prev, warnings: [] }))
              }
              aria-label="Dismiss warning"
              className="p-1 text-amber-700 hover:text-amber-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 21-Column Schema Reference Panel */}
        {showSchema && (
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Required 21-Column Excel / CSV Schema
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload any .xlsx or .csv file containing these exact column headers.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    exportRecordsAsXlsx(
                      SYNTHETIC_HR_DATASET,
                      'attritionlens_template_150.xlsx'
                    )
                  }
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-800 underline cursor-pointer whitespace-nowrap"
                >
                  Download Sample .xlsx
                </button>
                <button
                  type="button"
                  onClick={() => setShowSchema(false)}
                  aria-label="Close schema guide"
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1.5 font-mono text-xs text-slate-700">
              {REQUIRED_COLUMNS.map((col, idx) => (
                <span key={col}>
                  <span className="text-slate-400">{idx + 1}.</span> {col}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Interactive Filter Bar */}
        <FilterBar
          allRecords={records}
          filters={filters}
          onChange={setFilters}
          onReset={handleResetFilters}
          activeFilterCount={activeFilterCount}
        />

        {/* Empty Filter State or Story Desk Content */}
        {filteredRecords.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              No employees match your active cohort filters
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Adjust one or more filter dropdowns or reset to analyze all{' '}
              {records.length} employee records in the dataset.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 h-10 px-4 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            {/* 5 Crisp KPI Cards */}
            <KpiCardsStrip
              records={filteredRecords}
              totalUnfiltered={records.length}
            />

            {/* 4-Chart Visual Analytics Grid */}
            <VisualAnalyticsGrid
              records={filteredRecords}
              filters={filters}
              onUpdateFilters={setFilters}
              selectedMonth={selectedMonth}
              onSelectMonth={setSelectedMonth}
            />

            {/* Dynamic Executive Narrative */}
            <ExecutiveNarrativeCard
              records={filteredRecords}
              filters={filters}
              sourceName={datasetMeta.sourceName}
            />

            {/* Deeper Cohort Breakdown & Exit Reasons */}
            <DriversAndCohorts
              records={filteredRecords}
              filters={filters}
              onUpdateFilters={setFilters}
            />

            {/* 21-Column Employee Ledger */}
            <EmployeeLedger
              records={filteredRecords}
              selectedMonth={selectedMonth}
              onClearMonth={() => setSelectedMonth(null)}
              searchQuery={filters.searchQuery}
              onSearchChange={(q) =>
                setFilters((prev) => ({ ...prev, searchQuery: q }))
              }
            />
          </>
        )}

        {/* Quiet Editorial Footer */}
        <footer className="pt-4 pb-8 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            AttritionLens · FY 2025–26 (Apr 1, 2025 – Mar 31, 2026) · Formula:
            (Count of Attrition == &quot;Yes&quot; / Total Selected Employees) × 100
          </div>
          <button
            type="button"
            onClick={() =>
              exportRecordsAsXlsx(
                SYNTHETIC_HR_DATASET,
                'attritionlens_sample_150.xlsx'
              )
            }
            className="text-indigo-600 hover:text-indigo-800 underline cursor-pointer whitespace-nowrap"
          >
            Download 150-record sample (.xlsx)
          </button>
        </footer>
      </main>
    </div>
  );
}
