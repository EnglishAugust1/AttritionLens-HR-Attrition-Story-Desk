import React from 'react';
import { Download, FileText } from 'lucide-react';
import { EmployeeRecord, FilterState } from '../types/hr';
import {
  buildStructuredExecutiveStory,
  calculateAttritionRate,
} from '../utils/analytics';
import { exportExecutiveStoryPdf } from '../utils/pdfExport';
import { exportRecordsAsCsv } from '../utils/spreadsheet';

interface ExecutiveBriefProps {
  records: EmployeeRecord[];
  totalUnfiltered: number;
}

export const KpiCardsStrip: React.FC<ExecutiveBriefProps> = ({
  records,
  totalUnfiltered,
}) => {
  const totalHeadcount = records.length;
  const leavers = records.filter((r) => r.Attrition === 'Yes');
  const totalExits = leavers.length;
  const overallAttritionRate = calculateAttritionRate(records);

  const voluntaryCount = leavers.filter(
    (r) => r.Exit_Type === 'Voluntary'
  ).length;
  const involuntaryCount = leavers.filter(
    (r) => r.Exit_Type === 'Involuntary'
  ).length;
  const voluntaryShare =
    totalExits > 0 ? (voluntaryCount / totalExits) * 100 : 0;

  const avgLeaverTenure =
    totalExits > 0
      ? leavers.reduce((s, r) => s + r.Tenure_Years, 0) / totalExits
      : 0;

  const rateColor =
    overallAttritionRate >= 22
      ? 'text-rose-600'
      : overallAttritionRate >= 15
      ? 'text-amber-600'
      : 'text-indigo-700';

  return (
    <section
      id="executive-brief"
      aria-label="Key Performance Indicators"
      className="scroll-mt-24"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">
            Total Headcount
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-slate-900">
            {totalHeadcount}
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            of {totalUnfiltered} total records
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Total Exits</div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-slate-900">
            {totalExits}
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            Vol: {voluntaryCount} · Invol: {involuntaryCount}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">
            Overall Attrition Rate (%)
          </div>
          <div
            className={`mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight ${rateColor}`}
          >
            {overallAttritionRate.toFixed(1)}%
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            ({totalExits} / {totalHeadcount}) × 100
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">
            Voluntary Attrition Share (%)
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-indigo-700">
            {totalExits > 0 ? `${voluntaryShare.toFixed(1)}%` : '0.0%'}
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            {voluntaryCount} of {totalExits} exits
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 sm:col-span-2 lg:col-span-1">
          <div className="text-xs font-medium text-slate-500">
            Avg Tenure of Leavers (Years)
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-slate-900">
            {totalExits > 0 ? avgLeaverTenure.toFixed(1) : '—'}
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            {totalExits > 0 ? 'Years before separation' : 'No exits in cohort'}
          </div>
        </div>
      </div>
    </section>
  );
};

interface ExecutiveNarrativeCardProps {
  records: EmployeeRecord[];
  filters: FilterState;
  sourceName: string;
}

export const ExecutiveNarrativeCard: React.FC<ExecutiveNarrativeCardProps> = ({
  records,
  filters,
  sourceName,
}) => {
  const story = React.useMemo(
    () => buildStructuredExecutiveStory(records),
    [records]
  );

  return (
    <section
      id="story-desk"
      aria-label="Executive Story Desk"
      className="scroll-mt-24 bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      {/* Header Bar with Working Export Buttons */}
      <div className="px-6 py-5 bg-slate-900 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-lg font-semibold tracking-tight">
              Executive Story Desk
            </h2>
            <span className="text-xs font-mono text-indigo-300 tabular-nums">
              FY 2025–26 · {records.length} employees in view
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Offline rule-based briefing · Recalculates automatically with filters · Reports statistical associations, not proven causality
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={records.length === 0}
            onClick={() =>
              exportRecordsAsCsv(records, 'attritionlens_filtered_data.csv')
            }
            className="inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5 text-indigo-300" />
            <span>Download Filtered Data (.csv)</span>
          </button>

          <button
            type="button"
            disabled={records.length === 0}
            onClick={() =>
              exportExecutiveStoryPdf(records, filters, sourceName)
            }
            className="inline-flex items-center gap-1.5 h-10 px-4 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export Executive Story (.pdf)</span>
          </button>
        </div>
      </div>

      {/* Block 1: Headline Finding */}
      <div className="p-6 border-b border-slate-200 bg-indigo-50/40">
        <div className="text-xs font-semibold text-indigo-700 mb-1.5">
          01. Headline Finding
        </div>
        <p className="font-display text-lg sm:text-xl font-bold text-slate-900 text-balance leading-snug">
          {story.headlineFinding}
        </p>
      </div>

      {/* Block 2 & 3 Grid: Context + Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 border-b border-slate-200">
        {/* Block 2: Context */}
        <div className="lg:col-span-5 p-6 space-y-2.5">
          <div className="text-xs font-semibold text-slate-500">
            02. Context
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {story.contextSummary}
          </p>
        </div>

        {/* Block 3: Insight (Statistical Associations) */}
        <div className="lg:col-span-7 p-6 space-y-4">
          <div>
            <div className="text-xs font-semibold text-slate-500 mb-1.5">
              03. Insight (Statistical Associations)
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              {story.insightLead}
            </p>
          </div>

          {story.associations.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Factor</th>
                    <th className="py-2 px-3 font-medium">Elevated Segment</th>
                    <th className="py-2 px-3 font-medium">Comparison Segment</th>
                    <th className="py-2 pl-3 text-right font-medium">Gap</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {story.associations.map((a) => (
                    <tr key={a.factor}>
                      <td className="py-2 pr-3 font-medium text-slate-900 whitespace-nowrap">
                        {a.factor}
                      </td>
                      <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                        {a.riskLabel}:{' '}
                        <span className="font-mono font-semibold text-indigo-700">
                          {a.riskRate.toFixed(1)}%
                        </span>{' '}
                        <span className="text-slate-400">
                          ({a.riskLeavers}/{a.riskTotal})
                        </span>
                      </td>
                      <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                        {a.baseLabel}:{' '}
                        <span className="font-mono font-semibold text-slate-900">
                          {a.baseRate.toFixed(1)}%
                        </span>{' '}
                        <span className="text-slate-400">
                          ({a.baseLeavers}/{a.baseTotal})
                        </span>
                      </td>
                      <td
                        className={`py-2 pl-3 text-right font-mono font-semibold whitespace-nowrap ${
                          a.gapPoints >= 10
                            ? 'text-rose-600'
                            : a.gapPoints > 0
                            ? 'text-indigo-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {a.gapPoints >= 0 ? '+' : ''}
                        {a.gapPoints.toFixed(1)} pp
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Block 4: Recommended Action (Top 3 Priorities) */}
      <div className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-xs font-semibold text-slate-500">
            04. Recommended Action (Top 3 Priorities)
          </div>
          <div className="text-xs text-slate-400">
            Organization &amp; team-level interventions only — never targets individuals by score, age, or gender
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {story.recommendations.map((rec) => (
            <div
              key={rec.priority}
              className="border border-slate-200 rounded-md p-4 bg-slate-50/50 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-indigo-700">
                    Priority {rec.priority}
                  </span>
                  <span className="text-slate-500 truncate">
                    {rec.targetScope}
                  </span>
                </div>
                <h3 className="font-display text-sm font-semibold text-slate-900 leading-snug">
                  {rec.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {rec.rationale}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200 text-xs font-medium text-slate-900">
                {rec.successMetric}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
