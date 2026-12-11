export type AiAvatarSpecies =
  | 'girl'
  | 'boy'
  | 'dog'
  | 'cockatiel'
  | 'cat'
  | 'owl'
  | 'hamster'
  | 'paperclip';

export type AiHairStyle =
  | 'wavy'
  | 'curly'
  | 'coiled'
  | 'ringlets'
  | 'messy'
  | 'straight'
  | 'pigtails'
  | 'short'
  | 'classic'
  | 'tousled'
  | 'blackpower'
  | 'braided'
  | 'dreadlocks'
  | 'angel-curls'
  | 'mohawk';

export type AiHairLength = 'short' | 'medium' | 'long';

export type AiProfession =
  | 'none'
  | 'doctor'
  | 'astronaut'
  | 'biologist'
  | 'agronomist'
  | 'police'
  | 'teacher';

export type AiGlassesStyle = 'none' | 'prescription' | 'sunglasses';
export type AiHatStyle = 'none' | 'graduation';
export type AiDisplayMode = 'animated' | 'classic-button';

export interface AiCompanionConfig {
  displayMode: AiDisplayMode;
  species: AiAvatarSpecies;
  name: string;
  skinTone: string;
  skinIntensity: number; // 20 - 100
  hairColor: string;
  hairIntensity: number; // 20 - 100
  hairStyle: AiHairStyle;
  hairLength: AiHairLength;
  profession: AiProfession;
  glasses: AiGlassesStyle;
  hat: AiHatStyle;
  hasMagnifier: boolean;
  animalColor: string; // 'natural' or hex color
}

export interface AiAvatarPresetMeta {
  species: AiAvatarSpecies;
  label: string;
  subtitle: string;
  defaultName: string;
  supportsHumanCustomization: boolean;
  supportsAnimalColor: boolean;
}

export const AI_AVATAR_PRESETS: AiAvatarPresetMeta[] = [
  {
    species: 'girl',
    label: 'Menina',
    subtitle: 'Visual estudantil personalizável',
    defaultName: 'Lulu',
    supportsHumanCustomization: true,
    supportsAnimalColor: false,
  },
  {
    species: 'boy',
    label: 'Menino',
    subtitle: 'Visual jovem personalizável',
    defaultName: 'Gabriel',
    supportsHumanCustomization: true,
    supportsAnimalColor: false,
  },
  {
    species: 'dog',
    label: 'Cachorro (Beagle)',
    subtitle: 'Orelhas caídas e focinho tricolor',
    defaultName: 'Bigou',
    supportsHumanCustomization: false,
    supportsAnimalColor: true,
  },
  {
    species: 'cockatiel',
    label: 'Calopsita Cara Branca',
    subtitle: 'Topete levemente amarelo e cara branca',
    defaultName: 'Sheldon',
    supportsHumanCustomization: false,
    supportsAnimalColor: true,
  },
  {
    species: 'cat',
    label: 'Gato Fofo',
    subtitle: 'Peludinho amarelo creme bem macio',
    defaultName: 'Piuí',
    supportsHumanCustomization: false,
    supportsAnimalColor: true,
  },
  {
    species: 'owl',
    label: 'Coruja Buraqueira',
    subtitle: 'Sobrancelhas brancas e olhar atento',
    defaultName: 'Pitty',
    supportsHumanCustomization: false,
    supportsAnimalColor: true,
  },
  {
    species: 'hamster',
    label: 'Hamster Fofinho',
    subtitle: 'Bochechas cheias, orelhinhas e bigodes',
    defaultName: 'Bolinha',
    supportsHumanCustomization: false,
    supportsAnimalColor: true,
  },
  {
    species: 'paperclip',
    label: 'Clipe de Papel',
    subtitle: 'Clássico clipe animado',
    defaultName: 'Peiper',
    supportsHumanCustomization: false,
    supportsAnimalColor: false,
  },
];

export const SKIN_TONE_OPTIONS: Array<{ id: string; label: string; color: string }> = [
  { id: 'branca', label: 'Clara', color: '#fde2d2' },
  { id: 'clara-rosada', label: 'Rosada', color: '#fbd3c4' },
  { id: 'amarela', label: 'Dourada', color: '#f5d2a8' },
  { id: 'parda', label: 'Parda', color: '#d49a73' },
  { id: 'morena', label: 'Morena', color: '#a56947' },
  { id: 'negra', label: 'Retinta', color: '#6b402c' },
];

export const HAIR_COLOR_OPTIONS: Array<{ id: string; label: string; color: string }> = [
  { id: 'auburn', label: 'Castanho Averm.', color: '#7b3527' },
  { id: 'chestnut', label: 'Castanho', color: '#4a2b1d' },
  { id: 'black', label: 'Preto', color: '#1f232c' },
  { id: 'honey', label: 'Loiro', color: '#d6a456' },
  { id: 'ginger', label: 'Ruivo', color: '#c84b22' },
  { id: 'blue-tint', label: 'Azul', color: '#2b599e' },
  { id: 'purple-tint', label: 'Roxo', color: '#720b98' },
];

export const HAIR_STYLE_OPTIONS: Array<{ id: AiHairStyle; label: string }> = [
  { id: 'wavy', label: 'Ondulado' },
  { id: 'curly', label: 'Cacheado' },
  { id: 'coiled', label: 'Enrolado' },
  { id: 'ringlets', label: 'Encaracolado' },
  { id: 'messy', label: 'Bagunçado' },
  { id: 'straight', label: 'Liso' },
  { id: 'pigtails', label: 'Maria Chiquinha' },
  { id: 'short', label: 'Curto' },
  { id: 'classic', label: 'Social Clássico' },
  { id: 'tousled', label: 'Desarrumado' },
  { id: 'blackpower', label: 'Black Power' },
  { id: 'braided', label: 'Trançado' },
  { id: 'dreadlocks', label: 'Rasta' },
  { id: 'angel-curls', label: 'Anjinho' },
  { id: 'mohawk', label: 'Moicano' },
];

export const HAIR_LENGTH_OPTIONS: Array<{ id: AiHairLength; label: string }> = [
  { id: 'short', label: 'Curto' },
  { id: 'medium', label: 'Médio' },
  { id: 'long', label: 'Longo' },
];

export const PROFESSION_OPTIONS: Array<{ id: AiProfession; label: string; propLabel: string }> = [
  { id: 'none', label: 'Padrão / Estudante', propLabel: 'Caneta' },
  { id: 'doctor', label: 'Médico(a)', propLabel: 'Estetoscópio' },
  { id: 'astronaut', label: 'Astronauta', propLabel: 'Traje Espacial' },
  { id: 'biologist', label: 'Biólogo(a)', propLabel: 'Frasco / Folha' },
  { id: 'agronomist', label: 'Agrônomo(a)', propLabel: 'Chapéu & Planta' },
  { id: 'police', label: 'Policial', propLabel: 'Distintivo' },
  { id: 'teacher', label: 'Professor(a)', propLabel: 'Livro & Quadro' },
];

export const GLASSES_OPTIONS: Array<{ id: AiGlassesStyle; label: string }> = [
  { id: 'none', label: 'Sem óculos' },
  { id: 'prescription', label: 'Óculos de grau' },
  { id: 'sunglasses', label: 'Óculos escuros' },
];

export const ANIMAL_COLOR_OPTIONS: Array<{ id: string; label: string; color: string }> = [
  { id: 'natural', label: 'Natural', color: 'natural' },
  { id: 'purple', label: 'Roxo', color: '#7c3aed' },
  { id: 'blue', label: 'Azul', color: '#2563eb' },
  { id: 'emerald', label: 'Verde', color: '#059669' },
  { id: 'cream-gold', label: 'Amarelo Creme', color: '#fcd34d' },
  { id: 'pink', label: 'Rosa', color: '#ec4899' },
  { id: 'crimson', label: 'Vermelho', color: '#dc2626' },
  { id: 'slate', label: 'Grafite', color: '#334155' },
];

export const DEFAULT_AI_COMPANION_CONFIG: AiCompanionConfig = {
  displayMode: 'animated',
  species: 'girl',
  name: 'Lulu',
  skinTone: '#fde2d2',
  skinIntensity: 85,
  hairColor: '#c84b22',
  hairIntensity: 85,
  hairStyle: 'wavy',
  hairLength: 'medium',
  profession: 'none',
  glasses: 'none',
  hat: 'none',
  hasMagnifier: false,
  animalColor: 'natural',
};

const STORAGE_KEY = 'caderno_studio_ai_companion_v1';

export function getDefaultNameForSpecies(species: AiAvatarSpecies): string {
  return AI_AVATAR_PRESETS.find((p) => p.species === species)?.defaultName || 'Lulu';
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [180, 120, 90];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (c: number) => clamp(Math.round(c), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = l * 255;
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    hue2rgb(p, q, h + 1 / 3) * 255,
    hue2rgb(p, q, h) * 255,
    hue2rgb(p, q, h - 1 / 3) * 255,
  ];
}

/** Adjusts color saturation & depth cleanly according to user-selected intensity (20-100). */
export function applyColorIntensity(hex: string, intensity = 85): string {
  const [r, g, b] = parseHex(hex);
  const [h, s, l] = rgbToHsl(r, g, b);
  const t = clamp(intensity, 15, 100);
  // Reference baseline is 85 => unchanged
  const delta = (t - 85) / 85;
  const nextS = clamp(s * (1 + delta * 0.48), 0.04, 1);
  const nextL = clamp(l - delta * 0.12, 0.07, 0.94);
  const [nr, ng, nb] = hslToRgb(h, nextS, nextL);
  return rgbToHex(nr, ng, nb);
}

/** Derives a crisp highlight or shadow shade from a base hex color. */
export function shadeHexColor(hex: string, lightnessDelta: number): string {
  const [r, g, b] = parseHex(hex);
  const [h, s, l] = rgbToHsl(r, g, b);
  const [nr, ng, nb] = hslToRgb(h, s, clamp(l + lightnessDelta, 0.04, 0.96));
  return rgbToHex(nr, ng, nb);
}

function migrateLegacyHair(
  rawStyle?: string,
  rawLength?: string,
  species?: AiAvatarSpecies
): { hairStyle: AiHairStyle; hairLength: AiHairLength } {
  const validLen: AiHairLength =
    rawLength === 'short' || rawLength === 'medium' || rawLength === 'long'
      ? rawLength
      : 'medium';

  if (rawStyle && HAIR_STYLE_OPTIONS.some((h) => h.id === rawStyle)) {
    return { hairStyle: rawStyle as AiHairStyle, hairLength: validLen };
  }

  switch (rawStyle) {
    case 'wavy-bob-curl':
      return { hairStyle: 'wavy', hairLength: 'medium' };
    case 'curly-shoulder':
      return { hairStyle: 'curly', hairLength: 'medium' };
    case 'curly-tight-short':
      return { hairStyle: 'coiled', hairLength: 'short' };
    case 'straight-long':
      return { hairStyle: 'straight', hairLength: 'long' };
    case 'bun':
      return { hairStyle: 'pigtails', hairLength: 'medium' };
    case 'short-wavy':
      return { hairStyle: 'wavy', hairLength: 'short' };
    default:
      return {
        hairStyle: species === 'boy' ? 'short' : 'wavy',
        hairLength: species === 'boy' ? 'short' : 'medium',
      };
  }
}

export function loadAiCompanionConfig(): AiCompanionConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_AI_COMPANION_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AiCompanionConfig>;
    const rawSpecies = (parsed.species as string) === 'crow' ? 'hamster' : parsed.species;
    const species = AI_AVATAR_PRESETS.some((p) => p.species === rawSpecies)
      ? (rawSpecies as AiAvatarSpecies)
      : 'girl';

    const { hairStyle, hairLength } = migrateLegacyHair(
      parsed.hairStyle as string | undefined,
      parsed.hairLength as string | undefined,
      species
    );

    return {
      displayMode: parsed.displayMode === 'classic-button' ? 'classic-button' : 'animated',
      species,
      name:
        typeof parsed.name === 'string' && parsed.name.trim()
          ? (parsed.species as string) === 'crow' && parsed.name.trim() === 'Sci'
            ? 'Bolinha'
            : parsed.name.trim()
          : getDefaultNameForSpecies(species),
      skinTone: typeof parsed.skinTone === 'string' && parsed.skinTone ? parsed.skinTone : '#fde2d2',
      skinIntensity:
        typeof parsed.skinIntensity === 'number' ? clamp(parsed.skinIntensity, 20, 100) : 85,
      hairColor: typeof parsed.hairColor === 'string' && parsed.hairColor ? parsed.hairColor : '#c84b22',
      hairIntensity:
        typeof parsed.hairIntensity === 'number' ? clamp(parsed.hairIntensity, 20, 100) : 85,
      hairStyle,
      hairLength,
      profession: PROFESSION_OPTIONS.some((p) => p.id === parsed.profession)
        ? (parsed.profession as AiProfession)
        : 'none',
      glasses: GLASSES_OPTIONS.some((g) => g.id === parsed.glasses)
        ? (parsed.glasses as AiGlassesStyle)
        : 'none',
      hat: parsed.hat === 'graduation' ? 'graduation' : 'none',
      hasMagnifier: Boolean(parsed.hasMagnifier),
      animalColor:
        typeof parsed.animalColor === 'string' && parsed.animalColor.trim()
          ? parsed.animalColor
          : 'natural',
    };
  } catch {
    return DEFAULT_AI_COMPANION_CONFIG;
  }
}

export function saveAiCompanionConfig(cfg: AiCompanionConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}
