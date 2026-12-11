import { jsPDF } from 'jspdf';
import { EmployeeRecord, FilterState } from '../types/hr';
import {
  buildStructuredExecutiveStory,
  calculateAttritionRate,
  FY_END,
  FY_START,
} from './analytics';

export function formatActiveFilterSummary(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.department !== 'All') parts.push(`Dept: ${filters.department}`);
  if (filters.jobLevel !== 'All') parts.push(`Level: ${filters.jobLevel}`);
  if (filters.location !== 'All') parts.push(`Location: ${filters.location}`);
  if (filters.workMode !== 'All') parts.push(`Mode: ${filters.workMode}`);
  if (filters.gender !== 'All') parts.push(`Gender: ${filters.gender}`);
  if (filters.overtime !== 'All') parts.push(`Overtime: ${filters.overtime}`);
  if (filters.attrition !== 'All') parts.push(`Attrition: ${filters.attrition}`);
  if (filters.exitType !== 'All') parts.push(`Exit Type: ${filters.exitType}`);
  if (filters.dateFrom !== FY_START || filters.dateTo !== FY_END) {
    parts.push(`Exit Window: ${filters.dateFrom} to ${filters.dateTo}`);
  }
  if (filters.searchQuery.trim() !== '') {
    parts.push(`Search: "${filters.searchQuery.trim()}"`);
  }
  return parts.length > 0
    ? parts.join('  |  ')
    : 'All Employees (No cohort filters applied)';
}

export function exportExecutiveStoryPdf(
  records: EmployeeRecord[],
  filters: FilterState,
  sourceName: string
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth(); // 595.28 pt
  const margin = 36;
  const contentW = pageW - margin * 2;
  let y = 38;

  const totalHeadcount = records.length;
  const leavers = records.filter((r) => r.Attrition === 'Yes');
  const totalExits = leavers.length;
  const overallRate = calculateAttritionRate(records);
  const voluntaryCount = leavers.filter(
    (r) => r.Exit_Type === 'Voluntary'
  ).length;
  const voluntaryShare =
    totalExits > 0 ? (voluntaryCount / totalExits) * 100 : 0;
  const avgTenure =
    totalExits > 0
      ? leavers.reduce((s, r) => s + r.Tenure_Years, 0) / totalExits
      : 0;

  const story = buildStructuredExecutiveStory(records);
  const filterSummary = formatActiveFilterSummary(filters);

  // Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(margin, y, contentW, 48, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('AttritionLens: HR Attrition Story Desk', margin + 14, y + 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225); // slate-300
  doc.text(
    `FY 2025-26 Executive Brief (Apr 1, 2025 - Mar 31, 2026)  |  Dataset: ${sourceName}`,
    margin + 14,
    y + 35
  );

  y += 58;

  // Active Filter Summary Bar
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  const filterLines = doc.splitTextToSize(
    `Active Filters: ${filterSummary}`,
    contentW - 16
  );
  const filterBoxH = 14 + filterLines.length * 10;
  doc.rect(margin, y, contentW, filterBoxH, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(filterLines, margin + 8, y + 13);

  y += filterBoxH + 10;

  // 5 KPI Strip
  const kpis = [
    { label: 'Total Headcount', value: String(totalHeadcount) },
    { label: 'Total Exits', value: String(totalExits) },
    { label: 'Attrition Rate', value: `${overallRate.toFixed(1)}%` },
    {
      label: 'Voluntary Share',
      value: totalExits > 0 ? `${voluntaryShare.toFixed(1)}%` : '0.0%',
    },
    {
      label: 'Avg Leaver Tenure',
      value: totalExits > 0 ? `${avgTenure.toFixed(1)} yrs` : 'N/A',
    },
  ];
  const gap = 6;
  const cardW = (contentW - gap * 4) / 5;
  const cardH = 42;

  kpis.forEach((kpi, idx) => {
    const cx = margin + idx * (cardW + gap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.rect(cx, y, cardW, cardH, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, cx + 7, y + 13);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(idx === 2 || idx === 3 ? 67 : 15, idx === 2 || idx === 3 ? 56 : 23, idx === 2 || idx === 3 ? 202 : 42);
    doc.text(kpi.value, cx + 7, y + 31);
  });

  y += cardH + 12;

  // 01. Headline Finding
  doc.setFillColor(238, 242, 255); // indigo-50
  doc.setDrawColor(199, 210, 254);
  const headlineLines = doc.splitTextToSize(
    story.headlineFinding,
    contentW - 18
  );
  const headlineBoxH = 22 + headlineLines.length * 12;
  doc.rect(margin, y, contentW, headlineBoxH, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(67, 56, 202);
  doc.text('01. HEADLINE FINDING', margin + 9, y + 13);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(headlineLines, margin + 9, y + 27);

  y += headlineBoxH + 12;

  // 02. Context
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('02. CONTEXT', margin, y);
  y += 12;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(51, 65, 85);
  const contextLines = doc.splitTextToSize(story.contextSummary, contentW);
  doc.text(contextLines, margin, y);
  y += contextLines.length * 11.5 + 10;

  // 03. Insight (Statistical Associations)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('03. INSIGHT (STATISTICAL ASSOCIATIONS)', margin, y);
  y += 12;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(51, 65, 85);
  const insightLines = doc.splitTextToSize(story.insightLead, contentW);
  doc.text(insightLines, margin, y);
  y += insightLines.length * 11.5 + 8;

  // Compact Statistical Associations Table
  if (story.associations.length > 0) {
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y, contentW, 16, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Factor', margin + 6, y + 11);
    doc.text('Elevated Segment', margin + 120, y + 11);
    doc.text('Comparison Segment', margin + 305, y + 11);
    doc.text('Gap', margin + contentW - 6, y + 11, { align: 'right' });
    y += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    story.associations.forEach((a) => {
      doc.setDrawColor(241, 245, 249);
      doc.line(margin, y + 15, margin + contentW, y + 15);
      doc.setTextColor(15, 23, 42);
      doc.text(a.factor, margin + 6, y + 11);
      doc.setTextColor(51, 65, 85);
      doc.text(
        `${a.riskLabel}: ${a.riskRate.toFixed(1)}% (${a.riskLeavers}/${a.riskTotal})`,
        margin + 120,
        y + 11
      );
      doc.text(
        `${a.baseLabel}: ${a.baseRate.toFixed(1)}% (${a.baseLeavers}/${a.baseTotal})`,
        margin + 305,
        y + 11
      );
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(67, 56, 202);
      doc.text(
        `${a.gapPoints >= 0 ? '+' : ''}${a.gapPoints.toFixed(1)} pp`,
        margin + contentW - 6,
        y + 11,
        { align: 'right' }
      );
      doc.setFont('helvetica', 'normal');
      y += 16;
    });
    y += 10;
  }

  // 04. Recommended Action (Top 3 Priorities)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    '04. RECOMMENDED ACTION (TOP 3 PRIORITIES — TEAM & PROCESS LEVEL)',
    margin,
    y
  );
  y += 10;

  story.recommendations.slice(0, 3).forEach((rec) => {
    const rationaleLines = doc.splitTextToSize(rec.rationale, contentW - 18);
    const metricLines = doc.splitTextToSize(rec.successMetric, contentW - 18);
    const boxH =
      26 + rationaleLines.length * 10 + metricLines.length * 10 + 6;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, contentW, boxH, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(67, 56, 202);
    doc.text(`Priority ${rec.priority}:`, margin + 9, y + 13);

    doc.setTextColor(15, 23, 42);
    doc.text(`${rec.title}  [${rec.targetScope}]`, margin + 62, y + 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text(rationaleLines, margin + 9, y + 25);

    const metricY = y + 27 + rationaleLines.length * 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(15, 23, 42);
    doc.text(metricLines, margin + 9, metricY);

    y += boxH + 7;
  });

  // Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Generated offline by AttritionLens Story Desk on ${new Date().toLocaleDateString()} · Statistical associations do not prove causation.`,
    margin,
    816
  );

  doc.save('attritionlens_executive_story_fy25_26.pdf');
}
