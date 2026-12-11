import { EmployeeRecord } from '../types/hr';

// Deterministic Mulberry32 PRNG so the built-in 150-record dataset is stable on every load
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted<T>(rng: () => number, items: Array<{ value: T; weight: number }>): T {
  const total = items.reduce((acc, item) => acc + item.weight, 0);
  let roll = rng() * total;
  for (const item of items) {
    roll -= item.weight;
    if (roll <= 0) return item.value;
  }
  return items[items.length - 1].value;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

// Fiscal Year: April 1, 2025 to March 31, 2026
const FY_MONTHS = [
  { year: 2025, month: 4, days: 30, weight: 7 },  // Apr 25 - post-cycle start
  { year: 2025, month: 5, days: 31, weight: 14 }, // May 25 - post-appraisal spike
  { year: 2025, month: 6, days: 30, weight: 12 }, // Jun 25 - appraisal fallout
  { year: 2025, month: 7, days: 31, weight: 11 }, // Jul 25
  { year: 2025, month: 8, days: 31, weight: 7 },  // Aug 25
  { year: 2025, month: 9, days: 30, weight: 8 },  // Sep 25 - mid-year review
  { year: 2025, month: 10, days: 31, weight: 6 }, // Oct 25
  { year: 2025, month: 11, days: 30, weight: 5 }, // Nov 25
  { year: 2025, month: 12, days: 31, weight: 6 }, // Dec 25
  { year: 2026, month: 1, days: 31, weight: 10 }, // Jan 26 - new year switches
  { year: 2026, month: 2, days: 28, weight: 9 },  // Feb 26
  { year: 2026, month: 3, days: 31, weight: 9 },  // Mar 26 - fiscal close
];

function generateSyntheticDataset(): EmployeeRecord[] {
  const rng = createRng(20250401);
  const records: EmployeeRecord[] = [];

  const departments = [
    { value: 'Engineering', weight: 32 },
    { value: 'Sales', weight: 22 },
    { value: 'Operations', weight: 16 },
    { value: 'Customer Success', weight: 12 },
    { value: 'Product', weight: 10 },
    { value: 'People & Finance', weight: 8 },
  ];

  const jobLevels = [
    { value: 'L1 Associate', weight: 24 },
    { value: 'L2 Specialist', weight: 30 },
    { value: 'L3 Senior', weight: 25 },
    { value: 'L4 Manager', weight: 14 },
    { value: 'L5 Director', weight: 7 },
  ];

  const locations = [
    { value: 'Bengaluru', weight: 34 },
    { value: 'Mumbai', weight: 22 },
    { value: 'Hyderabad', weight: 18 },
    { value: 'Pune', weight: 14 },
    { value: 'Delhi NCR', weight: 12 },
  ];

  const genders = [
    { value: 'Male', weight: 52 },
    { value: 'Female', weight: 45 },
    { value: 'Non-Binary', weight: 3 },
  ];

  const ctcBaseByLevel: Record<string, [number, number]> = {
    'L1 Associate': [6.5, 11.5],
    'L2 Specialist': [12.0, 20.5],
    'L3 Senior': [21.0, 34.0],
    'L4 Manager': [33.0, 50.0],
    'L5 Director': [52.0, 78.0],
  };

  for (let i = 1; i <= 150; i++) {
    const id = `EMP-${String(1000 + i)}`;
    const department = pickWeighted(rng, departments);
    const jobLevel = pickWeighted(rng, jobLevels);
    const location = pickWeighted(rng, locations);
    const gender = pickWeighted(rng, genders);

    // Work Mode varies realistically by department
    const workMode =
      department === 'Operations'
        ? pickWeighted(rng, [
            { value: 'Onsite', weight: 72 },
            { value: 'Hybrid', weight: 25 },
            { value: 'Remote', weight: 3 },
          ])
        : department === 'Sales'
        ? pickWeighted(rng, [
            { value: 'Onsite', weight: 48 },
            { value: 'Hybrid', weight: 44 },
            { value: 'Remote', weight: 8 },
          ])
        : pickWeighted(rng, [
            { value: 'Hybrid', weight: 58 },
            { value: 'Remote', weight: 24 },
            { value: 'Onsite', weight: 18 },
          ]);

    const levelAgeOffset: Record<string, number> = {
      'L1 Associate': 23,
      'L2 Specialist': 26,
      'L3 Senior': 30,
      'L4 Manager': 34,
      'L5 Director': 40,
    };
    const age = clamp(
      Math.round(levelAgeOffset[jobLevel] + rng() * 8 - 1),
      22,
      56
    );

    const maxTenure = Math.max(0.5, age - 21);
    const tenureYears = round1(
      clamp(
        0.4 + Math.pow(rng(), 1.35) * (jobLevel === 'L1 Associate' ? 4.5 : 11),
        0.3,
        maxTenure
      )
    );

    const [ctcMin, ctcMax] = ctcBaseByLevel[jobLevel];
    const deptMultiplier =
      department === 'Engineering' || department === 'Product'
        ? 1.12
        : department === 'Sales'
        ? 1.02
        : 0.94;
    const annualCtcLakh = round1(
      (ctcMin + rng() * (ctcMax - ctcMin)) * deptMultiplier
    );

    const commuteMinutes =
      workMode === 'Remote'
        ? 0
        : Math.round(
            (location === 'Mumbai' || location === 'Bengaluru' ? 28 : 18) +
              rng() * 52
          );

    const overtime: 'Yes' | 'No' =
      department === 'Sales' || department === 'Operations'
        ? rng() < 0.44
          ? 'Yes'
          : 'No'
        : department === 'Engineering'
        ? rng() < 0.34
          ? 'Yes'
          : 'No'
        : rng() < 0.22
        ? 'Yes'
        : 'No';

    const yearsSincePromotion = round1(
      clamp(
        Math.min(tenureYears, Math.pow(rng(), 1.15) * 5.2),
        0,
        tenureYears
      )
    );

    const trainingHours = Math.round(8 + rng() * 56);

    const managerRating = pickWeighted(rng, [
      { value: 1, weight: 6 },
      { value: 2, weight: 14 },
      { value: 3, weight: 34 },
      { value: 4, weight: 31 },
      { value: 5, weight: 15 },
    ]);

    const performanceRating = pickWeighted(rng, [
      { value: 1, weight: 4 },
      { value: 2, weight: 10 },
      { value: 3, weight: 40 },
      { value: 4, weight: 32 },
      { value: 5, weight: 14 },
    ]);

    // Satisfaction & WLB correlate realistically with overtime, manager rating, commute, and promo wait
    const rawWlb =
      4.1 -
      (overtime === 'Yes' ? 1.25 : 0) -
      (commuteMinutes > 50 ? 0.65 : 0) +
      (workMode === 'Remote' ? 0.45 : 0) +
      (rng() - 0.5) * 1.6;
    const workLifeBalance = clamp(Math.round(rawWlb), 1, 5);

    const rawSat =
      3.5 +
      (managerRating - 3) * 0.42 -
      (yearsSincePromotion > 3 ? 0.85 : 0) -
      (overtime === 'Yes' ? 0.45 : 0) +
      (rng() - 0.5) * 1.4;
    const jobSatisfaction = clamp(Math.round(rawSat), 1, 5);

    // Compute realistic attrition propensity to tell clear HR stories
    let exitScore = 0.04;
    if (overtime === 'Yes') exitScore += 0.16;
    if (jobSatisfaction <= 2) exitScore += 0.22;
    if (workLifeBalance <= 2) exitScore += 0.14;
    if (managerRating <= 2) exitScore += 0.18;
    if (yearsSincePromotion >= 3.0) exitScore += 0.15;
    if (workMode === 'Onsite' && commuteMinutes >= 50) exitScore += 0.14;
    if (department === 'Sales' || department === 'Customer Success') exitScore += 0.06;
    if (jobLevel === 'L1 Associate' || jobLevel === 'L2 Specialist') exitScore += 0.05;
    if (trainingHours < 18) exitScore += 0.06;
    if (performanceRating === 1) exitScore += 0.35; // Involuntary risk
    if (jobLevel === 'L5 Director') exitScore -= 0.08;
    if (jobSatisfaction >= 4 && managerRating >= 4 && overtime === 'No') exitScore -= 0.08;

    const didExit = rng() < clamp(exitScore, 0.02, 0.82);

    let exitDate = '';
    let exitType = '';
    let exitReason = '';

    if (didExit) {
      const m = pickWeighted(
        rng,
        FY_MONTHS.map((item) => ({ value: item, weight: item.weight }))
      );
      const day = 1 + Math.floor(rng() * m.days);
      exitDate = `${m.year}-${String(m.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      const isInvoluntary =
        performanceRating <= 2
          ? rng() < 0.72
          : department === 'Operations' && rng() < 0.18
          ? true
          : rng() < 0.09;

      exitType = isInvoluntary ? 'Involuntary' : 'Voluntary';

      if (isInvoluntary) {
        exitReason =
          performanceRating <= 2 ? 'Performance Separation' : 'Role Redundancy';
      } else {
        // Reason reflects primary driver for this employee
        const candidates: Array<{ value: string; weight: number }> = [
          {
            value: 'Better Compensation',
            weight: performanceRating >= 4 || department === 'Engineering' ? 36 : 22,
          },
          {
            value: 'Lack of Career Growth',
            weight: yearsSincePromotion >= 2.5 ? 38 : 16,
          },
          {
            value: 'Burnout & Overtime',
            weight: overtime === 'Yes' || workLifeBalance <= 2 ? 34 : 8,
          },
          {
            value: 'Manager Friction',
            weight: managerRating <= 2 ? 40 : 10,
          },
          {
            value: 'Commute Burden',
            weight: workMode === 'Onsite' && commuteMinutes >= 45 ? 30 : 4,
          },
          {
            value: 'Relocation',
            weight: 8,
          },
        ];
        exitReason = pickWeighted(rng, candidates);
      }
    }

    records.push({
      Employee_ID: id,
      Department: department,
      Job_Level: jobLevel,
      Location: location,
      Gender: gender,
      Age: age,
      Tenure_Years: tenureYears,
      Annual_CTC_Lakh: annualCtcLakh,
      Work_Mode: workMode,
      Commute_Minutes: commuteMinutes,
      Overtime: overtime,
      Job_Satisfaction: jobSatisfaction,
      Work_Life_Balance: workLifeBalance,
      Manager_Rating: managerRating,
      Performance_Rating: performanceRating,
      Years_Since_Promotion: yearsSincePromotion,
      Training_Hours: trainingHours,
      Attrition: didExit ? 'Yes' : 'No',
      Exit_Date: exitDate,
      Exit_Type: exitType,
      Exit_Reason: exitReason,
    });
  }

  return records;
}

export const SYNTHETIC_HR_DATASET: EmployeeRecord[] = generateSyntheticDataset();
