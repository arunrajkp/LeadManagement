import React, { useState } from 'react';
import { MapPin, Phone, Plus, Users } from 'lucide-react';
import {
  CurrencyCode,
  LEAD_STAGES,
  Lead,
  LeadStage,
  LeadType,
  STAGE_META,
} from '../types';
import { formatCurrency, sanitizePhoneForTel } from '../utils/format';
import { LeadTypeBadge } from './Badge';

interface PipelineViewProps {
  leads: Lead[];
  currency: CurrencyCode;
  onAddLead: (type?: LeadType) => void;
  onEditLead: (lead: Lead) => void;
  onStageChange: (id: string, stage: LeadStage) => void;
}

export const PipelineView: React.FC<PipelineViewProps> = ({
  leads,
  currency,
  onAddLead,
  onEditLead,
  onStageChange,
}) => {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);

  const handleDrop = (stage: LeadStage) => {
    if (draggingId) {
      onStageChange(draggingId, stage);
    }
    setDraggingId(null);
    setDragOverStage(null);
  };

  return (
    <div className="space-y-5 pb-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Sales Pipeline Board
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Drag and drop deals between stages on Windows, or use the quick stage selector on mobile.
          </p>
        </div>
        <button onClick={() => onAddLead('New')} className="btn-primary w-fit">
          <Plus className="h-4 w-4" />
          Add Lead
        </button>
      </div>

      {/* Horizontal scrollable Kanban board */}
      <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory">
        {LEAD_STAGES.map((stage) => {
          const items = leads.filter((l) => l.stage === stage);
          const stageValue = items.reduce((s, l) => s + l.approximateCost, 0);
          const meta = STAGE_META[stage];
          const isOver = dragOverStage === stage;

          return (
            <div
              key={stage}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverStage(stage);
              }}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={() => handleDrop(stage)}
              className={`flex min-w-[275px] max-w-[300px] shrink-0 snap-start flex-col rounded-2xl border p-3 transition-all ${
                isOver
                  ? 'border-brand-500 bg-indigo-50/70 ring-2 ring-brand-500/20 dark:bg-brand-500/10'
                  : 'border-slate-200/80 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/50'
              }`}
            >
              {/* Column Header */}
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: meta.color }}
                  />
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                    {stage}
                  </h3>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600 shadow-sm dark:bg-slate-800 dark:text-slate-300">
                    {items.length}
                  </span>
                </div>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {formatCurrency(stageValue, currency, true)}
                </span>
              </div>

              {/* Cards */}
              <div className="flex flex-1 flex-col gap-2.5 min-h-[220px]">
                {items.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300/80 p-4 text-center text-xs font-medium text-slate-400 dark:border-slate-700">
                    Drop leads here
                  </div>
                ) : (
                  items.map((lead) => (
                    <div
                      key={lead.id}
                      draggable
                      onDragStart={() => setDraggingId(lead.id)}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOverStage(null);
                      }}
                      className={`cursor-grab rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-sm transition hover:border-brand-300 hover:shadow-md active:cursor-grabbing dark:border-slate-700/80 dark:bg-surface-cardDark ${
                        draggingId === lead.id ? 'opacity-50 scale-[0.98]' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <LeadTypeBadge type={lead.leadType} />
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {formatCurrency(lead.approximateCost, currency, true)}
                        </span>
                      </div>

                      <button
                        onClick={() => onEditLead(lead)}
                        className="mt-2 block w-full text-left text-sm font-bold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                      >
                        {lead.clientName}
                      </button>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="truncate">{lead.contactPerson || 'No contact'}</span>
                        <span>·</span>
                        <span className="inline-flex shrink-0 items-center gap-0.5">
                          <Users className="h-3 w-3" /> {lead.employeeCount}
                        </span>
                        {lead.location && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 text-rose-500 dark:text-rose-400">
                            <MapPin className="h-3 w-3" /> {lead.location}
                          </span>
                        )}
                      </div>

                      {lead.remark && (
                        <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                          {lead.remark}
                        </p>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                        <select
                          value={lead.stage}
                          onChange={(e) =>
                            onStageChange(lead.id, e.target.value as LeadStage)
                          }
                          aria-label={`Change stage for ${lead.clientName}`}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          {LEAD_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        {lead.contactNumber && (
                          <a
                            href={`tel:${sanitizePhoneForTel(lead.contactNumber)}`}
                            className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300"
                            title={`Call ${lead.contactNumber}`}
                          >
                            <Phone className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
