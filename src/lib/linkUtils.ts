export function sanitizeHref(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Strip invisible control chars to avoid scheme obfuscation
  const cleaned = trimmed.replace(/[\u0000-\u001F\u007F]/g, '');
  const lowerNoSpace = cleaned.replace(/\s+/g, '').toLowerCase();

  if (
    lowerNoSpace.startsWith('javascript:') ||
    lowerNoSpace.startsWith('vbscript:') ||
    lowerNoSpace.startsWith('data:')
  ) {
    return null;
  }

  // Matches web links (http://, https://), mailto:, tel:, or custom app deep-links (e.g. anki://, whatsapp://, notion://)
  if (/^(https?:\/\/|mailto:|tel:|[a-zA-Z][a-zA-Z0-9+.-]*:\/\/)/i.test(cleaned)) {
    return cleaned;
  }

  // Bare domain (e.g. "google.com/search" or "sci-hub.se")
  if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}([/?#].*)?$/.test(cleaned)) {
    return `https://${cleaned}`;
  }

  return null;
}

export function isWebHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

export function openExternalOrAppLink(rawUrl: string): boolean {
  const safe = sanitizeHref(rawUrl);
  if (!safe) return false;

  const anchor = document.createElement('a');
  anchor.href = safe;
  if (isWebHttpUrl(safe)) {
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
  }
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return true;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
