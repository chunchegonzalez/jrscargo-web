import { NextResponse } from 'next/server';
import { getAuthUserFromRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const getHeaders = () => {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  return {
    'apikey': key,
    'Authorization': 'Bearer ' + key,
    'Content-Type': 'application/json'
  };
};

const getBaseUrl = () => {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || '';
};

export async function GET(request: Request) {
  const user = await getAuthUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Acceso no autorizado.' }, { status: 401 });
  }
  try {
    const url = getBaseUrl() + '/rest/v1/contact_submissions?select=*&order=created_at.desc';
    const res = await fetch(url, { headers: getHeaders() });
    const data = await res.json() as Record<string, unknown>[];
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getAuthUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Acceso no autorizado.' }, { status: 401 });
  }
  try {
    const body = await request.json() as Record<string, unknown>;
    const safeBody = {
      company_name: String(body.company_name || '').slice(0, 200),
      contact_name: String(body.contact_name || '').slice(0, 200),
      email: String(body.email || '').slice(0, 200),
      phone: String(body.phone || '').slice(0, 50),
      volume: String(body.volume || '').slice(0, 50),
      message: String(body.message || '').slice(0, 2000),
      status: String(body.status || 'nuevo').slice(0, 40),
    };
    const url = getBaseUrl() + '/rest/v1/contact_submissions';
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        ...getHeaders(),
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(safeBody)
    });
    const data = await res.json() as Record<string, unknown>[];
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: 'Failed to create' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = await getAuthUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Acceso no autorizado.' }, { status: 401 });
  }
  try {
    const body = await request.json() as { id?: number | string, status?: string };
    const idStr = String(body.id ?? '').trim();
    const statusStr = String(body.status || '').trim().slice(0, 50);
    if (!idStr || !/^[a-zA-Z0-9-]+$/.test(idStr) || !statusStr) {
      return NextResponse.json({ error: 'Missing or invalid id or status' }, { status: 400 });
    }
    const url = getBaseUrl() + '/rest/v1/contact_submissions?id=eq.' + encodeURIComponent(idStr);
    const res = await fetch(url, {
      method: 'PATCH',
      headers: {
        ...getHeaders(),
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({ status: statusStr })
    });
    const data = await res.json() as Record<string, unknown>[];
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 });
  }
}
