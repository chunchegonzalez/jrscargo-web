import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const headers = {
      'apikey': key,
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json'
    };

    const { searchParams } = new URL(request.url);
    const rawPrefix = (searchParams.get('prefix') || 'F').trim().toUpperCase();
    const prefix = rawPrefix === 'FSW' ? 'FSW' : 'F';

    // Fetch existing invoice numbers with this prefix to find the true highest numeric suffix
    const res = await fetch(
      `${url}/rest/v1/invoices?select=invoice_number&invoice_number=like.${prefix}-*&order=created_at.desc&limit=50`,
      {
        headers,
        cache: 'no-store'
      }
    );
    
    if (!res.ok) {
      throw new Error('Failed to fetch latest invoice');
    }

    const data = await res.json();
    let maxNum = 0;
    const regex = new RegExp(`^${prefix}-(\\d+)$`, 'i');

    if (Array.isArray(data)) {
      for (const row of data as Array<{ invoice_number?: string }>) {
        const match = String(row.invoice_number || '').trim().match(regex);
        if (match && match[1]) {
          const n = parseInt(match[1], 10);
          if (!Number.isNaN(n) && n > maxNum) maxNum = n;
        }
      }
    }

    const nextNumber = maxNum + 1;
    const formattedNumber = `${prefix}-${nextNumber.toString().padStart(4, '0')}`;

    return NextResponse.json({ success: true, nextNumber: formattedNumber, prefix }, { status: 200 });
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Error fetching next invoice number';
    return NextResponse.json({ success: false, error: errorMsg }, { status: 500 });
  }
}
