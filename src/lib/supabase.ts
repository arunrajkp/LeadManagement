import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Lead, LeadStage, LeadType, SupabaseConfig } from '../types';

export const SUPABASE_SCHEMA_SQL = `create table if not exists public.leads (
  id text primary key,
  client_name text not null,
  lead_type text not null check (lead_type in ('New', 'Upselling')),
  location text default '',
  employee_count integer not null default 0,
  approximate_cost numeric not null default 0,
  contact_person text default '',
  contact_number text default '',
  email text,
  stage text not null default 'New' check (
    stage in ('New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Closed Won', 'Closed Lost')
  ),
  created_at date not null default current_date,
  closed_at date,
  updated_at timestamptz not null default now(),
  remark text default ''
);

alter table public.leads add column if not exists location text default '';
alter table public.leads enable row level security;

drop policy if exists "Allow public CRM access" on public.leads;
create policy "Allow public CRM access"
  on public.leads for all using (true) with check (true);`;

interface LeadRow {
  id: string;
  client_name: string;
  lead_type: LeadType;
  location: string | null;
  employee_count: number;
  approximate_cost: number;
  contact_person: string | null;
  contact_number: string | null;
  email: string | null;
  stage: LeadStage;
  created_at: string;
  closed_at: string | null;
  updated_at: string;
  remark: string | null;
}

export function getEnvSupabaseConfig(): SupabaseConfig {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';
  return {
    url,
    anonKey,
    enabled: Boolean(url && anonKey),
  };
}

export function resolveSupabaseConfig(custom?: SupabaseConfig): SupabaseConfig {
  if (custom?.url && custom?.anonKey) return custom;
  return getEnvSupabaseConfig();
}

let cachedKey = '';
let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(config?: SupabaseConfig): SupabaseClient | null {
  const resolved = resolveSupabaseConfig(config);
  if (!resolved.enabled || !resolved.url || !resolved.anonKey) return null;
  const key = `${resolved.url}::${resolved.anonKey}`;
  if (cachedClient && cachedKey === key) return cachedClient;
  cachedKey = key;
  cachedClient = createClient(resolved.url, resolved.anonKey, {
    auth: { persistSession: false },
  });
  return cachedClient;
}

function rowToLead(row: LeadRow): Lead {
  return {
    id: row.id,
    clientName: row.client_name,
    leadType: row.lead_type === 'Upselling' ? 'Upselling' : 'New',
    location: row.location || '',
    employeeCount: Number(row.employee_count) || 0,
    approximateCost: Number(row.approximate_cost) || 0,
    contactPerson: row.contact_person || '',
    contactNumber: row.contact_number || '',
    email: row.email || undefined,
    stage: row.stage,
    createdAt: row.created_at ? String(row.created_at).slice(0, 10) : '',
    closedAt: row.closed_at ? String(row.closed_at).slice(0, 10) : undefined,
    updatedAt: row.updated_at || new Date().toISOString(),
    remark: row.remark || '',
  };
}

function leadToRow(lead: Lead): LeadRow {
  return {
    id: lead.id,
    client_name: lead.clientName,
    lead_type: lead.leadType,
    location: lead.location?.trim() || '',
    employee_count: Number(lead.employeeCount) || 0,
    approximate_cost: Number(lead.approximateCost) || 0,
    contact_person: lead.contactPerson?.trim() || '',
    contact_number: lead.contactNumber?.trim() || '',
    email: lead.email?.trim() || null,
    stage: lead.stage,
    created_at: lead.createdAt,
    closed_at: lead.closedAt || null,
    updated_at: lead.updatedAt || new Date().toISOString(),
    remark: lead.remark?.trim() || '',
  };
}

export async function testSupabaseConnection(
  config: SupabaseConfig
): Promise<{ ok: boolean; count?: number; error?: string }> {
  try {
    const client = getSupabaseClient({ ...config, enabled: true });
    if (!client) {
      return { ok: false, error: 'Please enter both Supabase URL and Anon Key.' };
    }
    const { count, error } = await client
      .from('leads')
      .select('id', { count: 'exact', head: true });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true, count: count ?? 0 };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Connection failed.' };
  }
}

export async function fetchLeadsFromSupabase(
  config?: SupabaseConfig
): Promise<{ data: Lead[]; error?: string }> {
  const client = getSupabaseClient(config);
  if (!client) return { data: [], error: 'Supabase not configured.' };
  const { data, error } = await client
    .from('leads')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) return { data: [], error: error.message };
  return { data: (data as LeadRow[]).map(rowToLead) };
}

export async function upsertLeadInSupabase(
  lead: Lead,
  config?: SupabaseConfig
): Promise<{ error?: string }> {
  const client = getSupabaseClient(config);
  if (!client) return {};
  const { error } = await client.from('leads').upsert(leadToRow(lead), { onConflict: 'id' });
  return error ? { error: error.message } : {};
}

export async function upsertManyLeadsInSupabase(
  leads: Lead[],
  config?: SupabaseConfig
): Promise<{ error?: string }> {
  const client = getSupabaseClient(config);
  if (!client) return { error: 'Supabase not configured.' };
  if (leads.length === 0) return {};
  const { error } = await client
    .from('leads')
    .upsert(leads.map(leadToRow), { onConflict: 'id' });
  return error ? { error: error.message } : {};
}

export async function deleteLeadInSupabase(
  id: string,
  config?: SupabaseConfig
): Promise<{ error?: string }> {
  const client = getSupabaseClient(config);
  if (!client) return {};
  const { error } = await client.from('leads').delete().eq('id', id);
  return error ? { error: error.message } : {};
}

export async function clearAllLeadsInSupabase(
  config?: SupabaseConfig
): Promise<{ error?: string }> {
  const client = getSupabaseClient(config);
  if (!client) return {};
  const { error } = await client.from('leads').delete().neq('id', '');
  return error ? { error: error.message } : {};
}
