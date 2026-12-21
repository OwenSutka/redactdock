import { createContext, useContext } from 'react';
import type { AppConfig } from '../lib/api';

export type LicenseStatus = 'checking' | 'free' | 'pro';

export interface AppContextValue {
  config: AppConfig | null;
  configError: string | null;
  reloadConfig: () => void;
  licenseStatus: LicenseStatus;
  licenseKey: string | null;
  activateLicense: (key: string) => Promise<boolean>;
  acceptOrderLicense: (key: string) => void;
  signOutLicense: () => void;
  checkoutOpen: boolean;
  checkoutReason: string | null;
  openCheckout: (reason?: string) => void;
  closeCheckout: () => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
