const STORAGE_KEY = 'redactdock_license_v1';

export interface SavedLicense {
  key: string;
  verifiedAt: number;
}

export function normalizeLicenseInput(input: string): string {
  const compact = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^RD[A-Z2-9]{16}$/.test(compact)) {
    const groups = compact.slice(2).match(/.{4}/g);
    return `RD-${groups?.join('-')}`;
  }
  return compact;
}

export function loadSavedLicense(): SavedLicense | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedLicense>;
    if (typeof parsed.key !== 'string' || typeof parsed.verifiedAt !== 'number') return null;
    return { key: parsed.key, verifiedAt: parsed.verifiedAt };
  } catch {
    return null;
  }
}

export function saveLicenseKey(key: string): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ key, verifiedAt: Date.now() } satisfies SavedLicense),
    );
  } catch {
    // Private browsing can block storage; the license still works for this tab.
  }
}

export function clearSavedLicense(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}
