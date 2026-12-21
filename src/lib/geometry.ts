export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

export function makeRect(x1: number, y1: number, x2: number, y2: number): Rect {
  const left = clamp(Math.min(x1, x2));
  const top = clamp(Math.min(y1, y2));
  const right = clamp(Math.max(x1, x2));
  const bottom = clamp(Math.max(y1, y2));
  return { x: left, y: top, w: right - left, h: bottom - top };
}

export function pointerToNormalized(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): { x: number; y: number } {
  return {
    x: clamp((clientX - rect.left) / rect.width),
    y: clamp((clientY - rect.top) / rect.height),
  };
}

export function isUsableRect(rect: Rect, minSize = 0.004): boolean {
  return rect.w >= minSize && rect.h >= minSize;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function redactedFileName(name: string): string {
  const base = name.replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'document';
  return `${base}-redacted.pdf`;
}
