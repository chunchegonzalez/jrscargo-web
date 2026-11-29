-- Esquema recomendado de referencia para tablas dedicadas del Portal de Clientes JRS Cargo
-- (Actualmente el portal opera de inmediato usando persistencia segura en Supabase;
--  puedes ejecutar este SQL cuando desees migrar a tablas relacionales independientes con RLS).

CREATE TABLE IF NOT EXISTS public.client_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  locker_code TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.client_auth_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash TEXT UNIQUE NOT NULL,
  client_id TEXT NOT NULL,
  email TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('activate', 'reset')),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.client_prealerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id TEXT NOT NULL,
  client_email TEXT NOT NULL,
  locker_code TEXT NOT NULL,
  tracking_number TEXT NOT NULL,
  store_name TEXT NOT NULL,
  description TEXT NOT NULL,
  declared_value_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
  estimated_weight_lbs NUMERIC(10, 2) NOT NULL DEFAULT 0,
  warehouse TEXT NOT NULL CHECK (warehouse IN ('Miami', 'Madrid', 'China')),
  invoice_file_name TEXT,
  status TEXT NOT NULL DEFAULT 'Registrada',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_prealerts_client_id ON public.client_prealerts (client_id);
CREATE INDEX IF NOT EXISTS idx_client_prealerts_tracking ON public.client_prealerts (tracking_number);
