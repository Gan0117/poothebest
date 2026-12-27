import type {
  AvatarAccessory,
  AvatarBottomStyle,
  AvatarConfig,
  AvatarGear,
  AvatarShoeStyle,
  AvatarTopStyle,
  Gender,
} from '../types/game';

export type CosmeticCategory = 'top' | 'bottom' | 'acc' | 'gear' | 'shoe';

export interface CosmeticCatalogItem {
  id: string;
  category: CosmeticCategory;
  value:
    | AvatarTopStyle
    | AvatarBottomStyle
    | AvatarAccessory
    | AvatarGear
    | AvatarShoeStyle;
  priceRm: number;
  starter?: boolean;
}

export const DEFAULT_OWNED_COSMETICS: string[] = [
  'top:tshirt',
  'bottom:shorts',
  'bottom:skirt',
  'acc:none',
  'gear:none',
  'shoe:sneakers',
];

export const WARDROBE_CATALOG: CosmeticCatalogItem[] = [
  // Tops
  { id: 'top:tshirt', category: 'top', value: 'tshirt', priceRm: 0, starter: true },
  { id: 'top:apron', category: 'top', value: 'apron', priceRm: 12 },
  { id: 'top:hoodie', category: 'top', value: 'hoodie', priceRm: 18 },
  { id: 'top:batik', category: 'top', value: 'batik', priceRm: 25 },
  { id: 'top:baju_kurung', category: 'top', value: 'baju_kurung', priceRm: 28 },
  { id: 'top:jacket', category: 'top', value: 'jacket', priceRm: 35 },

  // Bottoms
  { id: 'bottom:shorts', category: 'bottom', value: 'shorts', priceRm: 0, starter: true },
  { id: 'bottom:skirt', category: 'bottom', value: 'skirt', priceRm: 0, starter: true },
  { id: 'bottom:pants', category: 'bottom', value: 'pants', priceRm: 14 },
  { id: 'bottom:sarong', category: 'bottom', value: 'sarong', priceRm: 22 },

  // Head / Face Accessories
  { id: 'acc:none', category: 'acc', value: 'none', priceRm: 0, starter: true },
  { id: 'acc:cap', category: 'acc', value: 'cap', priceRm: 10 },
  { id: 'acc:glasses', category: 'acc', value: 'glasses', priceRm: 12 },
  { id: 'acc:tudung', category: 'acc', value: 'tudung', priceRm: 16 },
  { id: 'acc:sunglasses', category: 'acc', value: 'sunglasses', priceRm: 18 },
  { id: 'acc:songkok', category: 'acc', value: 'songkok', priceRm: 20 },
  { id: 'acc:headphones', category: 'acc', value: 'headphones', priceRm: 30 },
  { id: 'acc:crown', category: 'acc', value: 'crown', priceRm: 88 },

  // Body Gear
  { id: 'gear:none', category: 'gear', value: 'none', priceRm: 0, starter: true },
  { id: 'gear:scarf', category: 'gear', value: 'scarf', priceRm: 15 },
  { id: 'gear:crossbody', category: 'gear', value: 'crossbody', priceRm: 24 },
  { id: 'gear:backpack', category: 'gear', value: 'backpack', priceRm: 32 },

  // Footwear
  { id: 'shoe:sneakers', category: 'shoe', value: 'sneakers', priceRm: 0, starter: true },
  { id: 'shoe:sandals', category: 'shoe', value: 'sandals', priceRm: 8 },
  { id: 'shoe:boots', category: 'shoe', value: 'boots', priceRm: 26 },
];

const CATALOG_MAP = new Map<string, CosmeticCatalogItem>(
  WARDROBE_CATALOG.map((item) => [item.id, item]),
);

export function getCosmeticId(category: CosmeticCategory, value: string): string {
  return `${category}:${value}`;
}

export function getCosmeticItem(id: string): CosmeticCatalogItem | undefined {
  return CATALOG_MAP.get(id);
}

export function getCosmeticPrice(id: string): number {
  return CATALOG_MAP.get(id)?.priceRm ?? 0;
}

export function getEquippedCosmeticIds(config: AvatarConfig, gender: Gender): string[] {
  const top = config.topStyle ?? 'tshirt';
  const bottom = config.bottomStyle ?? (gender === 'female' ? 'skirt' : 'shorts');
  const acc = config.accessory ?? 'none';
  const gear = config.gear ?? 'none';
  const shoe = config.shoeStyle ?? 'sneakers';
  return [
    getCosmeticId('top', top),
    getCosmeticId('bottom', bottom),
    getCosmeticId('acc', acc),
    getCosmeticId('gear', gear),
    getCosmeticId('shoe', shoe),
  ];
}

export function normalizeOwnedCosmetics(
  owned: string[] | null | undefined,
  config?: AvatarConfig,
  gender?: Gender,
): string[] {
  const set = new Set<string>(DEFAULT_OWNED_COSMETICS);
  if (Array.isArray(owned)) {
    for (const id of owned) {
      if (CATALOG_MAP.has(id)) set.add(id);
    }
  }
  if (config && gender) {
    for (const id of getEquippedCosmeticIds(config, gender)) {
      if (CATALOG_MAP.has(id)) set.add(id);
    }
  }
  return Array.from(set);
}

export function getUnownedCosmeticsForConfig(
  config: AvatarConfig,
  gender: Gender,
  owned: string[],
): CosmeticCatalogItem[] {
  const ownedSet = new Set(normalizeOwnedCosmetics(owned));
  const result: CosmeticCatalogItem[] = [];
  for (const id of getEquippedCosmeticIds(config, gender)) {
    if (ownedSet.has(id)) continue;
    const item = CATALOG_MAP.get(id);
    if (item && item.priceRm > 0) {
      result.push(item);
    }
  }
  return result;
}

export function getTotalCosmeticCost(items: CosmeticCatalogItem[]): number {
  const sum = items.reduce((acc, item) => acc + item.priceRm, 0);
  return Math.round(sum * 100) / 100;
}
