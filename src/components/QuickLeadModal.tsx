import React, { useEffect, useState } from 'react';
import {
  Building2,
  Calendar,
  FileText,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  TrendingUp,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  COMMON_LOCATIONS,
  CURRENCY_CONFIG,
  CurrencyCode,
  LEAD_STAGES,
  Lead,
  LeadFormInput,
  LeadStage,
  LeadType,
} from '../types';
import { formatCurrency, todayISO } from '../utils/format';

interface QuickLeadModalProps {
  open: boolean;
  editingLead?: Lead | null;
  defaultLeadType?: LeadType;
  currency: CurrencyCode;
  onClose: () => void;
  onSave: (data: LeadFormInput, existingId?: string) => void;
}

const EMP_PRESETS = [10, 25, 50, 100, 250, 500];

export const QuickLeadModal: React.FC<QuickLeadModalProps> = ({
  open,
  editingLead,
  defaultLeadType = 'New',
  currency,
  onClose,
  onSave,
}) => {
  const [clientName, setClientName] = useState('');
  const [leadType, setLeadType] = useState<LeadType>(defaultLeadType);
  const [location, setLocation] = useState('');
  const [employeeCount, setEmployeeCount] = useState('');
  const [approximateCost, setApproximateCost] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');
  const [stage, setStage] = useState<LeadStage>('New');
  const [createdAt, setCreatedAt] = useState(todayISO());
  const [contactedAt, setContactedAt] = useState('');
  const [qualifiedAt, setQualifiedAt] = useState('');
  const [proposalAt, setProposalAt] = useState('');
  const [negotiationAt, setNegotiationAt] = useState('');
  const [closedAt, setClosedAt] = useState('');
  const [remark, setRemark] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (editingLead) {
      setClientName(editingLead.clientName);
      setLeadType(editingLead.leadType);
      setLocation(editingLead.location || '');
      setEmployeeCount(String(editingLead.employeeCount || ''));
      setApproximateCost(String(editingLead.approximateCost || ''));
      setContactPerson(editingLead.contactPerson);
      setContactNumber(editingLead.contactNumber);
      setEmail(editingLead.email || '');
      setStage(editingLead.stage);
      setCreatedAt(editingLead.createdAt || todayISO());
      setContactedAt(editingLead.contactedAt || '');
      setQualifiedAt(editingLead.qualifiedAt || '');
      setProposalAt(editingLead.proposalAt || '');
      setNegotiationAt(editingLead.negotiationAt || '');
      setClosedAt(editingLead.closedAt || '');
      setRemark(editingLead.remark || '');
    } else {
      setClientName('');
      setLeadType(defaultLeadType);
      setLocation('');
      setEmployeeCount('');
      setApproximateCost('');
      setContactPerson('');
      setContactNumber('');
      setEmail('');
      setStage('New');
      setCreatedAt(todayISO());
      setContactedAt('');
      setQualifiedAt('');
      setProposalAt('');
      setNegotiationAt('');
      setClosedAt('');
      setRemark('');
    }
    setErrors({});
  }, [open, editingLead, defaultLeadType]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const costNum = Number(approximateCost) || 0;
  const currencySymbol = CURRENCY_CONFIG[currency].symbol;

  const handleStageChange = (nextStage: LeadStage) => {
    setStage(nextStage);
    const today = todayISO();
    if (nextStage === 'Contacted' && !contactedAt) setContactedAt(today);
    if (nextStage === 'Qualified' && !qualifiedAt) setQualifiedAt(today);
    if (nextStage === 'Proposal' && !proposalAt) setProposalAt(today);
    if (nextStage === 'Negotiation' && !negotiationAt) setNegotiationAt(today);
    if ((nextStage === 'Closed Won' || nextStage === 'Closed Lost') && !closedAt) {
      setClosedAt(today);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!clientName.trim()) nextErrors.clientName = 'Please enter client name';
    if (contactNumber.trim() && contactNumber.replace(/\D/g, '').length < 7) {
      nextErrors.contactNumber = 'Enter a valid number or leave blank';
    }
    if (!approximateCost || Number(approximateCost) <= 0) {
      nextErrors.approximateCost = 'Enter approximate cost greater than 0';
    }
    if (employeeCount !== '' && Number(employeeCount) < 0) {
      nextErrors.employeeCount = 'Must be 0 or higher';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave(
      {
        clientName: clientName.trim(),
        leadType,
        location: location.trim() || undefined,
        employeeCount: Math.max(0, Math.round(Number(employeeCount) || 0)),
        approximateCost: Math.max(0, Math.round(Number(approximateCost) || 0)),
        contactPerson: contactPerson.trim(),
        contactNumber: contactNumber.trim(),
        email: email.trim() || undefined,
        stage,
        createdAt: createdAt || todayISO(),
        contactedAt: contactedAt || undefined,
        qualifiedAt: qualifiedAt || undefined,
        proposalAt: proposalAt || undefined,
        negotiationAt: negotiationAt || undefined,
        closedAt:
          stage === 'Closed Won' || stage === 'Closed Lost'
            ? closedAt || todayISO()
            : closedAt || undefined,
        remark: remark.trim(),
      },
      editingLead?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm animate-fade-in sm:items-center sm:justify-end sm:p-0"
      onClick={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl animate-slide-up dark:bg-surface-cardDark sm:h-full sm:max-h-screen sm:max-w-[540px] sm:rounded-l-3xl sm:rounded-tr-none sm:animate-slide-in-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle bar on mobile */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="h-1.5 w-12 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {editingLead ? 'Edit Lead Details' : 'Add New Lead'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {editingLead
                ? `Updating ${editingLead.id} · ${editingLead.clientName}`
                : 'Capture client details quickly to track sales & conversion.'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            {/* Lead Type Segmented Toggle */}
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Lead Type
              </label>
              <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setLeadType('New')}
                  className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                    leadType === 'New'
                      ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                  New Client
                </button>
                <button
                  type="button"
                  onClick={() => setLeadType('Upselling')}
                  className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                    leadType === 'Upselling'
                      ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-900 dark:text-emerald-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <TrendingUp className="h-4 w-4" />
                  Upselling
                </button>
              </div>
            </div>

            {/* Client Name & Location */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  <Building2 className="h-4 w-4 text-brand-500" />
                  Client Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => {
                    setClientName(e.target.value);
                    if (errors.clientName) setErrors((p) => ({ ...p, clientName: '' }));
                  }}
                  placeholder="e.g. Acme Technologies Pvt Ltd"
                  className="input-field"
                  autoFocus
                />
                {errors.clientName && (
                  <p className="mt-1 text-xs font-medium text-rose-500">{errors.clientName}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  <MapPin className="h-4 w-4 text-rose-500" />
                  Client Location <span className="text-xs font-normal text-slate-400">(city / region)</span>
                </label>
                <input
                  type="text"
                  list="leadpulse-locations"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Mumbai, Bengaluru, Delhi NCR..."
                  className="input-field"
                />
                <datalist id="leadpulse-locations">
                  {COMMON_LOCATIONS.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {COMMON_LOCATIONS.slice(0, 6).map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setLocation(city)}
                      className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition ${
                        location === city
                          ? 'border-rose-400 bg-rose-50 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-300'
                          : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Approximate Cost & Employee Count */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-200">
                  <span>
                    Approximate Cost <span className="text-rose-500">*</span>
                  </span>
                  {costNum > 0 && (
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(costNum, currency, true)}
                    </span>
                  )}
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                    {currencySymbol}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={approximateCost}
                    onChange={(e) => {
                      setApproximateCost(e.target.value);
                      if (errors.approximateCost)
                        setErrors((p) => ({ ...p, approximateCost: '' }));
                    }}
                    placeholder="250000"
                    className="input-field pl-8"
                  />
                </div>
                {errors.approximateCost && (
                  <p className="mt-1 text-xs font-medium text-rose-500">
                    {errors.approximateCost}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  <Users className="h-4 w-4 text-slate-400" />
                  Employee Count
                </label>
                <input
                  type="number"
                  min="0"
                  value={employeeCount}
                  onChange={(e) => setEmployeeCount(e.target.value)}
                  placeholder="e.g. 120"
                  className="input-field"
                />
                {errors.employeeCount && (
                  <p className="mt-1 text-xs font-medium text-rose-500">
                    {errors.employeeCount}
                  </p>
                )}
              </div>
            </div>

            {/* Quick Employee Presets */}
            <div className="-mt-2 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-medium text-slate-400">Quick team size:</span>
              {EMP_PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setEmployeeCount(String(n))}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    Number(employeeCount) === n
                      ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/20 dark:text-brand-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>

            {/* Contact Person & Number (Optional) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  <User className="h-4 w-4 text-slate-400" />
                  Point of Contact <span className="text-xs font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  type="text"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="Full name"
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  <Phone className="h-4 w-4 text-slate-400" />
                  Contact Number <span className="text-xs font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  type="tel"
                  value={contactNumber}
                  onChange={(e) => {
                    setContactNumber(e.target.value);
                    if (errors.contactNumber)
                      setErrors((p) => ({ ...p, contactNumber: '' }));
                  }}
                  placeholder="+91 98765 43210"
                  className="input-field"
                />
                {errors.contactNumber && (
                  <p className="mt-1 text-xs font-medium text-rose-500">
                    {errors.contactNumber}
                  </p>
                )}
              </div>
            </div>

            {/* Remark */}
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                <FileText className="h-4 w-4 text-slate-400" />
                Remark / Notes
              </label>
              <textarea
                rows={3}
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="Requirements, follow-up schedule, pricing notes, or next steps..."
                className="input-field resize-none"
              />
            </div>

            {/* Stage & Dates section */}
            <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/50">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Pipeline Status & Tracking
              </p>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Pipeline Stage
                  </label>
                  <select
                    value={stage}
                    onChange={(e) => handleStageChange(e.target.value as LeadStage)}
                    className="input-field py-2"
                  >
                    {LEAD_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    Lead Date
                  </label>
                  <input
                    type="date"
                    value={createdAt}
                    onChange={(e) => setCreatedAt(e.target.value)}
                    className="input-field py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <Calendar className="h-3.5 w-3.5 text-sky-500" />
                    Contacted Date
                  </label>
                  <input
                    type="date"
                    value={contactedAt}
                    onChange={(e) => setContactedAt(e.target.value)}
                    className="input-field py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <Calendar className="h-3.5 w-3.5 text-amber-500" />
                    Proposal Shared Date
                  </label>
                  <input
                    type="date"
                    value={proposalAt}
                    onChange={(e) => setProposalAt(e.target.value)}
                    className="input-field py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <Calendar className="h-3.5 w-3.5 text-emerald-500" />
                    Close Date
                  </label>
                  <input
                    type="date"
                    value={closedAt}
                    onChange={(e) => setClosedAt(e.target.value)}
                    className="input-field py-2"
                  />
                </div>

                <div className={stage === 'Closed Won' || stage === 'Closed Lost' ? '' : 'sm:col-span-2'}>
                  <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    Email <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@company.com"
                    className="input-field py-2"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-white px-5 py-4 pb-safe dark:border-slate-800 dark:bg-surface-cardDark sm:px-6">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary min-w-[140px]">
              {editingLead ? 'Save Changes' : 'Add Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
