import { NextResponse } from 'next/server';
import { getPortalClientFromRequest, PortalNotificationPrefs } from '@/lib/portal-auth';
import { loadPortalAccountsState, savePortalAccountsState } from '@/lib/portal-data';

export const dynamic = 'force-dynamic';

const DEFAULT_PREFS: PortalNotificationPrefs = {
  enabled: false,
  onInTransit: true,
  onReadyInCr: true,
};

export async function GET(request: Request) {
  try {
    const client = await getPortalClientFromRequest(request);
    if (!client) {
      return NextResponse.json({ success: false, error: 'Sesión requerida.' }, { status: 401 });
    }

    const state = await loadPortalAccountsState();
    const account = state.accounts[client.email.toLowerCase()];
    const notifications: PortalNotificationPrefs = account?.notifications
      ? {
          enabled: Boolean(account.notifications.enabled),
          onInTransit: account.notifications.onInTransit !== false,
          onReadyInCr: account.notifications.onReadyInCr !== false,
          updatedAtIso: account.notifications.updatedAtIso,
        }
      : { ...DEFAULT_PREFS };

    return NextResponse.json({ success: true, notifications });
  } catch (err) {
    console.error('GET /api/portal/notifications error:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudieron cargar las preferencias de notificación.' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const client = await getPortalClientFromRequest(request);
    if (!client) {
      return NextResponse.json({ success: false, error: 'Sesión requerida.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const state = await loadPortalAccountsState();
    const emailKey = client.email.toLowerCase();
    const account = state.accounts[emailKey];

    if (!account) {
      return NextResponse.json({ success: false, error: 'Cuenta no encontrada.' }, { status: 404 });
    }

    const updated: PortalNotificationPrefs = {
      enabled: Boolean(body.enabled),
      onInTransit: body.onInTransit !== false,
      onReadyInCr: body.onReadyInCr !== false,
      updatedAtIso: new Date().toISOString(),
    };

    account.notifications = updated;
    await savePortalAccountsState(state);

    return NextResponse.json({ success: true, notifications: updated });
  } catch (err) {
    console.error('PUT /api/portal/notifications error:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudieron guardar las preferencias de notificación.' },
      { status: 500 }
    );
  }
}
