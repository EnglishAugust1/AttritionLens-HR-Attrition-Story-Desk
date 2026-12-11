import React from 'react';
import { ChartConfiguration } from 'chart.js/auto';
import { DimensionKey, EmployeeRecord, FilterState } from '../types/hr';
import {
  buildDriverComparisons,
  buildGroupMetrics,
  buildMonthlyTimeline,
  buildPerformanceFlightRisk,
} from '../utils/analytics';
import { ChartCanvas } from './ChartCanvas';

interface VisualAnalyticsGridProps {
  records: EmployeeRecord[];
  filters: FilterState;
  onUpdateFilters: (next: FilterState) => void;
  selectedMonth: string | null;
  onSelectMonth: (monthKey: string | null) => void;
}

type HotspotDimension = 'Department' | 'Job_Level' | 'Location';

const HOTSPOT_TABS: Array<{
  key: HotspotDimension;
  label: string;
  filterKey: keyof FilterState;
}> = [
  { key: 'Department', label: 'Department', filterKey: 'department' },
  { key: 'Job_Level', label: 'Job Level', filterKey: 'jobLevel' },
  { key: 'Location', label: 'Location', filterKey: 'location' },
];

export const VisualAnalyticsGrid: React.FC<VisualAnalyticsGridProps> = ({
  records,
  filters,
  onUpdateFilters,
  selectedMonth,
  onSelectMonth,
}) => {
  const [hotspotDim, setHotspotDim] =
    React.useState<HotspotDimension>('Department');

  // 1. Horizontal Bar Data (Department / Job Level / Location)
  const hotspotMetrics = React.useMemo(
    () => buildGroupMetrics(records, hotspotDim as DimensionKey),
    [records, hotspotDim]
  );

  const hotspotTakeaway = React.useMemo(() => {
    if (hotspotMetrics.length === 0) {
      return 'No records available in the selected cohort.';
    }
    const top = hotspotMetrics[0];
    const dimLabel =
      HOTSPOT_TABS.find((t) => t.key === hotspotDim)?.label ?? hotspotDim;
    return `${top.label} leads ${dimLabel.toLowerCase()} attrition at ${top.attritionRate.toFixed(
      1
    )}% (${top.leavers} of ${top.total} employees exited).`;
  }, [hotspotMetrics, hotspotDim]);

  const activeFilterKey =
    HOTSPOT_TABS.find((t) => t.key === hotspotDim)?.filterKey ?? 'department';

  const horizontalBarConfig = React.useMemo<ChartConfiguration<'bar'>>(
    () => ({
      type: 'bar',
      data: {
        labels: hotspotMetrics.map((m) => m.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: hotspotMetrics.map((m) => Number(m.attritionRate.toFixed(1))),
            backgroundColor: hotspotMetrics.map((m) => {
              if (filters[activeFilterKey] === m.label) return '#3730A3';
              if (m.attritionRate >= 25) return '#E11D48';
              if (m.attritionRate >= 15) return '#4F46E5';
              return '#64748B';
            }),
            borderRadius: 4,
            barThickness: 18,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        onClick: (_evt, elements) => {
          if (elements.length === 0) return;
          const idx = elements[0].index;
          const clickedLabel = hotspotMetrics[idx]?.label;
          if (!clickedLabel) return;
          onUpdateFilters({
            ...filters,
            [activeFilterKey]:
              filters[activeFilterKey] === clickedLabel ? 'All' : clickedLabel,
          });
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0F172A',
            padding: 10,
            callbacks: {
              label: (ctx) => {
                const item = hotspotMetrics[ctx.dataIndex];
                return ` ${item.leavers} of ${item.total} exited (${item.attritionRate.toFixed(
                  1
                )}%)`;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            suggestedMax: 40,
            grid: { color: '#F1F5F9' },
            ticks: {
              color: '#64748B',
              font: { family: 'JetBrains Mono', size: 11 },
              callback: (v) => `${v}%`,
            },
          },
          y: {
            grid: { display: false },
            ticks: {
              color: '#0F172A',
              font: { family: 'DM Sans', size: 12, weight: 500 },
            },
          },
        },
      },
    }),
    [hotspotMetrics, filters, activeFilterKey, onUpdateFilters]
  );

  // 2. Grouped Bar Data (Overtime, Job Satisfaction, Manager Rating)
  const keyDrivers = React.useMemo(() => {
    const all = buildDriverComparisons(records);
    return all.filter((d) =>
      ['Overtime Load', 'Job Satisfaction', 'Manager Rating'].includes(
        d.factor
      )
    );
  }, [records]);

  const driverTakeaway = React.useMemo(() => {
    const ranked = [...keyDrivers]
      .filter((d) => d.segmentA.total > 0 && d.segmentB.total > 0)
      .sort((a, b) => b.gapPoints - a.gapPoints);
    if (ranked.length === 0) {
      return 'Insufficient cohort contrast to compare driver segments.';
    }
    const top = ranked[0];
    return `Strongest statistical association: ${top.factor} — ${top.segmentA.rate.toFixed(
      1
    )}% (${top.segmentA.leavers}/${top.segmentA.total}) vs ${top.segmentB.rate.toFixed(
      1
    )}% (${top.segmentB.leavers}/${top.segmentB.total}).`;
  }, [keyDrivers]);

  const groupedBarConfig = React.useMemo<ChartConfiguration<'bar'>>(
    () => ({
      type: 'bar',
      data: {
        labels: [
          'Overtime\n(Yes vs No)',
          'Job Satisfaction\n(1–2 vs 4–5)',
          'Manager Rating\n(1–2 vs 4–5)',
        ],
        datasets: [
          {
            label: 'High-Risk Segment (Yes / Rating 1–2)',
            data: keyDrivers.map((d) => Number(d.segmentA.rate.toFixed(1))),
            backgroundColor: '#4F46E5',
            borderRadius: 4,
            barPercentage: 0.72,
            categoryPercentage: 0.65,
          },
          {
            label: 'Baseline Segment (No / Rating 4–5)',
            data: keyDrivers.map((d) => Number(d.segmentB.rate.toFixed(1))),
            backgroundColor: '#CBD5E1',
            borderRadius: 4,
            barPercentage: 0.72,
            categoryPercentage: 0.65,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 10,
              boxHeight: 10,
              color: '#475569',
              font: { family: 'DM Sans', size: 11 },
            },
          },
          tooltip: {
            backgroundColor: '#0F172A',
            padding: 10,
            callbacks: {
              label: (ctx) => {
                const drv = keyDrivers[ctx.dataIndex];
                const seg =
                  ctx.datasetIndex === 0 ? drv.segmentA : drv.segmentB;
                return ` ${seg.label}: ${seg.leavers} of ${seg.total} exited (${seg.rate.toFixed(
                  1
                )}%)`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#0F172A',
              font: { family: 'DM Sans', size: 11, weight: 500 },
            },
          },
          y: {
            beginAtZero: true,
            suggestedMax: 50,
            grid: { color: '#F1F5F9' },
            ticks: {
              color: '#64748B',
              font: { family: 'JetBrains Mono', size: 11 },
              callback: (v) => `${v}%`,
            },
          },
        },
      },
    }),
    [keyDrivers]
  );

  // 3. High-Performer Flight Risk (Performance_Rating 1-5)
  const flightRisk = React.useMemo(
    () => buildPerformanceFlightRisk(records),
    [records]
  );

  const flightRiskTakeaway = React.useMemo(() => {
    if (flightRisk.strongPerformerTotal === 0) {
      return 'No strong performers (Rating 4–5) present in current filter selection.';
    }
    const topReason = flightRisk.topExitReasons[0];
    return `${flightRisk.strongPerformerExits} of ${
      flightRisk.strongPerformerTotal
    } strong performers (Rating 4–5) exited (${flightRisk.strongPerformerRate.toFixed(
      1
    )}%)${
      topReason
        ? `, led by ${topReason.reason} (${topReason.sharePercent.toFixed(0)}%).`
        : '.'
    }`;
  }, [flightRisk]);

  const flightRiskBarConfig = React.useMemo<ChartConfiguration<'bar'>>(
    () => ({
      type: 'bar',
      data: {
        labels: flightRisk.buckets.map((b) =>
          b.isHighPerformer ? `★ ${b.label}` : b.label
        ),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: flightRisk.buckets.map((b) =>
              Number(b.attritionRate.toFixed(1))
            ),
            backgroundColor: flightRisk.buckets.map((b) =>
              b.isHighPerformer ? '#4F46E5' : '#94A3B8'
            ),
            borderRadius: 4,
            barPercentage: 0.58,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0F172A',
            padding: 10,
            callbacks: {
              label: (ctx) => {
                const b = flightRisk.buckets[ctx.dataIndex];
                return ` ${b.leavers} of ${b.total} exited (${b.attritionRate.toFixed(
                  1
                )}%)`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: (ctx) =>
                flightRisk.buckets[ctx.index]?.isHighPerformer
                  ? '#4338CA'
                  : '#475569',
              font: { family: 'DM Sans', size: 11, weight: 600 },
            },
          },
          y: {
            beginAtZero: true,
            suggestedMax: 40,
            grid: { color: '#F1F5F9' },
            ticks: {
              color: '#64748B',
              font: { family: 'JetBrains Mono', size: 11 },
              callback: (v) => `${v}%`,
            },
          },
        },
      },
    }),
    [flightRisk]
  );

  // 4. Monthly Exit Trend Line Chart (Apr 2025 – Mar 2026)
  const timeline = React.useMemo(
    () => buildMonthlyTimeline(records),
    [records]
  );

  const lineTakeaway = React.useMemo(() => {
    const total = timeline.reduce((s, m) => s + m.totalExits, 0);
    if (total === 0) {
      return 'Zero exits recorded between April 2025 and March 2026 in this selection.';
    }
    const peak = [...timeline].sort((a, b) => b.totalExits - a.totalExits)[0];
    return `Exits peaked in ${peak.fullLabel} (${peak.totalExits} exits: ${peak.voluntary} voluntary, ${peak.involuntary} involuntary).`;
  }, [timeline]);

  const monthlyLineConfig = React.useMemo<ChartConfiguration<'line'>>(
    () => ({
      type: 'line',
      data: {
        labels: timeline.map((m) => m.shortLabel),
        datasets: [
          {
            label: 'Voluntary Exits',
            data: timeline.map((m) => m.voluntary),
            borderColor: '#4F46E5',
            backgroundColor: 'rgba(79, 70, 229, 0.08)',
            borderWidth: 2.5,
            pointRadius: timeline.map((m) =>
              selectedMonth === m.monthKey ? 6 : 3.5
            ),
            pointHoverRadius: 6,
            pointBackgroundColor: '#4F46E5',
            tension: 0.28,
            fill: true,
          },
          {
            label: 'Involuntary Exits',
            data: timeline.map((m) => m.involuntary),
            borderColor: '#F59E0B',
            backgroundColor: 'rgba(245, 158, 11, 0.06)',
            borderWidth: 2,
            borderDash: [4, 3],
            pointRadius: timeline.map((m) =>
              selectedMonth === m.monthKey ? 5 : 3
            ),
            pointHoverRadius: 5,
            pointBackgroundColor: '#F59E0B',
            tension: 0.28,
            fill: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        onClick: (_evt, elements) => {
          if (elements.length === 0) return;
          const idx = elements[0].index;
          const monthKey = timeline[idx]?.monthKey;
          if (!monthKey) return;
          onSelectMonth(selectedMonth === monthKey ? null : monthKey);
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 12,
              boxHeight: 2,
              color: '#475569',
              font: { family: 'DM Sans', size: 11 },
            },
          },
          tooltip: {
            backgroundColor: '#0F172A',
            padding: 10,
            callbacks: {
              label: (ctx) => {
                const pt = timeline[ctx.dataIndex];
                const count = ctx.datasetIndex === 0 ? pt.voluntary : pt.involuntary;
                const shareOfMonth =
                  pt.totalExits > 0 ? (count / pt.totalExits) * 100 : 0;
                const shareOfCohort =
                  records.length > 0 ? (count / records.length) * 100 : 0;
                return ` ${ctx.dataset.label}: ${count} (${shareOfMonth.toFixed(
                  1
                )}% of month · ${shareOfCohort.toFixed(1)}% of cohort)`;
              },
              afterBody: (items) => {
                const idx = items[0]?.dataIndex;
                if (idx === undefined) return '';
                const pt = timeline[idx];
                const totalPct =
                  records.length > 0
                    ? (pt.totalExits / records.length) * 100
                    : 0;
                return pt.totalExits > 0
                  ? `Month Total: ${pt.totalExits} exits (${totalPct.toFixed(
                      1
                    )}% of ${records.length} employees) · Top Reason: ${
                      pt.topReason
                    }`
                  : 'Month Total: 0 exits (0.0% of cohort)';
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#475569',
              font: { family: 'DM Sans', size: 11 },
            },
          },
          y: {
            beginAtZero: true,
            suggestedMax: 5,
            grid: { color: '#F1F5F9' },
            ticks: {
              stepSize: 1,
              color: '#64748B',
              font: { family: 'JetBrains Mono', size: 11 },
            },
          },
        },
      },
    }),
    [timeline, selectedMonth, onSelectMonth, records.length]
  );

  return (
    <section
      id="visual-analytics"
      aria-label="Visual Analytics Grid"
      className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-2 gap-6"
    >
      {/* Chart 1: Horizontal Bar Chart */}
      <article className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Attrition Hotspots by{' '}
              {HOTSPOT_TABS.find((t) => t.key === hotspotDim)?.label}
            </h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              {hotspotTakeaway}
            </p>
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-md shrink-0 self-start"
            role="tablist"
            aria-label="Hotspot dimension toggle"
          >
            {HOTSPOT_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={hotspotDim === tab.key}
                onClick={() => setHotspotDim(tab.key)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  hotspotDim === tab.key
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex-1">
          <ChartCanvas
            config={horizontalBarConfig}
            ariaLabel={`Horizontal bar chart showing attrition rate by ${hotspotDim}`}
            heightClass="h-64"
          />
        </div>
        <p className="mt-3 text-[11px] text-slate-400">
          Click any bar to filter the Story Desk by that{' '}
          {HOTSPOT_TABS.find((t) => t.key === hotspotDim)?.label.toLowerCase()}.
        </p>
      </article>

      {/* Chart 2: Grouped Bar Chart */}
      <article className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Key Attrition Drivers Comparison
          </h2>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            {driverTakeaway}
          </p>
        </div>

        <div className="mt-4 flex-1">
          <ChartCanvas
            config={groupedBarConfig}
            ariaLabel="Grouped bar chart comparing overtime, job satisfaction, and manager rating attrition rates"
            heightClass="h-64"
          />
        </div>
        <p className="mt-3 text-[11px] text-slate-400">
          Compares statistical associations between workplace cohorts (indigo) and baseline groups (slate); correlation does not prove causation.
        </p>
      </article>

      {/* Chart 3: High-Performer Flight Risk */}
      <article className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col">
        <div className="pb-4 border-b border-slate-100">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              High-Performer Flight Risk (Ratings 1–5)
            </h2>
            <span className="text-xs font-medium text-indigo-700 whitespace-nowrap tabular-nums">
              Ratings 4 &amp; 5 highlighted
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            {flightRiskTakeaway}
          </p>
        </div>

        <div className="mt-4">
          <ChartCanvas
            config={flightRiskBarConfig}
            ariaLabel="Bar breakdown chart showing attrition rate across performance ratings 1 to 5"
            heightClass="h-52"
          />
        </div>

        {/* Top Exit Reasons Breakdown for Strong Performers (Rating 4 & 5) */}
        <div className="mt-4 pt-3.5 border-t border-slate-100">
          <div className="text-xs font-medium text-slate-700 mb-2">
            Top Exit Reasons Among Strong Performers (Ratings 4 &amp; 5)
          </div>
          {flightRisk.topExitReasons.length === 0 ? (
            <p className="text-xs text-slate-500">
              No strong performers exited in the current cohort.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
              {flightRisk.topExitReasons.slice(0, 4).map((item) => (
                <div
                  key={item.reason}
                  className="flex items-center justify-between gap-2 py-0.5"
                >
                  <span className="text-slate-700 truncate">{item.reason}</span>
                  <span className="font-mono text-slate-900 font-medium tabular-nums shrink-0">
                    {item.count} ({item.sharePercent.toFixed(0)}%)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </article>

      {/* Chart 4: Monthly Exit Trend Line Chart */}
      <article
        id="monthly-timeline"
        className="scroll-mt-24 bg-white border border-slate-200 rounded-lg p-6 flex flex-col"
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Monthly Exit Trend (Apr 2025 – Mar 2026)
            </h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              {lineTakeaway}
            </p>
          </div>
          {selectedMonth && (
            <button
              type="button"
              onClick={() => onSelectMonth(null)}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              Clear Focus
            </button>
          )}
        </div>

        <div className="mt-4 flex-1">
          {timeline.reduce((s, m) => s + m.totalExits, 0) === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center px-4 bg-slate-50/70 border border-dashed border-slate-200 rounded-md">
              <p className="text-sm font-medium text-slate-700">
                Zero exits recorded in this filtered cohort
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                All {records.length} selected employees remained active between April 1, 2025 and March 31, 2026.
              </p>
            </div>
          ) : (
            <ChartCanvas
              config={monthlyLineConfig}
              ariaLabel="Line chart showing monthly voluntary vs involuntary exits from April 2025 to March 2026"
              heightClass="h-64"
            />
          )}
        </div>
        <p className="mt-3 text-[11px] text-slate-400">
          Click any monthly data point to focus the Employee Ledger on that month&apos;s exits.
        </p>
      </article>
    </section>
  );
};
