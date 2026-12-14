import {
  BiomeType,
  BrookSegment,
  CreatureEntity,
  CreatureKind,
  FlowerEntity,
  FlowerKind,
  GrassTuft,
  Rarity,
  Season,
  TreeEntity,
  TreeKind,
  WorldChunk,
} from '../types/game';

export const CHUNK_WIDTH = 180;

export const BIOME_ORDER: BiomeType[] = [
  'meadow',
  'bamboo_grove',
  'pine_highland',
  'wetland_marsh',
  'ancient_sanctuary',
];

export function hashInt(n: number): number {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Low-detail cozy rolling ground profile around y = 110 in a 136px-tall logical canvas.
 */
export function getTerrainY(worldX: number): number {
  const wave1 = Math.sin(worldX * 0.0068) * 3.8;
  const wave2 = Math.sin(worldX * 0.018 + 1.4) * 1.6;
  return Math.round(110 + wave1 + wave2);
}

/**
 * Smoothly switches ecosystems every 2 chunks (~360 logical pixels),
 * starting in the welcoming Meadow around x = 0..360.
 */
export function getBiomeAtChunk(chunkIndex: number, worldSeed: number): BiomeType {
  const stretch = Math.floor(chunkIndex / 2);
  if (stretch === 0) return 'meadow';
  // Walk smoothly through all 5 biomes with gentle deterministic variety
  const idx = ((stretch % BIOME_ORDER.length) + BIOME_ORDER.length) % BIOME_ORDER.length;
  const jitter = hashInt(stretch * 313 + worldSeed) % 10;
  if (jitter === 0) {
    return BIOME_ORDER[(idx + 1) % BIOME_ORDER.length];
  }
  return BIOME_ORDER[idx];
}

export function getBiomeAtWorldX(worldX: number, worldSeed: number): BiomeType {
  const chunkIndex = Math.floor(worldX / CHUNK_WIDTH);
  return getBiomeAtChunk(chunkIndex, worldSeed);
}

export function findNearestBiomeX(targetBiome: BiomeType, fromX: number, worldSeed: number): number {
  const startChunk = Math.floor(fromX / CHUNK_WIDTH);
  for (let offset = 0; offset < 24; offset++) {
    for (const dir of offset === 0 ? [0] : [1, -1]) {
      const ci = startChunk + offset * dir;
      if (getBiomeAtChunk(ci, worldSeed) === targetBiome) {
        return ci * CHUNK_WIDTH + Math.round(CHUNK_WIDTH * 0.5);
      }
    }
  }
  return fromX;
}

function pickRarity(biome: BiomeType, rng: () => number): Rarity {
  const roll = rng();
  if (biome === 'ancient_sanctuary') {
    if (roll < 0.14) return 'mythic';
    if (roll < 0.38) return 'rare';
    if (roll < 0.7) return 'uncommon';
    return 'common';
  }
  if (roll < 0.04) return 'mythic';
  if (roll < 0.15) return 'rare';
  if (roll < 0.44) return 'uncommon';
  return 'common';
}

function pickTreeKind(
  biome: BiomeType,
  rarity: Rarity,
  season: Season,
  rng: () => number
): TreeKind {
  if (biome === 'bamboo_grove') {
    if (rarity === 'mythic') return 'spirit_ancient';
    if (rarity === 'rare') return rng() < 0.55 ? 'ginkgo' : 'lantern_tree';
    if (rarity === 'uncommon') return rng() < 0.55 ? 'willow' : 'bamboo';
    return 'bamboo';
  }

  if (biome === 'pine_highland') {
    if (rarity === 'mythic') return 'spirit_ancient';
    if (rarity === 'rare') return rng() < 0.65 ? 'mushroom_oak' : 'crystal_tree';
    if (rarity === 'uncommon') return rng() < 0.55 ? 'birch' : 'maple';
    return rng() < 0.72 ? 'pine' : 'birch';
  }

  if (biome === 'wetland_marsh') {
    if (rarity === 'mythic') return 'spirit_ancient';
    if (rarity === 'rare') return rng() < 0.6 ? 'lantern_tree' : 'mushroom_oak';
    if (rarity === 'uncommon') return 'willow';
    return rng() < 0.65 ? 'willow' : 'sapling';
  }

  if (biome === 'ancient_sanctuary') {
    if (rarity === 'mythic') return rng() < 0.55 ? 'spirit_ancient' : 'sakura';
    if (rarity === 'rare') return rng() < 0.5 ? 'crystal_tree' : 'lantern_tree';
    if (rarity === 'uncommon') return rng() < 0.5 ? 'sakura' : 'ginkgo';
    return rng() < 0.55 ? 'sakura' : 'maple';
  }

  // Meadow
  if (rarity === 'mythic') return rng() < 0.5 ? 'spirit_ancient' : 'sakura';
  if (rarity === 'rare') return rng() < 0.5 ? 'lantern_tree' : 'ginkgo';
  if (rarity === 'uncommon') return rng() < 0.6 ? 'fruit_tree' : 'maple';
  const r = rng();
  if (r < 0.45) return 'oak';
  if (r < 0.75) return 'birch';
  return 'sapling';
}

function pickFlowerKind(
  biome: BiomeType,
  rarity: Rarity,
  season: Season,
  rng: () => number
): FlowerKind {
  if (season === 'winter' && rarity === 'common') return 'snowdrop';
  if (rarity === 'mythic') return 'star_orchid';
  if (rarity === 'rare') {
    if (biome === 'wetland_marsh') return 'moon_lotus';
    if (biome === 'ancient_sanctuary') return rng() < 0.5 ? 'lantern_bell' : 'star_orchid';
    return rng() < 0.55 ? 'moon_lotus' : 'lantern_bell';
  }
  if (biome === 'wetland_marsh') return rng() < 0.6 ? 'bluebell' : 'moon_lotus';
  if (biome === 'pine_highland') return rng() < 0.55 ? 'lavender' : 'snowdrop';
  if (biome === 'ancient_sanctuary') return rng() < 0.5 ? 'lantern_bell' : 'lavender';
  if (biome === 'bamboo_grove') return rng() < 0.5 ? 'bluebell' : 'daisy';

  // Meadow
  if (season === 'autumn') return rng() < 0.65 ? 'chrysanthemum' : 'sunflower';
  const r = rng();
  if (r < 0.38) return 'daisy';
  if (r < 0.7) return 'poppy';
  return 'sunflower';
}

function pickCreatureKind(
  biome: BiomeType,
  rarity: Rarity,
  hasBrook: boolean,
  rng: () => number
): CreatureKind {
  if (rarity === 'mythic') {
    if (biome === 'bamboo_grove' || biome === 'pine_highland') return 'moss_cat';
    if (biome === 'ancient_sanctuary') return 'stardust_sprite';
    return rng() < 0.5 ? 'moss_cat' : 'stardust_sprite';
  }
  if (rarity === 'rare') {
    if (hasBrook && (biome === 'wetland_marsh' || biome === 'bamboo_grove') && rng() < 0.55) {
      return 'white_heron';
    }
    if (biome === 'ancient_sanctuary') return rng() < 0.5 ? 'spirit_fox' : 'glow_moth';
    if (biome === 'pine_highland') return rng() < 0.5 ? 'white_fawn' : 'spirit_fox';
    return rng() < 0.5 ? 'white_fawn' : 'glow_moth';
  }
  if (rarity === 'uncommon') {
    if (hasBrook && rng() < 0.48) return 'koi';
    if (biome === 'pine_highland') return rng() < 0.45 ? 'red_fox' : rng() < 0.75 ? 'owl' : 'hedgehog';
    if (biome === 'wetland_marsh') return rng() < 0.5 ? 'koi' : 'frog';
    return rng() < 0.55 ? 'rabbit' : 'hedgehog';
  }

  // Common
  if (hasBrook && rng() < 0.45) return 'frog';
  if (biome === 'wetland_marsh') return rng() < 0.55 ? 'dragonfly' : 'snail';
  if (biome === 'pine_highland') return rng() < 0.5 ? 'squirrel' : 'snail';
  const r = rng();
  if (r < 0.35) return 'butterfly';
  if (r < 0.65) return 'sparrow';
  if (r < 0.85) return 'dragonfly';
  return 'snail';
}

export function generateWorldChunk(
  chunkIndex: number,
  worldSeed: number,
  season: Season
): WorldChunk {
  const startX = chunkIndex * CHUNK_WIDTH;
  const endX = startX + CHUNK_WIDTH;
  const biome = getBiomeAtChunk(chunkIndex, worldSeed);
  const seed = hashInt(chunkIndex * 7919 + worldSeed * 131);
  const rng = createRng(seed);

  // Biome-driven brooks & wetland ponds
  let brook: BrookSegment | null = null;
  const brookChance =
    biome === 'wetland_marsh'
      ? 0.82
      : biome === 'bamboo_grove'
      ? 0.46
      : biome === 'pine_highland'
      ? 0.16
      : 0.3;

  if (rng() < brookChance) {
    const bx = startX + 36 + rng() * 64;
    const bw = biome === 'wetland_marsh' ? 40 + rng() * 34 : 26 + rng() * 24;
    brook = {
      startX: Math.round(bx),
      endX: Math.round(bx + bw),
      surfaceOffset: 1,
    };
  }

  const isInBrook = (x: number) =>
    brook !== null && x >= brook.startX - 5 && x <= brook.endX + 5;

  // Fewer, cleaner chunky trees per chunk (2 to 4)
  const trees: TreeEntity[] = [];
  const treeSlots = biome === 'meadow' ? 2 + Math.floor(rng() * 2) : 2 + Math.floor(rng() * 3);
  for (let i = 0; i < treeSlots; i++) {
    const slotBase = startX + 16 + (i * (CHUNK_WIDTH - 32)) / treeSlots;
    const x = Math.round(slotBase + (rng() - 0.5) * 20);
    if (isInBrook(x)) continue;

    const rarity = pickRarity(biome, rng);
    const kind = pickTreeKind(biome, rarity, season, rng);
    const baseHeight =
      kind === 'sapling'
        ? 14 + Math.floor(rng() * 6)
        : kind === 'spirit_ancient'
        ? 38 + Math.floor(rng() * 8)
        : rarity === 'rare'
        ? 31 + Math.floor(rng() * 8)
        : 24 + Math.floor(rng() * 11);

    const canopyRadius =
      kind === 'sapling'
        ? 5 + Math.floor(rng() * 3)
        : kind === 'pine'
        ? 8 + Math.floor(rng() * 4)
        : Math.round(baseHeight * (0.36 + rng() * 0.1));

    const hasFruit = kind === 'fruit_tree' || (kind === 'oak' && rng() < 0.35);

    trees.push({
      id: `tree_${chunkIndex}_${i}`,
      x,
      kind,
      rarity,
      height: baseHeight,
      canopyRadius,
      seed: hashInt(seed + i * 97),
      hasFruit,
      fruitCount: hasFruit ? 2 + Math.floor(rng() * 3) : 0,
      swayOffset: rng() * Math.PI * 2,
    });
  }

  // Cleaner, less dense grass tufts (step 6..9 instead of 4..7)
  const grass: GrassTuft[] = [];
  for (let gx = startX + 3; gx < endX; gx += 6 + Math.floor(rng() * 4)) {
    if (brook && gx >= brook.startX + 1 && gx <= brook.endX - 1) continue;
    grass.push({
      x: gx,
      height: biome === 'wetland_marsh' ? 3 + Math.floor(rng() * 4) : 2 + Math.floor(rng() * 3),
      blades: 1 + Math.floor(rng() * 2),
      phase: rng() * Math.PI * 2,
      tone: Math.floor(rng() * 3),
    });
  }

  // Fewer, cleaner flowers (4 to 8 per chunk)
  const flowers: FlowerEntity[] = [];
  const flowerCount = biome === 'meadow' ? 5 + Math.floor(rng() * 4) : 3 + Math.floor(rng() * 4);
  for (let i = 0; i < flowerCount; i++) {
    const fx = Math.round(startX + 6 + rng() * (CHUNK_WIDTH - 12));
    if (brook && fx >= brook.startX && fx <= brook.endX) continue;
    const rarity = pickRarity(biome, rng);
    const kind = pickFlowerKind(biome, rarity, season, rng);
    flowers.push({
      id: `flower_${chunkIndex}_${i}`,
      x: fx,
      kind,
      rarity,
      height: 3 + Math.floor(rng() * 3),
      swayPhase: rng() * Math.PI * 2,
      colorVariant: Math.floor(rng() * 3),
    });
  }

  // Small creatures (1 to 2 per chunk)
  const creatures: CreatureEntity[] = [];
  const creatureCount = 1 + (rng() < 0.65 ? 1 : 0);
  for (let i = 0; i < creatureCount; i++) {
    const rarity = pickRarity(biome, rng);
    const kind = pickCreatureKind(biome, rarity, brook !== null, rng);
    let cx = Math.round(startX + 16 + rng() * (CHUNK_WIDTH - 32));
    let brookBounds: { startX: number; endX: number } | undefined;

    if ((kind === 'frog' || kind === 'koi' || kind === 'white_heron') && brook) {
      if (kind === 'white_heron') {
        cx = rng() < 0.5 ? brook.startX - 2 : brook.endX + 2;
      } else {
        cx = Math.round(brook.startX + 4 + rng() * Math.max(5, brook.endX - brook.startX - 8));
        brookBounds = { startX: brook.startX, endX: brook.endX };
      }
    }

    let perchedTreeX: number | undefined;
    let perchedY: number | undefined;
    if ((kind === 'owl' || kind === 'sparrow' || kind === 'squirrel') && trees.length > 0) {
      const host = trees[Math.floor(rng() * trees.length)];
      if (kind === 'owl' || rng() < 0.4) {
        perchedTreeX = host.x;
        perchedY = Math.round(host.height * 0.55);
        cx = host.x;
      }
    } else if (kind === 'moss_cat' && trees.length > 0) {
      const host = trees[Math.floor(rng() * trees.length)];
      cx = host.x + (rng() < 0.5 ? -5 : 5);
    }

    creatures.push({
      id: `creature_${chunkIndex}_${i}`,
      kind,
      rarity,
      homeX: cx,
      x: cx,
      yOffset:
        kind === 'butterfly' ||
        kind === 'dragonfly' ||
        kind === 'glow_moth' ||
        kind === 'stardust_sprite'
          ? 7 + rng() * 12
          : kind === 'koi'
          ? -1
          : perchedY ?? 0,
      vx: kind === 'koi' ? (rng() < 0.5 ? 4 : -4) : 0,
      vy: 0,
      facing: rng() < 0.5 ? 1 : -1,
      state: kind === 'moss_cat' ? 'rest' : 'idle',
      stateTimer: 1 + rng() * 3,
      animPhase: rng() * Math.PI * 2,
      perchedTreeX,
      perchedY,
      brookBounds,
    });
  }

  return {
    index: chunkIndex,
    biome,
    startX,
    endX,
    trees,
    flowers,
    grass,
    creatures,
    brook,
  };
}
