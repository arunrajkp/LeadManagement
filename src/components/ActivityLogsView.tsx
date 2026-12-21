import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Clock,
  Download,
  History,
  Search,
  X,
} from 'lucide-react';
import {
  CurrencyCode,
  LEAD_STAGES,
  Lead,
  LeadStage,
  LeadStatusLog,
} from '../types';
import { formatCurrency, formatDateShort } from '../utils/format';
import { LeadTypeBadge, StageBadge } from './Badge';

interface ActivityLogsViewProps {
  leads: Lead[];
  logs: LeadStatusLog[];
  currency: CurrencyCode;
  onEditLead: (lead: Lead) => void;
  onExportLogsCSV: () => void;
}

export const ActivityLogsView: React.FC<ActivityLogsViewProps> = ({
  leads,
  logs,
  currency,
  onEditLead,
  onExportLogsCSV,
}) => {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'All' | LeadStage>('All');
  const [tab, setTab] = useState<'logs' | 'dates'>('logs');

  const leadMap = useMemo(() => {
    const map = new Map<string, Lead>();
    leads.forEach((l) => map.set(l.id, l));
    return map;
  }, [leads]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (stageFilter !== 'All' && log.toStage !== stageFilter) return false;
      if (!q) return true;
      return (
        log.clientName.toLowerCase().includes(q) ||
        log.leadId.toLowerCase().includes(q) ||
        (log.location || '').toLowerCase().includes(q) ||
        (log.note || '').toLowerCase().includes(q) ||
        log.fromStage.toLowerCase().includes(q) ||
        log.toStage.toLowerCase().includes(q)
      );
    });
  }, [logs, search, stageFilter]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...leads]
      .filter((l) => {
        if (stageFilter !== 'All' && l.stage !== stageFilter) return false;
        if (!q) return true;
        return (
          l.clientName.toLowerCase().includes(q) ||
          l.id.toLowerCase().includes(q) ||
          (l.location || '').toLowerCase().includes(q) ||
          (l.contactPerson || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }, [leads, search, stageFilter]);

  const formatTimestamp = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-5 pb-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Status Change Logs &amp; Dates
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Every lead status update is automatically logged with timestamps and full milestone dates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-surface-cardDark">
            <button
              onClick={() => setTab('logs')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'logs'
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              Change Log ({logs.length})
            </button>
            <button
              onClick={() => setTab('dates')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'dates'
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              All Milestone Dates
            </button>
          </div>
          <button onClick={onExportLogsCSV} className="btn-secondary">
            <Download className="h-4 w-4" />
            Export Log CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client, ID, stage, location, or note..."
              className="input-field pl-10 pr-9"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as 'All' | LeadStage)}
            className="input-field w-auto min-w-[160px] py-2.5"
          >
            <option value="All">All Stages</option>
            {LEAD_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tab 1: Status Change Log Table */}
      {tab === 'logs' ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Date &amp; Time</th>
                  <th className="px-4 py-3.5">Client</th>
                  <th className="px-4 py-3.5">Type</th>
                  <th className="px-4 py-3.5">Status Transition</th>
                  <th className="px-4 py-3.5 text-right">Approx. Cost</th>
                  <th className="px-5 py-3.5">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-sm text-slate-400">
                      No status change logs match your filters.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => {
                    const lead = leadMap.get(log.leadId);
                    return (
                      <tr
                        key={log.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-5 py-3 text-xs whitespace-nowrap">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                            <Clock className="h-3.5 w-3.5 text-brand-500" />
                            {formatTimestamp(log.changedAt)}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => lead && onEditLead(lead)}
                            className="text-left font-bold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                          >
                            {log.clientName}
                          </button>
                          <p className="text-[11px] text-slate-400">
                            {log.leadId}
                            {log.location ? ` · ${log.location}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <LeadTypeBadge type={log.leadType} />
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {log.fromStage}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                            <StageBadge stage={log.toStage} />
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white whitespace-nowrap">
                          {formatCurrency(log.approximateCost, currency, true)}
                        </td>
                        <td className="max-w-[260px] truncate px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
                          {log.note || '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Tab 2: Full Milestone Dates Table */
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Client</th>
                  <th className="px-3.5 py-3.5">Stage</th>
                  <th className="px-3.5 py-3.5">Lead Date</th>
                  <th className="px-3.5 py-3.5">Contacted Date</th>
                  <th className="px-3.5 py-3.5">Qualified Date</th>
                  <th className="px-3.5 py-3.5">Proposal Shared</th>
                  <th className="px-3.5 py-3.5">Negotiation</th>
                  <th className="px-3.5 py-3.5">Close Date</th>
                  <th className="px-5 py-3.5">Last Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredLeads.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => onEditLead(lead)}
                    className="cursor-pointer hover:bg-indigo-50/30 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3">
                      <p className="font-bold text-slate-900 dark:text-white">
                        {lead.clientName}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {lead.id} · {lead.location || 'Unspecified'}
                      </p>
                    </td>
                    <td className="px-3.5 py-3">
                      <StageBadge stage={lead.stage} />
                    </td>
                    <td className="px-3.5 py-3 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {formatDateShort(lead.createdAt)}
                    </td>
                    <td className="px-3.5 py-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatDateShort(lead.contactedAt)}
                    </td>
                    <td className="px-3.5 py-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatDateShort(lead.qualifiedAt)}
                    </td>
                    <td className="px-3.5 py-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatDateShort(lead.proposalAt)}
                    </td>
                    <td className="px-3.5 py-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatDateShort(lead.negotiationAt)}
                    </td>
                    <td className="px-3.5 py-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      {formatDateShort(lead.closedAt)}
                    </td>
                    <td className="px-5 py-3 text-[11px] text-slate-400 whitespace-nowrap">
                      {formatTimestamp(lead.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
