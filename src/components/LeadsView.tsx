import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Copy,
  Download,
  Edit3,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  CurrencyCode,
  LEAD_STAGES,
  Lead,
  LeadStage,
  LeadType,
} from '../types';
import {
  formatCurrency,
  formatDateShort,
  sanitizePhoneForTel,
  sanitizePhoneForWhatsApp,
} from '../utils/format';
import { LeadTypeBadge, StageBadge } from './Badge';

interface LeadsViewProps {
  leads: Lead[];
  currency: CurrencyCode;
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  onAddLead: (type?: LeadType) => void;
  onEditLead: (lead: Lead) => void;
  onDeleteLead: (lead: Lead) => void;
  onDuplicateLead: (lead: Lead) => void;
  onStageChange: (id: string, stage: LeadStage) => void;
  onExportCSV: () => void;
}

type SortKey = 'createdAt' | 'approximateCost' | 'employeeCount' | 'clientName';

export const LeadsView: React.FC<LeadsViewProps> = ({
  leads,
  currency,
  globalSearch,
  onGlobalSearchChange,
  onAddLead,
  onEditLead,
  onDeleteLead,
  onDuplicateLead,
  onStageChange,
  onExportCSV,
}) => {
  const [stageFilter, setStageFilter] = useState<'All' | LeadStage>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | LeadType>('All');
  const [locationFilter, setLocationFilter] = useState<string>('All');
  const [sortKey, setSortKey] = useState<SortKey>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const locations = useMemo(() => {
    const set = new Set<string>();
    leads.forEach((l) => {
      const loc = (l.location || '').trim();
      if (loc) set.add(loc);
    });
    return Array.from(set).sort();
  }, [leads]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'clientName' ? 'asc' : 'desc');
    }
  };

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return leads
      .filter((l) => {
        if (stageFilter !== 'All' && l.stage !== stageFilter) return false;
        if (typeFilter !== 'All' && l.leadType !== typeFilter) return false;
        if (locationFilter !== 'All' && ((l.location || '').trim() || 'Unspecified') !== locationFilter) {
          return false;
        }
        if (!q) return true;
        return (
          l.clientName.toLowerCase().includes(q) ||
          (l.location || '').toLowerCase().includes(q) ||
          l.contactPerson.toLowerCase().includes(q) ||
          l.contactNumber.toLowerCase().includes(q) ||
          l.remark.toLowerCase().includes(q) ||
          l.id.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const mult = sortDir === 'asc' ? 1 : -1;
        if (sortKey === 'clientName') {
          return a.clientName.localeCompare(b.clientName) * mult;
        }
        if (sortKey === 'createdAt') {
          return (a.createdAt || '').localeCompare(b.createdAt || '') * mult;
        }
        return (a[sortKey] - b[sortKey]) * mult;
      });
  }, [leads, globalSearch, stageFilter, typeFilter, locationFilter, sortKey, sortDir]);

  const totalValue = filtered.reduce((s, l) => s + l.approximateCost, 0);
  const wonValue = filtered
    .filter((l) => l.stage === 'Closed Won')
    .reduce((s, l) => s + l.approximateCost, 0);

  const hasFilters =
    stageFilter !== 'All' ||
    typeFilter !== 'All' ||
    locationFilter !== 'All' ||
    globalSearch.trim() !== '';

  return (
    <div className="space-y-5 pb-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Leads Directory
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Showing <span className="font-bold text-slate-700 dark:text-slate-200">{filtered.length}</span> leads · Total value{' '}
            <span className="font-bold text-slate-700 dark:text-slate-200">
              {formatCurrency(totalValue, currency, true)}
            </span>{' '}
            · Won{' '}
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(wonValue, currency, true)}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={onExportCSV} className="btn-secondary">
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button onClick={() => onAddLead('New')} className="btn-primary">
            <Plus className="h-4 w-4" />
            New Lead
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="card p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => onGlobalSearchChange(e.target.value)}
              placeholder="Search client, contact person, number, remark..."
              className="input-field pl-10 pr-9"
            />
            {globalSearch && (
              <button
                onClick={() => onGlobalSearchChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'All' | LeadType)}
              className="input-field w-auto min-w-[130px] py-2.5"
            >
              <option value="All">All Types</option>
              <option value="New">New Client</option>
              <option value="Upselling">Upselling</option>
            </select>

            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as 'All' | LeadStage)}
              className="input-field w-auto min-w-[145px] py-2.5"
            >
              <option value="All">All Stages</option>
              {LEAD_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="input-field w-auto min-w-[140px] py-2.5"
            >
              <option value="All">All Locations</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                onClick={() => {
                  setStageFilter('All');
                  setTypeFilter('All');
                  setLocationFilter('All');
                  onGlobalSearchChange('');
                }}
                className="btn-ghost text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
            <Users className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
            No matching leads found
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Try adjusting your filters or capture a new lead to grow your pipeline.
          </p>
          <button onClick={() => onAddLead('New')} className="btn-primary mt-5">
            <Plus className="h-4 w-4" />
            Add New Lead
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="card hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">
                      <button
                        onClick={() => toggleSort('clientName')}
                        className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-white"
                      >
                        Client <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-3.5 py-3.5">Type</th>
                    <th className="px-3.5 py-3.5">Location</th>
                    <th className="px-3.5 py-3.5">Point of Contact</th>
                    <th className="px-3.5 py-3.5">
                      <button
                        onClick={() => toggleSort('employeeCount')}
                        className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-white"
                      >
                        Employees <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-3.5 py-3.5">
                      <button
                        onClick={() => toggleSort('approximateCost')}
                        className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-white"
                      >
                        Approx. Cost <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-3.5 py-3.5">Stage</th>
                    <th className="px-3.5 py-3.5">
                      <button
                        onClick={() => toggleSort('createdAt')}
                        className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-white"
                      >
                        Date <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filtered.map((lead) => (
                    <tr
                      key={lead.id}
                      className="group transition-colors hover:bg-indigo-50/30 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-start gap-2">
                          <div className="min-w-0">
                            <button
                              onClick={() => onEditLead(lead)}
                              className="font-bold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                            >
                              {lead.clientName}
                            </button>
                            <p className="max-w-[240px] truncate text-xs text-slate-400">
                              {lead.remark || 'No remark added'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3.5 py-3.5">
                        <LeadTypeBadge type={lead.leadType} />
                      </td>
                      <td className="px-3.5 py-3.5">
                        {lead.location ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            <MapPin className="h-3.5 w-3.5 text-rose-400" />
                            {lead.location}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-3.5 py-3.5">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          {lead.contactPerson || '—'}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <span>{lead.contactNumber || 'No number'}</span>
                        </div>
                      </td>
                      <td className="px-3.5 py-3.5 font-medium text-slate-700 dark:text-slate-300">
                        {lead.employeeCount}
                      </td>
                      <td className="px-3.5 py-3.5 font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatCurrency(lead.approximateCost, currency)}
                      </td>
                      <td className="px-3.5 py-3.5">
                        <select
                          value={lead.stage}
                          onChange={(e) =>
                            onStageChange(lead.id, e.target.value as LeadStage)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          {LEAD_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3.5 py-3.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatDateShort(lead.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-0.5">
                          {lead.contactNumber && (
                            <>
                              <a
                                href={`tel:${sanitizePhoneForTel(lead.contactNumber)}`}
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-500/20"
                                title="Call"
                              >
                                <Phone className="h-4 w-4" />
                              </a>
                              <a
                                href={`https://wa.me/${sanitizePhoneForWhatsApp(lead.contactNumber)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-green-50 hover:text-green-600 dark:hover:bg-green-500/20"
                                title="WhatsApp"
                              >
                                <MessageCircle className="h-4 w-4" />
                              </a>
                            </>
                          )}
                          <button
                            onClick={() => onEditLead(lead)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/20"
                            title="Edit"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => onDuplicateLead(lead)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                            title="Duplicate"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => onDeleteLead(lead)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Card Grid */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:hidden">
            {filtered.map((lead) => (
              <div key={lead.id} className="card card-hover flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <LeadTypeBadge type={lead.leadType} />
                      <StageBadge stage={lead.stage} />
                    </div>
                    <h3 className="mt-2 truncate text-base font-bold text-slate-900 dark:text-white">
                      {lead.clientName}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {lead.contactPerson || 'No contact'} · {lead.employeeCount} emp
                      {lead.location ? ` · ${lead.location}` : ''}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-base font-extrabold text-slate-900 dark:text-white">
                      {formatCurrency(lead.approximateCost, currency, true)}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {formatDateShort(lead.createdAt)}
                    </p>
                  </div>
                </div>

                {lead.remark && (
                  <p className="line-clamp-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
                    {lead.remark}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <select
                    value={lead.stage}
                    onChange={(e) =>
                      onStageChange(lead.id, e.target.value as LeadStage)
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    {LEAD_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1">
                    {lead.contactNumber && (
                      <>
                        <a
                          href={`tel:${sanitizePhoneForTel(lead.contactNumber)}`}
                          className="rounded-lg bg-emerald-50 p-2 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                          aria-label="Call"
                        >
                          <Phone className="h-4 w-4" />
                        </a>
                        <a
                          href={`https://wa.me/${sanitizePhoneForWhatsApp(lead.contactNumber)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg bg-green-50 p-2 text-green-700 dark:bg-green-500/15 dark:text-green-300"
                          aria-label="WhatsApp"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                      </>
                    )}
                    <button
                      onClick={() => onEditLead(lead)}
                      className="rounded-lg bg-indigo-50 p-2 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                      aria-label="Edit"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => onDeleteLead(lead)}
                      className="rounded-lg bg-rose-50 p-2 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
