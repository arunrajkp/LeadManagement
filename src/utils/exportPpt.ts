import PptxGenJS from 'pptxgenjs';
import { CustomDateRange, CurrencyCode, Lead, TimeRange } from '../types';
import { computeDashboardSummary } from './analytics';
import { formatCurrency } from './format';

interface ExportPptOptions {
  leads: Lead[];
  currency: CurrencyCode;
  monthlyTarget: number;
  companyName: string;
  range: TimeRange;
  customRange?: CustomDateRange;
}

const COLORS = {
  indigo: '4F46E5',
  indigoLight: 'EEF2FF',
  emerald: '10B981',
  emeraldLight: 'ECFDF5',
  amber: 'F59E0B',
  rose: 'F43F5E',
  slate900: '0F172A',
  slate700: '334155',
  slate500: '64748B',
  slate200: 'E2E8F0',
  slate100: 'F1F5F9',
  bg: 'F8FAFC',
  white: 'FFFFFF',
};

const RANGE_LABELS: Record<TimeRange, string> = {
  '1m': 'Last 1 Month',
  '6m': 'Last 6 Months',
  '12m': 'Last 12 Months',
  all: 'All Time',
  custom: 'Custom Date Range',
};

function addSlideHeader(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  title: string,
  subtitle: string,
  companyName: string,
  slideNum: number
) {
  slide.background = { color: COLORS.bg };
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 13.33,
    h: 0.08,
    fill: { color: COLORS.indigo },
    line: { type: 'none' },
  });
  slide.addText(title, {
    x: 0.55,
    y: 0.28,
    w: 9.5,
    h: 0.48,
    fontSize: 22,
    bold: true,
    color: COLORS.slate900,
    fontFace: 'Calibri',
  });
  slide.addText(subtitle, {
    x: 0.55,
    y: 0.72,
    w: 10.5,
    h: 0.3,
    fontSize: 11,
    color: COLORS.slate500,
    fontFace: 'Calibri',
  });
  slide.addText(`${companyName}  •  Slide ${slideNum}`, {
    x: 10.0,
    y: 7.05,
    w: 2.8,
    h: 0.28,
    align: 'right',
    fontSize: 9,
    color: COLORS.slate500,
    fontFace: 'Calibri',
  });
}

export async function exportDashboardToPPT({
  leads,
  currency,
  monthlyTarget,
  companyName,
  range,
  customRange,
}: ExportPptOptions): Promise<string> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5 in
  pptx.author = companyName;
  pptx.company = companyName;
  pptx.title = `${companyName} — Sales & Conversion Dashboard`;

  const rangeLabel =
    range === 'custom' && customRange?.start && customRange?.end
      ? `${customRange.start} to ${customRange.end}`
      : RANGE_LABELS[range];

  const summary = computeDashboardSummary(leads, range, customRange);
  const generatedDate = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const targetPct =
    monthlyTarget > 0 ? Math.min(100, Math.round((summary.thisMonthSales / monthlyTarget) * 100)) : 0;

  // ---------------------------------------------------------------------------
  // SLIDE 1: Cover Slide
  // ---------------------------------------------------------------------------
  const cover = pptx.addSlide();
  cover.background = { color: '0F172A' };
  cover.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 0.28,
    h: 7.5,
    fill: { color: COLORS.indigo },
    line: { type: 'none' },
  });
  cover.addShape(pptx.ShapeType.roundRect, {
    x: 9.2,
    y: 1.4,
    w: 3.6,
    h: 4.7,
    rectRadius: 0.2,
    fill: { color: '1E293B' },
    line: { color: '334155', width: 1 },
  });
  cover.addText('SNAPSHOT', {
    x: 9.55,
    y: 1.75,
    w: 2.9,
    h: 0.3,
    fontSize: 10,
    bold: true,
    color: '818CF8',
    charSpacing: 2,
  });
  cover.addText(
    [
      { text: `${formatCurrency(summary.closedSalesValue, currency, true)}\n`, options: { fontSize: 28, bold: true, color: '34D399' } },
      { text: 'Total Closed Sales\n\n', options: { fontSize: 11, color: 'CBD5E1' } },
      { text: `${summary.conversionRate.toFixed(1)}%\n`, options: { fontSize: 26, bold: true, color: 'FFFFFF' } },
      { text: 'Conversion Rate\n\n', options: { fontSize: 11, color: 'CBD5E1' } },
      { text: `${summary.totalLeads}\n`, options: { fontSize: 26, bold: true, color: '818CF8' } },
      { text: 'Total Leads Tracked', options: { fontSize: 11, color: 'CBD5E1' } },
    ],
    { x: 9.55, y: 2.25, w: 2.95, h: 3.6, fontFace: 'Calibri' }
  );

  cover.addText(companyName.toUpperCase(), {
    x: 0.9,
    y: 1.75,
    w: 7.8,
    h: 0.35,
    fontSize: 12,
    bold: true,
    color: '818CF8',
    charSpacing: 2.5,
  });
  cover.addText('Lead Management &\nSales Conversion Report', {
    x: 0.9,
    y: 2.25,
    w: 7.9,
    h: 1.8,
    fontSize: 40,
    bold: true,
    color: COLORS.white,
    fontFace: 'Calibri',
    lineSpacingMultiple: 1.1,
  });
  cover.addText(
    `Reporting Window: ${rangeLabel}   •   Generated: ${generatedDate}`,
    {
      x: 0.9,
      y: 4.35,
      w: 7.8,
      h: 0.4,
      fontSize: 14,
      color: '94A3B8',
      fontFace: 'Calibri',
    }
  );
  cover.addText('Executive Dashboard Overview  •  Monthly Closings  •  Location Insights  •  Funnel Analysis', {
    x: 0.9,
    y: 6.45,
    w: 8.5,
    h: 0.35,
    fontSize: 11,
    color: '64748B',
    fontFace: 'Calibri',
  });

  // ---------------------------------------------------------------------------
  // SLIDE 2: Executive KPI Summary
  // ---------------------------------------------------------------------------
  const kpiSlide = pptx.addSlide();
  addSlideHeader(
    pptx,
    kpiSlide,
    'Executive KPI Summary',
    `Key performance metrics for ${rangeLabel} (${leads.length} total records)`,
    companyName,
    2
  );

  const kpis = [
    {
      label: 'TOTAL CLOSED SALES',
      value: formatCurrency(summary.closedSalesValue, currency, true),
      sub: `${summary.closedWonCount} deals won  |  ${summary.salesDeltaPct >= 0 ? '+' : ''}${summary.salesDeltaPct.toFixed(0)}% vs prev mo`,
      accent: COLORS.emerald,
    },
    {
      label: 'CONVERSION RATE',
      value: `${summary.conversionRate.toFixed(1)}%`,
      sub: `Win Rate: ${summary.winRate.toFixed(0)}%  (${summary.closedWonCount}/${summary.totalLeads} leads)`,
      accent: COLORS.indigo,
    },
    {
      label: 'TOTAL LEADS',
      value: String(summary.totalLeads),
      sub: `${summary.newLeadsCount} New  •  ${summary.upsellLeadsCount} Upselling`,
      accent: '0EA5E9',
    },
    {
      label: 'ACTIVE PIPELINE VALUE',
      value: formatCurrency(summary.activePipelineValue, currency, true),
      sub: `${summary.activeLeads} open deals currently active`,
      accent: COLORS.amber,
    },
    {
      label: 'AVERAGE DEAL SIZE',
      value: formatCurrency(summary.avgDealSize, currency, true),
      sub: `Total pipeline: ${formatCurrency(summary.totalPipelineValue, currency, true)}`,
      accent: '8B5CF6',
    },
    {
      label: 'MONTHLY TARGET PROGRESS',
      value: `${targetPct}%`,
      sub: `${formatCurrency(summary.thisMonthSales, currency, true)} / ${formatCurrency(monthlyTarget, currency, true)}`,
      accent: targetPct >= 100 ? COLORS.emerald : COLORS.indigo,
    },
    {
      label: 'EMPLOYEE REACH',
      value: summary.totalEmployeesReached.toLocaleString(),
      sub: `Across ${summary.locationBreakdown.length} client locations`,
      accent: '0D9488',
    },
    {
      label: 'CLOSED LOST DEALS',
      value: String(summary.closedLostCount),
      sub: `Closed revenue share: New ${Math.round(summary.closedSalesValue > 0 ? (summary.newSalesValue / summary.closedSalesValue) * 100 : 0)}%`,
      accent: COLORS.rose,
    },
  ];

  kpis.forEach((k, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const x = 0.55 + col * 3.1;
    const y = 1.45 + row * 2.2;
    kpiSlide.addShape(pptx.ShapeType.roundRect, {
      x,
      y,
      w: 2.88,
      h: 1.85,
      rectRadius: 0.12,
      fill: { color: COLORS.white },
      line: { color: COLORS.slate200, width: 1 },
    });
    kpiSlide.addShape(pptx.ShapeType.rect, {
      x,
      y,
      w: 0.08,
      h: 1.85,
      fill: { color: k.accent },
      line: { type: 'none' },
    });
    kpiSlide.addText(k.label, {
      x: x + 0.24,
      y: y + 0.26,
      w: 2.45,
      h: 0.3,
      fontSize: 9,
      bold: true,
      color: COLORS.slate500,
    });
    kpiSlide.addText(k.value, {
      x: x + 0.24,
      y: y + 0.65,
      w: 2.45,
      h: 0.55,
      fontSize: 26,
      bold: true,
      color: COLORS.slate900,
    });
    kpiSlide.addText(k.sub, {
      x: x + 0.24,
      y: y + 1.32,
      w: 2.5,
      h: 0.35,
      fontSize: 9.5,
      color: COLORS.slate500,
    });
  });

  // Bottom insight strip
  const topLoc = summary.locationBreakdown[0];
  kpiSlide.addShape(pptx.ShapeType.roundRect, {
    x: 0.55,
    y: 5.95,
    w: 12.2,
    h: 0.85,
    rectRadius: 0.1,
    fill: { color: COLORS.indigoLight },
    line: { color: 'C7D2FE', width: 1 },
  });
  kpiSlide.addText(
    `Key Highlight:  New Client Sales = ${formatCurrency(summary.newSalesValue, currency, true)}  |  Upselling Sales = ${formatCurrency(summary.upsellSalesValue, currency, true)}` +
      (topLoc
        ? `  |  Top Location = ${topLoc.location} (${topLoc.count} leads, ${formatCurrency(topLoc.closedSalesValue, currency, true)} won)`
        : ''),
    {
      x: 0.8,
      y: 6.18,
      w: 11.7,
      h: 0.4,
      fontSize: 12,
      bold: true,
      color: '312E81',
    }
  );

  // ---------------------------------------------------------------------------
  // SLIDE 3: Month-wise Leads & Closing Chart
  // ---------------------------------------------------------------------------
  const monthlySlide = pptx.addSlide();
  addSlideHeader(
    pptx,
    monthlySlide,
    'Month-wise Leads & Closings',
    'Lead inflow vs Closed Won deals and monthly revenue momentum',
    companyName,
    3
  );

  const labels = summary.monthly.map((m) => m.label);
  monthlySlide.addChart(
    pptx.ChartType.bar,
    [
      { name: 'Total Leads', labels, values: summary.monthly.map((m) => m.totalLeads) },
      { name: 'Closed Won', labels, values: summary.monthly.map((m) => m.closedWon) },
    ],
    {
      x: 0.55,
      y: 1.3,
      w: 12.2,
      h: 3.15,
      barDir: 'col',
      barGrouping: 'clustered',
      chartColors: [COLORS.indigo, COLORS.emerald],
      showLegend: true,
      legendPos: 't',
      showTitle: false,
      valAxisMajorUnit: 1,
      catAxisLabelFontSize: 10,
      valAxisLabelFontSize: 9,
      dataLabelFontSize: 8,
      showValue: true,
    }
  );

  // Monthly Revenue Mini Chart below
  monthlySlide.addChart(
    pptx.ChartType.bar,
    [
      {
        name: 'New Sales',
        labels,
        values: summary.monthly.map((m) => Math.round(m.newSalesValue)),
      },
      {
        name: 'Upselling Sales',
        labels,
        values: summary.monthly.map((m) => Math.round(m.upsellSalesValue)),
      },
    ],
    {
      x: 0.55,
      y: 4.55,
      w: 12.2,
      h: 2.35,
      barDir: 'col',
      barGrouping: 'stacked',
      chartColors: ['6366F1', COLORS.emerald],
      showLegend: true,
      legendPos: 'b',
      showTitle: true,
      title: `Closed Sales Revenue (${currency}) — New vs Upselling`,
      titleFontSize: 11,
      titleColor: COLORS.slate700,
      catAxisLabelFontSize: 9,
      valAxisLabelFontSize: 8,
    }
  );

  // ---------------------------------------------------------------------------
  // SLIDE 4: Sales Mix & Conversion Funnel
  // ---------------------------------------------------------------------------
  const mixSlide = pptx.addSlide();
  addSlideHeader(
    pptx,
    mixSlide,
    'Sales Mix & Conversion Funnel',
    'Revenue split by lead type and stage-by-stage progression',
    companyName,
    4
  );

  mixSlide.addChart(
    pptx.ChartType.doughnut,
    [
      {
        name: 'Sales Mix',
        labels: ['New Client', 'Upselling'],
        values: [
          Math.max(0, summary.newSalesValue || summary.newLeadsCount),
          Math.max(0, summary.upsellSalesValue || summary.upsellLeadsCount),
        ],
      },
    ],
    {
      x: 0.55,
      y: 1.45,
      w: 5.2,
      h: 4.2,
      chartColors: [COLORS.indigo, COLORS.emerald],
      showLegend: true,
      legendPos: 'b',
      showPercent: true,
      showTitle: true,
      title: 'Closed Revenue: New vs Upselling',
      titleFontSize: 12,
      holeSize: 55,
    }
  );

  mixSlide.addText(
    `New Client: ${summary.newLeadsCount} leads  •  ${formatCurrency(summary.newSalesValue, currency, true)} won\nUpselling: ${summary.upsellLeadsCount} leads  •  ${formatCurrency(summary.upsellSalesValue, currency, true)} won`,
    {
      x: 0.55,
      y: 5.8,
      w: 5.2,
      h: 0.7,
      align: 'center',
      fontSize: 11,
      color: COLORS.slate700,
    }
  );

  // Funnel Table on right
  mixSlide.addText('Pipeline Conversion Funnel', {
    x: 6.2,
    y: 1.35,
    w: 6.5,
    h: 0.35,
    fontSize: 13,
    bold: true,
    color: COLORS.slate900,
  });

  const funnelRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Stage', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 } } },
      { text: 'Leads', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
      { text: 'Step Conv.', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
      { text: 'Cumulative Value', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
    ],
    ...summary.funnelData.map((f, i) => {
      const fill = i % 2 === 0 ? COLORS.white : COLORS.slate100;
      return [
        { text: f.stage, options: { bold: true, color: COLORS.slate900, fill: { color: fill } } },
        { text: String(f.count), options: { align: 'right' as const, color: COLORS.slate700, fill: { color: fill } } },
        { text: `${f.conversionFromPrev}%`, options: { align: 'right' as const, bold: true, color: COLORS.indigo, fill: { color: fill } } },
        { text: formatCurrency(f.value, currency), options: { align: 'right' as const, color: COLORS.slate700, fill: { color: fill } } },
      ];
    }),
  ];

  mixSlide.addTable(funnelRows, {
    x: 6.2,
    y: 1.8,
    w: 6.55,
    fontSize: 11,
    border: { pt: 0.5, color: COLORS.slate200 },
    rowH: 0.52,
    valign: 'middle',
  });

  // ---------------------------------------------------------------------------
  // SLIDE 5: Location-wise Leads & Sales
  // ---------------------------------------------------------------------------
  const locSlide = pptx.addSlide();
  addSlideHeader(
    pptx,
    locSlide,
    'Location-wise Leads & Sales',
    'Geographic distribution of leads, conversion rate, and closed revenue',
    companyName,
    5
  );

  const topLocations = summary.locationBreakdown.slice(0, 10);
  if (topLocations.length > 0) {
    locSlide.addChart(
      pptx.ChartType.bar,
      [
        {
          name: 'Total Leads',
          labels: topLocations.map((l) => l.location),
          values: topLocations.map((l) => l.count),
        },
        {
          name: 'Closed Won',
          labels: topLocations.map((l) => l.location),
          values: topLocations.map((l) => l.closedWon),
        },
      ],
      {
        x: 0.55,
        y: 1.35,
        w: 5.5,
        h: 5.2,
        barDir: 'bar',
        barGrouping: 'clustered',
        chartColors: [COLORS.indigo, COLORS.emerald],
        showLegend: true,
        legendPos: 't',
        showValue: true,
        catAxisLabelFontSize: 9,
        valAxisLabelFontSize: 9,
        dataLabelFontSize: 8,
      }
    );

    const locRows: PptxGenJS.TableRow[] = [
      [
        { text: 'Location', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 } } },
        { text: 'Leads', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
        { text: 'Won', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
        { text: 'Conv.%', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
        { text: 'Closed Sales', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
      ],
      ...topLocations.map((l, i) => {
        const fill = i % 2 === 0 ? COLORS.white : COLORS.slate100;
        return [
          { text: l.location, options: { bold: true, color: COLORS.slate900, fill: { color: fill } } },
          { text: String(l.count), options: { align: 'right' as const, fill: { color: fill } } },
          { text: String(l.closedWon), options: { align: 'right' as const, color: COLORS.emerald, bold: true, fill: { color: fill } } },
          { text: `${l.conversionRate}%`, options: { align: 'right' as const, fill: { color: fill } } },
          { text: formatCurrency(l.closedSalesValue, currency, true), options: { align: 'right' as const, bold: true, fill: { color: fill } } },
        ];
      }),
    ];

    locSlide.addTable(locRows, {
      x: 6.3,
      y: 1.4,
      w: 6.45,
      fontSize: 10,
      border: { pt: 0.5, color: COLORS.slate200 },
      rowH: 0.42,
      valign: 'middle',
    });
  } else {
    locSlide.addText('No location data available yet.', {
      x: 1,
      y: 3.2,
      w: 11,
      h: 0.5,
      align: 'center',
      color: COLORS.slate500,
    });
  }

  // ---------------------------------------------------------------------------
  // SLIDE 6: Top High-Value Clients
  // ---------------------------------------------------------------------------
  const topSlide = pptx.addSlide();
  addSlideHeader(
    pptx,
    topSlide,
    'Top High-Value Clients',
    'Largest active and won opportunities sorted by approximate cost',
    companyName,
    6
  );

  const topDeals = [...leads]
    .filter((l) => l.stage !== 'Closed Lost')
    .sort((a, b) => b.approximateCost - a.approximateCost)
    .slice(0, 10);

  const dealRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Client Name', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 } } },
      { text: 'Location', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 } } },
      { text: 'Type', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 } } },
      { text: 'Emp.', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
      { text: 'Approx. Cost', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
      { text: 'Stage', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 } } },
    ],
    ...topDeals.map((d, i) => {
      const fill = i % 2 === 0 ? COLORS.white : COLORS.slate100;
      return [
        { text: d.clientName, options: { bold: true, color: COLORS.slate900, fill: { color: fill } } },
        { text: d.location || '—', options: { color: COLORS.slate700, fill: { color: fill } } },
        { text: d.leadType, options: { color: d.leadType === 'Upselling' ? COLORS.emerald : COLORS.indigo, bold: true, fill: { color: fill } } },
        { text: String(d.employeeCount), options: { align: 'right' as const, fill: { color: fill } } },
        { text: formatCurrency(d.approximateCost, currency), options: { align: 'right' as const, bold: true, fill: { color: fill } } },
        { text: d.stage, options: { color: COLORS.slate700, fill: { color: fill } } },
      ];
    }),
  ];

  topSlide.addTable(dealRows, {
    x: 0.55,
    y: 1.4,
    w: 12.2,
    colW: [3.6, 1.8, 1.4, 0.9, 2.3, 2.2],
    fontSize: 10.5,
    border: { pt: 0.5, color: COLORS.slate200 },
    rowH: 0.45,
    valign: 'middle',
  });

  // ---------------------------------------------------------------------------
  // SLIDE 7: Full Month-wise Summary Table
  // ---------------------------------------------------------------------------
  const summarySlide = pptx.addSlide();
  addSlideHeader(
    pptx,
    summarySlide,
    'Month-wise Summary Sheet',
    `Complete breakdown of leads, closures, conversion %, pipeline, and sales (${rangeLabel})`,
    companyName,
    7
  );

  const monthRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Month', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 } } },
      { text: 'Leads', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
      { text: 'New/Upsell', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
      { text: 'Won', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
      { text: 'Lost', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
      { text: 'Conv.%', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
      { text: 'Pipeline Value', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
      { text: 'Closed Sales', options: { bold: true, color: COLORS.white, fill: { color: COLORS.slate900 }, align: 'right' } },
    ],
    ...summary.monthly.map((m, i) => {
      const fill = i % 2 === 0 ? COLORS.white : COLORS.slate100;
      return [
        { text: m.fullLabel, options: { bold: true, color: COLORS.slate900, fill: { color: fill } } },
        { text: String(m.totalLeads), options: { align: 'right' as const, fill: { color: fill } } },
        { text: `${m.newTypeLeads} / ${m.upsellLeads}`, options: { align: 'right' as const, fill: { color: fill } } },
        { text: String(m.closedWon), options: { align: 'right' as const, color: COLORS.emerald, bold: true, fill: { color: fill } } },
        { text: String(m.closedLost), options: { align: 'right' as const, color: COLORS.rose, fill: { color: fill } } },
        { text: `${m.conversionRate}%`, options: { align: 'right' as const, color: COLORS.indigo, bold: true, fill: { color: fill } } },
        { text: formatCurrency(m.pipelineValue, currency), options: { align: 'right' as const, fill: { color: fill } } },
        { text: formatCurrency(m.closedSalesValue, currency), options: { align: 'right' as const, bold: true, fill: { color: fill } } },
      ];
    }),
    [
      { text: 'TOTAL', options: { bold: true, color: COLORS.slate900, fill: { color: COLORS.indigoLight } } },
      { text: String(summary.totalLeads), options: { bold: true, align: 'right' as const, fill: { color: COLORS.indigoLight } } },
      { text: `${summary.newLeadsCount} / ${summary.upsellLeadsCount}`, options: { bold: true, align: 'right' as const, fill: { color: COLORS.indigoLight } } },
      { text: String(summary.closedWonCount), options: { bold: true, align: 'right' as const, color: COLORS.emerald, fill: { color: COLORS.indigoLight } } },
      { text: String(summary.closedLostCount), options: { bold: true, align: 'right' as const, color: COLORS.rose, fill: { color: COLORS.indigoLight } } },
      { text: `${summary.conversionRate.toFixed(1)}%`, options: { bold: true, align: 'right' as const, fill: { color: COLORS.indigoLight } } },
      { text: formatCurrency(summary.totalPipelineValue, currency), options: { bold: true, align: 'right' as const, fill: { color: COLORS.indigoLight } } },
      { text: formatCurrency(summary.closedSalesValue, currency), options: { bold: true, align: 'right' as const, color: COLORS.emerald, fill: { color: COLORS.indigoLight } } },
    ],
  ];

  summarySlide.addTable(monthRows, {
    x: 0.55,
    y: 1.32,
    w: 12.2,
    fontSize: 9.5,
    border: { pt: 0.5, color: COLORS.slate200 },
    rowH: 0.36,
    valign: 'middle',
  });

  const fileName = `LeadPulse-Sales-Report-${new Date().toISOString().slice(0, 10)}.pptx`;
  await pptx.writeFile({ fileName });
  return fileName;
}
