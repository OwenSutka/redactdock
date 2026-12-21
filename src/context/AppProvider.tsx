import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, type AppConfig } from '../lib/api';
import { clearSavedLicense, loadSavedLicense, normalizeLicenseInput, saveLicenseKey } from '../lib/license';
import { AppContext, type LicenseStatus } from './AppContext';
import { CheckoutModal } from '../components/CheckoutModal';

export function AppProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [configAttempt, setConfigAttempt] = useState(0);
  const [licenseStatus, setLicenseStatus] = useState<LicenseStatus>('checking');
  const [licenseKey, setLicenseKey] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutReason, setCheckoutReason] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getConfig()
      .then((nextConfig) => {
        if (cancelled) return;
        setConfig(nextConfig);
        setConfigError(null);
      })
      .catch((error: Error) => {
        if (cancelled) return;
        setConfigError(error.message || 'Could not load checkout details.');
      });
    return () => {
      cancelled = true;
    };
  }, [configAttempt]);

  useEffect(() => {
    const saved = loadSavedLicense();
    if (!saved) {
      setLicenseStatus('free');
      return;
    }
    setLicenseKey(saved.key);
    setLicenseStatus('pro');
    let cancelled = false;
    api
      .verifyLicense(saved.key)
      .then((result) => {
        if (cancelled) return;
        if (!result.valid) {
          clearSavedLicense();
          setLicenseKey(null);
          setLicenseStatus('free');
        }
      })
      .catch(() => {
        // Keep the locally verified license when offline; processing never needs the network.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activateLicense = useCallback(async (input: string) => {
    const normalized = normalizeLicenseInput(input);
    if (!normalized) return false;
    const result = await api.verifyLicense(normalized);
    if (!result.valid) return false;
    saveLicenseKey(normalized);
    setLicenseKey(normalized);
    setLicenseStatus('pro');
    return true;
  }, []);

  const acceptOrderLicense = useCallback((key: string) => {
    const normalized = normalizeLicenseInput(key);
    saveLicenseKey(normalized);
    setLicenseKey(normalized);
    setLicenseStatus('pro');
  }, []);

  const signOutLicense = useCallback(() => {
    clearSavedLicense();
    setLicenseKey(null);
    setLicenseStatus('free');
  }, []);

  const openCheckout = useCallback((reason?: string) => {
    setCheckoutReason(reason || null);
    setCheckoutOpen(true);
  }, []);

  const closeCheckout = useCallback(() => {
    setCheckoutOpen(false);
    setCheckoutReason(null);
  }, []);

  const value = useMemo(
    () => ({
      config,
      configError,
      reloadConfig: () => setConfigAttempt((attempt) => attempt + 1),
      licenseStatus,
      licenseKey,
      activateLicense,
      acceptOrderLicense,
      signOutLicense,
      checkoutOpen,
      checkoutReason,
      openCheckout,
      closeCheckout,
    }),
    [
      config,
      configError,
      licenseStatus,
      licenseKey,
      activateLicense,
      acceptOrderLicense,
      signOutLicense,
      checkoutOpen,
      checkoutReason,
      openCheckout,
      closeCheckout,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <CheckoutModal />
    </AppContext.Provider>
  );
}
