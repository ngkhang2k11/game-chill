import {
  AtmosphereTarget,
  AtmosphereVisuals,
  BiomeType,
  CloudEntity,
  CreatureEntity,
  FallingFruit,
  FallingLeaf,
  Firefly,
  Raindrop,
  RainSplash,
  Season,
  ShootingStar,
  SparkleMote,
  SpiritState,
  WaterRipple,
  WeatherType,
  WorldChunk,
} from '../types/game';
import { NatureAudioEngine } from './audio';
import { SEASON_PALETTES } from './palettes';
import { LOGICAL_HEIGHT } from './renderer';
import {
  CHUNK_WIDTH,
  findNearestBiomeX,
  generateWorldChunk,
  getBiomeAtWorldX,
  getTerrainY,
} from './worldGen';

export interface InputState {
  left: boolean;
  right: boolean;
  fast: boolean;
  jumpRequested: boolean;
}

const WEATHER_ORDER: WeatherType[] = ['sunny', 'shaded', 'misty', 'rainy', 'rainbow', 'breezy'];
const SEASON_ORDER: Season[] = ['spring', 'summer', 'autumn', 'winter'];

export class WorldSimulation {
  public worldSeed = 4219;
  public cameraX = 0;
  public logicalWidth = 242;
  public elapsedTime = 0;

  public spirit: SpiritState = {
    x: 90,
    y: getTerrainY(90),
    vx: 0,
    vy: 0,
    facing: 1,
    walkCycle: 0,
    hopHeight: 0,
    hopVel: 0,
    glowPulse: 0,
    trail: [],
  };

  public target: AtmosphereTarget = {
    season: 'autumn',
    weather: 'sunny',
    timeOfDay: 0.42, // Bright late morning
    autoCycle: true,
    cycleSpeed: 1,
  };

  public visuals: AtmosphereVisuals = {
    timeOfDay: 0.42,
    sunElevation: 0.7,
    nightFactor: 0,
    sunlightIntensity: 0.9,
    cloudCover: 0.25,
    rainIntensity: 0,
    rainbowAlpha: 0,
    windStrength: 0.25,
    starAlpha: 0,
    fireflyFactor: 0,
    mistIntensity: 0,
    auroraAlpha: 0,
  };

  public chunks: Map<number, WorldChunk> = new Map();
  public clouds: CloudEntity[] = [];
  public leaves: FallingLeaf[] = [];
  public fruits: FallingFruit[] = [];
  public raindrops: Raindrop[] = [];
  public splashes: RainSplash[] = [];
  public waterRipples: WaterRipple[] = [];
  public fireflies: Firefly[] = [];
  public shootingStars: ShootingStar[] = [];
  public sparkles: SparkleMote[] = [];

  private stepAudioTimer = 0;
  private waterRippleTimer = 0;
  private leafSpawnTimer = 0;
  private fruitSpawnTimer = 1.5;
  private shootingStarTimer = 3.5;
  private sparkleTimer = 0;
  private weatherAutoTimer = 36;
  private lastDayIndex = 0;
  private dayCounter = 0;

  constructor() {
    this.initClouds();
    this.initFireflies();
    this.ensureChunksAround(this.spirit.x);
    this.cameraX = this.spirit.x - this.logicalWidth * 0.42;
  }

  private initClouds(): void {
    this.clouds = [];
    for (let i = 0; i < 6; i++) {
      const layer = i < 3 ? 0 : 1;
      this.clouds.push({
        x: i * 54 + Math.random() * 18,
        y: layer === 0 ? 10 + Math.random() * 16 : 22 + Math.random() * 20,
        width: layer === 0 ? 22 + Math.random() * 14 : 26 + Math.random() * 18,
        height: layer === 0 ? 6 + Math.random() * 2 : 7 + Math.random() * 3,
        speed: layer === 0 ? 1.8 + Math.random() * 1.0 : 3.2 + Math.random() * 1.6,
        layer,
        density: 0.65 + Math.random() * 0.35,
        seed: i * 17,
      });
    }
  }

  private initFireflies(): void {
    this.fireflies = [];
    const hues: Array<'warm' | 'mint' | 'aqua'> = ['warm', 'warm', 'mint', 'aqua'];
    for (let i = 0; i < 16; i++) {
      const bx = this.spirit.x - 110 + Math.random() * 280;
      const by = getTerrainY(bx) - 5 - Math.random() * 22;
      this.fireflies.push({
        x: bx,
        y: by,
        baseX: bx,
        baseY: by,
        phase: Math.random() * Math.PI * 2,
        speed: 1.5 + Math.random() * 2.0,
        hue: hues[i % hues.length],
      });
    }
  }

  public getCurrentBiome(): BiomeType {
    return getBiomeAtWorldX(this.spirit.x, this.worldSeed);
  }

  public jumpToBiome(biome: BiomeType): void {
    const targetX = findNearestBiomeX(biome, this.spirit.x, this.worldSeed);
    this.spirit.x = targetX;
    this.spirit.y = getTerrainY(targetX);
    this.spirit.vx = 0;
    this.spirit.trail = [];
    this.cameraX = targetX - this.logicalWidth * 0.42;
    this.ensureChunksAround(targetX);
  }

  public setSeason(season: Season): void {
    if (this.target.season === season) return;
    this.target.season = season;
    this.chunks.clear();
    this.ensureChunksAround(this.spirit.x);
  }

  public ensureChunksAround(centerX: number): void {
    const centerChunk = Math.floor(centerX / CHUNK_WIDTH);
    for (let c = centerChunk - 2; c <= centerChunk + 2; c++) {
      if (!this.chunks.has(c)) {
        this.chunks.set(c, generateWorldChunk(c, this.worldSeed, this.target.season));
      }
    }
    // Prune far chunks to keep memory light
    for (const key of this.chunks.keys()) {
      if (Math.abs(key - centerChunk) > 4) {
        this.chunks.delete(key);
      }
    }
  }

  public getActiveChunks(): WorldChunk[] {
    return Array.from(this.chunks.values());
  }

  public step(
    rawDt: number,
    input: InputState,
    audio: NatureAudioEngine,
    isPlaying: boolean
  ): void {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.elapsedTime += dt;

    this.updateAtmosphere(dt);
    this.updateSpirit(dt, input, audio, isPlaying);
    this.ensureChunksAround(this.spirit.x);
    this.updateClouds(dt);
    this.updateCreatures(dt, audio, isPlaying);
    this.updateLeaves(dt);
    this.updateFruits(dt);
    this.updateRain(dt);
    this.updateWaterRipples(dt);
    this.updateFireflies(dt);
    this.updateShootingStars(dt);
    this.updateSparkles(dt);

    audio.update(dt, this.elapsedTime, this.visuals, this.target.season);
  }

  private updateAtmosphere(dt: number): void {
    if (this.target.autoCycle) {
      // 1 full day = ~160 seconds at 1x speed
      const deltaDay = (dt / 160) * this.target.cycleSpeed;
      const prev = this.target.timeOfDay;
      this.target.timeOfDay = (this.target.timeOfDay + deltaDay) % 1;
      if (this.target.timeOfDay < prev) {
        this.dayCounter += 1;
        // Gently advance season every 2 full days in autoCycle
        if (this.dayCounter - this.lastDayIndex >= 2) {
          this.lastDayIndex = this.dayCounter;
          const idx = SEASON_ORDER.indexOf(this.target.season);
          this.setSeason(SEASON_ORDER[(idx + 1) % SEASON_ORDER.length]);
        }
      }

      // Gently shift weather every ~36-50 seconds
      this.weatherAutoTimer -= dt * this.target.cycleSpeed;
      if (this.weatherAutoTimer <= 0) {
        this.weatherAutoTimer = 34 + Math.random() * 20;
        const currIdx = WEATHER_ORDER.indexOf(this.target.weather);
        if (this.target.weather === 'rainy') {
          // Rain naturally clears into rainbow!
          this.target.weather = 'rainbow';
        } else if (this.target.weather === 'rainbow') {
          this.target.weather = 'sunny';
        } else {
          const nextPick = WEATHER_ORDER[(currIdx + 1 + Math.floor(Math.random() * 2)) % WEATHER_ORDER.length];
          this.target.weather = nextPick;
        }
      }
    }

    this.visuals.timeOfDay = this.target.timeOfDay;

    // Calculate sun elevation & night factor from timeOfDay (0=midnight, 0.5=noon)
    const angle = (this.visuals.timeOfDay - 0.25) * Math.PI * 2;
    const elev = Math.sin(angle); // +1 at noon, -1 at midnight
    this.visuals.sunElevation = elev;
    const night = Math.max(0, Math.min(1, (-elev + 0.15) / 0.55));
    this.visuals.nightFactor = night;

    // Target weather parameters
    let targetCloud = 0.25;
    let targetRain = 0;
    let targetRainbow = 0;
    let targetWind = 0.24;
    let targetMist = 0;

    switch (this.target.weather) {
      case 'sunny':
        targetCloud = 0.22;
        targetRain = 0;
        targetRainbow = 0;
        targetWind = 0.2;
        break;
      case 'shaded':
        targetCloud = 0.72;
        targetRain = 0;
        targetRainbow = 0;
        targetWind = 0.35;
        break;
      case 'misty':
        targetCloud = 0.56;
        targetRain = 0;
        targetRainbow = 0;
        targetWind = 0.14;
        targetMist = 1.0;
        break;
      case 'rainy':
        targetCloud = 0.88;
        targetRain = 1.0;
        targetRainbow = 0;
        targetWind = 0.58;
        targetMist = 0.22;
        break;
      case 'rainbow':
        targetCloud = 0.36;
        targetRain = 0;
        targetRainbow = night < 0.5 ? 1.0 : 0.25;
        targetWind = 0.28;
        break;
      case 'breezy':
        targetCloud = 0.42;
        targetRain = 0;
        targetRainbow = 0;
        targetWind = 0.88;
        break;
    }

    // Subtle natural morning dew mist near dawn when calm
    const t = this.visuals.timeOfDay;
    if (t >= 0.19 && t <= 0.34 && targetWind < 0.5) {
      const dawnBell = Math.sin(((t - 0.19) / 0.15) * Math.PI);
      targetMist = Math.max(targetMist, dawnBell * 0.38);
    }

    const lerpRate = Math.min(1, dt * 1.1);
    this.visuals.cloudCover += (targetCloud - this.visuals.cloudCover) * lerpRate;
    this.visuals.rainIntensity += (targetRain - this.visuals.rainIntensity) * lerpRate;
    this.visuals.rainbowAlpha += (targetRainbow - this.visuals.rainbowAlpha) * lerpRate;
    this.visuals.windStrength += (targetWind - this.visuals.windStrength) * lerpRate;
    this.visuals.mistIntensity += (targetMist - this.visuals.mistIntensity) * lerpRate;

    const dayLight = Math.max(0, Math.min(1, (elev + 0.15) / 0.65));
    this.visuals.sunlightIntensity =
      dayLight * (1 - this.visuals.rainIntensity * 0.75) * (1 - this.visuals.cloudCover * 0.45);
    this.visuals.starAlpha = Math.max(0, (night - 0.35) / 0.65) * (1 - this.visuals.cloudCover * 0.7);
    this.visuals.fireflyFactor =
      this.target.season === 'winter'
        ? 0
        : Math.max(0, (night - 0.2) / 0.8) * (1 - this.visuals.rainIntensity * 0.85);

    // Subtle aurora ribbons on clear nights (stronger in winter & autumn)
    const seasonAuroraBias =
      this.target.season === 'winter' ? 1.0 : this.target.season === 'autumn' ? 0.65 : 0.35;
    const auroraTarget =
      night > 0.55 && this.visuals.cloudCover < 0.58 && this.visuals.rainIntensity < 0.15
        ? ((night - 0.55) / 0.45) *
          seasonAuroraBias *
          (0.45 + 0.55 * Math.max(0, Math.sin(this.elapsedTime * 0.12)))
        : 0;
    this.visuals.auroraAlpha += (auroraTarget - this.visuals.auroraAlpha) * Math.min(1, dt * 0.5);
  }

  private updateSpirit(
    dt: number,
    input: InputState,
    audio: NatureAudioEngine,
    isPlaying: boolean
  ): void {
    const moveDir = isPlaying ? (input.right ? 1 : 0) - (input.left ? 1 : 0) : 0;
    const maxSpeed = input.fast ? 54 : 30;
    const targetVx = moveDir * maxSpeed;

    this.spirit.vx += (targetVx - this.spirit.vx) * Math.min(1, dt * 8);
    this.spirit.x += this.spirit.vx * dt;

    if (moveDir !== 0) {
      this.spirit.facing = moveDir > 0 ? 1 : -1;
    }

    const speedAbs = Math.abs(this.spirit.vx);
    const inBrookNow = this.isPointInBrook(this.spirit.x);
    if (speedAbs > 2) {
      this.spirit.walkCycle += dt * (speedAbs * 0.28);
      this.stepAudioTimer -= dt;
      if (this.stepAudioTimer <= 0 && this.spirit.hopHeight < 1.2) {
        this.stepAudioTimer = input.fast ? 0.26 : 0.38;
        audio.playFootstep(inBrookNow);
      }
      if (inBrookNow && this.spirit.hopHeight < 1.5) {
        this.waterRippleTimer -= dt;
        if (this.waterRippleTimer <= 0) {
          this.waterRippleTimer = 0.28;
          this.waterRipples.push({
            x: this.spirit.x,
            y: getTerrainY(this.spirit.x) + 1,
            age: 0,
            maxAge: 0.75,
          });
        }
      }
    } else {
      this.spirit.walkCycle = 0;
      this.stepAudioTimer = 0.08;
    }

    // Soft floaty hop
    if (isPlaying && input.jumpRequested && this.spirit.hopHeight <= 0.5) {
      this.spirit.hopVel = 46;
    }
    if (this.spirit.hopHeight > 0 || this.spirit.hopVel > 0) {
      this.spirit.hopHeight += this.spirit.hopVel * dt;
      this.spirit.hopVel -= 145 * dt;
      if (this.spirit.hopHeight <= 0) {
        this.spirit.hopHeight = 0;
        this.spirit.hopVel = 0;
      }
    }

    const groundY = getTerrainY(this.spirit.x);
    this.spirit.y += (groundY - this.spirit.y) * Math.min(1, dt * 18);

    // Light trail motes
    if (speedAbs > 10 && Math.random() < dt * 14) {
      this.spirit.trail.push({
        x: this.spirit.x - this.spirit.facing * 2 + (Math.random() - 0.5) * 3,
        y: this.spirit.y - this.spirit.hopHeight - 4 - Math.random() * 6,
        age: 0,
        maxAge: 0.65 + Math.random() * 0.4,
      });
    }
    for (let i = this.spirit.trail.length - 1; i >= 0; i--) {
      const t = this.spirit.trail[i];
      t.age += dt;
      t.y -= dt * 4;
      if (t.age >= t.maxAge) {
        this.spirit.trail.splice(i, 1);
      }
    }

    // Smooth camera follow
    const desiredCamX = this.spirit.x - this.logicalWidth * 0.42;
    this.cameraX += (desiredCamX - this.cameraX) * Math.min(1, dt * 4.5);
  }

  private isPointInBrook(worldX: number): boolean {
    const cIdx = Math.floor(worldX / CHUNK_WIDTH);
    const chunk = this.chunks.get(cIdx);
    if (!chunk || !chunk.brook) return false;
    return worldX >= chunk.brook.startX && worldX <= chunk.brook.endX;
  }

  private updateClouds(dt: number): void {
    const speedScale = 0.8 + this.visuals.windStrength * 1.4;
    for (const c of this.clouds) {
      c.x += c.speed * speedScale * dt;
    }
  }

  private updateCreatures(dt: number, audio: NatureAudioEngine, isPlaying: boolean): void {
    for (const chunk of this.chunks.values()) {
      for (const c of chunk.creatures) {
        const distToSpirit = Math.abs(c.x - this.spirit.x);
        if (isPlaying && (c.rarity === 'rare' || c.rarity === 'mythic') && distToSpirit < 36) {
          audio.playWonderChime();
        }

        c.stateTimer -= dt;

        // Flying insects & sprites
        if (
          c.kind === 'butterfly' ||
          c.kind === 'dragonfly' ||
          c.kind === 'glow_moth' ||
          c.kind === 'stardust_sprite'
        ) {
          c.x += Math.sin(this.elapsedTime * 1.1 + c.animPhase) * 10 * dt;
          c.yOffset = 10 + Math.sin(this.elapsedTime * 2.1 + c.animPhase) * 6;
          c.facing = Math.cos(this.elapsedTime * 1.1 + c.animPhase) >= 0 ? 1 : -1;
          continue;
        }

        // Brook Koi swimming back & forth in brook bounds
        if (c.kind === 'koi') {
          if (c.brookBounds) {
            const minX = c.brookBounds.startX + 4;
            const maxX = c.brookBounds.endX - 4;
            if (c.vx === 0) c.vx = 5;
            c.x += c.vx * dt;
            if (c.x <= minX) {
              c.x = minX;
              c.vx = Math.abs(c.vx);
            } else if (c.x >= maxX) {
              c.x = maxX;
              c.vx = -Math.abs(c.vx);
            }
            c.facing = c.vx >= 0 ? 1 : -1;
          }
          continue;
        }

        // Moss cat rests cozily under trees
        if (c.kind === 'moss_cat') {
          c.state = 'rest';
          c.vx = 0;
          continue;
        }

        // White heron: stands gracefully, glides away smoothly if spirit walks very close
        if (c.kind === 'white_heron') {
          if (c.state === 'flutter') {
            c.x += c.vx * dt;
            c.yOffset += c.vy * dt;
            c.vy -= 26 * dt;
            if (c.yOffset <= 0) {
              c.yOffset = 0;
              c.vx = 0;
              c.vy = 0;
              c.state = 'idle';
              c.homeX = c.x;
              c.stateTimer = 3;
            }
            continue;
          }
          if (distToSpirit < 22 && c.stateTimer <= 0) {
            const away = c.x >= this.spirit.x ? 1 : -1;
            c.facing = away;
            c.state = 'flutter';
            c.vx = away * 32;
            c.vy = 18;
            c.stateTimer = 4;
          } else {
            c.facing = this.spirit.x >= c.x ? 1 : -1;
          }
          continue;
        }

        // Perched owls & tree sparrows
        if (c.perchedTreeX !== undefined) {
          c.facing = this.spirit.x >= c.x ? 1 : -1;
          continue;
        }

        // Ground creatures gentle AI
        if (c.stateTimer <= 0) {
          const r = Math.random();
          if (r < 0.45) {
            c.state = 'idle';
            c.vx = 0;
            c.stateTimer = 1.8 + Math.random() * 3.2;
          } else {
            c.state = c.kind === 'rabbit' || c.kind === 'frog' ? 'hop' : 'move';
            const wanderDir = c.x > c.homeX + 26 ? -1 : c.x < c.homeX - 26 ? 1 : Math.random() < 0.5 ? 1 : -1;
            c.facing = wanderDir;
            const speed =
              c.kind === 'snail'
                ? this.visuals.rainIntensity > 0.15 || this.visuals.mistIntensity > 0.3
                  ? 3.2
                  : 1.5
                : c.kind === 'hedgehog'
                ? 7
                : c.kind === 'white_fawn'
                ? 12
                : 16;
            c.vx = wanderDir * speed;
            c.stateTimer = 0.7 + Math.random() * 1.6;
          }
        }

        // Shy creatures gently step aside if spirit walks right up to them
        if (distToSpirit < 16 && c.kind !== 'spirit_fox' && c.kind !== 'white_fawn' && c.kind !== 'snail') {
          const away = c.x >= this.spirit.x ? 1 : -1;
          c.facing = away;
          c.vx = away * 18;
          c.state = c.kind === 'rabbit' || c.kind === 'frog' ? 'hop' : 'move';
          c.stateTimer = 0.8;
        }

        c.x += c.vx * dt;
      }
    }
  }

  private updateLeaves(dt: number): void {
    const pal = SEASON_PALETTES[this.target.season];
    const isWinter = this.target.season === 'winter';
    const spawnRate =
      this.target.season === 'autumn'
        ? 8 + this.visuals.windStrength * 14
        : isWinter
        ? 10 + this.visuals.windStrength * 8
        : 2 + this.visuals.windStrength * 6;

    this.leafSpawnTimer += dt * spawnRate;
    while (this.leafSpawnTimer >= 1) {
      this.leafSpawnTimer -= 1;
      const wx = this.cameraX - 20 + Math.random() * (this.logicalWidth + 50);
      const col = pal.leafDropColors[Math.floor(Math.random() * pal.leafDropColors.length)];
      this.leaves.push({
        x: wx,
        y: isWinter ? -2 : 24 + Math.random() * 52,
        vx: 5 + this.visuals.windStrength * 16,
        vy: isWinter ? 9 + Math.random() * 7 : 7 + Math.random() * 8,
        phase: Math.random() * Math.PI * 2,
        freq: 1.8 + Math.random() * 1.4,
        size: 1,
        color: col,
        isPetal: this.target.season === 'spring',
        isSnow: isWinter,
        life: 0,
      });
    }

    for (let i = this.leaves.length - 1; i >= 0; i--) {
      const l = this.leaves[i];
      l.life += dt;
      l.phase += l.freq * dt;
      l.x += (l.vx + Math.sin(l.phase) * 8) * dt;
      l.y += l.vy * dt;
      const gy = getTerrainY(l.x);
      if (l.y >= gy || l.life > 12) {
        this.leaves.splice(i, 1);
      }
    }
  }

  private updateFruits(dt: number): void {
    if (this.target.season !== 'winter') {
      this.fruitSpawnTimer -= dt * (0.7 + this.visuals.windStrength * 1.4);
      if (this.fruitSpawnTimer <= 0) {
        this.fruitSpawnTimer = 2.8 + Math.random() * 4.5;
        const fruitTrees: Array<{ x: number; y: number; r: number }> = [];
        for (const chunk of this.chunks.values()) {
          for (const tree of chunk.trees) {
            if (tree.hasFruit && Math.abs(tree.x - this.spirit.x) < this.logicalWidth * 0.6) {
              fruitTrees.push({
                x: tree.x,
                y: getTerrainY(tree.x) - tree.height + Math.round(tree.canopyRadius * 0.7),
                r: tree.canopyRadius,
              });
            }
          }
        }
        if (fruitTrees.length > 0) {
          const picked = fruitTrees[Math.floor(Math.random() * fruitTrees.length)];
          const pal = SEASON_PALETTES[this.target.season];
          const fc = pal.fruitColors[Math.floor(Math.random() * pal.fruitColors.length)];
          this.fruits.push({
            x: picked.x + (Math.random() - 0.5) * picked.r * 1.1,
            y: picked.y,
            vx: (Math.random() - 0.5) * 8,
            vy: 6,
            bounces: 0,
            color: fc.body,
            highlight: fc.highlight,
            age: 0,
            settled: false,
          });
        }
      }
    }

    for (let i = this.fruits.length - 1; i >= 0; i--) {
      const f = this.fruits[i];
      f.age += dt;
      if (!f.settled) {
        f.vy += 120 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        const gy = getTerrainY(f.x);
        if (f.y >= gy) {
          f.y = gy;
          if (f.bounces < 2 && Math.abs(f.vy) > 16) {
            f.vy = -f.vy * 0.35;
            f.vx *= 0.6;
            f.bounces += 1;
          } else {
            f.vy = 0;
            f.vx = 0;
            f.settled = true;
          }
        }
      }
      if (f.age > 6.5) {
        this.fruits.splice(i, 1);
      }
    }
  }

  private updateRain(dt: number): void {
    const targetCount = Math.round(this.visuals.rainIntensity * 58);
    while (this.raindrops.length < targetCount) {
      this.raindrops.push({
        x: this.cameraX + Math.random() * (this.logicalWidth + 40),
        y: Math.random() * LOGICAL_HEIGHT,
        length: 3 + Math.floor(Math.random() * 2),
        speed: 105 + Math.random() * 35,
      });
    }
    if (this.raindrops.length > targetCount) {
      this.raindrops.length = targetCount;
    }

    for (const r of this.raindrops) {
      r.x -= r.speed * 0.22 * dt;
      r.y += r.speed * dt;
      if (r.y >= 110) {
        if (Math.random() < 0.22) {
          this.splashes.push({
            x: this.cameraX + (((r.x - this.cameraX) % this.logicalWidth) + this.logicalWidth) % this.logicalWidth,
            y: getTerrainY(r.x),
            age: 0,
            maxAge: 0.22,
          });
        }
        r.y = -4 - Math.random() * 14;
        r.x = this.cameraX + Math.random() * (this.logicalWidth + 40);
      }
    }

    for (let i = this.splashes.length - 1; i >= 0; i--) {
      this.splashes[i].age += dt;
      if (this.splashes[i].age >= this.splashes[i].maxAge) {
        this.splashes.splice(i, 1);
      }
    }
  }

  private updateWaterRipples(dt: number): void {
    for (let i = this.waterRipples.length - 1; i >= 0; i--) {
      this.waterRipples[i].age += dt;
      if (this.waterRipples[i].age >= this.waterRipples[i].maxAge) {
        this.waterRipples.splice(i, 1);
      }
    }
  }

  private updateFireflies(dt: number): void {
    if (this.visuals.fireflyFactor <= 0.02) return;
    for (const f of this.fireflies) {
      // Keep fireflies wrapped near camera so the forest stays alive everywhere
      if (f.x < this.cameraX - 40) {
        f.x += this.logicalWidth + 80;
        f.baseX = f.x;
        f.baseY = getTerrainY(f.x) - 8 - Math.random() * 34;
      } else if (f.x > this.cameraX + this.logicalWidth + 40) {
        f.x -= this.logicalWidth + 80;
        f.baseX = f.x;
        f.baseY = getTerrainY(f.x) - 8 - Math.random() * 34;
      }
      f.x = f.baseX + Math.sin(this.elapsedTime * 0.7 + f.phase) * 8;
      f.y = f.baseY + Math.cos(this.elapsedTime * 1.1 + f.phase * 1.3) * 5;
    }
    void dt;
  }

  private updateShootingStars(dt: number): void {
    if (this.visuals.starAlpha > 0.25) {
      this.shootingStarTimer -= dt;
      if (this.shootingStarTimer <= 0) {
        this.shootingStarTimer = 3.5 + Math.random() * 6.5;
        const fromLeft = Math.random() < 0.6;
        this.shootingStars.push({
          x: fromLeft ? 40 + Math.random() * 140 : this.logicalWidth - 40 - Math.random() * 100,
          y: 10 + Math.random() * 42,
          vx: (fromLeft ? 1 : -1) * (135 + Math.random() * 55),
          vy: 42 + Math.random() * 30,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.45,
        });
      }
    }

    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const s = this.shootingStars[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life >= s.maxLife) {
        this.shootingStars.splice(i, 1);
      }
    }
  }

  private updateSparkles(dt: number): void {
    this.sparkleTimer -= dt;
    if (this.sparkleTimer <= 0) {
      this.sparkleTimer = 0.14;
      for (const chunk of this.chunks.values()) {
        for (const tree of chunk.trees) {
          if (tree.rarity !== 'rare' && tree.rarity !== 'mythic') continue;
          if (Math.abs(tree.x - this.spirit.x) > this.logicalWidth * 0.7) continue;
          if (Math.random() < (tree.rarity === 'mythic' ? 0.55 : 0.28)) {
            this.sparkles.push({
              x: tree.x + (Math.random() - 0.5) * tree.canopyRadius * 1.5,
              y: getTerrainY(tree.x) - Math.random() * tree.height,
              vx: (Math.random() - 0.5) * 4,
              vy: -6 - Math.random() * 6,
              age: 0,
              maxAge: 1.0 + Math.random() * 0.8,
              color:
                tree.kind === 'crystal_tree' || tree.kind === 'mushroom_oak'
                  ? '#a5f3fc'
                  : tree.rarity === 'mythic'
                  ? '#fef08a'
                  : '#fde68a',
            });
          }
        }
        for (const flower of chunk.flowers) {
          if (flower.rarity !== 'rare' && flower.rarity !== 'mythic') continue;
          if (Math.random() < 0.24) {
            this.sparkles.push({
              x: flower.x + (Math.random() - 0.5) * 4,
              y: getTerrainY(flower.x) - flower.height - 1,
              vx: 0,
              vy: -5 - Math.random() * 4,
              age: 0,
              maxAge: 0.9,
              color:
                flower.rarity === 'mythic'
                  ? '#f5d0fe'
                  : flower.kind === 'lantern_bell'
                  ? '#fde68a'
                  : '#67e8f9',
            });
          }
        }
        for (const creature of chunk.creatures) {
          if (creature.rarity !== 'rare' && creature.rarity !== 'mythic') continue;
          if (Math.random() < 0.35) {
            this.sparkles.push({
              x: creature.x + (Math.random() - 0.5) * 6,
              y: getTerrainY(creature.x) - creature.yOffset - 3 - Math.random() * 6,
              vx: (Math.random() - 0.5) * 4,
              vy: -5 - Math.random() * 5,
              age: 0,
              maxAge: 0.9 + Math.random() * 0.5,
              color: creature.rarity === 'mythic' ? '#fef08a' : '#bae6fd',
            });
          }
        }
      }
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      sp.age += dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.age >= sp.maxAge) {
        this.sparkles.splice(i, 1);
      }
    }
  }
}
