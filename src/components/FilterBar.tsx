import React from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { EmployeeRecord, FilterState } from '../types/hr';
import { FY_END, FY_START } from '../utils/analytics';

interface FilterBarProps {
  allRecords: EmployeeRecord[];
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  activeFilterCount: number;
}

function uniqueSorted(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean))).sort((a, b) =>
    a.localeCompare(b)
  );
}

export const FilterBar: React.FC<FilterBarProps> = ({
  allRecords,
  filters,
  onChange,
  onReset,
  activeFilterCount,
}) => {
  const [showAdvanced, setShowAdvanced] = React.useState(false);

  const departments = React.useMemo(
    () => uniqueSorted(allRecords.map((r) => r.Department)),
    [allRecords]
  );
  const jobLevels = React.useMemo(
    () => uniqueSorted(allRecords.map((r) => r.Job_Level)),
    [allRecords]
  );
  const locations = React.useMemo(
    () => uniqueSorted(allRecords.map((r) => r.Location)),
    [allRecords]
  );
  const workModes = React.useMemo(
    () => uniqueSorted(allRecords.map((r) => r.Work_Mode)),
    [allRecords]
  );
  const genders = React.useMemo(
    () => uniqueSorted(allRecords.map((r) => r.Gender)),
    [allRecords]
  );

  const updateField = <K extends keyof FilterState>(
    key: K,
    value: FilterState[K]
  ) => {
    onChange({ ...filters, [key]: value });
  };

  const hasSecondaryFilters =
    filters.gender !== 'All' ||
    filters.overtime !== 'All' ||
    filters.attrition !== 'All' ||
    filters.exitType !== 'All' ||
    filters.dateFrom !== FY_START ||
    filters.dateTo !== FY_END;

  return (
    <section
      aria-label="Cohort filters"
      className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-4"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <label className="block lg:col-span-2">
          <span className="block text-xs font-medium text-slate-600 mb-1.5">
            Department
          </span>
          <select
            value={filters.department}
            onChange={(e) => updateField('department', e.target.value)}
            className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 transition-colors"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>

        <label className="block lg:col-span-2">
          <span className="block text-xs font-medium text-slate-600 mb-1.5">
            Job Level
          </span>
          <select
            value={filters.jobLevel}
            onChange={(e) => updateField('jobLevel', e.target.value)}
            className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 transition-colors"
          >
            <option value="All">All Job Levels</option>
            {jobLevels.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>

        <label className="block lg:col-span-2">
          <span className="block text-xs font-medium text-slate-600 mb-1.5">
            Location
          </span>
          <select
            value={filters.location}
            onChange={(e) => updateField('location', e.target.value)}
            className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 transition-colors"
          >
            <option value="All">All Locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </label>

        <label className="block lg:col-span-2">
          <span className="block text-xs font-medium text-slate-600 mb-1.5">
            Work Mode
          </span>
          <select
            value={filters.workMode}
            onChange={(e) => updateField('workMode', e.target.value)}
            className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 transition-colors"
          >
            <option value="All">All Work Modes</option>
            {workModes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>

        <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center gap-2.5 lg:justify-end">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            aria-expanded={showAdvanced}
            className={`inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              showAdvanced || hasSecondaryFilters
                ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>More Filters</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            disabled={activeFilterCount === 0}
            className="inline-flex items-center gap-1.5 h-10 px-4 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 text-indigo-600" />
            <span>
              Reset Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </span>
          </button>
        </div>
      </div>

      {showAdvanced && (
        <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              Gender
            </span>
            <select
              value={filters.gender}
              onChange={(e) => updateField('gender', e.target.value)}
              className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
            >
              <option value="All">All Genders</option>
              {genders.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              Overtime
            </span>
            <select
              value={filters.overtime}
              onChange={(e) => updateField('overtime', e.target.value)}
              className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
            >
              <option value="All">All Overtime</option>
              <option value="Yes">Overtime: Yes</option>
              <option value="No">Overtime: No</option>
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              Attrition Status
            </span>
            <select
              value={filters.attrition}
              onChange={(e) => updateField('attrition', e.target.value)}
              className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
            >
              <option value="All">All Employees</option>
              <option value="Yes">Exited Only (Yes)</option>
              <option value="No">Active Only (No)</option>
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              Exit Type
            </span>
            <select
              value={filters.exitType}
              onChange={(e) => updateField('exitType', e.target.value)}
              className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
            >
              <option value="All">All Exit Types</option>
              <option value="Voluntary">Voluntary</option>
              <option value="Involuntary">Involuntary</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1.5">
                Exit From
              </span>
              <input
                type="date"
                min={FY_START}
                max={filters.dateTo || FY_END}
                value={filters.dateFrom}
                onChange={(e) =>
                  updateField('dateFrom', e.target.value || FY_START)
                }
                className="w-full h-10 px-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1.5">
                Exit To
              </span>
              <input
                type="date"
                min={filters.dateFrom || FY_START}
                max={FY_END}
                value={filters.dateTo}
                onChange={(e) =>
                  updateField('dateTo', e.target.value || FY_END)
                }
                className="w-full h-10 px-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
              />
            </label>
          </div>
        </div>
      )}
    </section>
  );
};
