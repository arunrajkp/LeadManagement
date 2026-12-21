import { AppSettings, Lead, LeadStatusLog } from '../types';
import { SEED_LEADS, SEED_STATUS_LOGS } from '../data/seedLeads';

const LEADS_KEY = 'leadpulse_leads_v1';
const LOGS_KEY = 'leadpulse_status_logs_v1';
const SETTINGS_KEY = 'leadpulse_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  currency: 'INR',
  theme: 'light',
  companyName: 'LeadPulse CRM',
  monthlyTarget: 1200000,
  followUp: {
    enabled: true,
    reminderDays: 10,
    emailEnabled: true,
    whatsappEnabled: true,
    senderEmail: '',
    webhookUrl: '',
    messageTemplate:
      'Hi {{contactPerson}}, checking in on {{clientName}} (current stage: {{stage}}). It has been {{days}} days since our last update — let us know if you need any further details or would like to schedule a quick call!',
  },
};

export function loadLeads(): Lead[] {
  try {
    const raw = localStorage.getItem(LEADS_KEY);
    if (!raw) {
      localStorage.setItem(LEADS_KEY, JSON.stringify(SEED_LEADS));
      return SEED_LEADS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as Lead[];
    return SEED_LEADS;
  } catch {
    return SEED_LEADS;
  }
}

export function saveLeads(leads: Lead[]): void {
  try {
    localStorage.setItem(LEADS_KEY, JSON.stringify(leads));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadStatusLogs(): LeadStatusLog[] {
  try {
    const raw = localStorage.getItem(LOGS_KEY);
    if (!raw) {
      localStorage.setItem(LOGS_KEY, JSON.stringify(SEED_STATUS_LOGS));
      return SEED_STATUS_LOGS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as LeadStatusLog[];
    return SEED_STATUS_LOGS;
  } catch {
    return SEED_STATUS_LOGS;
  }
}

export function saveStatusLogs(logs: LeadStatusLog[]): void {
  try {
    localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function exportLeadsToCSV(leads: Lead[]): void {
  const headers = [
    'ID',
    'Client Name',
    'Lead Type',
    'Location',
    'Employee Count',
    'Approximate Cost',
    'Contact Person',
    'Contact Number',
    'Email',
    'Stage',
    'Lead Date',
    'Contacted Date',
    'Qualified Date',
    'Proposal Shared Date',
    'Negotiation Date',
    'Close Date',
    'Last Updated',
    'Remark',
  ];

  const escape = (val: string | number | undefined) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = leads.map((l) =>
    [
      l.id,
      l.clientName,
      l.leadType,
      l.location || '',
      l.employeeCount,
      l.approximateCost,
      l.contactPerson,
      l.contactNumber,
      l.email || '',
      l.stage,
      l.createdAt,
      l.contactedAt || '',
      l.qualifiedAt || '',
      l.proposalAt || '',
      l.negotiationAt || '',
      l.closedAt || '',
      l.updatedAt,
      l.remark,
    ]
      .map(escape)
      .join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `leadpulse-leads-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportStatusLogsToCSV(logs: LeadStatusLog[]): void {
  const headers = [
    'Log ID',
    'Lead ID',
    'Client Name',
    'Location',
    'Lead Type',
    'From Stage',
    'To Stage',
    'Approximate Cost',
    'Event Date',
    'Changed At (Timestamp)',
    'Note',
  ];

  const escape = (val: string | number | undefined) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = logs.map((l) =>
    [
      l.id,
      l.leadId,
      l.clientName,
      l.location || '',
      l.leadType,
      l.fromStage,
      l.toStage,
      l.approximateCost,
      l.eventDate,
      l.changedAt,
      l.note || '',
    ]
      .map(escape)
      .join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `leadpulse-status-logs-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportLeadsToJSON(leads: Lead[], logs: LeadStatusLog[] = []): void {
  const payload = logs.length > 0 ? { leads, statusLogs: logs } : leads;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `leadpulse-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
