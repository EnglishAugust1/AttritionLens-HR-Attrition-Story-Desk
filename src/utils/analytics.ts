import {
  DimensionKey,
  DriverComparison,
  EmployeeRecord,
  ExitReasonMetric,
  FilterState,
  GroupMetric,
  MonthlyExitPoint,
} from '../types/hr';

export const FY_START = '2025-04-01';
export const FY_END = '2026-03-31';

export const DEFAULT_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
  workMode: 'All',
  gender: 'All',
  overtime: 'All',
  attrition: 'All',
  exitType: 'All',
  dateFrom: FY_START,
  dateTo: FY_END,
  searchQuery: '',
};

/**
 * Core required formula:
 * Attrition Rate = (Count of Attrition == "Yes" / Total Selected Employees) * 100
 */
export function calculateAttritionRate(records: EmployeeRecord[]): number {
  if (records.length === 0) return 0;
  const leaverCount = records.filter((r) => r.Attrition === 'Yes').length;
  return (leaverCount / records.length) * 100;
}

export function applyFilters(
  records: EmployeeRecord[],
  filters: FilterState
): EmployeeRecord[] {
  const query = filters.searchQuery.trim().toLowerCase();

  return records.filter((r) => {
    if (filters.department !== 'All' && r.Department !== filters.department) {
      return false;
    }
    if (filters.jobLevel !== 'All' && r.Job_Level !== filters.jobLevel) {
      return false;
    }
    if (filters.location !== 'All' && r.Location !== filters.location) {
      return false;
    }
    if (filters.workMode !== 'All' && r.Work_Mode !== filters.workMode) {
      return false;
    }
    if (filters.gender !== 'All' && r.Gender !== filters.gender) {
      return false;
    }
    if (filters.overtime !== 'All' && r.Overtime !== filters.overtime) {
      return false;
    }
    if (filters.attrition !== 'All' && r.Attrition !== filters.attrition) {
      return false;
    }
    if (filters.exitType !== 'All') {
      if (r.Attrition !== 'Yes' || r.Exit_Type !== filters.exitType) {
        return false;
      }
    }

    // If the user narrows the FY exit date range below the full fiscal year,
    // exclude exits outside that date range while keeping active employees in denominator
    // unless attrition filter is 'Yes'.
    const isCustomDateWindow =
      filters.dateFrom !== FY_START || filters.dateTo !== FY_END;
    if (isCustomDateWindow && r.Attrition === 'Yes') {
      if (!r.Exit_Date) return false;
      if (r.Exit_Date < filters.dateFrom || r.Exit_Date > filters.dateTo) {
        return false;
      }
    }

    if (query.length > 0) {
      const searchable = [
        r.Employee_ID,
        r.Department,
        r.Job_Level,
        r.Location,
        r.Work_Mode,
        r.Exit_Reason,
        r.Exit_Type,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(query)) return false;
    }

    return true;
  });
}

function getBucketLabel(record: EmployeeRecord, dimension: DimensionKey): string {
  switch (dimension) {
    case 'Department':
      return record.Department || 'Unspecified';
    case 'Job_Level':
      return record.Job_Level || 'Unspecified';
    case 'Location':
      return record.Location || 'Unspecified';
    case 'Work_Mode':
      return record.Work_Mode || 'Unspecified';
    case 'Gender':
      return record.Gender || 'Unspecified';
    case 'Tenure_Band': {
      const t = record.Tenure_Years;
      if (t < 1) return '< 1 yr';
      if (t < 3) return '1 – 3 yrs';
      if (t < 6) return '3 – 6 yrs';
      return '6+ yrs';
    }
    case 'Promotion_Wait': {
      const p = record.Years_Since_Promotion;
      if (p < 1) return '< 1 yr';
      if (p < 2.5) return '1 – 2.5 yrs';
      if (p < 4) return '2.5 – 4 yrs';
      return '4+ yrs';
    }
    case 'CTC_Band': {
      const c = record.Annual_CTC_Lakh;
      if (c < 12) return '< ₹12L';
      if (c < 25) return '₹12L – ₹25L';
      if (c < 45) return '₹25L – ₹45L';
      return '₹45L+';
    }
  }
}

export function buildGroupMetrics(
  records: EmployeeRecord[],
  dimension: DimensionKey
): GroupMetric[] {
  const map = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    const key = getBucketLabel(r, dimension);
    const list = map.get(key) ?? [];
    list.push(r);
    map.set(key, list);
  }

  const metrics: GroupMetric[] = [];
  for (const [label, group] of map.entries()) {
    const leavers = group.filter((g) => g.Attrition === 'Yes');
    const voluntary = leavers.filter((g) => g.Exit_Type === 'Voluntary').length;
    const involuntary = leavers.filter((g) => g.Exit_Type === 'Involuntary').length;
    const avgSatisfaction =
      group.reduce((s, g) => s + g.Job_Satisfaction, 0) / group.length;
    const avgCtc = group.reduce((s, g) => s + g.Annual_CTC_Lakh, 0) / group.length;

    metrics.push({
      label,
      total: group.length,
      leavers: leavers.length,
      voluntary,
      involuntary,
      attritionRate: calculateAttritionRate(group),
      avgSatisfaction,
      avgCtc,
    });
  }

  return metrics.sort((a, b) => b.attritionRate - a.attritionRate || b.leavers - a.leavers);
}

const FISCAL_MONTHS_META = [
  { key: '2025-04', short: 'Apr 25', full: 'April 2025' },
  { key: '2025-05', short: 'May 25', full: 'May 2025' },
  { key: '2025-06', short: 'Jun 25', full: 'June 2025' },
  { key: '2025-07', short: 'Jul 25', full: 'July 2025' },
  { key: '2025-08', short: 'Aug 25', full: 'August 2025' },
  { key: '2025-09', short: 'Sep 25', full: 'September 2025' },
  { key: '2025-10', short: 'Oct 25', full: 'October 2025' },
  { key: '2025-11', short: 'Nov 25', full: 'November 2025' },
  { key: '2025-12', short: 'Dec 25', full: 'December 2025' },
  { key: '2026-01', short: 'Jan 26', full: 'January 2026' },
  { key: '2026-02', short: 'Feb 26', full: 'February 2026' },
  { key: '2026-03', short: 'Mar 26', full: 'March 2026' },
];

export function buildMonthlyTimeline(records: EmployeeRecord[]): MonthlyExitPoint[] {
  const totalCohort = records.length;
  let runningExits = 0;

  return FISCAL_MONTHS_META.map((m) => {
    const monthExits = records.filter(
      (r) => r.Attrition === 'Yes' && r.Exit_Date.startsWith(m.key)
    );
    const voluntary = monthExits.filter((r) => r.Exit_Type === 'Voluntary').length;
    const involuntary = monthExits.filter((r) => r.Exit_Type === 'Involuntary').length;
    runningExits += monthExits.length;

    const reasonCounts = new Map<string, number>();
    for (const ex of monthExits) {
      const reason = ex.Exit_Reason || 'Unspecified';
      reasonCounts.set(reason, (reasonCounts.get(reason) ?? 0) + 1);
    }
    let topReason = 'None';
    let topCount = 0;
    for (const [reason, count] of reasonCounts.entries()) {
      if (count > topCount) {
        topReason = reason;
        topCount = count;
      }
    }

    return {
      monthKey: m.key,
      shortLabel: m.short,
      fullLabel: m.full,
      totalExits: monthExits.length,
      voluntary,
      involuntary,
      monthlyRateOfCohort: totalCohort > 0 ? (monthExits.length / totalCohort) * 100 : 0,
      cumulativeExits: runningExits,
      topReason,
    };
  });
}

export function buildDriverComparisons(records: EmployeeRecord[]): DriverComparison[] {
  const compare = (
    factor: string,
    labelA: string,
    predA: (r: EmployeeRecord) => boolean,
    labelB: string,
    predB: (r: EmployeeRecord) => boolean
  ): DriverComparison => {
    const groupA = records.filter(predA);
    const groupB = records.filter(predB);
    const rateA = calculateAttritionRate(groupA);
    const rateB = calculateAttritionRate(groupB);

    return {
      factor,
      segmentA: {
        label: labelA,
        total: groupA.length,
        leavers: groupA.filter((r) => r.Attrition === 'Yes').length,
        rate: rateA,
      },
      segmentB: {
        label: labelB,
        total: groupB.length,
        leavers: groupB.filter((r) => r.Attrition === 'Yes').length,
        rate: rateB,
      },
      gapPoints: rateA - rateB,
    };
  };

  return [
    compare(
      'Overtime Load',
      'Overtime: Yes',
      (r) => r.Overtime === 'Yes',
      'Overtime: No',
      (r) => r.Overtime === 'No'
    ),
    compare(
      'Manager Rating',
      'Low Rating (1–2)',
      (r) => r.Manager_Rating <= 2,
      'Strong Rating (4–5)',
      (r) => r.Manager_Rating >= 4
    ),
    compare(
      'Job Satisfaction',
      'Low (1–2)',
      (r) => r.Job_Satisfaction <= 2,
      'High (4–5)',
      (r) => r.Job_Satisfaction >= 4
    ),
    compare(
      'Promotion Stagnation',
      '≥ 3 Yrs Since Promo',
      (r) => r.Years_Since_Promotion >= 3,
      '< 3 Yrs Since Promo',
      (r) => r.Years_Since_Promotion < 3
    ),
    compare(
      'Commute Strain',
      'Commute > 45 min',
      (r) => r.Commute_Minutes > 45,
      'Commute ≤ 45 min',
      (r) => r.Commute_Minutes <= 45
    ),
    compare(
      'Work-Life Balance',
      'Low WLB (1–2)',
      (r) => r.Work_Life_Balance <= 2,
      'Healthy WLB (4–5)',
      (r) => r.Work_Life_Balance >= 4
    ),
  ];
}

export function buildExitReasonMetrics(records: EmployeeRecord[]): ExitReasonMetric[] {
  const leavers = records.filter((r) => r.Attrition === 'Yes');
  if (leavers.length === 0) return [];

  const map = new Map<string, EmployeeRecord[]>();
  for (const r of leavers) {
    const reason = r.Exit_Reason || 'Unspecified';
    const list = map.get(reason) ?? [];
    list.push(r);
    map.set(reason, list);
  }

  const results: ExitReasonMetric[] = [];
  for (const [reason, list] of map.entries()) {
    const voluntary = list.filter((r) => r.Exit_Type === 'Voluntary').length;
    const involuntary = list.filter((r) => r.Exit_Type === 'Involuntary').length;
    const avgTenure = list.reduce((s, r) => s + r.Tenure_Years, 0) / list.length;
    const avgYearsSincePromo =
      list.reduce((s, r) => s + r.Years_Since_Promotion, 0) / list.length;

    results.push({
      reason,
      count: list.length,
      sharePercent: (list.length / leavers.length) * 100,
      voluntary,
      involuntary,
      avgTenure,
      avgYearsSincePromo,
    });
  }

  return results.sort((a, b) => b.count - a.count);
}

export interface AssociationMetric {
  factor: string;
  riskLabel: string;
  riskRate: number;
  riskLeavers: number;
  riskTotal: number;
  baseLabel: string;
  baseRate: number;
  baseLeavers: number;
  baseTotal: number;
  gapPoints: number;
}

export interface RecommendedPriority {
  priority: number;
  title: string;
  targetScope: string;
  rationale: string;
  successMetric: string;
}

export interface StructuredExecutiveStory {
  headlineFinding: string;
  contextSummary: string;
  insightLead: string;
  associations: AssociationMetric[];
  recommendations: RecommendedPriority[];
}

export function buildStructuredExecutiveStory(
  records: EmployeeRecord[]
): StructuredExecutiveStory {
  if (records.length === 0) {
    return {
      headlineFinding:
        'No employee records match the current cohort filters.',
      contextSummary:
        'Filtered headcount is 0. Reset or broaden your filters to evaluate exits, tenure, and high-performer retention.',
      insightLead:
        'Statistical associations cannot be computed without employee records in view.',
      associations: [],
      recommendations: [],
    };
  }

  const totalHeadcount = records.length;
  const leavers = records.filter((r) => r.Attrition === 'Yes');
  const totalExits = leavers.length;
  const overallRate = calculateAttritionRate(records);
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

  // Identify #1 highest-attrition segment across Department, Job_Level, Location
  const candidateDimensions: Array<{ dimLabel: string; key: DimensionKey }> = [
    { dimLabel: 'Department', key: 'Department' },
    { dimLabel: 'Job Level', key: 'Job_Level' },
    { dimLabel: 'Location', key: 'Location' },
  ];

  const allSegments = candidateDimensions.flatMap(({ dimLabel, key }) =>
    buildGroupMetrics(records, key).map((m) => ({
      ...m,
      dimLabel,
    }))
  );
  const meaningfulSegments = allSegments.filter((s) => s.total >= 5);
  const rankedSegments = (
    meaningfulSegments.length > 0 ? meaningfulSegments : allSegments
  ).sort((a, b) => b.attritionRate - a.attritionRate || b.leavers - a.leavers);
  const topHotspot = rankedSegments[0];

  const deptHotspot = buildGroupMetrics(records, 'Department').sort(
    (a, b) => b.attritionRate - a.attritionRate || b.leavers - a.leavers
  )[0];

  // High Performers (Performance_Rating 4 & 5)
  const highPerformers = records.filter((r) => r.Performance_Rating >= 4);
  const highPerformerExits = highPerformers.filter(
    (r) => r.Attrition === 'Yes'
  );
  const highPerformerRate =
    highPerformers.length > 0
      ? (highPerformerExits.length / highPerformers.length) * 100
      : 0;
  const highPerformerShareOfExits =
    totalExits > 0 ? (highPerformerExits.length / totalExits) * 100 : 0;

  const hpReasonCounts = new Map<string, number>();
  for (const r of highPerformerExits) {
    const reason = r.Exit_Reason || 'Unspecified';
    hpReasonCounts.set(reason, (hpReasonCounts.get(reason) ?? 0) + 1);
  }
  const topHpReason = Array.from(hpReasonCounts.entries()).sort(
    (a, b) => b[1] - a[1]
  )[0];

  // 4 Required Statistical Associations
  const computeAssoc = (
    factor: string,
    riskLabel: string,
    riskPred: (r: EmployeeRecord) => boolean,
    baseLabel: string,
    basePred: (r: EmployeeRecord) => boolean
  ): AssociationMetric => {
    const riskGroup = records.filter(riskPred);
    const baseGroup = records.filter(basePred);
    const riskLeavers = riskGroup.filter((r) => r.Attrition === 'Yes').length;
    const baseLeavers = baseGroup.filter((r) => r.Attrition === 'Yes').length;
    const riskRate =
      riskGroup.length > 0 ? (riskLeavers / riskGroup.length) * 100 : 0;
    const baseRate =
      baseGroup.length > 0 ? (baseLeavers / baseGroup.length) * 100 : 0;

    return {
      factor,
      riskLabel,
      riskRate,
      riskLeavers,
      riskTotal: riskGroup.length,
      baseLabel,
      baseRate,
      baseLeavers,
      baseTotal: baseGroup.length,
      gapPoints: riskRate - baseRate,
    };
  };

  const associations: AssociationMetric[] = [
    computeAssoc(
      'Overtime',
      'Overtime (Yes)',
      (r) => r.Overtime === 'Yes',
      'No Overtime (No)',
      (r) => r.Overtime === 'No'
    ),
    computeAssoc(
      'Manager Rating',
      'Low Rating (≤2)',
      (r) => r.Manager_Rating <= 2,
      'Strong Rating (4–5)',
      (r) => r.Manager_Rating >= 4
    ),
    computeAssoc(
      'Job Satisfaction',
      'Low Satisfaction (≤2)',
      (r) => r.Job_Satisfaction <= 2,
      'High Satisfaction (4–5)',
      (r) => r.Job_Satisfaction >= 4
    ),
    computeAssoc(
      'Promotion Gap',
      '≥ 3 Yrs Since Promo',
      (r) => r.Years_Since_Promotion >= 3,
      '< 3 Yrs Since Promo',
      (r) => r.Years_Since_Promotion < 3
    ),
  ].sort((a, b) => b.gapPoints - a.gapPoints);

  const strongestAssoc = associations.find(
    (a) => a.riskTotal > 0 && a.baseTotal > 0
  );

  // Zero-exit cohort fallback
  if (totalExits === 0) {
    return {
      headlineFinding: `Selected cohort shows 0.0% overall attrition (0 exits across ${totalHeadcount} employees, 0.0% voluntary exit share), with ${
        topHotspot ? `${topHotspot.label} (${topHotspot.dimLabel})` : 'all segments'
      } at 0.0%.`,
      contextSummary: `Among ${totalHeadcount} filtered employees, 0 exits occurred between April 1, 2025 and March 31, 2026 (average leaver tenure: N/A), and all ${highPerformers.length} high performers (Performance Rating 4–5) were retained (0.0% attrition).`,
      insightLead:
        'Observed attrition differences across Overtime, Manager Rating (≤2), Job Satisfaction (≤2), and Promotion Gap (≥3 years) are all 0.0% in this retained selection.',
      associations,
      recommendations: [
        {
          priority: 1,
          title: 'Preserve Current Team Workload & Recognition Cadence',
          targetScope: topHotspot
            ? `${topHotspot.label} (${topHotspot.dimLabel})`
            : 'Selected Cohort',
          rationale: `This cohort achieved 0.0% attrition across ${totalHeadcount} employees; maintaining balanced sprint/shift allocations prevents overtime spikes.`,
          successMetric:
            'Target: Sustain quarterly attrition ≤ 5.0% over the next 2 quarters.',
        },
        {
          priority: 2,
          title: 'Conduct Stay Interviews Across Key Roles',
          targetScope: 'All Teams in Selection',
          rationale:
            'Proactive stay conversations lock in retention ahead of annual compensation cycles.',
          successMetric:
            'Target: ≥ 90% stay-interview completion and ≥ 4.0/5.0 average satisfaction over the next 90 days.',
        },
        {
          priority: 3,
          title: 'Publish Clear Progression Milestones',
          targetScope: 'Department Career Pathways',
          rationale:
            'Transparent promotion criteria protect retention before tenure milestones reach 3+ years.',
          successMetric:
            'Target: 100% of teams publish role-level progression rubrics within 60 days.',
        },
      ],
    };
  }

  // 1. Headline Finding (bold one-sentence summary)
  const hotspotText = topHotspot
    ? `${topHotspot.label} (${topHotspot.dimLabel}, ${topHotspot.attritionRate.toFixed(
        1
      )}%)`
    : 'the selected cohort';

  const headlineFinding = `Overall attrition is ${overallRate.toFixed(
    1
  )}% (${totalExits} of ${totalHeadcount} employees) with ${voluntaryShare.toFixed(
    1
  )}% voluntary exits, led by #1 hotspot ${hotspotText}.`;

  // 2. Context
  const hpText =
    highPerformers.length > 0
      ? `Strong performers (Performance Rating 4–5) recorded ${highPerformerRate.toFixed(
          1
        )}% attrition (${highPerformerExits.length} of ${
          highPerformers.length
        } employees exited, representing ${highPerformerShareOfExits.toFixed(
          1
        )}% of all exits${
          topHpReason ? `, most often citing ${topHpReason[0]}` : ''
        }).`
      : 'No employees in the filtered selection held a Performance Rating of 4 or 5.';

  const contextSummary = `Within the filtered headcount of ${totalHeadcount} employees, ${totalExits} exits occurred (${voluntaryCount} voluntary, ${involuntaryCount} involuntary) with an average leaver tenure of ${avgLeaverTenure.toFixed(
    1
  )} years. ${hpText}`;

  // 3. Insight (Statistical associations, never claiming proven causality)
  const insightLead = strongestAssoc
    ? `Statistical associations (not proven causes) show the widest attrition gap in ${
        strongestAssoc.factor
      }: ${strongestAssoc.riskLabel} exhibits ${strongestAssoc.riskRate.toFixed(
        1
      )}% attrition (${strongestAssoc.riskLeavers}/${
        strongestAssoc.riskTotal
      }) compared with ${strongestAssoc.baseRate.toFixed(1)}% (${
        strongestAssoc.baseLeavers
      }/${strongestAssoc.baseTotal}) for ${
        strongestAssoc.baseLabel
      } (+${strongestAssoc.gapPoints.toFixed(1)} pp).`
    : 'Statistical associations across workplace cohorts are summarized below.';

  // 4. Recommended Action (Top 3 Priorities — organizational/process level only; never target individuals by score, age, or gender)
  const hotspotTarget = deptHotspot
    ? `${deptHotspot.label} Department (${deptHotspot.attritionRate.toFixed(1)}% attrition)`
    : hotspotText;
  const hotspotGoalRate = Math.max(
    8,
    Math.round((deptHotspot?.attritionRate ?? overallRate) * 0.65)
  );

  const recommendations: RecommendedPriority[] = [];

  // Priority 1: Address #1 Hotspot Segment
  recommendations.push({
    priority: 1,
    title: `Launch Retention Stabilization Plan in ${
      deptHotspot?.label ?? topHotspot?.label ?? 'Top Hotspot Cohort'
    }`,
    targetScope: hotspotTarget,
    rationale: `${
      deptHotspot?.label ?? topHotspot?.label ?? 'This segment'
    } carries the highest exit concentration (${
      deptHotspot?.leavers ?? topHotspot?.leavers ?? totalExits
    } exits out of ${
      deptHotspot?.total ?? topHotspot?.total ?? totalHeadcount
    } employees). Focus on team-level workload audits, role clarity, and compensation-band alignment.`,
    successMetric: `Target: Reduce ${
      deptHotspot?.label ?? topHotspot?.label ?? 'hotspot'
    } annualized attrition from ${(
      deptHotspot?.attritionRate ?? overallRate
    ).toFixed(1)}% to ≤ ${hotspotGoalRate.toFixed(
      1
    )}% within 2 quarters (6 months).`,
  });

  // Priorities 2 & 3: Tailored to top two statistical associations in the current view
  const topTwoAssocs = associations
    .filter((a) => a.riskTotal > 0 && a.gapPoints > 0)
    .slice(0, 2);

  const mapAssociationToAction = (
    assoc: AssociationMetric,
    priorityNum: number
  ): RecommendedPriority => {
    if (assoc.factor === 'Overtime') {
      const targetRate = Math.max(10, Math.round(assoc.riskRate * 0.65));
      return {
        priority: priorityNum,
        title: 'Rebalance Team Workload & Overtime Caps',
        targetScope: `${assoc.riskTotal} Employees in Overtime Roles`,
        rationale: `Working Overtime is statistically associated with ${assoc.riskRate.toFixed(
          1
        )}% attrition (${assoc.riskLeavers}/${
          assoc.riskTotal
        }) vs ${assoc.baseRate.toFixed(1)}% without Overtime. Audit sprint/shift capacity and introduce compensatory time-off thresholds at the team level.`,
        successMetric: `Target: Lower overtime-cohort attrition from ${assoc.riskRate.toFixed(
          1
        )}% to ≤ ${targetRate.toFixed(
          1
        )}% and cut overtime incidence by 25% within 6 months.`,
      };
    }

    if (assoc.factor === 'Manager Rating') {
      const targetRate = Math.max(10, Math.round(assoc.riskRate * 0.65));
      return {
        priority: priorityNum,
        title: 'Deploy People-Manager Coaching & 1:1 Enablement',
        targetScope: 'Management Teams Across High-Exit Units',
        rationale: `Low Manager Ratings (≤2) correlate with ${assoc.riskRate.toFixed(
          1
        )}% attrition (${assoc.riskLeavers}/${
          assoc.riskTotal
        }) vs ${assoc.baseRate.toFixed(
          1
        )}% for strong manager cohorts. Roll out structured leadership calibration, upward feedback loops, and manager enablement workshops.`,
        successMetric: `Target: Increase positive manager effectiveness scores by +15% and reduce attrition in affected teams from ${assoc.riskRate.toFixed(
          1
        )}% to ≤ ${targetRate.toFixed(1)}% within 2 quarters.`,
      };
    }

    if (assoc.factor === 'Job Satisfaction') {
      const targetRate = Math.max(10, Math.round(assoc.riskRate * 0.65));
      return {
        priority: priorityNum,
        title: 'Run Quarterly Pulse Action Cycles & Role-Design Fixes',
        targetScope: 'Departments with Low Engagement Signals',
        rationale: `Low Job Satisfaction (≤2) is associated with ${assoc.riskRate.toFixed(
          1
        )}% attrition (${assoc.riskLeavers}/${
          assoc.riskTotal
        }) vs ${assoc.baseRate.toFixed(
          1
        )}% among satisfied cohorts. Address systemic workflow friction, tooling bottlenecks, and autonomy gaps at the department level.`,
        successMetric: `Target: Lift survey satisfaction scores by +0.6 pts and cut attrition in low-satisfaction units to ≤ ${targetRate.toFixed(
          1
        )}% within 6 months.`,
      };
    }

    // Promotion Gap
    const targetRate = Math.max(10, Math.round(assoc.riskRate * 0.65));
    return {
      priority: priorityNum,
      title: 'Standardize Semi-Annual Career Progression & Market Band Reviews',
      targetScope: 'Teams with ≥ 3-Year Promotion Intervals',
      rationale: `Intervals of ≥ 3 years since last promotion correlate with ${assoc.riskRate.toFixed(
        1
      )}% attrition (${assoc.riskLeavers}/${
        assoc.riskTotal
      }) vs ${assoc.baseRate.toFixed(
        1
      )}% for recently promoted cohorts. Introduce transparent skill-band milestones and internal mobility tracks.`,
      successMetric: `Target: Cut the share of teams waiting ≥ 3 years for role review by 30% and bring cohort attrition below ${targetRate.toFixed(
        1
      )}% within 2 review cycles (6–9 months).`,
    };
  };

  if (topTwoAssocs[0]) {
    recommendations.push(mapAssociationToAction(topTwoAssocs[0], 2));
  }
  if (topTwoAssocs[1]) {
    recommendations.push(mapAssociationToAction(topTwoAssocs[1], 3));
  }

  // Fallback if fewer than 2 positive-gap associations exist in a small filtered subset
  while (recommendations.length < 3) {
    const nextNum = recommendations.length + 1;
    if (nextNum === 2) {
      recommendations.push({
        priority: 2,
        title: 'Benchmark Total Rewards Against Market Bands',
        targetScope: 'Critical Job Levels in Selection',
        rationale: `With ${voluntaryShare.toFixed(
          1
        )}% voluntary exits across ${totalHeadcount} employees, reviewing external pay competitiveness at the job-level band protects retention without singling out individuals.`,
        successMetric:
          'Target: Complete market comp-band audit within 45 days and keep voluntary exits ≤ 12.0% over the next 2 quarters.',
      });
    } else {
      recommendations.push({
        priority: 3,
        title: 'Institutionalize Structured Exit & 90-Day Onboarding Feedback Loops',
        targetScope: 'All Hiring & Department Leads',
        rationale: `Tracking recurring separation themes alongside an average leaver tenure of ${avgLeaverTenure.toFixed(
          1
        )} years helps HR calibrate role expectations and onboarding support.`,
        successMetric:
          'Target: Achieve 95% exit-interview capture and reduce early-cycle voluntary attrition by 20% over 6 months.',
      });
    }
  }

  return {
    headlineFinding,
    contextSummary,
    insightLead,
    associations,
    recommendations: recommendations.slice(0, 3),
  };
}


export interface PerformanceRatingBucket {
  rating: number;
  label: string;
  total: number;
  leavers: number;
  attritionRate: number;
  isHighPerformer: boolean;
}

export interface PerformanceFlightRiskSummary {
  buckets: PerformanceRatingBucket[];
  strongPerformerTotal: number;
  strongPerformerExits: number;
  strongPerformerRate: number;
  topExitReasons: Array<{ reason: string; count: number; sharePercent: number }>;
}

export function buildPerformanceFlightRisk(
  records: EmployeeRecord[]
): PerformanceFlightRiskSummary {
  const buckets: PerformanceRatingBucket[] = [1, 2, 3, 4, 5].map((rating) => {
    const group = records.filter((r) => r.Performance_Rating === rating);
    const leavers = group.filter((r) => r.Attrition === 'Yes').length;
    return {
      rating,
      label: `Rating ${rating}`,
      total: group.length,
      leavers,
      attritionRate: group.length > 0 ? (leavers / group.length) * 100 : 0,
      isHighPerformer: rating >= 4,
    };
  });

  const strongGroup = records.filter((r) => r.Performance_Rating >= 4);
  const strongExits = strongGroup.filter((r) => r.Attrition === 'Yes');

  const reasonMap = new Map<string, number>();
  for (const r of strongExits) {
    const reason = r.Exit_Reason || 'Unspecified';
    reasonMap.set(reason, (reasonMap.get(reason) ?? 0) + 1);
  }

  const topExitReasons = Array.from(reasonMap.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      sharePercent:
        strongExits.length > 0 ? (count / strongExits.length) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    buckets,
    strongPerformerTotal: strongGroup.length,
    strongPerformerExits: strongExits.length,
    strongPerformerRate:
      strongGroup.length > 0
        ? (strongExits.length / strongGroup.length) * 100
        : 0,
    topExitReasons,
  };
}

