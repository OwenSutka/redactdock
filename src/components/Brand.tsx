import { Link } from '../lib/router';

export const GITHUB_URL = 'https://github.com/OwenSutka/redactdock';

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#10231d" />
      <path d="M9 7.5h10.2l4.3 4.4V24.5H9z" fill="#f5f0e5" />
      <path d="M19.2 7.5v4.4h4.3" fill="#d9e0d8" />
      <rect x="11.8" y="15" width="9.5" height="3.2" rx="0.8" fill="#ff6b3d" />
      <rect x="11.8" y="20.2" width="6.4" height="1.6" rx="0.8" fill="#10231d" opacity="0.55" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className={`logo${light ? ' logo-light' : ''}`} aria-label="RedactDock home">
      <LogoMark />
      <span>RedactDock</span>
    </Link>
  );
}
