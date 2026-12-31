export const getHeaders = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  if (!url || !key) console.warn('Supabase env vars are missing!');
  return {
    'apikey': key,
    'Authorization': `Bearer ${key}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
  };
};

// Paginates automatically past Supabase PostgREST's 1,000-row default max-rows limit
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function fetchAllRows<T = any>(endpointUrl: string, throwOnError = true): Promise<T[]> {
  const PAGE_SIZE = 1000;
  const MAX_PAGES = 25;
  const allRows: T[] = [];
  const sep = endpointUrl.includes('?') ? '&' : '?';

  for (let page = 0; page < MAX_PAGES; page++) {
    const offset = page * PAGE_SIZE;
    const pagedUrl = `${endpointUrl}${sep}limit=${PAGE_SIZE}&offset=${offset}`;
    const res = await fetch(pagedUrl, {
      headers: getHeaders(),
      cache: 'no-store'
    });
    if (!res.ok) {
      if (throwOnError && page === 0) {
        throw new Error(`Supabase fetch error (${res.status})`);
      }
      break;
    }
    const chunk: T[] = await res.json();
    if (!Array.isArray(chunk) || chunk.length === 0) break;
    allRows.push(...chunk);
    if (chunk.length < PAGE_SIZE) break;
  }

  return allRows;
}

export async function getInventory() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  return fetchAllRows(
    `${url}/rest/v1/local_inventory?id=neq.__JRS_MOBILE_SHELVES_STATE__&id=neq.__JRS_AR_DAILY_REPORT_STATE__&id=neq.__JRS_PAYMENT_REMINDERS_STATE__&id=neq.__JRS_EMAIL_CAMPAIGNS_STATE__&id=neq.__JRS_PORTAL_ACCOUNTS_STATE__&id=neq.__JRS_PORTAL_PREALERTS_STATE__&id=neq.__JRS_PORTAL_OPS_STATE__&order=created_at.desc`
  );
}

/**
 * Lightweight, fast lookup for invoice mappings by tracking number.
 * Fetches only invoice numbers and tracking references without loading entire billing/payment objects.
 */
export async function getTrackingInvoiceMap(): Promise<Record<string, { number: string; id: string }>> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  if (!url) return {};
  try {
    // Paginar facturas e invoice_items por separado evita el límite de filas embebidas de PostgREST
    // y no excluye facturas con status NULL (como ocurría con status=neq.Anulada en SQL).
    const [invoices, allItems] = await Promise.all([
      fetchAllRows(
        `${url}/rest/v1/invoices?select=id,invoice_number,status,created_at&order=created_at.desc`,
        false
      ),
      fetchAllRows(
        `${url}/rest/v1/invoice_items?select=invoice_id,tracking_number,service_name`,
        false
      ),
    ]);

    const itemsByInvoice = new Map<string, Array<{ tracking_number?: string; service_name?: string }>>();
    for (const item of allItems) {
      const invId = item?.invoice_id;
      if (!invId) continue;
      let bucket = itemsByInvoice.get(invId);
      if (!bucket) {
        bucket = [];
        itemsByInvoice.set(invId, bucket);
      }
      bucket.push(item);
    }

    const map: Record<string, { number: string; id: string }> = {};

    const registerTrackKey = (key: string, val: { number: string; id: string }) => {
      if (!key) return;
      const upper = key.trim().toUpperCase();
      if (upper && !map[upper]) {
        map[upper] = val;
      }
      const compact = upper.replace(/[\s-]+/g, '');
      if (compact && !map[compact]) {
        map[compact] = val;
      }
      const alnum = upper.replace(/[^A-Z0-9]/g, '');
      if (alnum && alnum.length >= 6 && !map[alnum]) {
        map[alnum] = val;
      }
      const base = alnum || compact;
      const stripped = base.replace(/^420\d{5,12}(?=9\d{14,})/i, '').replace(/^420\d{5}/i, '');
      if (stripped && stripped !== base && stripped.length >= 8 && !map[stripped]) {
        map[stripped] = val;
      }
    };

    for (const inv of invoices) {
      if (!inv || !inv.id || !inv.invoice_number) continue;
      if (String(inv.status || '').trim().toLowerCase() === 'anulada') continue;

      const invItems = itemsByInvoice.get(inv.id);
      if (!invItems || invItems.length === 0) continue;

      const invRef = { number: inv.invoice_number, id: inv.id };
      for (const item of invItems) {
        if (item?.tracking_number) {
          const rawTrack = String(item.tracking_number).trim().toUpperCase();
          registerTrackKey(rawTrack, invRef);

          const tokens = rawTrack
            .split(/[,/;\s|#()[\]:]+/)
            .map((t: string) => t.replace(/[^A-Z0-9]/g, ''))
            .filter((t: string) => t.length >= 6);
          for (const tok of tokens) {
            registerTrackKey(tok, invRef);
          }
        }

        // Respaldo: si el tracking fue escrito dentro de service_name (ej. "Transporte - GFUS01086409256964")
        if (item?.service_name) {
          const svcUpper = String(item.service_name).toUpperCase();
          const matches = svcUpper.match(/[A-Z0-9]{8,}/g);
          if (matches) {
            for (const m of matches) {
              const digitCount = (m.match(/\d/g) || []).length;
              if (digitCount >= 4) {
                registerTrackKey(m, invRef);
              }
            }
          }
        }
      }
    }

    return map;
  } catch (err) {
    console.error('Error fetching tracking invoice map:', err);
    return {};
  }
}

/**
 * Lightweight, 1-row lookup for active shelf assignments from JRS Mobile state.
 */
export async function getTrackingShelfMap(): Promise<Record<string, string>> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  if (!url) return {};
  try {
    const res = await fetch(
      `${url}/rest/v1/local_inventory?id=eq.__JRS_MOBILE_SHELVES_STATE__&limit=1`,
      {
        headers: getHeaders(),
        cache: 'no-store'
      }
    );
    if (!res.ok) return {};
    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) return {};
    const rawHistory = rows[0]?.history;
    const container = Array.isArray(rawHistory) ? rawHistory[0] : rawHistory;
    const assignments = container?.assignments;
    if (!assignments || typeof assignments !== 'object') return {};

    const map: Record<string, string> = {};
    for (const [tracking, assign] of Object.entries(assignments)) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const shelfCode = (assign as any)?.shelfCode;
      if (shelfCode && typeof shelfCode === 'string') {
        const clean = tracking.trim().toUpperCase();
        map[clean] = shelfCode;
        const compact = clean.replace(/[\s-]+/g, '');
        if (compact) map[compact] = shelfCode;
      }
    }
    return map;
  } catch (err) {
    console.error('Error fetching tracking shelf map:', err);
    return {};
  }
}

export async function getInventoryItem(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const cleanId = id.trim();
  if (!cleanId) return null;

  const res = await fetch(`${url}/rest/v1/local_inventory?id=eq.${encodeURIComponent(cleanId)}&status=neq.Eliminado`, {
    headers: getHeaders(),
    cache: 'no-store'
  });
  if (!res.ok) throw new Error('Error fetching item');
  const data = await res.json();
  if (data.length > 0) return data[0];

  // Fallback for USPS 420XXXXX / 420XXXXXXXXX routing prefixes
  const stripped = cleanId.replace(/^420(?:\d{9}|\d{5})(?=9\d{14,})/i, '').replace(/^420\d{5}/i, '');
  const candidate = stripped !== cleanId && stripped.length >= 8 ? stripped : cleanId;
  if (candidate.length >= 8) {
    const fallbackRes = await fetch(
      `${url}/rest/v1/local_inventory?or=(id.eq.${encodeURIComponent(candidate)},id.ilike.*${encodeURIComponent(candidate)})&status=neq.Eliminado&limit=1`,
      {
        headers: getHeaders(),
        cache: 'no-store'
      }
    );
    if (fallbackRes.ok) {
      const fallbackData = await fallbackRes.json();
      if (fallbackData.length > 0) return fallbackData[0];
    }
  }

  return null;
}

export async function insertInventoryItem(item: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/local_inventory?on_conflict=id`, {
    method: 'POST',
    headers: {
      ...getHeaders(),
      'Prefer': 'return=representation,resolution=merge-duplicates',
    },
    body: JSON.stringify(item)
  });
  if (!res.ok) {
    const errText = await res.text();
    console.error('Supabase Error:', errText);
    throw new Error('Error inserting item: ' + errText);
  }
  return res.json();
}

export async function updateInventoryItem(id: string, updates: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/local_inventory?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify(updates)
  });
  if (!res.ok) throw new Error('Error updating item');
  const updatedRows = await res.json();

  return updatedRows;
}

export async function deleteInventoryItem(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/local_inventory?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: getHeaders()
  });
  if (!res.ok) {
    const errorText = await res.text();
    console.error('Delete Inventory Error:', errorText);
    throw new Error('Error deleting item: ' + errorText);
  }
  return { success: true };
}

export async function getUserByUsername(username: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/users?username=eq.${encodeURIComponent(username)}`, {
    headers: getHeaders(),
    cache: 'no-store'
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.length > 0 ? data[0] : null;
}

export async function createUser(user: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/users`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(user)
  });
  if (!res.ok) {
    const errorText = await res.text();
    console.error('Supabase createUser error:', res.status, errorText);
    throw new Error(`Error creating user: ${res.status} ${errorText}`);
  }
  return { success: true };
}

export async function deleteUser(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/users?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: getHeaders()
  });
  if (!res.ok) throw new Error('Error deleting user');
  return { success: true };
}

export async function updateUser(id: string, updates: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/users?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify(updates)
  });
  if (!res.ok) {
    const errorText = await res.text();
    console.error('Supabase updateUser error:', res.status, errorText);
    throw new Error(`Error updating user: ${res.status} ${errorText}`);
  }
  return { success: true };
}

export async function getUsers() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/users?order=created_at.desc`, {
    headers: getHeaders(),
    cache: 'no-store'
  });
  if (!res.ok) throw new Error('Error fetching users');
  return res.json();
}

export async function getDeletionRequests() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/deletion_requests?order=created_at.desc`, {
    headers: getHeaders(),
    cache: 'no-store'
  });
  if (!res.ok) throw new Error('Error fetching requests');
  return res.json();
}

export async function createDeletionRequest(request: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/deletion_requests`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(request)
  });
  if (!res.ok) throw new Error('Error creating request');
  return { success: true };
}

export async function updateDeletionRequest(id: string, updates: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/deletion_requests?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify(updates)
  });
  if (!res.ok) throw new Error('Error updating request');
  return res.json();
}

// --- CLIENTES ---

export async function getClients() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/clients?order=name.asc`, {
    headers: getHeaders(),
    cache: 'no-store'
  });
  if (!res.ok) throw new Error('Error fetching clients');
  return res.json();
}

export async function createClient(client: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/clients`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(client)
  });
  if (!res.ok) throw new Error('Error creating client');
  return { success: true };
}

// --- SERVICIOS ---

export async function getServices() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/services?order=name.asc`, {
    headers: getHeaders(),
    cache: 'no-store'
  });
  if (!res.ok) throw new Error('Error fetching services');
  const data = await res.json();
  return (data || []).filter((s: { name?: string }) => !s.name?.startsWith('CONFIG_'));
}

// --- TIPO DE CAMBIO (EXCHANGE RATE) ---

export async function getStoredExchangeRate(): Promise<number> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const res = await fetch(`${url}/rest/v1/services?name=eq.CONFIG_EXCHANGE_RATE`, {
      headers: getHeaders(),
      cache: 'no-store'
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.length > 0 && Number(data[0].default_rate) > 0) {
        return Number(data[0].default_rate);
      }
    }
  } catch (err) {
    console.error('Error fetching stored exchange rate:', err);
  }
  return 500;
}

export async function setStoredExchangeRate(rate: number, updateTodayInvoices: boolean = true, targetDate?: string): Promise<{ success: boolean; rate: number; updatedInvoicesCount: number }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const numRate = Number(rate) || 500;
  
  // 1. Save or update CONFIG_EXCHANGE_RATE in services table
  try {
    const checkRes = await fetch(`${url}/rest/v1/services?name=eq.CONFIG_EXCHANGE_RATE`, {
      headers: getHeaders(),
      cache: 'no-store'
    });
    const existing = checkRes.ok ? await checkRes.json() : [];
    
    if (existing && existing.length > 0) {
      await fetch(`${url}/rest/v1/services?id=eq.${existing[0].id}`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ default_rate: numRate })
      });
    } else {
      await fetch(`${url}/rest/v1/services`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          name: 'CONFIG_EXCHANGE_RATE',
          default_rate: numRate
        })
      });
    }
  } catch (err) {
    console.error('Error saving exchange rate in database:', err);
  }

  // 2. If updateTodayInvoices, find and update all invoices for targetDate
  let updatedInvoicesCount = 0;
  if (updateTodayInvoices) {
    try {
      const dateToMatch = targetDate || new Date().toISOString().split('T')[0];
      const invRes = await fetch(`${url}/rest/v1/invoices?issue_date=eq.${encodeURIComponent(dateToMatch)}`, {
        headers: getHeaders(),
        cache: 'no-store'
      });
      if (invRes.ok) {
        const todayInvoices = await invRes.json();
        if (todayInvoices && todayInvoices.length > 0) {
          const patchRes = await fetch(`${url}/rest/v1/invoices?issue_date=eq.${encodeURIComponent(dateToMatch)}`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify({ exchange_rate: numRate })
          });
          if (patchRes.ok) {
            updatedInvoicesCount = todayInvoices.length;
          }
        }
      }
    } catch (err) {
      console.error('Error updating today invoices exchange rate:', err);
    }
  }

  return { success: true, rate: numRate, updatedInvoicesCount };
}

export async function createService(service: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/services`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(service)
  });
  if (!res.ok) throw new Error('Error creating service');
  return { success: true };
}

export async function updateService(id: string, updates: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/services?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify(updates)
  });
  if (!res.ok) throw new Error('Error updating service');
  return { success: true };
}

export async function deleteService(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/services?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: getHeaders()
  });
  if (!res.ok) throw new Error('Error deleting service');
  return { success: true };
}

// ----------------------------------------------------
// GASTOS (EXPENSES)
// ----------------------------------------------------

export async function getExpenses(opts?: { minimal?: boolean }) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const select = opts?.minimal
    ? 'select=id,provider_name,date,created_at,amount,currency,category&'
    : '';
  const res = await fetch(`${url}/rest/v1/expenses?${select}order=date.desc`, {
    headers: getHeaders(),
    cache: 'no-store'
  });
  if (!res.ok) throw new Error('Error fetching expenses');
  return await res.json();
}

export async function getExpenseById(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/expenses?id=eq.${encodeURIComponent(id)}&limit=1`, {
    headers: getHeaders(),
    cache: 'no-store'
  });
  if (!res.ok) throw new Error('Error fetching expense');
  const rows = await res.json();
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

export async function createExpense(expense: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/expenses`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(expense)
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error('Supabase Error: ' + errorText);
  }
  return { success: true };
}

export async function deleteExpense(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/expenses?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: getHeaders()
  });
  if (!res.ok) throw new Error('Error deleting expense');
  return { success: true };
}

export async function updateExpense(id: string, expense: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/expenses?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify(expense)
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error('Supabase Error: ' + errorText);
  }
  return { success: true };
}

// --- FACTURAS ---

export async function getInvoices(opts?: { includeItems?: boolean }) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const includeItems = opts?.includeItems ?? false;

  const invoiceSelect = includeItems
    ? 'id,invoice_number,issue_date,subtotal,tax_amount,total,status,client_id,currency,email_sent_at,exchange_rate,created_at,clients(id,name,email,address),invoice_items(invoice_id,tracking_number,service_name,amount,weight,rate)'
    : 'id,invoice_number,issue_date,subtotal,tax_amount,total,status,client_id,currency,email_sent_at,exchange_rate,created_at,clients(id,name,email,address)';

  // Parallel paginated fetch: invoices + payments always, items also fetched with full pagination as fallback
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fetches: Promise<any[]>[] = [
    fetchAllRows(`${url}/rest/v1/invoices?select=${invoiceSelect}&order=created_at.desc`, true),
    fetchAllRows(`${url}/rest/v1/invoice_payments?select=invoice_id,amount_applied`, false)
  ];

  if (includeItems) {
    fetches.push(
      fetchAllRows(`${url}/rest/v1/invoice_items?select=invoice_id,tracking_number,service_name,amount,weight,rate`, false)
    );
  }

  const results = await Promise.all(fetches);
  const invoices = results[0] || [];
  const payments = results[1] || [];
  const items = includeItems ? (results[2] || []) : [];

  // Group payments and items by invoice_id with Map for O(N) instant lookups
  const paymentsMap = new Map<string, Array<Record<string, unknown>>>();
  for (const p of payments) {
    if (!paymentsMap.has(p.invoice_id)) paymentsMap.set(p.invoice_id, []);
    paymentsMap.get(p.invoice_id)!.push(p);
  }

  if (includeItems) {
    const itemsMap = new Map<string, Array<Record<string, unknown>>>();
    for (const it of items) {
      if (!itemsMap.has(it.invoice_id)) itemsMap.set(it.invoice_id, []);
      itemsMap.get(it.invoice_id)!.push(it);
    }
    for (const inv of invoices) {
      inv.invoice_payments = paymentsMap.get(inv.id) || [];
      const embeddedItems = Array.isArray(inv.invoice_items) && inv.invoice_items.length > 0 ? inv.invoice_items : null;
      const mappedItems = itemsMap.get(inv.id) || [];
      const itemLines = embeddedItems && embeddedItems.length >= mappedItems.length ? embeddedItems : mappedItems;
      inv.invoice_items = itemLines;
      inv.items = itemLines;
    }
  } else {
    for (const inv of invoices) {
      inv.invoice_payments = paymentsMap.get(inv.id) || [];
    }
  }

  return invoices;
}

export async function getInvoiceById(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  
  // Fetch invoice, items, and payments concurrently in parallel
  const [resInv, resItems, resPayments] = await Promise.all([
    fetch(`${url}/rest/v1/invoices?id=eq.${encodeURIComponent(id)}&select=*,clients(*)`, {
      headers: getHeaders(),
      cache: 'no-store'
    }),
    fetch(`${url}/rest/v1/invoice_items?invoice_id=eq.${encodeURIComponent(id)}`, {
      headers: getHeaders(),
      cache: 'no-store'
    }),
    fetch(`${url}/rest/v1/invoice_payments?invoice_id=eq.${encodeURIComponent(id)}&select=amount_applied`, {
      headers: getHeaders(),
      cache: 'no-store'
    }).catch(() => null)
  ]);

  if (!resInv.ok) throw new Error('Error fetching invoice');
  const invData = await resInv.json();
  if (!invData.length) return null;
  const invoice = invData[0];

  invoice.items = resItems.ok ? await resItems.json() : [];
  invoice.invoice_payments = resPayments && resPayments.ok ? await resPayments.json() : [];
  return invoice;
}

export interface InvoicedWeightEntry {
  weight: string;
  weightUnit: 'lbs' | 'kg' | 'ft³';
  displayWeight: string;
}

let invoicedWeightsCache: { map: Map<string, InvoicedWeightEntry>; expiresAt: number } | null = null;

export function invalidateInvoicedWeightsCache() {
  invoicedWeightsCache = null;
}

export function isWeightExcludedService(serviceName?: string | null): boolean {
  const norm = String(serviceName || '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  if (!norm) return false;
  return (
    norm.includes('COMPRA') ||
    norm.includes('SITIO WEB') ||
    norm.includes('PUERTA A PUERTA')
  );
}

export function detectInvoicedWeightUnit(serviceName?: string | null): 'lbs' | 'kg' | 'ft³' {
  const norm = String(serviceName || '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (norm.includes('MARITIMO') || norm.includes('PIE CUBICO') || norm.includes('FT3')) {
    return 'ft³';
  }
  if (
    norm.includes('MAYORISTA AEREO') ||
    norm.includes('AEREO MADRID') ||
    norm.includes('MADRID') ||
    norm.includes('TONY') ||
    norm.includes('KILO') ||
    norm.includes('KG')
  ) {
    return 'kg';
  }
  return 'lbs';
}

function normalizeTrackingWeightKey(raw?: string | null): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

function stripUspsPrefixForWeight(trkUpper: string): string {
  return trkUpper.replace(/^420\d{5}/i, '');
}

export function lookupInvoicedWeight(
  map: Map<string, InvoicedWeightEntry>,
  trackingNumber?: string | null
): InvoicedWeightEntry | null {
  const clean = normalizeTrackingWeightKey(trackingNumber);
  if (!clean) return null;
  const exact = map.get(clean);
  if (exact) return exact;
  const stripped = stripUspsPrefixForWeight(clean);
  if (stripped && stripped !== clean) {
    const byStripped = map.get(stripped);
    if (byStripped) return byStripped;
  }
  return null;
}

export async function getInvoicedWeightForTracking(
  trackingNumber?: string | null
): Promise<InvoicedWeightEntry | null> {
  const clean = normalizeTrackingWeightKey(trackingNumber);
  if (!clean || clean.length < 4) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  if (!url) return null;

  const stripped = stripUspsPrefixForWeight(clean);
  const queryTerm = stripped && stripped.length >= 8 ? stripped : clean;

  try {
    const res = await fetch(
      `${url}/rest/v1/invoice_items?select=tracking_number,weight,service_name&tracking_number=ilike.*${encodeURIComponent(queryTerm)}*&order=id.desc&limit=15`,
      { headers: getHeaders(), cache: 'no-store' }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows)) return null;

    for (const row of rows as Array<{
      tracking_number?: string;
      weight?: string | number;
      service_name?: string;
    }>) {
      if (isWeightExcludedService(row.service_name)) continue;
      const rowTrk = normalizeTrackingWeightKey(row.tracking_number);
      const rowStripped = stripUspsPrefixForWeight(rowTrk);
      const matches =
        rowTrk === clean ||
        (stripped.length >= 8 && (rowTrk === stripped || rowStripped === stripped || rowStripped === clean));
      if (!matches) continue;

      const num = parseFloat(String(row.weight ?? '').replace(/[^\d.]/g, ''));
      if (Number.isNaN(num) || num <= 0) continue;
      const cleanWeight = String(num);
      const weightUnit = detectInvoicedWeightUnit(row.service_name);
      return {
        weight: cleanWeight,
        weightUnit,
        displayWeight: `${cleanWeight} ${weightUnit}`,
      };
    }
  } catch (err) {
    console.error('Error fetching invoiced weight for tracking:', err);
  }
  return null;
}

export async function getInvoicedWeightsMap(opts?: {
  forceRefresh?: boolean;
}): Promise<Map<string, InvoicedWeightEntry>> {
  const now = Date.now();
  if (!opts?.forceRefresh && invoicedWeightsCache && invoicedWeightsCache.expiresAt > now) {
    return invoicedWeightsCache.map;
  }

  const map = new Map<string, InvoicedWeightEntry>();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  if (!url) return map;

  try {
    const pageSize = 1000;
    const maxPages = 10;
    for (let page = 0; page < maxPages; page++) {
      const from = page * pageSize;
      const to = from + pageSize - 1;
      const res = await fetch(
        `${url}/rest/v1/invoice_items?select=tracking_number,weight,service_name&tracking_number=not.is.null&weight=not.is.null&order=id.desc`,
        {
          headers: { ...getHeaders(), Range: `${from}-${to}` },
          cache: 'no-store',
        }
      );
      if (!res.ok) break;
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) break;

      for (const row of rows as Array<{
        tracking_number?: string;
        weight?: string | number;
        service_name?: string;
      }>) {
        if (isWeightExcludedService(row.service_name)) continue;
        const trk = normalizeTrackingWeightKey(row.tracking_number);
        if (!trk || trk.length < 4) continue;
        // Ordered newest-first, so keep the most recent invoice weight per tracking
        if (map.has(trk)) continue;
        const num = parseFloat(String(row.weight ?? '').replace(/[^\d.]/g, ''));
        if (Number.isNaN(num) || num <= 0) continue;
        const cleanWeight = String(num);
        const weightUnit = detectInvoicedWeightUnit(row.service_name);
        const entry: InvoicedWeightEntry = {
          weight: cleanWeight,
          weightUnit,
          displayWeight: `${cleanWeight} ${weightUnit}`,
        };
        map.set(trk, entry);
        const stripped = stripUspsPrefixForWeight(trk);
        if (stripped && stripped !== trk && stripped.length >= 8 && !map.has(stripped)) {
          map.set(stripped, entry);
        }
      }

      if (rows.length < pageSize) break;
    }
  } catch (err) {
    console.error('Error fetching invoiced weights map:', err);
  }

  invoicedWeightsCache = { map, expiresAt: now + 30_000 };
  return map;
}

async function syncInvoicedWeightsToInventory(items: Record<string, unknown>[]): Promise<void> {
  invalidateInvoicedWeightsCache();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  if (!url || !Array.isArray(items) || items.length === 0) return;

  const updates: Array<{ trk: string; displayWeight: string }> = [];
  for (const item of items) {
    const serviceName = String(item.service_name || '');
    if (isWeightExcludedService(serviceName)) continue;
    const trk = String(item.tracking_number || '').trim();
    if (!trk || trk.length < 4) continue;
    const num = parseFloat(String(item.weight ?? '').replace(/[^\d.]/g, ''));
    if (Number.isNaN(num) || num <= 0) continue;
    const unit = detectInvoicedWeightUnit(serviceName);
    updates.push({ trk, displayWeight: `${num} ${unit}` });
  }

  if (updates.length === 0) return;

  await Promise.all(
    updates.map(async ({ trk, displayWeight }) => {
      try {
        await fetch(
          `${url}/rest/v1/local_inventory?id=ilike.${encodeURIComponent(trk)}`,
          {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify({ weight: displayWeight }),
          }
        );
      } catch {
        // Silent sync; do not fail invoice creation
      }
    })
  );
}

export async function createInvoice(invoice: Record<string, unknown>, items: Record<string, unknown>[]) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  
  // 1. Create Invoice
  const resInv = await fetch(`${url}/rest/v1/invoices`, {
    method: 'POST',
    headers: { ...getHeaders(), 'Prefer': 'return=representation' },
    body: JSON.stringify(invoice)
  });
  if (!resInv.ok) {
    const errorText = await resInv.text();
    console.error('Create Invoice Error:', resInv.status, errorText);
    throw new Error(`DB Error: ${errorText}`);
  }
  const invData = await resInv.json();
  const newInvoiceId = invData[0].id;

  // 2. Create Items
  if (items && items.length > 0) {
    const itemsToInsert = items.map(item => ({ ...item, invoice_id: newInvoiceId }));
    const resItems = await fetch(`${url}/rest/v1/invoice_items`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(itemsToInsert) // PostgREST supports bulk insert with an array
    });
    if (!resItems.ok) {
      console.error('Error creating invoice items');
    }
    await syncInvoicedWeightsToInventory(items);
  }

  return { success: true, id: newInvoiceId };
}

export async function updateInvoice(id: string, updates: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/invoices?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify(updates)
  });
  if (!res.ok) throw new Error('Error updating invoice');
  return { success: true };
}

export async function deleteInvoice(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  // Primero eliminamos los items
  await fetch(`${url}/rest/v1/invoice_items?invoice_id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: getHeaders()
  });
  // Luego eliminamos la factura
  const res = await fetch(`${url}/rest/v1/invoices?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: getHeaders()
  });
  if (!res.ok) throw new Error('Error deleting invoice');
  return { success: true };
}

export async function updateInvoiceWithItems(id: string, updates: Record<string, unknown>, items: Record<string, unknown>[]) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  
  // 1. Update Invoice details
  if (Object.keys(updates).length > 0) {
    await updateInvoice(id, updates);
  }

  // 2. Delete old items
  const delRes = await fetch(`${url}/rest/v1/invoice_items?invoice_id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: getHeaders()
  });
  if (!delRes.ok) {
    console.error('Error deleting old invoice items');
  }

  // 3. Insert new items
  if (items && items.length > 0) {
    const itemsToInsert = items.map(item => ({ ...item, invoice_id: id }));
    const resItems = await fetch(`${url}/rest/v1/invoice_items`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(itemsToInsert)
    });
    if (!resItems.ok) {
      console.error('Error inserting new invoice items');
    }
    await syncInvoicedWeightsToInventory(items);
  }

  return { success: true };
}

export async function updateInvoiceStatus(id: string, status: string) {
  return updateInvoice(id, { status });
}

// ----------------------------------------------------
// PAGOS (PAYMENTS)
// ----------------------------------------------------

export async function createPayment(payment: Record<string, unknown>, appliedInvoices: Record<string, unknown>[]) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  
  // 1. Create Payment
  const resPayment = await fetch(`${url}/rest/v1/payments`, {
    method: 'POST',
    headers: { ...getHeaders(), 'Prefer': 'return=representation' },
    body: JSON.stringify(payment)
  });
  
  if (!resPayment.ok) {
    const errText = await resPayment.text();
    throw new Error('Error creating payment: ' + errText);
  }
  
  const paymentData = await resPayment.json();
  const newPaymentId = paymentData[0].id;

  // 2. Apply to invoices
  if (appliedInvoices && appliedInvoices.length > 0) {
    const links = appliedInvoices.map(inv => ({
      payment_id: newPaymentId,
      invoice_id: inv.invoice_id,
      amount_applied: inv.amount_applied
    }));
    
    const resLinks = await fetch(`${url}/rest/v1/invoice_payments`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(links)
    });
    
    if (!resLinks.ok) {
      console.error('Error applying payment to invoices');
    }
  }

  return { success: true, id: newPaymentId };
}

export async function getClientInvoices(clientId: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/invoices?client_id=eq.${encodeURIComponent(clientId)}&select=*,invoice_payments(amount_applied)&order=created_at.desc`, {
    headers: getHeaders(),
    cache: 'no-store'
  });
  if (!res.ok) throw new Error('Error fetching client invoices');
  return res.json();
}

export async function getClientPayments(clientId: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const res = await fetch(`${url}/rest/v1/payments?client_id=eq.${encodeURIComponent(clientId)}&select=*,invoice_payments(invoice_id,amount_applied,invoices(invoice_number))&order=payment_date.desc,created_at.desc`, {
    headers: getHeaders(),
    cache: 'no-store'
  });
  
  if (!res.ok) {
    // If table doesn't exist or error, gracefully return empty
    return [];
  }
  
  return res.json();
}
