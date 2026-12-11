export const REQUIRED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
] as const;

export type ColumnName = (typeof REQUIRED_COLUMNS)[number];

export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number;
  Tenure_Years: number;
  Annual_CTC_Lakh: number;
  Work_Mode: string;
  Commute_Minutes: number;
  Overtime: 'Yes' | 'No';
  Job_Satisfaction: number;
  Work_Life_Balance: number;
  Manager_Rating: number;
  Performance_Rating: number;
  Years_Since_Promotion: number;
  Training_Hours: number;
  Attrition: 'Yes' | 'No';
  Exit_Date: string;
  Exit_Type: string;
  Exit_Reason: string;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
  workMode: string;
  gender: string;
  overtime: string;
  attrition: string;
  exitType: string;
  dateFrom: string;
  dateTo: string;
  searchQuery: string;
}

export interface GroupMetric {
  label: string;
  total: number;
  leavers: number;
  voluntary: number;
  involuntary: number;
  attritionRate: number;
  avgSatisfaction: number;
  avgCtc: number;
}

export interface MonthlyExitPoint {
  monthKey: string; // e.g. '2025-04'
  shortLabel: string; // e.g. 'Apr 25'
  fullLabel: string; // e.g. 'April 2025'
  totalExits: number;
  voluntary: number;
  involuntary: number;
  monthlyRateOfCohort: number;
  cumulativeExits: number;
  topReason: string;
}

export interface DriverComparison {
  factor: string;
  segmentA: { label: string; total: number; leavers: number; rate: number };
  segmentB: { label: string; total: number; leavers: number; rate: number };
  gapPoints: number;
}

export interface ExitReasonMetric {
  reason: string;
  count: number;
  sharePercent: number;
  voluntary: number;
  involuntary: number;
  avgTenure: number;
  avgYearsSincePromo: number;
}

export type DimensionKey =
  | 'Department'
  | 'Job_Level'
  | 'Location'
  | 'Work_Mode'
  | 'Gender'
  | 'Tenure_Band'
  | 'Promotion_Wait'
  | 'CTC_Band';

export interface DatasetMeta {
  sourceName: string;
  isCustom: boolean;
  loadedAt: string;
  totalRows: number;
  warnings: string[];
}
