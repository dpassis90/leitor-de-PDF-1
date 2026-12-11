import type { CustomFontItem } from '../types/study';

const registeredIds = new Set<string>();

function sanitizeFontFamilyName(raw: string): string {
  return raw
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9\s\-_]/g, '')
    .trim()
    .slice(0, 48) || 'FontePersonalizada';
}

export async function registerCustomFont(font: CustomFontItem): Promise<void> {
  if (registeredIds.has(font.id)) return;

  if (font.sourceType === 'google' && font.googleUrl) {
    const existing = document.querySelector(`link[data-font-id="${font.id}"]`);
    if (!existing) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = font.googleUrl;
      link.setAttribute('data-font-id', font.id);
      document.head.appendChild(link);
    }
    registeredIds.add(font.id);
    return;
  }

  if (font.sourceType === 'uploaded' && font.dataUrl) {
    try {
      const familyClean = font.cssFamily.replace(/['"]/g, '').split(',')[0].trim();
      const face = new FontFace(familyClean, `url(${font.dataUrl})`);
      const loaded = await face.load();
      document.fonts.add(loaded);
      registeredIds.add(font.id);
    } catch {
      // Fallback gracefully if a browser rejects a malformed font file
    }
  }
}

export async function importFontFile(file: File): Promise<CustomFontItem> {
  const lower = file.name.toLowerCase();
  if (
    !lower.endsWith('.ttf') &&
    !lower.endsWith('.otf') &&
    !lower.endsWith('.woff') &&
    !lower.endsWith('.woff2')
  ) {
    throw new Error('Formato não suportado. Envie um arquivo .ttf, .otf, .woff ou .woff2.');
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error('Arquivo de fonte muito grande (máximo 4 MB).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler arquivo de fonte.'));
    reader.readAsDataURL(file);
  });

  const displayName = sanitizeFontFamilyName(file.name);
  const uniqueFamily = `UserFont_${displayName.replace(/\s+/g, '_')}_${Date.now().toString(36)}`;
  const ext = lower.split('.').pop() || 'ttf';

  const item: CustomFontItem = {
    id: `font_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: displayName,
    cssFamily: `'${uniqueFamily}', sans-serif`,
    sourceType: 'uploaded',
    format: ext,
    dataUrl,
    createdAtMs: Date.now(),
  };

  const face = new FontFace(uniqueFamily, `url(${dataUrl})`);
  const loaded = await face.load();
  document.fonts.add(loaded);
  registeredIds.add(item.id);

  return item;
}

export function createGoogleFontItem(fontNameInput: string): CustomFontItem {
  const cleanName = fontNameInput.trim().replace(/[^a-zA-Z0-9\s\-]/g, '').slice(0, 60);
  if (!cleanName) {
    throw new Error('Informe o nome da fonte do Google Fonts (ex: Dancing Script).');
  }
  const encoded = encodeURIComponent(cleanName).replace(/%20/g, '+');
  const item: CustomFontItem = {
    id: `gfont_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    cssFamily: `'${cleanName}', cursive, sans-serif`,
    sourceType: 'google',
    googleUrl: `https://fonts.googleapis.com/css2?family=${encoded}:wght@400;600;700&display=swap`,
    createdAtMs: Date.now(),
  };
  void registerCustomFont(item);
  return item;
}
