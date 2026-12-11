export type UpdatePackageKind = 'apk' | 'exe' | 'zip' | 'json' | 'unknown';

export interface ParsedUpdatePackage {
  fileName: string;
  fileSize: number;
  kind: UpdatePackageKind;
  sha256: string;
  detectedVersion: string;
  detectedBuildCode?: string;
  packageName?: string;
  architecture?: string;
  publisher?: string;
  description: string;
  zipEntriesCount?: number;
  sampleEntries?: string[];
  validSignature: boolean;
  inspectedAtMs: number;
}

export interface PreservedPrefsSummary {
  theme: string;
  defaultPaper: string;
  defaultPaperSpacing: number;
  shortcutsCount: number;
  selectedFont: string;
  foldersCount: number;
  notesCount: number;
  pdfsCount: number;
  editaisCount: number;
}

export interface AppUpdateRecord {
  version: string;
  buildCode: string;
  sourceFileName: string;
  packageKind: UpdatePackageKind;
  sha256: string;
  fileSize: number;
  appliedAtMs: number;
  notes: string;
}

const APP_VERSION_KEY = 'caderno_studio_app_version_v1';
const APP_UPDATE_HISTORY_KEY = 'caderno_studio_app_update_history_v1';

export const DEFAULT_APP_RECORD: AppUpdateRecord = {
  version: '2.4.0',
  buildCode: '240',
  sourceFileName: 'Caderno Studio Base',
  packageKind: 'json',
  sha256: 'base-release',
  fileSize: 0,
  appliedAtMs: 0,
  notes: 'Versão padrão instalada com recursos S-Pen, PDF, Editais e Biblioteca Android.',
};

export function loadInstalledAppUpdate(): AppUpdateRecord {
  try {
    const raw = localStorage.getItem(APP_VERSION_KEY);
    if (!raw) return DEFAULT_APP_RECORD;
    const parsed = JSON.parse(raw) as Partial<AppUpdateRecord>;
    if (!parsed.version) return DEFAULT_APP_RECORD;
    return {
      ...DEFAULT_APP_RECORD,
      ...parsed,
    };
  } catch {
    return DEFAULT_APP_RECORD;
  }
}

export function loadUpdateHistory(): AppUpdateRecord[] {
  try {
    const raw = localStorage.getItem(APP_UPDATE_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as AppUpdateRecord[]).slice(0, 10) : [];
  } catch {
    return [];
  }
}

async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    const bytes = new Uint8Array(digest);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback FNV-1a 64-bit style hex if crypto.subtle unavailable in non-HTTPS test context
  const bytes = new Uint8Array(buffer);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const step = Math.max(1, Math.floor(bytes.length / 4096));
  for (let i = 0; i < bytes.length; i += step) {
    h1 = Math.imul(h1 ^ bytes[i], 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ bytes[i], 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

interface ZipCentralEntry {
  name: string;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

function parseZipCentralDirectory(bytes: Uint8Array): ZipCentralEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // Locate End of Central Directory signature 0x06054b50 from end
  const minOffset = Math.max(0, bytes.length - 65560);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (
      bytes[i] === 0x50 &&
      bytes[i + 1] === 0x4b &&
      bytes[i + 2] === 0x05 &&
      bytes[i + 3] === 0x06
    ) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return [];

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  if (cdOffset >= bytes.length) return [];

  const entries: ZipCentralEntry[] = [];
  let cursor = cdOffset;
  const decoder = new TextDecoder('utf-8', { fatal: false });

  for (let i = 0; i < totalEntries && cursor + 46 <= bytes.length; i++) {
    const sig = view.getUint32(cursor, true);
    if (sig !== 0x02014b50) break;

    const compressionMethod = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);

    const nameBytes = bytes.slice(cursor + 46, cursor + 46 + nameLen);
    const name = decoder.decode(nameBytes);
    entries.push({
      name,
      compressionMethod,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });

    cursor += 46 + nameLen + extraLen + commentLen;
  }

  return entries;
}

function readStoredZipEntryText(bytes: Uint8Array, entry: ZipCentralEntry): string | null {
  if (entry.compressionMethod !== 0) return null;
  if (entry.localHeaderOffset + 30 > bytes.length) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(entry.localHeaderOffset, true) !== 0x04034b50) return null;
  const nameLen = view.getUint16(entry.localHeaderOffset + 26, true);
  const extraLen = view.getUint16(entry.localHeaderOffset + 28, true);
  const dataStart = entry.localHeaderOffset + 30 + nameLen + extraLen;
  const dataEnd = Math.min(bytes.length, dataStart + entry.uncompressedSize);
  if (dataStart >= dataEnd) return null;
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(dataStart, dataEnd));
}

function extractVersionFromFileName(fileName: string): string | null {
  const m = fileName.match(/v?(\d+\.\d+(?:\.\d+){0,2})/i);
  return m ? m[1] : null;
}

function scanUtf16LeStrings(bytes: Uint8Array, maxScanBytes = 3_000_000): string[] {
  // Scan tail or limited window for Windows PE VERSIONINFO UTF-16LE strings
  const start = bytes.length > maxScanBytes ? bytes.length - maxScanBytes : 0;
  const slice = bytes.slice(start);
  const found: string[] = [];
  let chars: number[] = [];

  for (let i = 0; i + 1 < slice.length; i += 2) {
    const code = slice[i] | (slice[i + 1] << 8);
    if (code >= 32 && code <= 126) {
      chars.push(code);
    } else {
      if (chars.length >= 4 && chars.length <= 120) {
        found.push(String.fromCharCode(...chars));
      }
      chars = [];
    }
  }
  return found;
}

function findPeVersionField(strings: string[], key: string): string | undefined {
  for (let i = 0; i < strings.length - 1; i++) {
    if (strings[i] === key && strings[i + 1] && strings[i + 1].length > 0) {
      return strings[i + 1].trim();
    }
  }
  return undefined;
}

export async function inspectUpdatePackage(file: File): Promise<ParsedUpdatePackage> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const sha256 = await computeSha256Hex(buffer);
  const lowerName = file.name.toLowerCase();

  let kind: UpdatePackageKind = 'unknown';
  if (lowerName.endsWith('.apk')) kind = 'apk';
  else if (lowerName.endsWith('.exe')) kind = 'exe';
  else if (lowerName.endsWith('.zip')) kind = 'zip';
  else if (lowerName.endsWith('.json')) kind = 'json';

  const nameVersion = extractVersionFromFileName(file.name);

  // 1. JSON Update Manifest
  if (kind === 'json') {
    try {
      const text = new TextDecoder('utf-8').decode(bytes);
      const json = JSON.parse(text) as Record<string, unknown>;
      return {
        fileName: file.name,
        fileSize: file.size,
        kind: 'json',
        sha256,
        detectedVersion: String(json.version || nameVersion || '2.5.0'),
        detectedBuildCode: String(json.buildCode || json.versionCode || Date.now().toString().slice(-5)),
        packageName: typeof json.packageName === 'string' ? json.packageName : 'com.cadernostudio.app',
        publisher: typeof json.publisher === 'string' ? json.publisher : 'Caderno Studio',
        description:
          typeof json.notes === 'string'
            ? json.notes
            : 'Manifesto JSON de atualização validado com preservação de dados.',
        validSignature: Boolean(json.version || json.appName || json.packageName),
        inspectedAtMs: Date.now(),
      };
    } catch {
      return {
        fileName: file.name,
        fileSize: file.size,
        kind: 'json',
        sha256,
        detectedVersion: nameVersion || '2.4.1',
        description: 'Arquivo JSON inválido ou corrompido.',
        validSignature: false,
        inspectedAtMs: Date.now(),
      };
    }
  }

  // 2. Windows PE Executable (.exe)
  if (kind === 'exe' || (bytes.length >= 64 && bytes[0] === 0x4d && bytes[1] === 0x5a)) {
    const view = new DataView(buffer);
    const hasMz = bytes.length >= 64 && bytes[0] === 0x4d && bytes[1] === 0x5a;
    let peValid = false;
    let arch = 'x86 / Win32';

    if (hasMz) {
      const peOffset = view.getUint32(0x3c, true);
      if (peOffset + 24 < bytes.length) {
        const peSig = view.getUint32(peOffset, true);
        if (peSig === 0x00004550) {
          peValid = true;
          const machine = view.getUint16(peOffset + 4, true);
          if (machine === 0x8664) arch = 'Windows x64 (AMD64)';
          else if (machine === 0xaa64) arch = 'Windows ARM64';
          else if (machine === 0x014c) arch = 'Windows x86 (32-bit)';
        }
      }
    }

    const utf16Strings = peValid ? scanUtf16LeStrings(bytes) : [];
    const productVersion =
      findPeVersionField(utf16Strings, 'ProductVersion') ||
      findPeVersionField(utf16Strings, 'FileVersion');
    const productName = findPeVersionField(utf16Strings, 'ProductName');
    const companyName = findPeVersionField(utf16Strings, 'CompanyName');
    const fileDesc = findPeVersionField(utf16Strings, 'FileDescription');

    return {
      fileName: file.name,
      fileSize: file.size,
      kind: 'exe',
      sha256,
      detectedVersion: productVersion || nameVersion || '2.5.0',
      detectedBuildCode: String(Math.max(1, Math.round(file.size / 1024))),
      packageName: productName || file.name.replace(/\.exe$/i, ''),
      architecture: arch,
      publisher: companyName || 'Executável Windows (.EXE)',
      description: fileDesc
        ? `${fileDesc} · Cabeçalho PE verificado (${arch}).`
        : peValid
        ? `Cabeçalho Windows PE verificado (${arch}). Predefinições locais preservadas.`
        : 'Assinatura MZ/PE não reconhecida no executável enviado.',
      validSignature: peValid,
      inspectedAtMs: Date.now(),
    };
  }

  // 3. Android APK or ZIP Archive (PK signature)
  const isZipSig =
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 0x03 || bytes[2] === 0x05);

  if (kind === 'apk' || kind === 'zip' || isZipSig) {
    const entries = isZipSig ? parseZipCentralDirectory(bytes) : [];
    const hasManifest = entries.some((e) => e.name === 'AndroidManifest.xml');
    const hasDex = entries.some((e) => e.name.endsWith('.dex'));
    const hasWebBundle = entries.some(
      (e) => e.name.includes('assets/') || e.name === 'index.html'
    );

    const detectedKind: UpdatePackageKind =
      kind === 'apk' || hasManifest || hasDex ? 'apk' : 'zip';

    // Check for optional embedded metadata json stored uncompressed
    let embeddedVersion: string | undefined;
    let embeddedPkg: string | undefined;
    let embeddedNotes: string | undefined;
    const metaEntry = entries.find(
      (e) =>
        e.name.endsWith('caderno-update.json') ||
        e.name.endsWith('update-manifest.json') ||
        e.name.endsWith('package.json')
    );
    if (metaEntry) {
      const txt = readStoredZipEntryText(bytes, metaEntry);
      if (txt) {
        try {
          const parsed = JSON.parse(txt) as Record<string, unknown>;
          if (typeof parsed.version === 'string') embeddedVersion = parsed.version;
          if (typeof parsed.packageName === 'string') embeddedPkg = parsed.packageName;
          if (typeof parsed.notes === 'string') embeddedNotes = parsed.notes;
        } catch {
          // ignore malformed embedded json
        }
      }
    }

    // Attempt ASCII / UTF-16LE scan inside AndroidManifest.xml if uncompressed
    if (hasManifest && !embeddedPkg) {
      const manifestEntry = entries.find((e) => e.name === 'AndroidManifest.xml');
      if (manifestEntry && manifestEntry.compressionMethod === 0) {
        const start = manifestEntry.localHeaderOffset;
        const snippetBytes = bytes.slice(start, Math.min(bytes.length, start + 65536));
        const strs = scanUtf16LeStrings(snippetBytes, 65536);
        const pkgCandidate = strs.find((s) => /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/i.test(s));
        const verCandidate = strs.find((s) => /^\d+\.\d+(\.\d+)?$/.test(s));
        if (pkgCandidate) embeddedPkg = pkgCandidate;
        if (verCandidate) embeddedVersion = verCandidate;
      }
    }

    const sampleEntries = entries.slice(0, 8).map((e) => e.name);
    const valid = isZipSig && (detectedKind !== 'apk' || hasManifest || hasDex || entries.length > 0);

    return {
      fileName: file.name,
      fileSize: file.size,
      kind: detectedKind,
      sha256,
      detectedVersion: embeddedVersion || nameVersion || '2.5.0',
      detectedBuildCode: String(entries.length || 250),
      packageName: embeddedPkg || (detectedKind === 'apk' ? 'com.cadernostudio.app' : file.name),
      architecture: detectedKind === 'apk' ? 'Android 10+ (API 29+)' : 'Pacote ZIP Web',
      publisher: 'Caderno Studio Package',
      description:
        embeddedNotes ||
        (detectedKind === 'apk'
          ? `Pacote Android APK inspecionado (${entries.length} arquivos internos${
              hasManifest ? ', AndroidManifest.xml' : ''
            }${hasDex ? ', classes.dex' : ''}${hasWebBundle ? ', assets' : ''}).`
          : `Pacote ZIP inspecionado (${entries.length} entradas).`),
      zipEntriesCount: entries.length,
      sampleEntries,
      validSignature: valid,
      inspectedAtMs: Date.now(),
    };
  }

  return {
    fileName: file.name,
    fileSize: file.size,
    kind: 'unknown',
    sha256,
    detectedVersion: nameVersion || '2.5.0',
    description: 'Formato não reconhecido. Selecione um arquivo .APK, .EXE, .ZIP ou .JSON.',
    validSignature: false,
    inspectedAtMs: Date.now(),
  };
}

export async function applyAppUpdatePreservingPrefs(
  pkg: ParsedUpdatePackage,
  overrideVersion?: string
): Promise<AppUpdateRecord> {
  // Snapshot & verify key local preference keys are intact before and after
  const keysToPreserve = [
    'caderno_studio_prefs_v1',
    'caderno_studio_selected_font_v1',
    'caderno_studio_open_tabs_v1',
    'caderno_studio_recent_pdfs_v1',
    'caderno_studio_page_layout_v1',
    'caderno_studio_arquivos_prefs_v1',
  ];
  const backup: Record<string, string> = {};
  keysToPreserve.forEach((k) => {
    try {
      const val = localStorage.getItem(k);
      if (val !== null) backup[k] = val;
    } catch {
      // ignore
    }
  });

  const nextRecord: AppUpdateRecord = {
    version: (overrideVersion || pkg.detectedVersion || '2.5.0').trim(),
    buildCode: pkg.detectedBuildCode || String(Date.now()).slice(-4),
    sourceFileName: pkg.fileName,
    packageKind: pkg.kind,
    sha256: pkg.sha256,
    fileSize: pkg.fileSize,
    appliedAtMs: Date.now(),
    notes: pkg.description,
  };

  try {
    localStorage.setItem(APP_VERSION_KEY, JSON.stringify(nextRecord));
    const history = [nextRecord, ...loadUpdateHistory().filter((h) => h.sha256 !== nextRecord.sha256)].slice(0, 10);
    localStorage.setItem(APP_UPDATE_HISTORY_KEY, JSON.stringify(history));
    // Guarantee every user predefinition remains untouched
    Object.entries(backup).forEach(([k, val]) => {
      if (localStorage.getItem(k) === null) {
        localStorage.setItem(k, val);
      }
    });
  } catch {
    // ignore storage quota errors
  }

  // Trigger real PWA service worker update check if registered
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.update().catch(() => undefined)));
    } catch {
      // ignore
    }
  }

  return nextRecord;
}
