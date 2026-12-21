import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BellRing,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Download,
  History,
  Kanban,
  LayoutDashboard,
  Mail,
  MessageCircle,
  Moon,
  Plus,
  Search,
  Settings,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import {
  AppSettings,
  CURRENCY_CONFIG,
  Lead,
  LeadFormInput,
  LeadStage,
  LeadStatusLog,
  LeadType,
  NavPage,
  SupabaseConfig,
} from './types';
import { SEED_LEADS, SEED_STATUS_LOGS } from './data/seedLeads';
import {
  exportLeadsToCSV,
  exportStatusLogsToCSV,
  loadLeads,
  loadSettings,
  loadStatusLogs,
  saveLeads,
  saveSettings,
  saveStatusLogs,
} from './utils/storage';
import {
  clearAllLeadsInSupabase,
  deleteLeadInSupabase,
  fetchLeadsFromSupabase,
  getSupabaseClient,
  resolveSupabaseConfig,
  upsertLeadInSupabase,
  upsertManyLeadsInSupabase,
} from './lib/supabase';
import { sanitizePhoneForWhatsApp, todayISO } from './utils/format';
import { computeDueFollowUps, renderFollowUpMessage } from './utils/analytics';
import { DashboardView } from './components/DashboardView';
import { LeadsView } from './components/LeadsView';
import { PipelineView } from './components/PipelineView';
import { ActivityLogsView } from './components/ActivityLogsView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { QuickLeadModal } from './components/QuickLeadModal';
import { ConfirmModal } from './components/ConfirmModal';
import { ToastContainer, ToastMessage } from './components/Toast';

const NAV_ITEMS: { id: NavPage; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'leads', label: 'Leads', icon: Users },
  { id: 'pipeline', label: 'Pipeline', icon: Kanban },
  { id: 'logs', label: 'Logs', icon: History },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [leads, setLeads] = useState<Lead[]>(() => loadLeads());
  const [statusLogs, setStatusLogs] = useState<LeadStatusLog[]>(() => loadStatusLogs());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [page, setPage] = useState<NavPage>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  // Quick Add / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [defaultLeadType, setDefaultLeadType] = useState<LeadType>('New');
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [alertMenuOpen, setAlertMenuOpen] = useState(false);
  const quickMenuRef = useRef<HTMLDivElement>(null);
  const alertMenuRef = useRef<HTMLDivElement>(null);

  // Confirm modal state
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Confirm',
    onConfirm: () => {},
  });

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Supabase live sync state
  const [supabaseStatus, setSupabaseStatus] = useState<'local' | 'connected' | 'syncing' | 'error'>('local');
  const [supabaseError, setSupabaseError] = useState<string | undefined>(undefined);
  const activeSupabase = useMemo(() => resolveSupabaseConfig(settings.supabase), [settings.supabase]);

  const notify = useCallback((message: string, tone: 'success' | 'info' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Persist leads, status logs & settings
  useEffect(() => {
    saveLeads(leads);
  }, [leads]);

  useEffect(() => {
    saveStatusLogs(statusLogs);
  }, [statusLogs]);

  useEffect(() => {
    saveSettings(settings);
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings]);

  // Initial pull + realtime sync from Supabase when configured & enabled
  useEffect(() => {
    if (!activeSupabase.enabled || !activeSupabase.url || !activeSupabase.anonKey) {
      setSupabaseStatus('local');
      setSupabaseError(undefined);
      return;
    }

    let cancelled = false;
    const syncInitial = async () => {
      setSupabaseStatus('syncing');
      const { data, error } = await fetchLeadsFromSupabase(activeSupabase);
      if (cancelled) return;
      if (error) {
        setSupabaseStatus('error');
        setSupabaseError(error);
        return;
      }
      setSupabaseStatus('connected');
      setSupabaseError(undefined);
      setLeads(data);
    };
    syncInitial();

    const client = getSupabaseClient(activeSupabase);
    const channel = client
      ?.channel('leadpulse-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'leads' },
        async () => {
          const { data, error } = await fetchLeadsFromSupabase(activeSupabase);
          if (!cancelled && !error) {
            setLeads(data);
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      if (channel && client) {
        client.removeChannel(channel);
      }
    };
  }, [activeSupabase.enabled, activeSupabase.url, activeSupabase.anonKey]);

  // Keyboard shortcut: press N to add a new lead when not typing in inputs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (!isTyping && !modalOpen && e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setEditingLead(null);
        setDefaultLeadType('New');
        setModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  // Close dropdown menus on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (quickMenuRef.current && !quickMenuRef.current.contains(e.target as Node)) {
        setQuickMenuOpen(false);
      }
      if (alertMenuRef.current && !alertMenuRef.current.contains(e.target as Node)) {
        setAlertMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const openNewLead = useCallback((type: LeadType = 'New') => {
    setEditingLead(null);
    setDefaultLeadType(type);
    setQuickMenuOpen(false);
    setModalOpen(true);
  }, []);

  const openEditLead = useCallback((lead: Lead) => {
    setEditingLead(lead);
    setModalOpen(true);
  }, []);

  const appendStatusLog = useCallback(
    (lead: Lead, fromStage: LeadStage | 'Created', toStage: LeadStage, note?: string) => {
      const nowIso = new Date().toISOString();
      const entry: LeadStatusLog = {
        id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        leadId: lead.id,
        clientName: lead.clientName,
        location: lead.location,
        leadType: lead.leadType,
        fromStage,
        toStage,
        approximateCost: lead.approximateCost,
        note: note || undefined,
        changedAt: nowIso,
        eventDate: todayISO(),
      };
      setStatusLogs((prev) => [entry, ...prev]);
    },
    []
  );

  const handleSaveLead = useCallback(
    (data: LeadFormInput, existingId?: string) => {
      const now = new Date().toISOString();
      const today = todayISO();
      let savedLead: Lead | null = null;
      if (existingId) {
        const previous = leads.find((l) => l.id === existingId);
        setLeads((prev) =>
          prev.map((l) => {
            if (l.id !== existingId) return l;
            savedLead = { ...l, ...data, updatedAt: now };
            return savedLead;
          })
        );
        if (previous && savedLead && previous.stage !== data.stage) {
          appendStatusLog(savedLead, previous.stage, data.stage, data.remark);
        }
        notify(`Updated "${data.clientName}"`);
      } else {
        const nextNum = 1001 + leads.length + Math.floor(Math.random() * 90);
        const newLead: Lead = {
          id: `LP-${nextNum}`,
          ...data,
          contactedAt: data.contactedAt || (data.stage === 'Contacted' ? today : undefined),
          qualifiedAt: data.qualifiedAt || (data.stage === 'Qualified' ? today : undefined),
          proposalAt: data.proposalAt || (data.stage === 'Proposal' ? today : undefined),
          negotiationAt: data.negotiationAt || (data.stage === 'Negotiation' ? today : undefined),
          updatedAt: now,
        };
        savedLead = newLead;
        setLeads((prev) => [newLead, ...prev]);
        appendStatusLog(newLead, 'Created', newLead.stage, newLead.remark || 'Lead created');
        notify(`Added "${data.clientName}" (${data.leadType})`);
      }

      if (savedLead && activeSupabase.enabled) {
        upsertLeadInSupabase(savedLead, activeSupabase).then(({ error }) => {
          if (error) {
            setSupabaseStatus('error');
            setSupabaseError(error);
            notify(`Saved locally — Supabase sync failed: ${error}`, 'info');
          } else {
            setSupabaseStatus('connected');
            setSupabaseError(undefined);
          }
        });
      }
    },
    [leads, notify, activeSupabase, appendStatusLog]
  );

  const handleQuickStageChange = useCallback(
    (id: string, stage: LeadStage) => {
      const now = new Date().toISOString();
      const today = todayISO();
      let updatedLead: Lead | null = null;
      let prevStage: LeadStage | null = null;
      setLeads((prev) =>
        prev.map((l) => {
          if (l.id !== id) return l;
          prevStage = l.stage;
          const isClosing = stage === 'Closed Won' || stage === 'Closed Lost';
          updatedLead = {
            ...l,
            stage,
            contactedAt: stage === 'Contacted' ? l.contactedAt || today : l.contactedAt,
            qualifiedAt: stage === 'Qualified' ? l.qualifiedAt || today : l.qualifiedAt,
            proposalAt: stage === 'Proposal' ? l.proposalAt || today : l.proposalAt,
            negotiationAt: stage === 'Negotiation' ? l.negotiationAt || today : l.negotiationAt,
            closedAt: isClosing ? l.closedAt || today : l.closedAt,
            updatedAt: now,
          };
          return updatedLead;
        })
      );
      if (updatedLead && prevStage && prevStage !== stage) {
        appendStatusLog(updatedLead, prevStage, stage, `Stage changed to ${stage}`);
      }
      notify(`Moved lead to ${stage}`, stage === 'Closed Won' ? 'success' : 'info');
      if (updatedLead && activeSupabase.enabled) {
        upsertLeadInSupabase(updatedLead, activeSupabase).then(({ error }) => {
          if (error) {
            setSupabaseStatus('error');
            setSupabaseError(error);
          }
        });
      }
    },
    [notify, activeSupabase, appendStatusLog]
  );

  const handleMarkReminderSent = useCallback(
    (id: string) => {
      const today = todayISO();
      const now = new Date().toISOString();
      let updated: Lead | null = null;
      setLeads((prev) =>
        prev.map((l) => {
          if (l.id !== id) return l;
          updated = {
            ...l,
            lastReminderSentAt: today,
            reminderCount: (l.reminderCount || 0) + 1,
            updatedAt: now,
          };
          return updated;
        })
      );
      if (updated) {
        const u = updated as Lead;
        appendStatusLog(u, u.stage, u.stage, `Follow-up reminder sent (#${u.reminderCount})`);
        const webhookUrl = settings.followUp?.webhookUrl?.trim();
        if (webhookUrl) {
          fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              leadId: u.id,
              clientName: u.clientName,
              contactPerson: u.contactPerson,
              contactNumber: u.contactNumber,
              email: u.email,
              stage: u.stage,
              reminderCount: u.reminderCount,
              sentAt: now,
            }),
          }).catch(() => {});
        }
        notify(`Reminder logged for "${u.clientName}" — next in ${settings.followUp?.reminderDays ?? 10} days`);
      }
    },
    [appendStatusLog, notify, settings.followUp?.reminderDays, settings.followUp?.webhookUrl]
  );

  const handleDuplicateLead = useCallback(
    (lead: Lead) => {
      const copy: Lead = {
        ...lead,
        id: `LP-${Date.now().toString().slice(-5)}`,
        clientName: `${lead.clientName} (Copy)`,
        stage: 'New',
        createdAt: todayISO(),
        closedAt: undefined,
        updatedAt: new Date().toISOString(),
      };
      setLeads((prev) => [copy, ...prev]);
      notify(`Duplicated "${lead.clientName}"`, 'info');
      if (activeSupabase.enabled) {
        upsertLeadInSupabase(copy, activeSupabase);
      }
    },
    [notify, activeSupabase]
  );

  const requestDeleteLead = useCallback(
    (lead: Lead) => {
      setConfirmState({
        open: true,
        title: 'Delete Lead?',
        description: `Remove "${lead.clientName}"${lead.contactPerson ? ` (${lead.contactPerson})` : ''} permanently from your CRM?`,
        confirmLabel: 'Delete Lead',
        onConfirm: () => {
          setLeads((prev) => prev.filter((l) => l.id !== lead.id));
          setConfirmState((s) => ({ ...s, open: false }));
          notify(`Deleted "${lead.clientName}"`, 'info');
          if (activeSupabase.enabled) {
            deleteLeadInSupabase(lead.id, activeSupabase);
          }
        },
      });
    },
    [notify, activeSupabase]
  );

  const handlePushToSupabase = useCallback(
    async (config: SupabaseConfig) => {
      setSupabaseStatus('syncing');
      const { error } = await upsertManyLeadsInSupabase(leads, config);
      if (error) {
        setSupabaseStatus('error');
        setSupabaseError(error);
        notify(`Push failed: ${error}`, 'info');
      } else {
        setSupabaseStatus('connected');
        setSupabaseError(undefined);
        notify(`Pushed ${leads.length} leads to Supabase!`);
      }
    },
    [leads, notify]
  );

  const handlePullFromSupabase = useCallback(
    async (config: SupabaseConfig) => {
      setSupabaseStatus('syncing');
      const { data, error } = await fetchLeadsFromSupabase(config);
      if (error) {
        setSupabaseStatus('error');
        setSupabaseError(error);
        notify(`Pull failed: ${error}`, 'info');
      } else {
        setSupabaseStatus('connected');
        setSupabaseError(undefined);
        setLeads(data);
        notify(`Pulled ${data.length} leads from Supabase!`);
      }
    },
    [notify]
  );

  const handleExportCSV = useCallback(() => {
    exportLeadsToCSV(leads);
    notify(`Exported ${leads.length} leads to CSV`);
  }, [leads, notify]);

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const activeLeadsCount = useMemo(
    () => leads.filter((l) => l.stage !== 'Closed Won' && l.stage !== 'Closed Lost').length,
    [leads]
  );

  const dueFollowUps = useMemo(
    () => computeDueFollowUps(leads, settings.followUp),
    [leads, settings.followUp]
  );

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (page !== 'leads') setPage('leads');
  };

  return (
    <div className="flex min-h-screen bg-surface-canvas text-slate-900 dark:bg-surface-dark dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 border-r border-slate-200/80 bg-white transition-all duration-200 dark:border-slate-800/80 dark:bg-surface-cardDark ${
          sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[248px]'
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-indigo-700 text-white shadow-sm">
              <Zap className="h-5 w-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="truncate">
                <p className="truncate text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {settings.companyName || 'LeadPulse CRM'}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                  Sales Suite
                </p>
              </div>
            )}
          </div>
          <button
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Quick Entry Button */}
        <div className="p-3">
          <button
            onClick={() => openNewLead('New')}
            className={`btn-primary w-full ${sidebarCollapsed ? 'px-0' : ''}`}
            title="Add New Lead (Shortcut: N)"
          >
            <Plus className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>New Lead</span>}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 px-3 py-2">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = page === id;
            return (
              <button
                key={id}
                onClick={() => setPage(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-indigo-50 text-brand-700 shadow-sm dark:bg-brand-500/15 dark:text-brand-300'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-white'
                } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
                title={sidebarCollapsed ? label : undefined}
              >
                <Icon className={`h-5 w-5 shrink-0 ${active ? 'text-brand-600 dark:text-brand-400' : ''}`} />
                {!sidebarCollapsed && (
                  <span className="flex-1 text-left">{label}</span>
                )}
                {!sidebarCollapsed && id === 'leads' && (
                  <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {activeLeadsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer Quick Hint */}
        {!sidebarCollapsed && (
          <div className="m-3 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-emerald-50/60 p-3.5 dark:border-indigo-500/20 dark:from-indigo-500/10 dark:to-emerald-500/10">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Speed Tip
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
              Press <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold dark:border-slate-600 dark:bg-slate-800">N</kbd> anywhere to quickly enter a new lead.
            </p>
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/70 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800/70 dark:bg-surface-cardDark/85 sm:px-6">
          {/* Mobile Brand */}
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-indigo-700 text-white shadow-sm">
              <Zap className="h-4 w-4" />
            </div>
            <span className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
              {settings.companyName || 'LeadPulse'}
            </span>
          </div>

          {/* Search (Desktop/Tablet) */}
          <form
            onSubmit={handleGlobalSearchSubmit}
            className="relative hidden max-w-md flex-1 md:block"
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              onFocus={() => {
                if (globalSearch.trim() && page !== 'leads') setPage('leads');
              }}
              placeholder="Search clients, contacts, phone, remarks..."
              className="w-full rounded-xl border border-slate-200/90 bg-slate-50/90 py-2 pl-10 pr-4 text-sm outline-none transition focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10 dark:border-slate-700 dark:bg-slate-900/70 dark:focus:bg-slate-900"
            />
          </form>

          {/* Header Actions */}
          <div className="flex items-center gap-2">
            {/* Supabase Cloud Status Pill */}
            <button
              onClick={() => setPage('settings')}
              className={`hidden items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition md:inline-flex ${
                supabaseStatus === 'connected'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : supabaseStatus === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
              title="Open Supabase Database settings"
            >
              <Cloud className="h-3.5 w-3.5" />
              {supabaseStatus === 'connected'
                ? 'Supabase'
                : supabaseStatus === 'syncing'
                  ? 'Syncing'
                  : supabaseStatus === 'error'
                    ? 'Sync Error'
                    : 'Local'}
            </button>

            {/* Currency Chip */}
            <button
              onClick={() => {
                const order = ['INR', 'USD', 'EUR'] as const;
                const next = order[(order.indexOf(settings.currency) + 1) % order.length];
                handleUpdateSettings({ currency: next });
                notify(`Currency switched to ${CURRENCY_CONFIG[next].label}`, 'info');
              }}
              className="hidden rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title="Click to switch currency"
            >
              {CURRENCY_CONFIG[settings.currency].label}
            </button>

            {/* Follow-Up Alert Bell (next to Light/Dark toggle) */}
            <div className="relative" ref={alertMenuRef}>
              <button
                onClick={() => setAlertMenuOpen((o) => !o)}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-amber-50 hover:text-amber-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-amber-500/20"
                aria-label="Follow-up alerts"
                title={`${dueFollowUps.length} follow-up alerts due`}
              >
                <BellRing className={`h-4 w-4 ${dueFollowUps.length > 0 ? 'text-amber-600 dark:text-amber-400' : ''}`} />
                {dueFollowUps.length > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-extrabold text-white shadow-sm">
                    {dueFollowUps.length}
                  </span>
                )}
              </button>

              {alertMenuOpen && (
                <div className="absolute right-0 mt-2 w-[340px] max-w-[92vw] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-slide-up dark:border-slate-700 dark:bg-surface-cardDark">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                    <div>
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        Follow-Up Alerts ({dueFollowUps.length})
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Open leads ≥ {settings.followUp?.reminderDays ?? 10} days
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setAlertMenuOpen(false);
                        setPage('reports');
                      }}
                      className="text-[11px] font-bold text-brand-600 hover:underline dark:text-brand-400"
                    >
                      View Report →
                    </button>
                  </div>

                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                    {dueFollowUps.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-slate-400">
                        All caught up! No follow-ups due right now.
                      </p>
                    ) : (
                      dueFollowUps.map((item) => {
                        const msg = renderFollowUpMessage(
                          settings.followUp?.messageTemplate ||
                            'Reminder: Follow up with {{clientName}} ({{stage}}).',
                          item.lead,
                          item.daysSinceReference
                        );
                        return (
                          <div
                            key={item.lead.id}
                            className="flex items-center justify-between gap-2 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                                {item.lead.clientName}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {item.lead.stage} · {item.daysSinceReference}d overdue
                                {item.lead.lastReminderSentAt ? ` · Last: ${item.lead.lastReminderSentAt}` : ''}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              {settings.followUp?.emailEnabled !== false && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const email = settings.followUp?.recipientEmail?.trim();
                                    if (!email) {
                                      setAlertMenuOpen(false);
                                      setPage('settings');
                                      return;
                                    }
                                    window.open(
                                      `mailto:${email}?subject=${encodeURIComponent(`Lead Follow-Up Reminder: ${item.lead.clientName}`)}&body=${encodeURIComponent(msg)}`,
                                      '_blank'
                                    );
                                    handleMarkReminderSent(item.lead.id);
                                  }}
                                  className="rounded-lg bg-indigo-50 p-1.5 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-300"
                                  title="Send to your official mail"
                                >
                                  <Mail className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {settings.followUp?.whatsappEnabled !== false && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const wa = settings.followUp?.recipientWhatsapp?.trim();
                                    if (!wa) {
                                      setAlertMenuOpen(false);
                                      setPage('settings');
                                      return;
                                    }
                                    window.open(
                                      `https://wa.me/${sanitizePhoneForWhatsApp(wa)}?text=${encodeURIComponent(msg)}`,
                                      '_blank',
                                      'noopener,noreferrer'
                                    );
                                    handleMarkReminderSent(item.lead.id);
                                  }}
                                  className="rounded-lg bg-green-50 p-1.5 text-green-700 hover:bg-green-100 dark:bg-green-500/20 dark:text-green-300"
                                  title="Send to your official WhatsApp"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleMarkReminderSent(item.lead.id)}
                                className="rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-300"
                              >
                                Done
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              onClick={() =>
                handleUpdateSettings({
                  theme: settings.theme === 'dark' ? 'light' : 'dark',
                })
              }
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              aria-label="Toggle dark mode"
              title="Toggle light/dark mode"
            >
              {settings.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Quick Add Dropdown Menu */}
            <div className="relative" ref={quickMenuRef}>
              <div className="flex items-center overflow-hidden rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 shadow-sm">
                <button
                  onClick={() => openNewLead('New')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10 sm:px-3.5 sm:text-sm"
                >
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">Quick Lead</span>
                  <span className="sm:hidden">Add</span>
                </button>
                <button
                  onClick={() => setQuickMenuOpen((o) => !o)}
                  className="border-l border-white/20 px-2 py-2 text-white transition hover:bg-white/10"
                  aria-label="More quick actions"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>

              {quickMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl animate-slide-up dark:border-slate-700 dark:bg-surface-cardDark">
                  <button
                    onClick={() => openNewLead('New')}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-800 hover:bg-indigo-50 hover:text-brand-700 dark:text-slate-100 dark:hover:bg-brand-500/15"
                  >
                    <Sparkles className="h-4 w-4 text-indigo-500" />
                    New Client Lead
                  </button>
                  <button
                    onClick={() => openNewLead('Upselling')}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-100 dark:hover:bg-emerald-500/15"
                  >
                    <TrendingUp className="h-4 w-4 text-emerald-500" />
                    Upselling Opportunity
                  </button>
                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  <button
                    onClick={() => {
                      setQuickMenuOpen(false);
                      handleExportCSV();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Download className="h-4 w-4 text-slate-400" />
                    Export Leads (CSV)
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-5 pb-24 sm:px-6 lg:pb-8">
          {page === 'dashboard' && (
            <DashboardView
              leads={leads}
              currency={settings.currency}
              monthlyTarget={settings.monthlyTarget}
              isDark={settings.theme === 'dark'}
              onQuickAddLead={openNewLead}
              onEditLead={openEditLead}
              onQuickStageChange={handleQuickStageChange}
              onExportCSV={handleExportCSV}
              onNavigate={setPage}
            />
          )}

          {page === 'leads' && (
            <LeadsView
              leads={leads}
              currency={settings.currency}
              globalSearch={globalSearch}
              onGlobalSearchChange={setGlobalSearch}
              onAddLead={openNewLead}
              onEditLead={openEditLead}
              onDeleteLead={requestDeleteLead}
              onDuplicateLead={handleDuplicateLead}
              onStageChange={handleQuickStageChange}
              onExportCSV={handleExportCSV}
            />
          )}

          {page === 'pipeline' && (
            <PipelineView
              leads={leads}
              currency={settings.currency}
              onAddLead={openNewLead}
              onEditLead={openEditLead}
              onStageChange={handleQuickStageChange}
            />
          )}

          {page === 'logs' && (
            <ActivityLogsView
              leads={leads}
              logs={statusLogs}
              currency={settings.currency}
              onEditLead={openEditLead}
              onExportLogsCSV={() => {
                exportStatusLogsToCSV(statusLogs);
                notify(`Exported ${statusLogs.length} status logs to CSV`);
              }}
            />
          )}

          {page === 'reports' && (
            <ReportsView
              leads={leads}
              statusLogs={statusLogs}
              currency={settings.currency}
              monthlyTarget={settings.monthlyTarget}
              companyName={settings.companyName}
              followUp={settings.followUp}
              isDark={settings.theme === 'dark'}
              onMarkReminderSent={handleMarkReminderSent}
              onEditLead={openEditLead}
              onNavigate={setPage}
              onExportCSV={handleExportCSV}
              onNotify={notify}
            />
          )}

          {page === 'settings' && (
            <SettingsView
              settings={settings}
              leads={leads}
              supabaseStatus={supabaseStatus}
              supabaseError={supabaseError}
              onUpdateSettings={handleUpdateSettings}
              onImportLeads={(imported) => {
                setLeads(imported);
                if (activeSupabase.enabled) {
                  upsertManyLeadsInSupabase(imported, activeSupabase);
                }
              }}
              onPushToSupabase={handlePushToSupabase}
              onPullFromSupabase={handlePullFromSupabase}
              onRequestResetDemo={() =>
                setConfirmState({
                  open: true,
                  title: 'Restore Demo Data?',
                  description:
                    'This replaces your current leads with the 36 sample leads across 12 months so you can preview every chart.',
                  confirmLabel: 'Restore Demo',
                  onConfirm: () => {
                    setLeads(SEED_LEADS);
                    setStatusLogs(SEED_STATUS_LOGS);
                    setConfirmState((s) => ({ ...s, open: false }));
                    notify('Demo leads & logs restored.');
                    if (activeSupabase.enabled) {
                      upsertManyLeadsInSupabase(SEED_LEADS, activeSupabase);
                    }
                  },
                })
              }
              onRequestClearAll={() =>
                setConfirmState({
                  open: true,
                  title: 'Clear All Leads?',
                  description:
                    'This removes all leads from this browser' +
                    (activeSupabase.enabled ? ' and your connected Supabase table' : '') +
                    '. Download a JSON or CSV backup first if you need to keep your data.',
                  confirmLabel: 'Clear Everything',
                  onConfirm: () => {
                    setLeads([]);
                    setConfirmState((s) => ({ ...s, open: false }));
                    notify('All leads cleared.', 'info');
                    if (activeSupabase.enabled) {
                      clearAllLeadsInSupabase(activeSupabase);
                    }
                  },
                })
              }
              onNotify={(msg, tone) => notify(msg, tone)}
            />
          )}
        </main>
      </div>

      {/* Mobile Floating Action Button */}
      <button
        onClick={() => openNewLead('New')}
        className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-indigo-700 text-white shadow-float transition active:scale-95 lg:hidden no-print"
        aria-label="Add new lead"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-md pb-safe lg:hidden dark:border-slate-800 dark:bg-surface-cardDark/95">
        <div className="grid grid-cols-6">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = page === id;
            return (
              <button
                key={id}
                onClick={() => setPage(id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[10px] font-bold transition ${
                  active
                    ? 'text-brand-600 dark:text-brand-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <span
                  className={`flex h-7 w-10 items-center justify-center rounded-xl transition ${
                    active ? 'bg-indigo-50 dark:bg-brand-500/20' : ''
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Toasts */}
      <QuickLeadModal
        open={modalOpen}
        editingLead={editingLead}
        defaultLeadType={defaultLeadType}
        currency={settings.currency}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveLead}
      />

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
