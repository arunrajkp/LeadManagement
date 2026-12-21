export type LeadType = 'New' | 'Upselling';

export type LeadStage =
  | 'New'
  | 'Contacted'
  | 'Qualified'
  | 'Proposal'
  | 'Negotiation'
  | 'Closed Won'
  | 'Closed Lost';

export type CurrencyCode = 'INR' | 'USD' | 'EUR';

export type NavPage = 'dashboard' | 'leads' | 'pipeline' | 'logs' | 'reports' | 'settings';

export type TimeRange = '1m' | '6m' | '12m' | 'all' | 'custom';

export interface CustomDateRange {
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
}

export interface FollowUpSettings {
  enabled: boolean;
  reminderDays: number;
  emailEnabled: boolean;
  whatsappEnabled: boolean;
  senderEmail: string;
  senderWhatsapp?: string;
  recipientEmail?: string;
  recipientWhatsapp?: string;
  webhookUrl: string;
  messageTemplate: string;
}

export interface Lead {
  id: string;
  clientName: string;
  leadType: LeadType;
  location?: string;
  employeeCount: number;
  approximateCost: number;
  contactPerson: string;
  contactNumber: string;
  remark: string;
  stage: LeadStage;
  createdAt: string; // YYYY-MM-DD (Lead Date)
  contactedAt?: string; // YYYY-MM-DD (Contacted Date)
  qualifiedAt?: string; // YYYY-MM-DD (Qualified Date)
  proposalAt?: string; // YYYY-MM-DD (Proposal Shared Date)
  negotiationAt?: string; // YYYY-MM-DD (Negotiation Date)
  closedAt?: string; // YYYY-MM-DD (Close Date)
  updatedAt: string; // ISO timestamp (Last Updated Date & Time)
  email?: string;
  lastReminderSentAt?: string; // YYYY-MM-DD
  reminderCount?: number;
}

export interface LeadFormInput {
  clientName: string;
  leadType: LeadType;
  location?: string;
  employeeCount: number;
  approximateCost: number;
  contactPerson: string;
  contactNumber: string;
  remark: string;
  stage: LeadStage;
  createdAt: string;
  contactedAt?: string;
  qualifiedAt?: string;
  proposalAt?: string;
  negotiationAt?: string;
  closedAt?: string;
  email?: string;
  lastReminderSentAt?: string;
  reminderCount?: number;
}

export interface LeadStatusLog {
  id: string;
  leadId: string;
  clientName: string;
  location?: string;
  leadType: LeadType;
  fromStage: LeadStage | 'Created';
  toStage: LeadStage;
  approximateCost: number;
  note?: string;
  changedAt: string; // ISO timestamp
  eventDate: string; // YYYY-MM-DD
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  enabled: boolean;
}

export interface AppSettings {
  currency: CurrencyCode;
  theme: 'light' | 'dark';
  companyName: string;
  monthlyTarget: number;
  supabase?: SupabaseConfig;
  followUp?: FollowUpSettings;
}

export const LEAD_STAGES: LeadStage[] = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Closed Won',
  'Closed Lost',
];

export const ACTIVE_STAGES: LeadStage[] = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
];

export const COMMON_LOCATIONS: string[] = [
  'Mumbai',
  'Bengaluru',
  'Delhi NCR',
  'Hyderabad',
  'Pune',
  'Chennai',
  'Kolkata',
  'Ahmedabad',
  'Kochi',
  'Jaipur',
  'Chandigarh',
  'Indore',
  'Surat',
  'Coimbatore',
];

export const STAGE_META: Record<
  LeadStage,
  {
    color: string;
    bgClass: string;
    textClass: string;
    dotClass: string;
    borderClass: string;
  }
> = {
  New: {
    color: '#6366F1',
    bgClass: 'bg-indigo-50 dark:bg-indigo-500/15',
    textClass: 'text-indigo-700 dark:text-indigo-300',
    dotClass: 'bg-indigo-500',
    borderClass: 'border-indigo-200 dark:border-indigo-500/30',
  },
  Contacted: {
    color: '#0EA5E9',
    bgClass: 'bg-sky-50 dark:bg-sky-500/15',
    textClass: 'text-sky-700 dark:text-sky-300',
    dotClass: 'bg-sky-500',
    borderClass: 'border-sky-200 dark:border-sky-500/30',
  },
  Qualified: {
    color: '#8B5CF6',
    bgClass: 'bg-violet-50 dark:bg-violet-500/15',
    textClass: 'text-violet-700 dark:text-violet-300',
    dotClass: 'bg-violet-500',
    borderClass: 'border-violet-200 dark:border-violet-500/30',
  },
  Proposal: {
    color: '#F59E0B',
    bgClass: 'bg-amber-50 dark:bg-amber-500/15',
    textClass: 'text-amber-700 dark:text-amber-300',
    dotClass: 'bg-amber-500',
    borderClass: 'border-amber-200 dark:border-amber-500/30',
  },
  Negotiation: {
    color: '#F97316',
    bgClass: 'bg-orange-50 dark:bg-orange-500/15',
    textClass: 'text-orange-700 dark:text-orange-300',
    dotClass: 'bg-orange-500',
    borderClass: 'border-orange-200 dark:border-orange-500/30',
  },
  'Closed Won': {
    color: '#10B981',
    bgClass: 'bg-emerald-50 dark:bg-emerald-500/15',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    dotClass: 'bg-emerald-500',
    borderClass: 'border-emerald-200 dark:border-emerald-500/30',
  },
  'Closed Lost': {
    color: '#F43F5E',
    bgClass: 'bg-rose-50 dark:bg-rose-500/15',
    textClass: 'text-rose-700 dark:text-rose-300',
    dotClass: 'bg-rose-500',
    borderClass: 'border-rose-200 dark:border-rose-500/30',
  },
};

export const CURRENCY_CONFIG: Record<
  CurrencyCode,
  { symbol: string; locale: string; label: string }
> = {
  INR: { symbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  USD: { symbol: '$', locale: 'en-US', label: 'USD ($)' },
  EUR: { symbol: '€', locale: 'de-DE', label: 'EUR (€)' },
};
