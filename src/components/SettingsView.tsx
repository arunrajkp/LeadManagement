import React, { useRef, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Cloud,
  CloudOff,
  Copy,
  Database,
  Download,
  Loader2,
  Mail,
  MessageCircle,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppSettings, CURRENCY_CONFIG, CurrencyCode, FollowUpSettings, Lead, SupabaseConfig } from '../types';
import { DEFAULT_SETTINGS, exportLeadsToCSV, exportLeadsToJSON } from '../utils/storage';
import {
  SUPABASE_SCHEMA_SQL,
  resolveSupabaseConfig,
  testSupabaseConnection,
} from '../lib/supabase';

interface SettingsViewProps {
  settings: AppSettings;
  leads: Lead[];
  supabaseStatus: 'local' | 'connected' | 'syncing' | 'error';
  supabaseError?: string;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportLeads: (imported: Lead[]) => void;
  onPushToSupabase: (config: SupabaseConfig) => Promise<void>;
  onPullFromSupabase: (config: SupabaseConfig) => Promise<void>;
  onRequestResetDemo: () => void;
  onRequestClearAll: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  leads,
  supabaseStatus,
  supabaseError,
  onUpdateSettings,
  onImportLeads,
  onPushToSupabase,
  onPullFromSupabase,
  onRequestResetDemo,
  onRequestClearAll,
  onNotify,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const resolved = resolveSupabaseConfig(settings.supabase);
  const [sbUrl, setSbUrl] = useState(resolved.url);
  const [sbKey, setSbKey] = useState(resolved.anonKey);
  const [sbEnabled, setSbEnabled] = useState(Boolean(settings.supabase?.enabled || resolved.enabled));
  const [testing, setTesting] = useState(false);
  const [pushing, setPushing] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [showSql, setShowSql] = useState(false);

  const followUp: FollowUpSettings = settings.followUp || DEFAULT_SETTINGS.followUp!;
  const updateFollowUp = (patch: Partial<FollowUpSettings>) => {
    onUpdateSettings({ followUp: { ...followUp, ...patch } });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          onImportLeads(parsed as Lead[]);
          onNotify(`Imported ${parsed.length} leads successfully.`);
        } else {
          onNotify('Invalid JSON file format.', 'info');
        }
      } catch {
        onNotify('Could not read JSON backup file.', 'info');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const buildConfig = (enabledOverride?: boolean): SupabaseConfig => ({
    url: sbUrl.trim(),
    anonKey: sbKey.trim(),
    enabled: enabledOverride !== undefined ? enabledOverride : sbEnabled,
  });

  const handleSaveAndTest = async () => {
    const cfg = buildConfig(true);
    if (!cfg.url || !cfg.anonKey) {
      onNotify('Please enter both Supabase URL and Anon Key.', 'info');
      return;
    }
    setTesting(true);
    const res = await testSupabaseConnection(cfg);
    setTesting(false);
    if (res.ok) {
      setSbEnabled(true);
      onUpdateSettings({ supabase: cfg });
      onNotify(`Connected to Supabase! (${res.count ?? 0} leads found in database)`);
    } else {
      onNotify(`Connection failed: ${res.error}`, 'info');
    }
  };

  const handleDisconnect = () => {
    const cfg = buildConfig(false);
    setSbEnabled(false);
    onUpdateSettings({ supabase: cfg });
    onNotify('Switched back to local browser storage.', 'info');
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
      onNotify('SQL schema copied! Paste & run in Supabase SQL Editor.');
    } catch {
      onNotify('Could not copy automatically — select SQL text below.', 'info');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Settings &amp; Database
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Connect your Supabase database for live sync between mobile &amp; Windows, or customize workspace preferences.
        </p>
      </div>

      {/* Supabase Cloud Database Connection */}
      <div className="card space-y-5 border-emerald-200/70 p-6 dark:border-emerald-500/30">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Supabase Database Connection
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Sync leads automatically across Windows and mobile devices using your Supabase PostgreSQL project.
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              supabaseStatus === 'connected'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                : supabaseStatus === 'syncing'
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                  : supabaseStatus === 'error'
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {supabaseStatus === 'connected' ? (
              <Cloud className="h-3.5 w-3.5" />
            ) : supabaseStatus === 'syncing' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CloudOff className="h-3.5 w-3.5" />
            )}
            {supabaseStatus === 'connected'
              ? 'Connected'
              : supabaseStatus === 'syncing'
                ? 'Syncing...'
                : supabaseStatus === 'error'
                  ? 'Sync Error'
                  : 'Local Mode'}
          </span>
        </div>

        {supabaseError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
            {supabaseError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Supabase Project URL
            </label>
            <input
              type="url"
              value={sbUrl}
              onChange={(e) => setSbUrl(e.target.value)}
              placeholder="https://xyzcompany.supabase.co"
              className="input-field font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Supabase Anon / Publishable Key
            </label>
            <input
              type="password"
              value={sbKey}
              onChange={(e) => setSbKey(e.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="input-field font-mono text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleSaveAndTest}
            disabled={testing}
            className="btn-primary bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
          >
            {testing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            {testing ? 'Testing...' : 'Connect & Test'}
          </button>

          {sbEnabled && sbUrl && sbKey && (
            <>
              <button
                onClick={async () => {
                  setPushing(true);
                  await onPushToSupabase(buildConfig(true));
                  setPushing(false);
                }}
                disabled={pushing}
                className="btn-secondary"
              >
                {pushing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                Push Local ({leads.length})
              </button>
              <button
                onClick={async () => {
                  setPulling(true);
                  await onPullFromSupabase(buildConfig(true));
                  setPulling(false);
                }}
                disabled={pulling}
                className="btn-secondary"
              >
                {pulling ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Pull from Cloud
              </button>
              <button
                onClick={handleDisconnect}
                className="btn-ghost text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400"
              >
                Disconnect
              </button>
            </>
          )}
        </div>

        {/* Setup SQL Snippet */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                1. Create the `leads` table in Supabase
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Also saved in <code className="font-mono">supabase/schema.sql</code> — run it once in Supabase SQL Editor.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowSql((s) => !s)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {showSql ? 'Hide SQL' : 'View SQL'}
              </button>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-brand-600"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy SQL
              </button>
            </div>
          </div>
          {showSql && (
            <pre className="mt-3 max-h-60 overflow-auto rounded-xl bg-slate-950 p-3 text-[11px] leading-relaxed text-emerald-300">
              {SUPABASE_SCHEMA_SQL}
            </pre>
          )}
        </div>
      </div>

      {/* Automated Follow-Up Reminders (Email & WhatsApp) */}
      <div className="card space-y-5 border-amber-200/70 p-6 dark:border-amber-500/30">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Automated Follow-Up Reminders (To Your Official Mail &amp; WhatsApp)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Sends stale-lead reminders (excluding Won/Lost) to <strong>your own official email &amp; WhatsApp</strong> after your chosen day count, repeating every X days from the last reminder if status hasn&apos;t changed.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => updateFollowUp({ enabled: !followUp.enabled })}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              followUp.enabled
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-slate-200 text-slate-600 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {followUp.enabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Follow-Up Interval (Days)
            </label>
            <input
              type="number"
              min="1"
              max="365"
              value={followUp.reminderDays}
              onChange={(e) =>
                updateFollowUp({
                  reminderDays: Math.max(1, Math.round(Number(e.target.value) || 10)),
                })
              }
              className="input-field"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Default: 10 days after lead date, then every 10 days from last reminder.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Reminder Channels
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => updateFollowUp({ emailEnabled: !followUp.emailEnabled })}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                  followUp.emailEnabled
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-300'
                    : 'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                <Mail className="h-4 w-4" /> Email
              </button>
              <button
                type="button"
                onClick={() => updateFollowUp({ whatsappEnabled: !followUp.whatsappEnabled })}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                  followUp.whatsappEnabled
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-300'
                    : 'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Receive Reminder Email (Official Mail ID)
            </label>
            <input
              type="email"
              value={followUp.recipientEmail || ''}
              onChange={(e) => updateFollowUp({ recipientEmail: e.target.value })}
              placeholder="official@yourcompany.com"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Receive Reminder WhatsApp (Official Number)
            </label>
            <input
              type="tel"
              value={followUp.recipientWhatsapp || ''}
              onChange={(e) => updateFollowUp({ recipientWhatsapp: e.target.value })}
              placeholder="+91 98765 43210"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Send From Email (App / Personal Mail)
            </label>
            <input
              type="email"
              value={followUp.senderEmail}
              onChange={(e) => updateFollowUp({ senderEmail: e.target.value })}
              placeholder="personal-sender@gmail.com"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Send From WhatsApp (App / Personal Number)
            </label>
            <input
              type="tel"
              value={followUp.senderWhatsapp || ''}
              onChange={(e) => updateFollowUp({ senderWhatsapp: e.target.value })}
              placeholder="+91 90000 00000"
              className="input-field"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Automation Webhook URL (Optional — for automatic background sending)
            </label>
            <input
              type="url"
              value={followUp.webhookUrl}
              onChange={(e) => updateFollowUp({ webhookUrl: e.target.value })}
              placeholder="https://hook.make.com/... or n8n/Zapier URL"
              className="input-field font-mono text-xs"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Message Template
          </label>
          <textarea
            rows={3}
            value={followUp.messageTemplate}
            onChange={(e) => updateFollowUp({ messageTemplate: e.target.value })}
            className="input-field resize-none text-xs"
          />
          <p className="mt-1 text-[11px] text-slate-400">
            Available placeholders:{' '}
            <code className="font-mono">{'{{clientName}}'}</code>,{' '}
            <code className="font-mono">{'{{contactPerson}}'}</code>,{' '}
            <code className="font-mono">{'{{stage}}'}</code>,{' '}
            <code className="font-mono">{'{{days}}'}</code>,{' '}
            <code className="font-mono">{'{{location}}'}</code>
          </p>
        </div>
      </div>

      {/* Appearance & Regional */}
      <div className="card space-y-5 p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Workspace Preferences
        </h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Brand / Workspace Name
            </label>
            <input
              type="text"
              value={settings.companyName}
              onChange={(e) => onUpdateSettings({ companyName: e.target.value })}
              className="input-field"
              placeholder="LeadPulse CRM"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Currency Display
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['INR', 'USD', 'EUR'] as CurrencyCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onUpdateSettings({ currency: code })}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                    settings.currency === code
                      ? 'border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/20 dark:text-brand-300'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {CURRENCY_CONFIG[code].label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Monthly Sales Target ({CURRENCY_CONFIG[settings.currency].symbol})
            </label>
            <input
              type="number"
              min="0"
              step="50000"
              value={settings.monthlyTarget}
              onChange={(e) =>
                onUpdateSettings({ monthlyTarget: Math.max(0, Number(e.target.value) || 0) })
              }
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Theme Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                  settings.theme === 'light'
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Sun className="h-4 w-4" /> Light
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                  settings.theme === 'dark'
                    ? 'border-brand-400 bg-brand-500/20 text-brand-300'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Moon className="h-4 w-4" /> Dark
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Backup & Export */}
      <div className="card space-y-4 p-6">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Local Backup, Export &amp; Import
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            All {leads.length} leads are also cached in your browser storage for offline resilience.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => {
              exportLeadsToCSV(leads);
              onNotify('CSV exported successfully.');
            }}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
          <button
            onClick={() => {
              exportLeadsToJSON(leads);
              onNotify('JSON backup downloaded.');
            }}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" /> Download JSON Backup
          </button>
          <button onClick={() => fileRef.current?.click()} className="btn-secondary">
            <Upload className="h-4 w-4" /> Restore JSON Backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />
        </div>
      </div>

      {/* Danger Zone */}
      <div className="card border-rose-200/70 p-6 dark:border-rose-500/30">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Demo &amp; Reset Controls
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Restore sample 12-month data to explore charts or wipe all entries to start fresh.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button onClick={onRequestResetDemo} className="btn-secondary">
            <RotateCcw className="h-4 w-4" /> Restore Demo Data
          </button>
          <button
            onClick={onRequestClearAll}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
          >
            <Trash2 className="h-4 w-4" /> Clear All Leads
          </button>
        </div>
      </div>
    </div>
  );
};
