import { NextResponse } from 'next/server';
import { verifySignedCookie } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const WORLDBOX_API_BASE =
  process.env.WORLDBOX_API_BASE_URL || 'https://worldboxcr.com/api/jrscargo';

async function isAuthorizedAdmin(request: Request): Promise<boolean> {
  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader.match(/(?:^|;\s*)jrs_admin_auth=([^;]*)/);
  if (!match) return false;
  const adminUser = await verifySignedCookie(decodeURIComponent(match[1]));
  return Boolean(adminUser);
}

async function fetchExistingPrealertTrackings(wbToken: string): Promise<string[]> {
  try {
    const res = await fetch(`${WORLDBOX_API_BASE}/prealerts`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${wbToken}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json().catch(() => null);
    const list = Array.isArray(data)
      ? data
      : data && Array.isArray(data.prealerts)
      ? data.prealerts
      : data && Array.isArray(data.data)
      ? data.data
      : [];
    return list
      .map((item: Record<string, unknown>) => String(item.trackingNumber || '').trim().toUpperCase())
      .filter(Boolean);
  } catch {
    return [];
  }
}

export async function POST(request: Request) {
  try {
    const authorized = await isAuthorizedAdmin(request);
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Sesión de administrador requerida.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const action = String(body.action || '').trim();

    if (action === 'login' || action === 'auto_login') {
      const isAuto = action === 'auto_login';
      const identifier = isAuto
        ? String(process.env.WORLDBOX_USER || '').trim()
        : String(body.identifier || '').trim();
      const password = isAuto
        ? String(process.env.WORLDBOX_PASSWORD || '').trim()
        : String(body.password || '');

      if (!identifier || !password) {
        if (isAuto) {
          return NextResponse.json(
            { success: false, autoConfigured: false, error: 'Credenciales automáticas no configuradas.' },
            { status: 200 }
          );
        }
        return NextResponse.json(
          { success: false, error: 'Ingresa tu usuario/correo y contraseña de Worldbox.' },
          { status: 400 }
        );
      }

      const loginRes = await fetch(`${WORLDBOX_API_BASE}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ identifier, password }),
        cache: 'no-store',
      });

      const loginData = await loginRes.json().catch(() => ({}));
      if (!loginRes.ok || !loginData?.token) {
        return NextResponse.json(
          {
            success: false,
            autoConfigured: isAuto,
            error:
              loginData?.message ||
              loginData?.error ||
              'Credenciales incorrectas o Worldbox rechazó el inicio de sesión.',
          },
          { status: isAuto ? 200 : 401 }
        );
      }

      const wbToken = String(loginData.token);
      const existingTrackings = await fetchExistingPrealertTrackings(wbToken);

      return NextResponse.json({
        success: true,
        autoConfigured: isAuto,
        token: wbToken,
        user: {
          name: loginData.user?.name || loginData.user?.nombre || identifier,
          email: loginData.user?.email || identifier,
        },
        existingTrackings,
      });
    }

    if (action === 'check_existing') {
      const wbToken = String(body.wbToken || '').trim();
      if (!wbToken) {
        return NextResponse.json(
          { success: false, error: 'Debes iniciar sesión en Worldbox primero.' },
          { status: 400 }
        );
      }

      const verifyRes = await fetch(`${WORLDBOX_API_BASE}/auth/verify`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${wbToken}`, Accept: 'application/json' },
        cache: 'no-store',
      });
      if (verifyRes.status === 401 || verifyRes.status === 403) {
        return NextResponse.json(
          { success: false, tokenExpired: true, error: 'Tu sesión de Worldbox expiró. Inicia sesión nuevamente.' },
          { status: 401 }
        );
      }

      const existingTrackings = await fetchExistingPrealertTrackings(wbToken);
      return NextResponse.json({ success: true, existingTrackings });
    }

    if (action === 'create_one') {
      const wbToken = String(body.wbToken || '').trim();
      const trackingNumber = String(body.trackingNumber || '').trim();
      const courier = String(body.courier || '').trim() || 'Amazon Logistics';
      const expectedDate = String(body.expectedDate || '').trim();
      const createdDate = String(body.createdDate || '').trim();
      const consignatario = String(body.consignatario || '').trim();
      const tipoEnvio: 'maritimo' | 'aereo' = body.tipoEnvio === 'aereo' ? 'aereo' : 'maritimo';
      const retener = body.retener !== undefined ? Boolean(body.retener) : tipoEnvio === 'maritimo';
      const notes =
        body.notes !== undefined
          ? String(body.notes).trim()
          : tipoEnvio === 'maritimo'
          ? 'MAGAYA JRS CARGO'
          : '';
      const notaRetencion =
        String(body.notaRetencion || 'MAGAYA JRS CARGO').trim() || 'MAGAYA JRS CARGO';
      const contentDescription = String(body.contentDescription || 'PRODUCTO').trim() || 'PRODUCTO';

      if (!wbToken) {
        return NextResponse.json(
          { success: false, tokenExpired: true, error: 'Sesión de Worldbox requerida.' },
          { status: 401 }
        );
      }
      if (!trackingNumber || trackingNumber.length < 4) {
        return NextResponse.json(
          { success: false, error: 'Número de tracking inválido.' },
          { status: 400 }
        );
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(expectedDate)) {
        return NextResponse.json(
          { success: false, error: 'Fecha estimada de llegada inválida (YYYY-MM-DD).' },
          { status: 400 }
        );
      }

      const formData = new FormData();
      formData.append('trackingNumber', trackingNumber);
      formData.append('countryId', '2'); // Estados Unidos
      formData.append('courier', courier);
      formData.append('expectedDate', expectedDate);
      if (createdDate && /^\d{4}-\d{2}-\d{2}$/.test(createdDate)) {
        formData.append('createdAt', `${createdDate}T12:00:00.000Z`);
        formData.append('created_at', `${createdDate}T12:00:00.000Z`);
      }
      formData.append('consignatario', consignatario);
      formData.append('deliveryType', '1'); // Retirar en Sucursal
      formData.append('tipoEnvio', tipoEnvio); // 'maritimo' | 'aereo'
      formData.append('notes', notes);
      formData.append(
        'details',
        JSON.stringify([{ descripcion: contentDescription, valor: 1, cantidad: 1, url: '' }])
      );
      formData.append('retener', retener ? '1' : '0');
      if (retener) {
        formData.append('tipoRetencionId', '5'); // Despacho en Bodega
        formData.append('notaRetencion', notaRetencion);
      }

      const createRes = await fetch(`${WORLDBOX_API_BASE}/prealerts`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${wbToken}`,
          Accept: 'application/json',
        },
        body: formData,
        cache: 'no-store',
      });

      const respText = await createRes.text();
      let respJson: Record<string, unknown> = {};
      try {
        respJson = JSON.parse(respText);
      } catch {
        // non-JSON response
      }

      if (createRes.status === 401 || createRes.status === 403) {
        return NextResponse.json(
          {
            success: false,
            tokenExpired: true,
            error: 'La sesión de Worldbox expiró. Vuelve a iniciar sesión.',
          },
          { status: 401 }
        );
      }

      if (!createRes.ok) {
        const msg = String(
          respJson.message ||
            respJson.error ||
            respText.slice(0, 180) ||
            `Worldbox respondió con estado ${createRes.status}`
        );
        const alreadyExists = /exist|duplicad|ya registrad/i.test(msg);
        return NextResponse.json(
          {
            success: false,
            alreadyExists,
            error: msg,
          },
          { status: createRes.status >= 400 && createRes.status < 500 ? createRes.status : 502 }
        );
      }

      return NextResponse.json({
        success: true,
        trackingNumber,
        prealertId: respJson.id || (respJson.prealert as Record<string, unknown> | undefined)?.id || null,
        message: 'Prealerta creada en Worldbox.',
      });
    }

    return NextResponse.json({ success: false, error: 'Acción no reconocida.' }, { status: 400 });
  } catch (err) {
    console.error('POST /api/admin/worldbox-prealerts error:', err);
    return NextResponse.json(
      { success: false, error: 'Error al comunicarse con Worldbox.' },
      { status: 500 }
    );
  }
}
