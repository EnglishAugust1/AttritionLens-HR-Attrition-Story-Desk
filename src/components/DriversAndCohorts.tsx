import React from 'react';
import { DimensionKey, EmployeeRecord, FilterState } from '../types/hr';
import {
  buildDriverComparisons,
  buildExitReasonMetrics,
  buildGroupMetrics,
} from '../utils/analytics';

interface DriversAndCohortsProps {
  records: EmployeeRecord[];
  filters: FilterState;
  onUpdateFilters: (next: FilterState) => void;
}

const DIMENSIONS: Array<{ key: DimensionKey; label: string; filterKey?: keyof FilterState }> = [
  { key: 'Department', label: 'Department', filterKey: 'department' },
  { key: 'Job_Level', label: 'Job Level', filterKey: 'jobLevel' },
  { key: 'Location', label: 'Location', filterKey: 'location' },
  { key: 'Work_Mode', label: 'Work Mode', filterKey: 'workMode' },
  { key: 'Promotion_Wait', label: 'Promo Wait' },
  { key: 'Tenure_Band', label: 'Tenure' },
  { key: 'CTC_Band', label: 'CTC Band' },
  { key: 'Gender', label: 'Gender', filterKey: 'gender' },
];

export const DriversAndCohorts: React.FC<DriversAndCohortsProps> = ({
  records,
  filters,
  onUpdateFilters,
}) => {
  const [dimension, setDimension] = React.useState<DimensionKey>('Department');

  const groupMetrics = React.useMemo(
    () => buildGroupMetrics(records, dimension),
    [records, dimension]
  );

  const driverComparisons = React.useMemo(
    () => buildDriverComparisons(records),
    [records]
  );

  const reasonMetrics = React.useMemo(
    () => buildExitReasonMetrics(records),
    [records]
  );

  const activeDimMeta = DIMENSIONS.find((d) => d.key === dimension);
  const maxRate = Math.max(25, ...groupMetrics.map((m) => m.attritionRate));

  const handleBarClick = (label: string) => {
    const fKey = activeDimMeta?.filterKey;
    if (!fKey) return;
    const current = filters[fKey];
    onUpdateFilters({
      ...filters,
      [fKey]: current === label ? 'All' : label,
    });
  };

  return (
    <section id="cohort-drivers" className="scroll-mt-20 space-y-6">
      {/* Dimension Breakdown Panel */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Cohort Hotspots · Exact Group Attrition Rate
            </div>
            <h2 className="font-display text-lg font-semibold text-slate-900 mt-1">
              Attrition Rate by {activeDimMeta?.label}
            </h2>
          </div>

          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="tablist"
            aria-label="Breakdown dimension"
          >
            {DIMENSIONS.map((d) => (
              <button
                key={d.key}
                type="button"
                role="tab"
                aria-selected={dimension === d.key}
                onClick={() => setDimension(d.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  dimension === d.key
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {groupMetrics.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No employees match the current filter selection.
          </div>
        ) : (
          <div className="mt-5 divide-y divide-slate-100">
            {groupMetrics.map((item) => {
              const barPct = Math.min(100, (item.attritionRate / maxRate) * 100);
              const isClickable = Boolean(activeDimMeta?.filterKey);
              const isSelected =
                activeDimMeta?.filterKey &&
                filters[activeDimMeta.filterKey] === item.label;

              const barColor =
                item.attritionRate >= 25
                  ? 'bg-rose-600'
                  : item.attritionRate >= 15
                  ? 'bg-indigo-600'
                  : 'bg-slate-600';

              return (
                <div
                  key={item.label}
                  onClick={() => isClickable && handleBarClick(item.label)}
                  className={`py-3 px-2 -mx-2 rounded-md grid grid-cols-1 md:grid-cols-12 items-center gap-3 transition-colors ${
                    isClickable ? 'cursor-pointer hover:bg-slate-50' : ''
                  } ${isSelected ? 'bg-indigo-50/70' : ''}`}
                >
                  <div className="md:col-span-3 flex items-center justify-between md:justify-start gap-2">
                    <span className="text-sm font-medium text-slate-900 truncate">
                      {item.label}
                    </span>
                    {isSelected && (
                      <span className="text-xs font-medium text-indigo-700 whitespace-nowrap">
                        Filtered
                      </span>
                    )}
                  </div>

                  <div className="md:col-span-5">
                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="md:col-span-4 flex items-center justify-between md:justify-end gap-4 text-xs tabular-nums">
                    <span className="text-slate-500">
                      {item.leavers} / {item.total} exited
                    </span>
                    <span className="text-slate-400 hidden sm:inline">
                      Avg ₹{item.avgCtc.toFixed(1)}L
                    </span>
                    <span
                      className={`font-mono text-sm font-semibold w-14 text-right ${
                        item.attritionRate >= 25
                          ? 'text-red-600'
                          : item.attritionRate >= 15
                          ? 'text-amber-600'
                          : 'text-slate-900'
                      }`}
                    >
                      {item.attritionRate.toFixed(1)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {activeDimMeta?.filterKey && (
          <p className="mt-3 text-xs text-slate-500">
            Click any {activeDimMeta.label.toLowerCase()} row to filter the entire Story Desk.
          </p>
        )}
      </div>

      {/* 2-Column Split: Risk Multipliers & Exit Reasons */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
        {/* Left: Statistical Association Comparisons */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col">
          <div className="pb-4 border-b border-slate-200">
            <div className="text-xs font-medium text-slate-500">
              Workplace &amp; Manager Signals (Statistical Associations)
            </div>
            <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
              Cohort Association Gaps
            </h3>
          </div>

          <div className="mt-4 divide-y divide-slate-100 flex-1">
            {driverComparisons.map((drv) => {
              const gapSign = drv.gapPoints >= 0 ? '+' : '';
              return (
                <div key={drv.factor} className="py-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900">
                      {drv.factor}
                    </span>
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        drv.gapPoints >= 10
                          ? 'text-red-600'
                          : drv.gapPoints >= 3
                          ? 'text-amber-600'
                          : 'text-slate-600'
                      }`}
                    >
                      {gapSign}
                      {drv.gapPoints.toFixed(1)} pp gap
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-slate-600">
                        <span className="truncate">{drv.segmentA.label}</span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {drv.segmentA.rate.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full"
                          style={{
                            width: `${Math.min(100, drv.segmentA.rate * 1.8)}%`,
                          }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {drv.segmentA.leavers} / {drv.segmentA.total} employees
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-slate-600">
                        <span className="truncate">{drv.segmentB.label}</span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {drv.segmentB.rate.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-400 rounded-full"
                          style={{
                            width: `${Math.min(100, drv.segmentB.rate * 1.8)}%`,
                          }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {drv.segmentB.leavers} / {drv.segmentB.total} employees
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Exit Reason Pareto */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col">
          <div className="pb-4 border-b border-slate-200">
            <div className="text-xs font-medium text-slate-500">
              Separation Diagnostics
            </div>
            <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
              Exit Reasons & Tenure Context
            </h3>
          </div>

          {reasonMetrics.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 flex-1 flex items-center justify-center">
              No exit records in the currently filtered cohort.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100 flex-1">
              {reasonMetrics.map((r) => (
                <div key={r.reason} className="py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900">
                      {r.reason}
                    </span>
                    <div className="flex items-center gap-2 text-xs tabular-nums">
                      <span className="font-mono font-semibold text-slate-900">
                        {r.count} exits
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono text-slate-600">
                        {r.sharePercent.toFixed(0)}%
                      </span>
                    </div>
                  </div>

                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden flex">
                    {r.voluntary > 0 && (
                      <div
                        className="h-full bg-indigo-600"
                        style={{
                          width: `${(r.voluntary / r.count) * r.sharePercent}%`,
                        }}
                      />
                    )}
                    {r.involuntary > 0 && (
                      <div
                        className="h-full bg-amber-500"
                        style={{
                          width: `${
                            (r.involuntary / r.count) * r.sharePercent
                          }%`,
                        }}
                      />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                    <span>
                      Vol: {r.voluntary} / Invol: {r.involuntary}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Avg tenure {r.avgTenure.toFixed(1)}y</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Promo wait {r.avgYearsSincePromo.toFixed(1)}y
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
