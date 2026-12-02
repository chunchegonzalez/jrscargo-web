'use client';

import React, { createContext, useContext } from 'react';
import type { PortalRole } from '@/lib/portal-auth';

export type PortalClientSessionInfo = {
  clientId: string;
  email: string;
  name: string;
  lockerCode: string;
  role?: PortalRole;
};

export const PORTAL_SESSION_CACHE_KEY = 'jrs_portal_session_cache';

type PortalSessionContextValue = {
  client: PortalClientSessionInfo | null;
  setClient: React.Dispatch<React.SetStateAction<PortalClientSessionInfo | null>>;
  loadingSession: boolean;
};

const PortalSessionContext = createContext<PortalSessionContextValue>({
  client: null,
  setClient: () => {},
  loadingSession: true,
});

export function PortalSessionProvider({
  client,
  setClient,
  loadingSession,
  children,
}: PortalSessionContextValue & { children: React.ReactNode }) {
  return (
    <PortalSessionContext.Provider value={{ client, setClient, loadingSession }}>
      {children}
    </PortalSessionContext.Provider>
  );
}

export function usePortalSession(): PortalSessionContextValue {
  return useContext(PortalSessionContext);
}
