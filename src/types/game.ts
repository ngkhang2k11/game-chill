export type GameState = 'TITLE_MENU' | 'PLAYING';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export type WeatherType = 'sunny' | 'shaded' | 'rainy' | 'rainbow' | 'breezy' | 'misty';

export type BiomeType =
  | 'meadow'
  | 'bamboo_grove'
  | 'pine_highland'
  | 'wetland_marsh'
  | 'ancient_sanctuary';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'mythic';

export type TreeKind =
  | 'oak'
  | 'pine'
  | 'birch'
  | 'sapling'
  | 'fruit_tree'
  | 'willow'
  | 'sakura'
  | 'maple'
  | 'bamboo'
  | 'ginkgo'
  | 'lantern_tree'
  | 'crystal_tree'
  | 'mushroom_oak'
  | 'spirit_ancient';

export type FlowerKind =
  | 'daisy'
  | 'bluebell'
  | 'lavender'
  | 'poppy'
  | 'snowdrop'
  | 'chrysanthemum'
  | 'sunflower'
  | 'lantern_bell'
  | 'moon_lotus'
  | 'star_orchid';

export type CreatureKind =
  | 'butterfly'
  | 'dragonfly'
  | 'sparrow'
  | 'frog'
  | 'squirrel'
  | 'snail'
  | 'hedgehog'
  | 'rabbit'
  | 'red_fox'
  | 'owl'
  | 'koi'
  | 'white_fawn'
  | 'white_heron'
  | 'glow_moth'
  | 'spirit_fox'
  | 'moss_cat'
  | 'stardust_sprite';

export interface TreeEntity {
  id: string;
  x: number;
  kind: TreeKind;
  rarity: Rarity;
  height: number;
  canopyRadius: number;
  seed: number;
  hasFruit: boolean;
  fruitCount: number;
  swayOffset: number;
}

export interface FlowerEntity {
  id: string;
  x: number;
  kind: FlowerKind;
  rarity: Rarity;
  height: number;
  swayPhase: number;
  colorVariant: number;
}

export interface GrassTuft {
  x: number;
  height: number;
  blades: number;
  phase: number;
  tone: number;
}

export interface BrookSegment {
  startX: number;
  endX: number;
  surfaceOffset: number;
}

export interface CreatureEntity {
  id: string;
  kind: CreatureKind;
  rarity: Rarity;
  homeX: number;
  x: number;
  yOffset: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  state: 'idle' | 'move' | 'rest' | 'flutter' | 'hop';
  stateTimer: number;
  animPhase: number;
  perchedTreeX?: number;
  perchedY?: number;
  brookBounds?: { startX: number; endX: number };
}

export interface WorldChunk {
  index: number;
  biome: BiomeType;
  startX: number;
  endX: number;
  trees: TreeEntity[];
  flowers: FlowerEntity[];
  grass: GrassTuft[];
  creatures: CreatureEntity[];
  brook: BrookSegment | null;
}

export interface CloudEntity {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  layer: number; // 0 = far, 1 = mid
  density: number; // shadow strength 0..1
  seed: number;
}

export interface FallingLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  freq: number;
  size: 1 | 2;
  color: string;
  isPetal: boolean;
  isSnow: boolean;
  life: number;
}

export interface FallingFruit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bounces: number;
  color: string;
  highlight: string;
  age: number;
  settled: boolean;
}

export interface Raindrop {
  x: number;
  y: number;
  length: number;
  speed: number;
}

export interface RainSplash {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

export interface WaterRipple {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

export interface Firefly {
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  phase: number;
  speed: number;
  hue: 'warm' | 'mint' | 'aqua';
}

export interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

export interface SparkleMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  color: string;
}

export interface SpiritState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  walkCycle: number;
  hopHeight: number;
  hopVel: number;
  glowPulse: number;
  trail: Array<{ x: number; y: number; age: number; maxAge: number }>;
}

export interface AtmosphereTarget {
  season: Season;
  weather: WeatherType;
  timeOfDay: number; // 0..1 (0=midnight, 0.25=dawn, 0.5=noon, 0.75=dusk)
  autoCycle: boolean;
  cycleSpeed: number; // multiplier: 1 = gentle default
}

export interface AtmosphereVisuals {
  timeOfDay: number;
  sunElevation: number; // -1..1
  nightFactor: number; // 0..1
  sunlightIntensity: number; // 0..1
  cloudCover: number; // 0..1
  rainIntensity: number; // 0..1
  rainbowAlpha: number; // 0..1
  windStrength: number; // 0..1
  starAlpha: number; // 0..1
  fireflyFactor: number; // 0..1
  mistIntensity: number; // 0..1
  auroraAlpha: number; // 0..1
}
