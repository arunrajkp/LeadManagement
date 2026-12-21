import React, { useMemo, useState } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  BarChart3,
  BellRing,
  Briefcase,
  CheckCircle2,
  Download,
  IndianRupee,
  Kanban,
  Mail,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  CURRENCY_CONFIG,
  CurrencyCode,
  CustomDateRange,
  FollowUpSettings,
  Lead,
  LeadStage,
  LeadType,
  NavPage,
  TimeRange,
} from '../types';
import {
  computeDashboardSummary,
  computeDueFollowUps,
  filterLeadsByClosedDateRange,
  filterLeadsByTimeRange,
  renderFollowUpMessage,
} from '../utils/analytics';
import {
  formatCurrency,
  formatDateShort,
  getInitials,
  sanitizePhoneForTel,
  sanitizePhoneForWhatsApp,
} from '../utils/format';
import { LeadTypeBadge, StageBadge } from './Badge';
import { LocationMap } from './LocationMap';

interface DashboardViewProps {
  leads: Lead[];
  currency: CurrencyCode;
  monthlyTarget: number;
  followUp?: FollowUpSettings;
  isDark: boolean;
  onQuickAddLead: (type?: LeadType) => void;
  onEditLead: (lead: Lead) => void;
  onQuickStageChange: (id: string, stage: LeadStage) => void;
  onMarkReminderSent: (id: string) => void;
  onExportCSV: () => void;
  onNavigate: (page: NavPage) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  leads,
  currency,
  monthlyTarget,
  followUp,
  isDark,
  onQuickAddLead,
  onEditLead,
  onQuickStageChange,
  onMarkReminderSent,
  onExportCSV,
  onNavigate,
}) => {
  const [range, setRange] = useState<TimeRange>('12m');
  const [customRange, setCustomRange] = useState<CustomDateRange>(() => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 30);
    return {
      start: start.toISOString().slice(0, 10),
      end: end.toISOString().slice(0, 10),
    };
  });
  const [typeFilter, setTypeFilter] = useState<'All' | LeadType>('All');
  const [chartMode, setChartMode] = useState<'volume' | 'revenue'>('volume');
  const [locationView, setLocationView] = useState<'map' | 'chart'>('map');
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [drilldown, setDrilldown] = useState<{
    title: string;
    subtitle: string;
    items: Lead[];
  } | null>(null);

  const scopedLeads = useMemo(() => {
    if (typeFilter === 'All') return leads;
    return leads.filter((l) => l.leadType === typeFilter);
  }, [leads, typeFilter]);

  const summary = useMemo(
    () => computeDashboardSummary(scopedLeads, range, customRange),
    [scopedLeads, range, customRange]
  );

  const filteredByDateLeads = useMemo(
    () => filterLeadsByTimeRange(scopedLeads, range, customRange),
    [scopedLeads, range, customRange]
  );

  const closedWonInPeriod = useMemo(
    () =>
      filterLeadsByClosedDateRange(scopedLeads, range, customRange).filter(
        (l) => l.stage === 'Closed Won'
      ),
    [scopedLeads, range, customRange]
  );

  const activeLeadsInPeriod = useMemo(
    () =>
      filteredByDateLeads.filter(
        (l) => l.stage !== 'Closed Won' && l.stage !== 'Closed Lost'
      ),
    [filteredByDateLeads]
  );

  const dueFollowUps = useMemo(
    () => computeDueFollowUps(leads, followUp),
    [leads, followUp]
  );

  const recentLeads = useMemo(() => {
    return [...scopedLeads]
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, 6);
  }, [scopedLeads]);

  const topDeals = useMemo(() => {
    return [...scopedLeads]
      .filter((l) => l.stage !== 'Closed Lost')
      .sort((a, b) => b.approximateCost - a.approximateCost)
      .slice(0, 5);
  }, [scopedLeads]);

  const pieData = [
    {
      name: 'New Client',
      value: summary.newSalesValue || summary.newLeadsCount,
      count: summary.newLeadsCount,
      sales: summary.newSalesValue,
      color: '#6366F1',
    },
    {
      name: 'Upselling',
      value: summary.upsellSalesValue || summary.upsellLeadsCount,
      count: summary.upsellLeadsCount,
      sales: summary.upsellSalesValue,
      color: '#10B981',
    },
  ];

  const targetProgress =
    monthlyTarget > 0
      ? Math.min(100, Math.round((summary.thisMonthSales / monthlyTarget) * 100))
      : 0;

  const gridColor = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.22)';
  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const currencySymbol = CURRENCY_CONFIG[currency].symbol;

  return (
    <div className="space-y-6 pb-6">
      {/* Hero Header + Filters */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/90 px-3 py-1 text-[11px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Sales &amp; Conversion Overview
          </div>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Sales Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track monthly leads, closed sales, conversion funnel, and client growth across every screen.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-surface-cardDark">
            {(['All', 'New', 'Upselling'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  typeFilter === t
                    ? 'bg-slate-900 text-white shadow-sm dark:bg-brand-600'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {t === 'Upselling' ? 'Upsell' : t}
              </button>
            ))}
          </div>

          <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-surface-cardDark">
            {(
              [
                { id: '1m', label: '1M' },
                { id: '6m', label: '6M' },
                { id: '12m', label: '12M' },
                { id: 'all', label: 'All' },
                { id: 'custom', label: 'Custom' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setRange(opt.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                  range === opt.id
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {range === 'custom' && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1 shadow-sm dark:border-slate-800 dark:bg-surface-cardDark">
              <input
                type="date"
                value={customRange.start}
                onChange={(e) => setCustomRange((r) => ({ ...r, start: e.target.value }))}
                className="bg-transparent text-xs font-semibold text-slate-700 outline-none dark:text-slate-200"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={customRange.end}
                onChange={(e) => setCustomRange((r) => ({ ...r, end: e.target.value }))}
                className="bg-transparent text-xs font-semibold text-slate-700 outline-none dark:text-slate-200"
              />
            </div>
          )}
        </div>
      </div>

      {/* Automated Follow-Up Reminders Banner */}
      {dueFollowUps.length > 0 && (
        <div className="card border-amber-200/90 bg-gradient-to-r from-amber-50/90 via-white to-orange-50/70 p-4 dark:border-amber-500/30 dark:from-amber-500/10 dark:via-surface-cardDark dark:to-orange-500/10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                <BellRing className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {dueFollowUps.length} Lead{dueFollowUps.length > 1 ? 's' : ''} Due for Follow-Up
                  <span className="ml-2 rounded-full bg-amber-200/70 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-500/25 dark:text-amber-200">
                    ≥ {followUp?.reminderDays ?? 10} days
                  </span>
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Open leads with no status change. Send an Email or WhatsApp follow-up; next reminder resets for {followUp?.reminderDays ?? 10} days.
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('settings')}
              className="btn-secondary w-fit px-3 py-1.5 text-xs"
            >
              Configure Rules
            </button>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
            {dueFollowUps.slice(0, 6).map((item) => {
              const msg = renderFollowUpMessage(
                followUp?.messageTemplate ||
                  'Hi {{contactPerson}}, checking in on {{clientName}} ({{stage}}).',
                item.lead,
                item.daysSinceReference
              );
              return (
                <div
                  key={item.lead.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-amber-200/70 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {item.lead.clientName}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.lead.stage} · {item.daysSinceReference}d {item.isRepeat ? 'since last msg' : 'old'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {followUp?.emailEnabled !== false && (
                      <button
                        type="button"
                        onClick={() => {
                          const targetEmail = followUp?.recipientEmail?.trim();
                          if (!targetEmail) {
                            onNavigate('settings');
                            return;
                          }
                          window.open(
                            `mailto:${targetEmail}?subject=${encodeURIComponent(`Lead Follow-Up Reminder: ${item.lead.clientName}`)}&body=${encodeURIComponent(msg)}`,
                            '_blank'
                          );
                          onMarkReminderSent(item.lead.id);
                        }}
                        className={`rounded-lg p-1.5 transition ${
                          followUp?.recipientEmail
                            ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-300'
                            : 'bg-slate-100 text-slate-400 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-500'
                        }`}
                        title={
                          followUp?.recipientEmail
                            ? `Send reminder to your official mail: ${followUp.recipientEmail}`
                            : 'Set your Official Reminder Email in Settings'
                        }
                      >
                        <Mail className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {followUp?.whatsappEnabled !== false && (
                      <button
                        type="button"
                        onClick={() => {
                          const targetWa = followUp?.recipientWhatsapp?.trim();
                          if (!targetWa) {
                            onNavigate('settings');
                            return;
                          }
                          window.open(
                            `https://wa.me/${sanitizePhoneForWhatsApp(targetWa)}?text=${encodeURIComponent(msg)}`,
                            '_blank',
                            'noopener,noreferrer'
                          );
                          onMarkReminderSent(item.lead.id);
                        }}
                        className={`rounded-lg p-1.5 transition ${
                          followUp?.recipientWhatsapp
                            ? 'bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-500/20 dark:text-green-300'
                            : 'bg-slate-100 text-slate-400 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-500'
                        }`}
                        title={
                          followUp?.recipientWhatsapp
                            ? `Send reminder to your official WhatsApp: ${followUp.recipientWhatsapp}`
                            : 'Set your Official Reminder WhatsApp in Settings'
                        }
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => onMarkReminderSent(item.lead.id)}
                      className="rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-300"
                      title="Mark reminder sent today"
                    >
                      Done
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Action Menus */}
      <div className="card p-3 sm:p-3.5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="hidden shrink-0 px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 md:inline">
            Quick Menu
          </span>
          <button
            onClick={() => onQuickAddLead('New')}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:from-brand-700 hover:to-indigo-700 active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Lead
          </button>
          <button
            onClick={() => onQuickAddLead('Upselling')}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 active:scale-[0.98] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
          >
            <TrendingUp className="h-3.5 w-3.5" />
            Quick Upsell
          </button>
          <button
            onClick={() => onNavigate('pipeline')}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Kanban className="h-3.5 w-3.5 text-brand-500" />
            Pipeline Board
          </button>
          <button
            onClick={() => onNavigate('leads')}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Users className="h-3.5 w-3.5 text-sky-500" />
            All Leads ({scopedLeads.length})
          </button>
          <button
            onClick={() => onNavigate('reports')}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <BarChart3 className="h-3.5 w-3.5 text-violet-500" />
            Monthly Report
          </button>
          <button
            onClick={onExportCSV}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5 text-amber-500" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Total Closed Sales (based on Close Date) */}
        <button
          type="button"
          onClick={() =>
            setDrilldown({
              title: 'Total Closed Sales — Clients List',
              subtitle: `${closedWonInPeriod.length} deals won based on Close Date · ${formatCurrency(summary.closedSalesValue, currency)}`,
              items: closedWonInPeriod,
            })
          }
          className="card card-hover relative overflow-hidden p-5 text-left"
        >
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-emerald-500/10 blur-2xl" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Closed Sales
              </p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-[26px]">
                {formatCurrency(summary.closedSalesValue, currency, true)}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
              {currency === 'INR' ? (
                <IndianRupee className="h-5 w-5" />
              ) : (
                <span className="text-lg font-extrabold">{currencySymbol}</span>
              )}
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                summary.salesDeltaPct >= 0
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
              }`}
            >
              {summary.salesDeltaPct >= 0 ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              {summary.salesDeltaPct >= 0 ? '+' : ''}
              {summary.salesDeltaPct.toFixed(0)}% vs last mo
            </span>
            <span className="font-medium text-slate-500 dark:text-slate-400">
              {summary.closedWonCount} won · View list →
            </span>
          </div>
        </button>

        {/* Conversion Rate */}
        <div className="card card-hover relative overflow-hidden p-5">
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-brand-500/10 blur-2xl" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Conversion Rate
              </p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-[26px]">
                {summary.conversionRate.toFixed(1)}%
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
              <Target className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                style={{ width: `${Math.min(100, summary.conversionRate)}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <span>Win rate: {summary.winRate.toFixed(0)}%</span>
              <span>
                {summary.closedWonCount}/{summary.totalLeads} leads
              </span>
            </div>
          </div>
        </div>

        {/* Total Leads (based on Lead Date) */}
        <button
          type="button"
          onClick={() =>
            setDrilldown({
              title: 'Total Leads — Clients List',
              subtitle: `${filteredByDateLeads.length} leads based on Lead Date`,
              items: filteredByDateLeads,
            })
          }
          className="card card-hover relative overflow-hidden p-5 text-left"
        >
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-sky-500/10 blur-2xl" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Leads
              </p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-[26px]">
                {summary.totalLeads}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Sparkles className="h-3 w-3" />
              {summary.newLeadsCount} New
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <TrendingUp className="h-3 w-3" />
              {summary.upsellLeadsCount} Upsell
            </span>
          </div>
        </button>

        {/* Active Pipeline Value */}
        <button
          type="button"
          onClick={() =>
            setDrilldown({
              title: 'Active Pipeline — Open Clients',
              subtitle: `${activeLeadsInPeriod.length} open deals worth ${formatCurrency(summary.activePipelineValue, currency)}`,
              items: activeLeadsInPeriod,
            })
          }
          className="card card-hover relative overflow-hidden p-5 text-left"
        >
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-amber-500/10 blur-2xl" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Active Pipeline
              </p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-[26px]">
                {formatCurrency(summary.activePipelineValue, currency, true)}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
              <Briefcase className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {summary.activeLeads} open deals
            </span>
            <span className="font-medium text-slate-500 dark:text-slate-400">
              Avg: {formatCurrency(summary.avgDealSize, currency, true)}
            </span>
          </div>
        </button>
      </div>

      {/* Monthly Target Mini Banner + Secondary KPIs */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                This Month&apos;s Closing Goal
              </p>
              <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-300">
                <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {formatCurrency(summary.thisMonthSales, currency)}
                </span>{' '}
                <span className="text-slate-400">
                  / {formatCurrency(monthlyTarget, currency)} target
                </span>
              </p>
            </div>
            <span className="rounded-xl bg-brand-50 px-3 py-1.5 text-sm font-extrabold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
              {targetProgress}%
            </span>
          </div>
          <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-600 via-indigo-500 to-emerald-500 transition-all duration-700"
              style={{ width: `${targetProgress}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{summary.thisMonthLeads} new leads captured this month</span>
            <span>
              {summary.thisMonthSales >= monthlyTarget
                ? 'Target achieved! Great momentum.'
                : `${formatCurrency(monthlyTarget - summary.thisMonthSales, currency, true)} remaining to hit goal`}
            </span>
          </div>
        </div>

        <div className="card flex flex-col justify-between p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Employee Reach
            </span>
            <Users className="h-4 w-4 text-brand-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {summary.totalEmployeesReached.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Combined seats across {summary.totalLeads} client accounts ({formatCurrency(summary.totalPipelineValue, currency, true)} total value)
          </p>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Month-wise Leads & Closing Chart */}
        <div className="card p-5 xl:col-span-8">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Month-wise Leads &amp; Closing
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {chartMode === 'volume'
                  ? 'Compare monthly lead inflow vs closed won deals and conversion rate'
                  : 'Compare monthly pipeline value added vs actual closed sales revenue'}
              </p>
            </div>
            <div className="flex w-fit rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800/70">
              <button
                onClick={() => setChartMode('volume')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  chartMode === 'volume'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                Deals Count
              </button>
              <button
                onClick={() => setChartMode('revenue')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  chartMode === 'revenue'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                Sales Value
              </button>
            </div>
          </div>

          <div className="h-[300px] w-full sm:h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={summary.monthly}
                margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="pipelineGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366F1" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#818CF8" stopOpacity={0.75} />
                  </linearGradient>
                  <linearGradient id="wonGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#34D399" stopOpacity={0.8} />
                  </linearGradient>
                  <linearGradient id="salesArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#10B981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={gridColor} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) =>
                    chartMode === 'revenue' ? formatCurrency(v, currency, true) : String(v)
                  }
                />
                {chartMode === 'volume' && (
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 100]}
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                )}
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload;
                    return (
                      <div className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
                        <p className="mb-2 text-xs font-bold text-slate-900 dark:text-white">
                          {row.fullLabel}
                        </p>
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-5">
                            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                              <span className="h-2 w-2 rounded-full bg-indigo-500" />
                              {chartMode === 'volume' ? 'Total Leads' : 'Pipeline Value'}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white">
                              {chartMode === 'volume'
                                ? row.totalLeads
                                : formatCurrency(row.pipelineValue, currency, true)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-5">
                            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                              <span className="h-2 w-2 rounded-full bg-emerald-500" />
                              {chartMode === 'volume' ? 'Closed Won' : 'Closed Sales'}
                            </span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">
                              {chartMode === 'volume'
                                ? row.closedWon
                                : formatCurrency(row.closedSalesValue, currency, true)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-5 border-t border-slate-100 pt-1 dark:border-slate-800">
                            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                              <span className="h-2 w-2 rounded-full bg-amber-500" />
                              Conversion
                            </span>
                            <span className="font-bold text-amber-600 dark:text-amber-400">
                              {row.conversionRate}%
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />

                {chartMode === 'volume' ? (
                  <>
                    <Bar
                      yAxisId="left"
                      dataKey="totalLeads"
                      name="Leads"
                      fill="url(#pipelineGrad)"
                      radius={[8, 8, 0, 0]}
                      barSize={18}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="closedWon"
                      name="Closed Won"
                      fill="url(#wonGrad)"
                      radius={[8, 8, 0, 0]}
                      barSize={18}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="conversionRate"
                      name="Conversion %"
                      stroke="#F59E0B"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#F59E0B', strokeWidth: 2, stroke: isDark ? '#11182C' : '#fff' }}
                      activeDot={{ r: 5 }}
                    />
                  </>
                ) : (
                  <>
                    <Bar
                      yAxisId="left"
                      dataKey="pipelineValue"
                      name="Pipeline Value"
                      fill="url(#pipelineGrad)"
                      radius={[8, 8, 0, 0]}
                      barSize={24}
                    />
                    <Area
                      yAxisId="left"
                      type="monotone"
                      dataKey="closedSalesValue"
                      name="Closed Sales"
                      stroke="#10B981"
                      strokeWidth={3}
                      fill="url(#salesArea)"
                      dot={{ r: 3.5, fill: '#10B981', strokeWidth: 2, stroke: isDark ? '#11182C' : '#fff' }}
                    />
                  </>
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
              {chartMode === 'volume' ? 'Total Leads' : 'Pipeline Value'}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              {chartMode === 'volume' ? 'Closed Won' : 'Closed Sales'}
            </span>
            {chartMode === 'volume' && (
              <span className="flex items-center gap-1.5">
                <span className="h-0.5 w-4 rounded-full bg-amber-500" />
                Conversion %
              </span>
            )}
          </div>
        </div>

        {/* New vs Upselling Donut */}
        <div className="card flex flex-col p-5 xl:col-span-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Sales Mix: New vs Upsell
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Revenue &amp; lead share by acquisition type
            </p>
          </div>

          <div className="relative my-2 h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="none"
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload;
                    return (
                      <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
                        <p className="font-bold text-slate-900 dark:text-white">{item.name}</p>
                        <p className="text-slate-500 dark:text-slate-400">
                          {item.count} leads · {formatCurrency(item.sales, currency, true)} won
                        </p>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Won Sales
              </span>
              <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                {formatCurrency(summary.closedSalesValue, currency, true)}
              </span>
            </div>
          </div>

          <div className="mt-auto space-y-2.5">
            {pieData.map((item) => {
              const totalSales = summary.newSalesValue + summary.upsellSalesValue;
              const pct = totalSales > 0 ? Math.round((item.sales / totalSales) * 100) : 0;
              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/50"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.count} leads
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {formatCurrency(item.sales, currency, true)}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {pct}% share
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Funnel + Stage Breakdown Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Conversion Funnel */}
        <div className="card p-5 xl:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Sales Conversion Funnel
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cumulative lead progression from enquiry to closed won
              </p>
            </div>
            <button
              onClick={() => onNavigate('pipeline')}
              className="btn-ghost text-xs font-semibold text-brand-600 dark:text-brand-400"
            >
              Open Board <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {summary.funnelData.map((step, idx) => {
              const maxCount = Math.max(1, summary.funnelData[0]?.count || 1);
              const widthPct = Math.max(8, Math.round((step.count / maxCount) * 100));
              return (
                <div key={step.stage} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: step.color }}
                      />
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {step.stage}
                      </span>
                      {idx > 0 && (
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          {step.conversionFromPrev}% step
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {step.count}
                      </span>
                      <span className="w-16 text-right text-[11px] font-medium text-slate-400">
                        {formatCurrency(step.value, currency, true)}
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: step.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* High Value Active / Top Deals */}
        <div className="card p-5 xl:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Top High-Value Clients
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Highest approximate deal values excluding lost leads
              </p>
            </div>
            <button
              onClick={() => onNavigate('leads')}
              className="btn-ghost text-xs font-semibold text-brand-600 dark:text-brand-400"
            >
              View All <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

            <div className="space-y-2.5">
              {topDeals.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">
                  No deals found yet. Add your first lead to see insights.
                </p>
              ) : (
                topDeals.map((lead) => (
                  <div
                    key={lead.id}
                    onClick={() => onEditLead(lead)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition hover:border-brand-200 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-brand-500/40"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-indigo-600 text-xs font-bold text-white shadow-sm">
                        {getInitials(lead.clientName)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {lead.clientName}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {lead.location && (
                            <span className="inline-flex items-center gap-0.5 text-rose-500 dark:text-rose-400">
                              <MapPin className="h-3 w-3" /> {lead.location}
                            </span>
                          )}
                          {lead.location && <span>·</span>}
                          <span>{lead.contactPerson || 'No contact'}</span>
                          <span>·</span>
                          <span>{lead.employeeCount} emp</span>
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {formatCurrency(lead.approximateCost, currency, true)}
                      </p>
                      <div className="mt-0.5 flex justify-end">
                        <StageBadge stage={lead.stage} />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      {/* Detailed Lead Status Breakdown (Filtered by Date Range) */}
      <div className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Detailed Lead Status Breakdown
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Showing {filteredByDateLeads.length} leads in the selected time filter across all pipeline stages
            </p>
          </div>
          <button
            onClick={() => onNavigate('logs')}
            className="btn-ghost text-xs font-semibold text-brand-600 dark:text-brand-400"
          >
            View Status Logs <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {summary.stageBreakdown.map((sb) => (
            <div
              key={sb.stage}
              className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/50"
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: sb.color }}
                />
                <span className="truncate text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  {sb.stage}
                </span>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                {sb.count}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {formatCurrency(sb.value, currency, true)} · {sb.share.toFixed(0)}%
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Location-wise Leads & Sales Map View */}
      <div className="card p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <MapPin className="h-4 w-4 text-rose-500" />
              Location-wise Leads &amp; Revenue
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Interactive map of client locations sized by leads or revenue — click any city to inspect
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800/70">
              <button
                onClick={() => setLocationView('map')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  locationView === 'map'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Map View
              </button>
              <button
                onClick={() => setLocationView('chart')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  locationView === 'chart'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Bar Chart
              </button>
            </div>
            <button
              onClick={() => onNavigate('reports')}
              className="btn-ghost w-fit text-xs font-semibold text-brand-600 dark:text-brand-400"
            >
              Full Report <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {summary.locationBreakdown.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            Add a client location when creating a lead to see regional analytics on the map.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="xl:col-span-8">
              {locationView === 'map' ? (
                <LocationMap
                  locations={summary.locationBreakdown}
                  currency={currency}
                  isDark={isDark}
                  activeLocation={selectedLocation}
                  onSelectLocation={(loc) => setSelectedLocation(loc || null)}
                  heightClass="h-[340px] sm:h-[380px]"
                />
              ) : (
                <div className="h-[340px] w-full sm:h-[380px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      layout="vertical"
                      data={summary.locationBreakdown.slice(0, 10)}
                      margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="4 4" horizontal={false} stroke={gridColor} />
                      <XAxis
                        type="number"
                        tick={{ fill: axisColor, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="location"
                        width={95}
                        tick={{ fill: axisColor, fontSize: 12, fontWeight: 600 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const loc = payload[0].payload;
                          return (
                            <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-xl dark:border-slate-700 dark:bg-slate-900">
                              <p className="mb-1.5 font-bold text-slate-900 dark:text-white">
                                {loc.location}
                              </p>
                              <p className="text-indigo-600 dark:text-indigo-400">
                                Total Leads: <strong>{loc.count}</strong> ({loc.share}%)
                              </p>
                              <p className="text-emerald-600 dark:text-emerald-400">
                                Closed Won: <strong>{loc.closedWon}</strong> ({loc.conversionRate}%)
                              </p>
                              <p className="mt-1 border-t border-slate-100 pt-1 text-slate-700 dark:border-slate-800 dark:text-slate-300">
                                Sales: <strong>{formatCurrency(loc.closedSalesValue, currency, true)}</strong>
                              </p>
                            </div>
                          );
                        }}
                      />
                      <Bar
                        dataKey="count"
                        name="Total Leads"
                        fill="#6366F1"
                        radius={[0, 6, 6, 0]}
                        barSize={12}
                      />
                      <Bar
                        dataKey="closedWon"
                        name="Closed Won"
                        fill="#10B981"
                        radius={[0, 6, 6, 0]}
                        barSize={12}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="flex max-h-[380px] flex-col gap-2 overflow-y-auto pr-0.5 xl:col-span-4">
              {summary.locationBreakdown.map((loc) => {
                const isSelected = selectedLocation === loc.location;
                return (
                  <button
                    type="button"
                    key={loc.location}
                    onClick={() => {
                      setLocationView('map');
                      setSelectedLocation(isSelected ? null : loc.location);
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                      isSelected
                        ? 'border-brand-500 bg-indigo-50/80 ring-2 ring-brand-500/15 dark:border-brand-400 dark:bg-brand-500/15'
                        : 'border-slate-100 bg-slate-50/80 hover:border-slate-300 hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 truncate text-sm font-bold text-slate-900 dark:text-white">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                        <span className="truncate">{loc.location}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {loc.count} leads · {loc.closedWon} won · {loc.conversionRate}% conv.
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(loc.closedSalesValue, currency, true)}
                      </p>
                      <p className="text-[10px] font-semibold text-slate-400">
                        {loc.share}% share
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Recent Leads Table / Mobile Cards */}
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Leads Activity
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Latest entries with instant call and stage actions
            </p>
          </div>
          <button
            onClick={() => onNavigate('leads')}
            className="btn-secondary w-fit px-3 py-1.5 text-xs"
          >
            Manage All Leads <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-900/50 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">Client</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Employees</th>
                <th className="px-4 py-3">Approx. Cost</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {recentLeads.map((lead) => (
                <tr
                  key={lead.id}
                  className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <td className="px-5 py-3.5">
                    <button
                      onClick={() => onEditLead(lead)}
                      className="text-left font-bold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                    >
                      {lead.clientName}
                    </button>
                    {lead.remark && (
                      <p className="max-w-[220px] truncate text-xs text-slate-400">
                        {lead.remark}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <LeadTypeBadge type={lead.leadType} />
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-slate-800 dark:text-slate-200">
                      {lead.contactPerson || '—'}
                    </p>
                    <p className="text-xs text-slate-400">
                      {lead.contactNumber || lead.location || '—'}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                    {lead.employeeCount}
                  </td>
                  <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">
                    {formatCurrency(lead.approximateCost, currency)}
                  </td>
                  <td className="px-4 py-3.5">
                    <StageBadge stage={lead.stage} />
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {formatDateShort(lead.createdAt)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      {lead.contactNumber && (
                        <a
                          href={`tel:${sanitizePhoneForTel(lead.contactNumber)}`}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-500/20"
                          title="Call Contact"
                        >
                          <Phone className="h-4 w-4" />
                        </a>
                      )}
                      {lead.stage !== 'Closed Won' && (
                        <button
                          onClick={() => onQuickStageChange(lead.id, 'Closed Won')}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-500/20"
                          title="Mark as Closed Won"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
          {recentLeads.map((lead) => (
            <div
              key={lead.id}
              onClick={() => onEditLead(lead)}
              className="space-y-2.5 p-4 active:bg-slate-50 dark:active:bg-slate-800/40"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-bold text-slate-900 dark:text-white">
                    {lead.clientName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lead.contactPerson || 'No contact'} · {lead.employeeCount} emp
                    {lead.location ? ` · ${lead.location}` : ''}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-extrabold text-slate-900 dark:text-white">
                  {formatCurrency(lead.approximateCost, currency, true)}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <LeadTypeBadge type={lead.leadType} />
                  <StageBadge stage={lead.stage} />
                </div>
                {lead.contactNumber && (
                  <a
                    href={`tel:${sanitizePhoneForTel(lead.contactNumber)}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                  >
                    <Phone className="h-3 w-3" /> Call
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* KPI Drilldown Client List Modal */}
      {drilldown && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => setDrilldown(null)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-slide-up dark:border-slate-700 dark:bg-surface-cardDark"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {drilldown.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {drilldown.subtitle}
                </p>
              </div>
              <button
                onClick={() => setDrilldown(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                aria-label="Close list"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-auto">
              {drilldown.items.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-400">
                  No clients found for this selection.
                </p>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3">Client</th>
                      <th className="px-3 py-3">Location</th>
                      <th className="px-3 py-3">Stage</th>
                      <th className="px-3 py-3">Lead Date</th>
                      <th className="px-3 py-3">Close Date</th>
                      <th className="px-5 py-3 text-right">Approx. Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {drilldown.items.map((lead) => (
                      <tr
                        key={lead.id}
                        onClick={() => {
                          setDrilldown(null);
                          onEditLead(lead);
                        }}
                        className="cursor-pointer hover:bg-indigo-50/40 dark:hover:bg-slate-800/50"
                      >
                        <td className="px-5 py-3">
                          <p className="font-bold text-slate-900 dark:text-white">
                            {lead.clientName}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {lead.contactPerson || 'No contact'}
                            {lead.contactNumber ? ` · ${lead.contactNumber}` : ''}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {lead.location || '—'}
                        </td>
                        <td className="px-3 py-3">
                          <StageBadge stage={lead.stage} />
                        </td>
                        <td className="px-3 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {formatDateShort(lead.createdAt)}
                        </td>
                        <td className="px-3 py-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          {formatDateShort(lead.closedAt)}
                        </td>
                        <td className="px-5 py-3 text-right font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
                          {formatCurrency(lead.approximateCost, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
