import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  BellRing,
  CheckCircle2,
  Download,
  Loader2,
  Mail,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  Presentation,
  Printer,
} from 'lucide-react';
import {
  CurrencyCode,
  CustomDateRange,
  FollowUpSettings,
  Lead,
  LeadStatusLog,
  NavPage,
  TimeRange,
} from '../types';
import {
  computeDashboardSummary,
  computeDueFollowUps,
  renderFollowUpMessage,
} from '../utils/analytics';
import {
  formatCurrency,
  formatDateShort,
  sanitizePhoneForWhatsApp,
} from '../utils/format';
import { exportDashboardToPPT } from '../utils/exportPpt';
import { LocationMap } from './LocationMap';
import { StageBadge } from './Badge';

interface ReportsViewProps {
  leads: Lead[];
  statusLogs: LeadStatusLog[];
  currency: CurrencyCode;
  monthlyTarget: number;
  companyName: string;
  followUp?: FollowUpSettings;
  isDark: boolean;
  onMarkReminderSent: (id: string) => void;
  onEditLead: (lead: Lead) => void;
  onNavigate: (page: NavPage) => void;
  onExportCSV: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  leads,
  statusLogs,
  currency,
  monthlyTarget,
  companyName,
  followUp,
  isDark,
  onMarkReminderSent,
  onEditLead,
  onNavigate,
  onExportCSV,
  onNotify,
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
  const [exportingPpt, setExportingPpt] = useState(false);
  const [locationView, setLocationView] = useState<'map' | 'chart'>('map');
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);

  const summary = useMemo(
    () => computeDashboardSummary(leads, range, customRange),
    [leads, range, customRange]
  );

  const dueFollowUps = useMemo(
    () => computeDueFollowUps(leads, followUp),
    [leads, followUp]
  );

  const markedFollowUpLogs = useMemo(
    () => statusLogs.filter((l) => (l.note || '').toLowerCase().includes('follow-up reminder')),
    [statusLogs]
  );

  const addDaysStr = (dateStr: string, days: number) => {
    const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) return dateStr;
    const dt = new Date(y, m - 1, d + days);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  };

  const reminderDays = followUp?.reminderDays ?? 10;

  const gridColor = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.22)';
  const axisColor = isDark ? '#94A3B8' : '#64748B';

  const handleExportPPT = async () => {
    setExportingPpt(true);
    try {
      const fileName = await exportDashboardToPPT({
        leads,
        currency,
        monthlyTarget,
        companyName: companyName || 'LeadPulse CRM',
        range,
        customRange,
      });
      onNotify(`PowerPoint report downloaded (${fileName})`);
    } catch (err) {
      onNotify(
        err instanceof Error ? `PPT export failed: ${err.message}` : 'PPT export failed',
        'info'
      );
    } finally {
      setExportingPpt(false);
    }
  };

  return (
    <div className="space-y-6 pb-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Monthly &amp; Location Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Detailed month-wise &amp; location-wise breakdown with one-click CSV and PowerPoint (PPT) export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-surface-cardDark">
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
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  range === opt.id
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {range === 'custom' && (
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1 dark:border-slate-800 dark:bg-surface-cardDark">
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
          <button onClick={() => window.print()} className="btn-secondary">
            <Printer className="h-4 w-4" />
            Print
          </button>
          <button onClick={onExportCSV} className="btn-secondary">
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            onClick={handleExportPPT}
            disabled={exportingPpt}
            className="btn-primary bg-gradient-to-r from-orange-500 to-rose-600 hover:from-orange-600 hover:to-rose-700"
          >
            {exportingPpt ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Presentation className="h-4 w-4" />
            )}
            {exportingPpt ? 'Generating PPT...' : 'Export PPT'}
          </button>
        </div>
      </div>

      {/* Stacked Revenue Chart: New vs Upselling */}
      <div className="card p-5">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Month-wise Closed Revenue (New vs Upselling)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            See how much closed revenue comes from new acquisitions versus existing client upsells.
          </p>
        </div>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={summary.monthly}
              margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={gridColor} />
              <XAxis
                dataKey="label"
                tick={{ fill: axisColor, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: axisColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => formatCurrency(v, currency, true)}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0].payload;
                  return (
                    <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-xl dark:border-slate-700 dark:bg-slate-900">
                      <p className="mb-1.5 font-bold text-slate-900 dark:text-white">
                        {row.fullLabel}
                      </p>
                      <p className="text-indigo-600 dark:text-indigo-400">
                        New Sales: <strong>{formatCurrency(row.newSalesValue, currency)}</strong>
                      </p>
                      <p className="text-emerald-600 dark:text-emerald-400">
                        Upsell Sales:{' '}
                        <strong>{formatCurrency(row.upsellSalesValue, currency)}</strong>
                      </p>
                      <p className="mt-1 border-t border-slate-100 pt-1 font-bold text-slate-900 dark:border-slate-800 dark:text-white">
                        Total: {formatCurrency(row.closedSalesValue, currency)}
                      </p>
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="newSalesValue"
                stackId="a"
                fill="#6366F1"
                radius={[0, 0, 6, 6]}
                name="New Sales"
                barSize={26}
              />
              <Bar
                dataKey="upsellSalesValue"
                stackId="a"
                fill="#10B981"
                radius={[6, 6, 0, 0]}
                name="Upsell Sales"
                barSize={26}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 flex items-center justify-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
            New Client Sales
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            Upselling Revenue
          </span>
        </div>
      </div>

      {/* Location-wise Map / Chart & Summary Table */}
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <MapPin className="h-4 w-4 text-rose-500" />
              Location-wise Leads &amp; Sales Breakdown
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Performance across {summary.locationBreakdown.length} client locations — click a row to zoom map
            </p>
          </div>
          <div className="flex w-fit rounded-xl border border-slate-200 bg-slate-50 p-1 no-print dark:border-slate-700 dark:bg-slate-800/70">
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
        </div>

        {summary.locationBreakdown.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            No location data available yet.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="px-5 pt-4">
              {locationView === 'map' ? (
                <LocationMap
                  locations={summary.locationBreakdown}
                  currency={currency}
                  isDark={isDark}
                  activeLocation={selectedLocation}
                  onSelectLocation={(loc) => setSelectedLocation(loc || null)}
                  heightClass="h-[340px]"
                />
              ) : (
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={summary.locationBreakdown.slice(0, 10)}
                      margin={{ top: 6, right: 12, left: -12, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={gridColor} />
                      <XAxis
                        dataKey="location"
                        tick={{ fill: axisColor, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: axisColor, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const loc = payload[0].payload;
                          return (
                            <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-xl dark:border-slate-700 dark:bg-slate-900">
                              <p className="mb-1 font-bold text-slate-900 dark:text-white">
                                {loc.location}
                              </p>
                              <p className="text-indigo-600 dark:text-indigo-400">
                                Total Leads: <strong>{loc.count}</strong> ({loc.share}%)
                              </p>
                              <p className="text-emerald-600 dark:text-emerald-400">
                                Closed Won: <strong>{loc.closedWon}</strong>
                              </p>
                              <p className="text-slate-600 dark:text-slate-300">
                                Closed Sales:{' '}
                                <strong>{formatCurrency(loc.closedSalesValue, currency)}</strong>
                              </p>
                            </div>
                          );
                        }}
                      />
                      <Bar
                        dataKey="count"
                        fill="#6366F1"
                        radius={[6, 6, 0, 0]}
                        name="Total Leads"
                        barSize={20}
                      />
                      <Bar
                        dataKey="closedWon"
                        fill="#10B981"
                        radius={[6, 6, 0, 0]}
                        name="Closed Won"
                        barSize={20}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="overflow-x-auto border-t border-slate-100 dark:border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Location</th>
                    <th className="px-4 py-3 text-right">Leads</th>
                    <th className="px-4 py-3 text-right">New / Upsell</th>
                    <th className="px-4 py-3 text-right">Closed Won</th>
                    <th className="px-4 py-3 text-right">Conv. %</th>
                    <th className="px-4 py-3 text-right">Pipeline Value</th>
                    <th className="px-5 py-3 text-right">Closed Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {summary.locationBreakdown.map((loc) => (
                    <tr
                      key={loc.location}
                      onClick={() => {
                        setLocationView('map');
                        setSelectedLocation(loc.location);
                      }}
                      className={`cursor-pointer transition-colors ${
                        selectedLocation === loc.location
                          ? 'bg-indigo-50/80 dark:bg-brand-500/15'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="px-5 py-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-rose-400" />
                          {loc.location}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-700 dark:text-slate-300">
                        {loc.count}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-slate-500 whitespace-nowrap">
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                          {loc.newCount}
                        </span>{' '}
                        /{' '}
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                          {loc.upsellCount}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                        {loc.closedWon}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                          {loc.conversionRate}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {formatCurrency(loc.pipelineValue, currency)}
                      </td>
                      <td className="px-5 py-3 text-right font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatCurrency(loc.closedSalesValue, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Month-wise Table */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Month-wise Summary Sheet
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">Month</th>
                <th className="px-4 py-3 text-right">Total Leads</th>
                <th className="px-4 py-3 text-right">New / Upsell</th>
                <th className="px-4 py-3 text-right">Closed Won</th>
                <th className="px-4 py-3 text-right">Closed Lost</th>
                <th className="px-4 py-3 text-right">Conv. %</th>
                <th className="px-4 py-3 text-right">Pipeline Value</th>
                <th className="px-5 py-3 text-right">Closed Sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {[...summary.monthly].reverse().map((m) => (
                <tr
                  key={m.monthKey}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <td className="px-5 py-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                    {m.fullLabel}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-700 dark:text-slate-300">
                    {m.totalLeads}
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {m.newTypeLeads}
                    </span>{' '}
                    /{' '}
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {m.upsellLeads}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                    {m.closedWon}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-rose-500">
                    {m.closedLost}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="inline-flex rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      {m.conversionRate}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {formatCurrency(m.pipelineValue, currency)}
                  </td>
                  <td className="px-5 py-3 text-right font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
                    {formatCurrency(m.closedSalesValue, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-bold dark:border-slate-700 dark:bg-slate-900/80">
              <tr>
                <td className="px-5 py-3.5 text-slate-900 dark:text-white">Total</td>
                <td className="px-4 py-3.5 text-right">{summary.totalLeads}</td>
                <td className="px-4 py-3.5 text-right text-xs">
                  {summary.newLeadsCount} / {summary.upsellLeadsCount}
                </td>
                <td className="px-4 py-3.5 text-right text-emerald-600 dark:text-emerald-400">
                  {summary.closedWonCount}
                </td>
                <td className="px-4 py-3.5 text-right text-rose-500">
                  {summary.closedLostCount}
                </td>
                <td className="px-4 py-3.5 text-right">
                  {summary.conversionRate.toFixed(1)}%
                </td>
                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                  {formatCurrency(summary.totalPipelineValue, currency)}
                </td>
                <td className="px-5 py-3.5 text-right text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                  {formatCurrency(summary.closedSalesValue, currency)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Follow-Up Clients Report Section */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <BellRing className="h-4 w-4 text-amber-500" />
              Follow-Up Clients Report ({dueFollowUps.length} Due)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Open leads (excluding Won/Lost) ≥ {reminderDays} days since lead date or last follow-up reminder
            </p>
          </div>
          <button
            onClick={() => onNavigate('settings')}
            className="btn-secondary px-3 py-1.5 text-xs no-print"
          >
            Reminder Settings
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">Client</th>
                <th className="px-3.5 py-3">Location</th>
                <th className="px-3.5 py-3">Stage</th>
                <th className="px-3.5 py-3">Lead Date</th>
                <th className="px-3.5 py-3">Last Follow-Up Marked</th>
                <th className="px-3.5 py-3 text-right">Days Elapsed</th>
                <th className="px-3.5 py-3 text-right">Sent #</th>
                <th className="px-3.5 py-3">Next Due Date</th>
                <th className="px-5 py-3 text-right no-print">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {dueFollowUps.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-sm text-slate-400">
                    All caught up! No clients are currently due for follow-up.
                  </td>
                </tr>
              ) : (
                dueFollowUps.map((item) => {
                  const msg = renderFollowUpMessage(
                    followUp?.messageTemplate ||
                      'Reminder: Follow up with {{clientName}} ({{stage}}).',
                    item.lead,
                    item.daysSinceReference
                  );
                  const nextDue = addDaysStr(item.referenceDate, reminderDays);
                  return (
                    <tr
                      key={item.lead.id}
                      className="hover:bg-amber-50/40 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3">
                        <button
                          onClick={() => onEditLead(item.lead)}
                          className="text-left font-bold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                        >
                          {item.lead.clientName}
                        </button>
                        <p className="text-[11px] text-slate-400">
                          {item.lead.contactPerson || 'No contact'}
                          {item.lead.contactNumber ? ` · ${item.lead.contactNumber}` : ''}
                        </p>
                      </td>
                      <td className="px-3.5 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {item.lead.location || '—'}
                      </td>
                      <td className="px-3.5 py-3">
                        <StageBadge stage={item.lead.stage} />
                      </td>
                      <td className="px-3.5 py-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatDateShort(item.lead.createdAt)}
                      </td>
                      <td className="px-3.5 py-3 text-xs font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {item.lead.lastReminderSentAt
                          ? formatDateShort(item.lead.lastReminderSentAt)
                          : 'Never'}
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                          {item.daysSinceReference}d
                        </span>
                      </td>
                      <td className="px-3.5 py-3 text-right text-xs font-bold text-slate-700 dark:text-slate-300">
                        {item.lead.reminderCount || 0}
                      </td>
                      <td className="px-3.5 py-3 text-xs text-rose-600 dark:text-rose-400 whitespace-nowrap font-semibold">
                        {formatDateShort(nextDue)}
                      </td>
                      <td className="px-5 py-3 text-right no-print">
                        <div className="inline-flex items-center gap-1">
                          {followUp?.emailEnabled !== false && (
                            <button
                              type="button"
                              onClick={() => {
                                const email = followUp?.recipientEmail?.trim();
                                if (!email) {
                                  onNavigate('settings');
                                  return;
                                }
                                window.open(
                                  `mailto:${email}?subject=${encodeURIComponent(`Lead Follow-Up Reminder: ${item.lead.clientName}`)}&body=${encodeURIComponent(msg)}`,
                                  '_blank'
                                );
                                onMarkReminderSent(item.lead.id);
                              }}
                              className="rounded-lg bg-indigo-50 p-1.5 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-300"
                              title="Send reminder to your official mail"
                            >
                              <Mail className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {followUp?.whatsappEnabled !== false && (
                            <button
                              type="button"
                              onClick={() => {
                                const wa = followUp?.recipientWhatsapp?.trim();
                                if (!wa) {
                                  onNavigate('settings');
                                  return;
                                }
                                window.open(
                                  `https://wa.me/${sanitizePhoneForWhatsApp(wa)}?text=${encodeURIComponent(msg)}`,
                                  '_blank',
                                  'noopener,noreferrer'
                                );
                                onMarkReminderSent(item.lead.id);
                              }}
                              className="rounded-lg bg-green-50 p-1.5 text-green-700 hover:bg-green-100 dark:bg-green-500/20 dark:text-green-300"
                              title="Send reminder to your official WhatsApp"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onMarkReminderSent(item.lead.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-300"
                            title="Mark follow-up done today"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Done
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* History of Marked Follow-Ups Table */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Marked Follow-Up History ({markedFollowUpLogs.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Exact date &amp; time log of every follow-up marked as sent/done
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">Date &amp; Time Marked</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-5 py-3">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {markedFollowUpLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-slate-400">
                    No follow-ups marked yet. Click Done / Email / WhatsApp on any due lead to record it here.
                  </td>
                </tr>
              ) : (
                markedFollowUpLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3 text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {new Date(log.changedAt).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                      {log.clientName}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {log.location || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StageBadge stage={log.toStage} />
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
                      {log.note || 'Follow-up reminder sent'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
