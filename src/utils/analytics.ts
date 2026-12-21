import { CustomDateRange, FollowUpSettings, LEAD_STAGES, Lead, LeadStage, STAGE_META, TimeRange } from '../types';
import { formatMonthLabel, formatMonthYear } from './format';

export interface MonthlyMetric {
  monthKey: string;
  label: string;
  fullLabel: string;
  totalLeads: number;
  newTypeLeads: number;
  upsellLeads: number;
  closedWon: number;
  closedLost: number;
  activeLeads: number;
  pipelineValue: number;
  closedSalesValue: number;
  newSalesValue: number;
  upsellSalesValue: number;
  conversionRate: number;
}

export interface LocationMetric {
  location: string;
  count: number;
  newCount: number;
  upsellCount: number;
  closedWon: number;
  closedLost: number;
  activeLeads: number;
  pipelineValue: number;
  closedSalesValue: number;
  conversionRate: number;
  share: number;
}

export interface DashboardSummary {
  totalLeads: number;
  activeLeads: number;
  closedWonCount: number;
  closedLostCount: number;
  totalPipelineValue: number;
  activePipelineValue: number;
  closedSalesValue: number;
  avgDealSize: number;
  conversionRate: number;
  winRate: number;
  newLeadsCount: number;
  upsellLeadsCount: number;
  newSalesValue: number;
  upsellSalesValue: number;
  totalEmployeesReached: number;
  thisMonthSales: number;
  lastMonthSales: number;
  salesDeltaPct: number;
  thisMonthLeads: number;
  lastMonthLeads: number;
  leadsDeltaPct: number;
  monthly: MonthlyMetric[];
  locationBreakdown: LocationMetric[];
  stageBreakdown: {
    stage: LeadStage;
    count: number;
    value: number;
    color: string;
    share: number;
  }[];
  funnelData: {
    stage: string;
    count: number;
    value: number;
    color: string;
    conversionFromPrev: number;
  }[];
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function generateMonthKeys(
  leads: Lead[],
  range: TimeRange,
  customRange?: CustomDateRange
): string[] {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  if (range === '1m' || range === '6m' || range === '12m') {
    const count = range === '1m' ? 1 : range === '6m' ? 6 : 12;
    const keys: string[] = [];
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - 1 - i, 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      keys.push(`${y}-${m}`);
    }
    return keys;
  }

  if (range === 'custom' && customRange?.start && customRange?.end) {
    const startStr = customRange.start <= customRange.end ? customRange.start : customRange.end;
    const endStr = customRange.start <= customRange.end ? customRange.end : customRange.start;
    const [startY, startM] = startStr.slice(0, 7).split('-').map(Number);
    const [endY, endM] = endStr.slice(0, 7).split('-').map(Number);
    const keys: string[] = [];
    let y = startY;
    let m = startM;
    while (y < endY || (y === endY && m <= endM)) {
      keys.push(`${y}-${String(m).padStart(2, '0')}`);
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
      if (keys.length > 36) break;
    }
    return keys.length > 0 ? keys : generateMonthKeys([], '1m');
  }

  const allKeys = new Set<string>();
  for (const lead of leads) {
    if (lead.createdAt) allKeys.add(getMonthKey(lead.createdAt));
    if (lead.closedAt) allKeys.add(getMonthKey(lead.closedAt));
  }
  if (allKeys.size === 0) {
    return generateMonthKeys([], '6m');
  }
  const sorted = Array.from(allKeys).sort();
  const [startY, startM] = sorted[0].split('-').map(Number);
  const [endY, endM] = sorted[sorted.length - 1].split('-').map(Number);
  const keys: string[] = [];
  let y = startY;
  let m = startM;
  while (y < endY || (y === endY && m <= endM)) {
    keys.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    if (keys.length > 36) break;
  }
  return keys;
}

export function filterLeadsByTimeRange(
  leads: Lead[],
  range: TimeRange,
  customRange?: CustomDateRange
): Lead[] {
  if (range === 'all') return leads;
  if (range === 'custom' && customRange?.start && customRange?.end) {
    const start = customRange.start <= customRange.end ? customRange.start : customRange.end;
    const end = customRange.start <= customRange.end ? customRange.end : customRange.start;
    return leads.filter((l) => l.createdAt >= start && l.createdAt <= end);
  }
  const monthSet = new Set(generateMonthKeys(leads, range, customRange));
  return leads.filter((l) => monthSet.has(getMonthKey(l.createdAt)));
}

export function filterLeadsByClosedDateRange(
  leads: Lead[],
  range: TimeRange,
  customRange?: CustomDateRange
): Lead[] {
  if (range === 'all') return leads;
  if (range === 'custom' && customRange?.start && customRange?.end) {
    const start = customRange.start <= customRange.end ? customRange.start : customRange.end;
    const end = customRange.start <= customRange.end ? customRange.end : customRange.start;
    return leads.filter((l) => {
      const dt = l.closedAt || l.createdAt;
      return dt >= start && dt <= end;
    });
  }
  const monthSet = new Set(generateMonthKeys(leads, range, customRange));
  return leads.filter((l) => monthSet.has(getMonthKey(l.closedAt || l.createdAt)));
}

export function computeDashboardSummary(
  leads: Lead[],
  range: TimeRange = '12m',
  customRange?: CustomDateRange
): DashboardSummary {
  const monthKeys = generateMonthKeys(leads, range, customRange);
  // Total Leads are based on Lead Date (createdAt)
  const filteredLeads = filterLeadsByTimeRange(leads, range, customRange);
  // Closed Sales (Won/Lost) are based on Close Date (closedAt)
  const closedInPeriod = filterLeadsByClosedDateRange(leads, range, customRange);

  const wonLeads = closedInPeriod.filter((l) => l.stage === 'Closed Won');
  const lostLeads = closedInPeriod.filter((l) => l.stage === 'Closed Lost');
  const activeLeadsArr = filteredLeads.filter(
    (l) => l.stage !== 'Closed Won' && l.stage !== 'Closed Lost'
  );

  const totalLeads = filteredLeads.length;
  const closedWonCount = wonLeads.length;
  const closedLostCount = lostLeads.length;
  const activeLeads = activeLeadsArr.length;

  const totalPipelineValue = filteredLeads.reduce((s, l) => s + l.approximateCost, 0);
  const activePipelineValue = activeLeadsArr.reduce((s, l) => s + l.approximateCost, 0);
  const closedSalesValue = wonLeads.reduce((s, l) => s + l.approximateCost, 0);
  const avgDealSize = closedWonCount > 0 ? closedSalesValue / closedWonCount : 0;
  const conversionRate = totalLeads > 0 ? (closedWonCount / totalLeads) * 100 : 0;
  const decided = closedWonCount + closedLostCount;
  const winRate = decided > 0 ? (closedWonCount / decided) * 100 : 0;

  const newLeadsArr = filteredLeads.filter((l) => l.leadType === 'New');
  const upsellLeadsArr = filteredLeads.filter((l) => l.leadType === 'Upselling');

  const newSalesValue = wonLeads
    .filter((l) => l.leadType === 'New')
    .reduce((s, l) => s + l.approximateCost, 0);
  const upsellSalesValue = wonLeads
    .filter((l) => l.leadType === 'Upselling')
    .reduce((s, l) => s + l.approximateCost, 0);

  const totalEmployeesReached = filteredLeads.reduce((s, l) => s + (l.employeeCount || 0), 0);

  // Month-wise buckets
  const monthly: MonthlyMetric[] = monthKeys.map((monthKey) => {
    const createdInMonth = leads.filter((l) => getMonthKey(l.createdAt) === monthKey);
    const closedWonInMonth = leads.filter(
      (l) =>
        l.stage === 'Closed Won' &&
        getMonthKey(l.closedAt || l.createdAt) === monthKey
    );
    const closedLostInMonth = leads.filter(
      (l) =>
        l.stage === 'Closed Lost' &&
        getMonthKey(l.closedAt || l.createdAt) === monthKey
    );

    const newTypeLeads = createdInMonth.filter((l) => l.leadType === 'New').length;
    const upsellLeads = createdInMonth.filter((l) => l.leadType === 'Upselling').length;
    const pipelineValue = createdInMonth.reduce((s, l) => s + l.approximateCost, 0);
    const closedSales = closedWonInMonth.reduce((s, l) => s + l.approximateCost, 0);
    const newSales = closedWonInMonth
      .filter((l) => l.leadType === 'New')
      .reduce((s, l) => s + l.approximateCost, 0);
    const upsellSales = closedWonInMonth
      .filter((l) => l.leadType === 'Upselling')
      .reduce((s, l) => s + l.approximateCost, 0);
    const convRate =
      createdInMonth.length > 0
        ? Math.min(100, (closedWonInMonth.length / createdInMonth.length) * 100)
        : closedWonInMonth.length > 0
          ? 100
          : 0;

    return {
      monthKey,
      label: formatMonthLabel(monthKey),
      fullLabel: formatMonthYear(monthKey),
      totalLeads: createdInMonth.length,
      newTypeLeads,
      upsellLeads,
      closedWon: closedWonInMonth.length,
      closedLost: closedLostInMonth.length,
      activeLeads: createdInMonth.filter(
        (l) => l.stage !== 'Closed Won' && l.stage !== 'Closed Lost'
      ).length,
      pipelineValue,
      closedSalesValue: closedSales,
      newSalesValue: newSales,
      upsellSalesValue: upsellSales,
      conversionRate: Number(convRate.toFixed(1)),
    };
  });

  // Location-wise buckets
  const locationMap = new Map<string, Lead[]>();
  for (const lead of filteredLeads) {
    const loc = (lead.location || '').trim() || 'Unspecified';
    const existing = locationMap.get(loc) || [];
    existing.push(lead);
    locationMap.set(loc, existing);
  }

  const locationBreakdown: LocationMetric[] = Array.from(locationMap.entries())
    .map(([location, items]) => {
      const locWon = items.filter((l) => l.stage === 'Closed Won');
      const locLost = items.filter((l) => l.stage === 'Closed Lost');
      const locActive = items.filter(
        (l) => l.stage !== 'Closed Won' && l.stage !== 'Closed Lost'
      );
      const count = items.length;
      const closedWon = locWon.length;
      const closedSalesValue = locWon.reduce((s, l) => s + l.approximateCost, 0);
      const pipelineValue = items.reduce((s, l) => s + l.approximateCost, 0);
      return {
        location,
        count,
        newCount: items.filter((l) => l.leadType === 'New').length,
        upsellCount: items.filter((l) => l.leadType === 'Upselling').length,
        closedWon,
        closedLost: locLost.length,
        activeLeads: locActive.length,
        pipelineValue,
        closedSalesValue,
        conversionRate: count > 0 ? Number(((closedWon / count) * 100).toFixed(1)) : 0,
        share: totalLeads > 0 ? Number(((count / totalLeads) * 100).toFixed(1)) : 0,
      };
    })
    .sort((a, b) => b.count - a.count || b.closedSalesValue - a.closedSalesValue);

  const lastMonth = monthly[monthly.length - 1];
  const prevMonth = monthly[monthly.length - 2];

  const thisMonthSales = lastMonth?.closedSalesValue || 0;
  const lastMonthSales = prevMonth?.closedSalesValue || 0;
  const salesDeltaPct =
    lastMonthSales > 0
      ? ((thisMonthSales - lastMonthSales) / lastMonthSales) * 100
      : thisMonthSales > 0
        ? 100
        : 0;

  const thisMonthLeads = lastMonth?.totalLeads || 0;
  const lastMonthLeads = prevMonth?.totalLeads || 0;
  const leadsDeltaPct =
    lastMonthLeads > 0
      ? ((thisMonthLeads - lastMonthLeads) / lastMonthLeads) * 100
      : thisMonthLeads > 0
        ? 100
        : 0;

  const stageBreakdown = LEAD_STAGES.map((stage) => {
    const items = filteredLeads.filter((l) => l.stage === stage);
    const value = items.reduce((s, l) => s + l.approximateCost, 0);
    return {
      stage,
      count: items.length,
      value,
      color: STAGE_META[stage].color,
      share: totalLeads > 0 ? (items.length / totalLeads) * 100 : 0,
    };
  });

  const rankMap: Record<LeadStage, number> = {
    New: 1,
    Contacted: 2,
    Qualified: 3,
    Proposal: 4,
    Negotiation: 5,
    'Closed Won': 6,
    'Closed Lost': 0,
  };
  const funnelStages: LeadStage[] = [
    'New',
    'Contacted',
    'Qualified',
    'Proposal',
    'Negotiation',
    'Closed Won',
  ];
  const funnelData = funnelStages.map((stage, idx) => {
    const stageRank = rankMap[stage];
    const items = filteredLeads.filter((l) =>
      stage === 'New' ? true : rankMap[l.stage] >= stageRank
    );
    const prevCount =
      idx === 0
        ? items.length
        : filteredLeads.filter((l) =>
            idx - 1 === 0 ? true : rankMap[l.stage] >= rankMap[funnelStages[idx - 1]]
          ).length;
    return {
      stage: stage === 'Closed Won' ? 'Won' : stage,
      count: items.length,
      value: items.reduce((s, l) => s + l.approximateCost, 0),
      color: STAGE_META[stage].color,
      conversionFromPrev:
        idx === 0 ? 100 : prevCount > 0 ? Math.round((items.length / prevCount) * 100) : 0,
    };
  });

  return {
    totalLeads,
    activeLeads,
    closedWonCount,
    closedLostCount,
    totalPipelineValue,
    activePipelineValue,
    closedSalesValue,
    avgDealSize,
    conversionRate,
    winRate,
    newLeadsCount: newLeadsArr.length,
    upsellLeadsCount: upsellLeadsArr.length,
    newSalesValue,
    upsellSalesValue,
    totalEmployeesReached,
    thisMonthSales,
    lastMonthSales,
    salesDeltaPct,
    thisMonthLeads,
    lastMonthLeads,
    leadsDeltaPct,
    monthly,
    locationBreakdown,
    stageBreakdown,
    funnelData,
  };
}

export interface DueFollowUp {
  lead: Lead;
  daysSinceReference: number;
  referenceDate: string; // createdAt or lastReminderSentAt
  isRepeat: boolean;
}

export function daysBetween(fromDateStr: string, toDate: Date = new Date()): number {
  const [y, m, d] = fromDateStr.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return 0;
  const from = new Date(y, m - 1, d);
  const to = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
  return Math.floor((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
}

export function computeDueFollowUps(
  leads: Lead[],
  followUp?: FollowUpSettings
): DueFollowUp[] {
  if (followUp && !followUp.enabled) return [];
  const threshold = Math.max(1, followUp?.reminderDays ?? 10);
  const today = new Date();

  return leads
    .filter((l) => l.stage !== 'Closed Won' && l.stage !== 'Closed Lost')
    .map((lead) => {
      const refDate = lead.lastReminderSentAt || lead.createdAt;
      const days = daysBetween(refDate, today);
      return {
        lead,
        daysSinceReference: days,
        referenceDate: refDate,
        isRepeat: Boolean(lead.lastReminderSentAt),
      };
    })
    .filter((item) => item.daysSinceReference >= threshold)
    .sort((a, b) => b.daysSinceReference - a.daysSinceReference);
}

export function renderFollowUpMessage(
  template: string,
  lead: Lead,
  days: number
): string {
  return template
    .replace(/\{\{clientName\}\}/g, lead.clientName)
    .replace(/\{\{contactPerson\}\}/g, lead.contactPerson || 'Team')
    .replace(/\{\{stage\}\}/g, lead.stage)
    .replace(/\{\{days\}\}/g, String(days))
    .replace(/\{\{location\}\}/g, lead.location || '');
}
