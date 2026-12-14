import { Season } from '../types/game';

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface SkyPalette {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  farHill: string;
  midHill: string;
  cloudLight: string;
  cloudShade: string;
  sunColor: string;
  moonColor: string;
  ambientTint: string;
  ambientAlpha: number;
}

export interface SeasonPalette {
  grassBase: string[];
  grassTip: string[];
  soilTop: string;
  soilDeep: string;
  trunkDark: string;
  trunkLight: string;
  foliageCommon: string[];
  foliageAccent: string[];
  leafDropColors: string[];
  fruitColors: Array<{ body: string; highlight: string }>;
  waterSurface: string;
  waterDeep: string;
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function lerpColor(a: string, b: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const c1 = hexToRgb(a);
  const c2 = hexToRgb(b);
  return rgbToHex({
    r: c1.r + (c2.r - c1.r) * clamped,
    g: c1.g + (c2.g - c1.g) * clamped,
    b: c1.b + (c2.b - c1.b) * clamped,
  });
}

export function darkenColor(hex: string, amount: number): string {
  return lerpColor(hex, '#080c14', amount);
}

export function lightenColor(hex: string, amount: number): string {
  return lerpColor(hex, '#fffdf5', amount);
}

interface SkyKeyframe {
  t: number;
  palette: SkyPalette;
}

const SKY_KEYFRAMES_BY_SEASON: Record<Season, SkyKeyframe[]> = {
  spring: [
    {
      t: 0.0, // Midnight
      palette: {
        skyTop: '#0b1024',
        skyMid: '#15203d',
        skyHorizon: '#233559',
        farHill: '#17233b',
        midHill: '#111b2e',
        cloudLight: '#33466b',
        cloudShade: '#1d2b47',
        sunColor: '#fde68a',
        moonColor: '#eef6ff',
        ambientTint: '#0d152c',
        ambientAlpha: 0.44,
      },
    },
    {
      t: 0.25, // Dawn
      palette: {
        skyTop: '#4c5f8f',
        skyMid: '#9c7ea3',
        skyHorizon: '#f5b895',
        farHill: '#5c6684',
        midHill: '#3f4f63',
        cloudLight: '#ffd9c7',
        cloudShade: '#9784a6',
        sunColor: '#ffd485',
        moonColor: '#eef6ff',
        ambientTint: '#f2a68d',
        ambientAlpha: 0.14,
      },
    },
    {
      t: 0.45, // Morning / Sunny
      palette: {
        skyTop: '#5aa6e0',
        skyMid: '#8ec9ef',
        skyHorizon: '#cdebf7',
        farHill: '#74a8b8',
        midHill: '#548c8a',
        cloudLight: '#ffffff',
        cloudShade: '#bfd6ea',
        sunColor: '#fff5ba',
        moonColor: '#eef6ff',
        ambientTint: '#fffbe6',
        ambientAlpha: 0.04,
      },
    },
    {
      t: 0.62, // Afternoon
      palette: {
        skyTop: '#4e9bd9',
        skyMid: '#84c1eb',
        skyHorizon: '#c5e6f5',
        farHill: '#6ea0b0',
        midHill: '#4e8584',
        cloudLight: '#fffdf7',
        cloudShade: '#b8cfe4',
        sunColor: '#fff0a8',
        moonColor: '#eef6ff',
        ambientTint: '#fff3d1',
        ambientAlpha: 0.05,
      },
    },
    {
      t: 0.75, // Dusk / Golden Hour
      palette: {
        skyTop: '#3e4273',
        skyMid: '#b56c7d',
        skyHorizon: '#f5a776',
        farHill: '#634f6e',
        midHill: '#443d52',
        cloudLight: '#ffc9a6',
        cloudShade: '#7d5a73',
        sunColor: '#ffb76b',
        moonColor: '#eef6ff',
        ambientTint: '#ea7a59',
        ambientAlpha: 0.2,
      },
    },
    {
      t: 0.88, // Twilight
      palette: {
        skyTop: '#131b38',
        skyMid: '#263059',
        skyHorizon: '#4e4873',
        farHill: '#222845',
        midHill: '#171e33',
        cloudLight: '#4e527a',
        cloudShade: '#282d4d',
        sunColor: '#ffb76b',
        moonColor: '#eef6ff',
        ambientTint: '#171e3b',
        ambientAlpha: 0.36,
      },
    },
    {
      t: 1.0,
      palette: {
        skyTop: '#0b1024',
        skyMid: '#15203d',
        skyHorizon: '#233559',
        farHill: '#17233b',
        midHill: '#111b2e',
        cloudLight: '#33466b',
        cloudShade: '#1d2b47',
        sunColor: '#fde68a',
        moonColor: '#eef6ff',
        ambientTint: '#0d152c',
        ambientAlpha: 0.44,
      },
    },
  ],
  summer: [
    {
      t: 0.0,
      palette: {
        skyTop: '#091124',
        skyMid: '#122240',
        skyHorizon: '#1f385c',
        farHill: '#14263b',
        midHill: '#0e1d2e',
        cloudLight: '#2f496e',
        cloudShade: '#1b2c47',
        sunColor: '#fde68a',
        moonColor: '#f5f9ff',
        ambientTint: '#0b152b',
        ambientAlpha: 0.42,
      },
    },
    {
      t: 0.25,
      palette: {
        skyTop: '#3e629c',
        skyMid: '#80a3bd',
        skyHorizon: '#fce1a6',
        farHill: '#577a87',
        midHill: '#3d6366',
        cloudLight: '#fff0d4',
        cloudShade: '#8fa4ba',
        sunColor: '#ffe082',
        moonColor: '#f5f9ff',
        ambientTint: '#ffd28c',
        ambientAlpha: 0.12,
      },
    },
    {
      t: 0.45,
      palette: {
        skyTop: '#318ce0',
        skyMid: '#68b9f2',
        skyHorizon: '#b9e7fa',
        farHill: '#5ca0ad',
        midHill: '#3e8077',
        cloudLight: '#ffffff',
        cloudShade: '#b4d2eb',
        sunColor: '#fff9c4',
        moonColor: '#f5f9ff',
        ambientTint: '#fffbe0',
        ambientAlpha: 0.03,
      },
    },
    {
      t: 0.62,
      palette: {
        skyTop: '#2b82d6',
        skyMid: '#61b1eb',
        skyHorizon: '#bce2f5',
        farHill: '#5b9ba3',
        midHill: '#3b7a6f',
        cloudLight: '#fffef7',
        cloudShade: '#accbe3',
        sunColor: '#fff2a6',
        moonColor: '#f5f9ff',
        ambientTint: '#ffeeb8',
        ambientAlpha: 0.05,
      },
    },
    {
      t: 0.75,
      palette: {
        skyTop: '#3a3b73',
        skyMid: '#c96f6b',
        skyHorizon: '#ffbb6e',
        farHill: '#66526b',
        midHill: '#453e4f',
        cloudLight: '#ffd299',
        cloudShade: '#875c6e',
        sunColor: '#ff9e52',
        moonColor: '#f5f9ff',
        ambientTint: '#f27d42',
        ambientAlpha: 0.22,
      },
    },
    {
      t: 0.88,
      palette: {
        skyTop: '#101936',
        skyMid: '#232e57',
        skyHorizon: '#424770',
        farHill: '#1d2742',
        midHill: '#141c30',
        cloudLight: '#424d73',
        cloudShade: '#232b47',
        sunColor: '#ff9e52',
        moonColor: '#f5f9ff',
        ambientTint: '#141c38',
        ambientAlpha: 0.36,
      },
    },
    {
      t: 1.0,
      palette: {
        skyTop: '#091124',
        skyMid: '#122240',
        skyHorizon: '#1f385c',
        farHill: '#14263b',
        midHill: '#0e1d2e',
        cloudLight: '#2f496e',
        cloudShade: '#1b2c47',
        sunColor: '#fde68a',
        moonColor: '#f5f9ff',
        ambientTint: '#0b152b',
        ambientAlpha: 0.42,
      },
    },
  ],
  autumn: [
    {
      t: 0.0,
      palette: {
        skyTop: '#0f1021',
        skyMid: '#1e213d',
        skyHorizon: '#333454',
        farHill: '#212238',
        midHill: '#18192b',
        cloudLight: '#434566',
        cloudShade: '#272842',
        sunColor: '#fde68a',
        moonColor: '#fff5e4',
        ambientTint: '#141326',
        ambientAlpha: 0.45,
      },
    },
    {
      t: 0.25,
      palette: {
        skyTop: '#565985',
        skyMid: '#b57b7e',
        skyHorizon: '#f5c28e',
        farHill: '#705d6e',
        midHill: '#524752',
        cloudLight: '#ffe0bd',
        cloudShade: '#9e7c84',
        sunColor: '#ffd280',
        moonColor: '#fff5e4',
        ambientTint: '#eba373',
        ambientAlpha: 0.16,
      },
    },
    {
      t: 0.45,
      palette: {
        skyTop: '#5992c7',
        skyMid: '#92bddb',
        skyHorizon: '#e3e4d8',
        farHill: '#8a9199',
        midHill: '#6b6d6b',
        cloudLight: '#fffaf0',
        cloudShade: '#c2c8cf',
        sunColor: '#ffefb8',
        moonColor: '#fff5e4',
        ambientTint: '#ffd9a3',
        ambientAlpha: 0.08,
      },
    },
    {
      t: 0.62,
      palette: {
        skyTop: '#5484b5',
        skyMid: '#8fb5cf',
        skyHorizon: '#e6dcc8',
        farHill: '#8a898c',
        midHill: '#6e6862',
        cloudLight: '#fff7e8',
        cloudShade: '#bfbfc4',
        sunColor: '#ffe39c',
        moonColor: '#fff5e4',
        ambientTint: '#f5c284',
        ambientAlpha: 0.11,
      },
    },
    {
      t: 0.75,
      palette: {
        skyTop: '#45355c',
        skyMid: '#bf5e58',
        skyHorizon: '#f79f5c',
        farHill: '#694652',
        midHill: '#4a343b',
        cloudLight: '#ffbe8a',
        cloudShade: '#824b59',
        sunColor: '#ff8e47',
        moonColor: '#fff5e4',
        ambientTint: '#d9693d',
        ambientAlpha: 0.24,
      },
    },
    {
      t: 0.88,
      palette: {
        skyTop: '#1a1833',
        skyMid: '#30294f',
        skyHorizon: '#593e5c',
        farHill: '#2b243d',
        midHill: '#1d192b',
        cloudLight: '#544363',
        cloudShade: '#2e253d',
        sunColor: '#ff8e47',
        moonColor: '#fff5e4',
        ambientTint: '#1f1933',
        ambientAlpha: 0.38,
      },
    },
    {
      t: 1.0,
      palette: {
        skyTop: '#0f1021',
        skyMid: '#1e213d',
        skyHorizon: '#333454',
        farHill: '#212238',
        midHill: '#18192b',
        cloudLight: '#434566',
        cloudShade: '#272842',
        sunColor: '#fde68a',
        moonColor: '#fff5e4',
        ambientTint: '#141326',
        ambientAlpha: 0.45,
      },
    },
  ],
  winter: [
    {
      t: 0.0,
      palette: {
        skyTop: '#0a1224',
        skyMid: '#172642',
        skyHorizon: '#2b4063',
        farHill: '#20314d',
        midHill: '#16243b',
        cloudLight: '#3c5378',
        cloudShade: '#223352',
        sunColor: '#fff2cc',
        moonColor: '#f0f7ff',
        ambientTint: '#101d36',
        ambientAlpha: 0.4,
      },
    },
    {
      t: 0.25,
      palette: {
        skyTop: '#556c96',
        skyMid: '#98a6c9',
        skyHorizon: '#ebd1d8',
        farHill: '#7c8ca8',
        midHill: '#5e708c',
        cloudLight: '#fff0f5',
        cloudShade: '#9aa5bf',
        sunColor: '#ffe8c2',
        moonColor: '#f0f7ff',
        ambientTint: '#d6cbe8',
        ambientAlpha: 0.14,
      },
    },
    {
      t: 0.45,
      palette: {
        skyTop: '#72a3cf',
        skyMid: '#a7cde8',
        skyHorizon: '#e1eef7',
        farHill: '#9ab4cc',
        midHill: '#7d9ab5',
        cloudLight: '#ffffff',
        cloudShade: '#cadbe8',
        sunColor: '#fffbe6',
        moonColor: '#f0f7ff',
        ambientTint: '#d9ecff',
        ambientAlpha: 0.06,
      },
    },
    {
      t: 0.62,
      palette: {
        skyTop: '#6c9ac7',
        skyMid: '#a1c4e0',
        skyHorizon: '#dcebf5',
        farHill: '#94adc4',
        midHill: '#7691ab',
        cloudLight: '#fcfdff',
        cloudShade: '#c2d3e3',
        sunColor: '#fff5d6',
        moonColor: '#f0f7ff',
        ambientTint: '#cfe2f7',
        ambientAlpha: 0.08,
      },
    },
    {
      t: 0.75,
      palette: {
        skyTop: '#474f7d',
        skyMid: '#997599',
        skyHorizon: '#eab6b0',
        farHill: '#6c6887',
        midHill: '#4f516e',
        cloudLight: '#ffd9d6',
        cloudShade: '#7e7091',
        sunColor: '#ffbfa3',
        moonColor: '#f0f7ff',
        ambientTint: '#b88ca8',
        ambientAlpha: 0.18,
      },
    },
    {
      t: 0.88,
      palette: {
        skyTop: '#141e38',
        skyMid: '#263459',
        skyHorizon: '#48527a',
        farHill: '#283654',
        midHill: '#1b2740',
        cloudLight: '#4e5d82',
        cloudShade: '#2a3757',
        sunColor: '#ffbfa3',
        moonColor: '#f0f7ff',
        ambientTint: '#182442',
        ambientAlpha: 0.34,
      },
    },
    {
      t: 1.0,
      palette: {
        skyTop: '#0a1224',
        skyMid: '#172642',
        skyHorizon: '#2b4063',
        farHill: '#20314d',
        midHill: '#16243b',
        cloudLight: '#3c5378',
        cloudShade: '#223352',
        sunColor: '#fff2cc',
        moonColor: '#f0f7ff',
        ambientTint: '#101d36',
        ambientAlpha: 0.4,
      },
    },
  ],
};

export const SEASON_PALETTES: Record<Season, SeasonPalette> = {
  spring: {
    grassBase: ['#4c8c4a', '#599b52', '#3f7a41'],
    grassTip: ['#7cc464', '#94d474', '#69b359'],
    soilTop: '#4f3a2c',
    soilDeep: '#36271e',
    trunkDark: '#4a3225',
    trunkLight: '#6b4a37',
    foliageCommon: ['#4ea854', '#65bf63', '#3b8744'],
    foliageAccent: ['#f7b7cd', '#ffd4e2', '#e890b0'],
    leafDropColors: ['#f9c2d4', '#ffe0eb', '#8fd175'],
    fruitColors: [
      { body: '#f06c7a', highlight: '#ffadb6' },
      { body: '#f5a962', highlight: '#ffd4a3' },
    ],
    waterSurface: '#7ec4db',
    waterDeep: '#4888a8',
  },
  summer: {
    grassBase: ['#347d3d', '#3e8c45', '#2a6b33'],
    grassTip: ['#63b354', '#79c462', '#509e48'],
    soilTop: '#4d3726',
    soilDeep: '#332318',
    trunkDark: '#422c1f',
    trunkLight: '#61412f',
    foliageCommon: ['#2f823d', '#439c4c', '#236630'],
    foliageAccent: ['#5fb85c', '#82cc72', '#49994a'],
    leafDropColors: ['#69ba5e', '#4d9c48', '#8ad175'],
    fruitColors: [
      { body: '#e64949', highlight: '#ff8a8a' },
      { body: '#f5c242', highlight: '#ffe896' },
    ],
    waterSurface: '#5cb4d9',
    waterDeep: '#347399',
  },
  autumn: {
    grassBase: ['#8a7436', '#997e3b', '#75602c'],
    grassTip: ['#bf9d4b', '#cfa953', '#a6833c'],
    soilTop: '#4a3525',
    soilDeep: '#302116',
    trunkDark: '#3d291d',
    trunkLight: '#593d2c',
    foliageCommon: ['#d66b2d', '#e68c32', '#b84927'],
    foliageAccent: ['#f2b83a', '#d4432f', '#e8792e'],
    leafDropColors: ['#eb7531', '#f5b338', '#cf482d', '#d98a3b'],
    fruitColors: [
      { body: '#e85f2a', highlight: '#ff9c6e' },
      { body: '#d93d3d', highlight: '#ff7d7d' },
    ],
    waterSurface: '#6ca1b8',
    waterDeep: '#406a80',
  },
  winter: {
    grassBase: ['#8fa6ba', '#9eb4c7', '#7b92a8'],
    grassTip: ['#cfe0ed', '#e3eff7', '#b6cadb'],
    soilTop: '#4f5a69',
    soilDeep: '#343c47',
    trunkDark: '#3b373b',
    trunkLight: '#595257',
    foliageCommon: ['#3e6961', '#4f7d73', '#2e524b'],
    foliageAccent: ['#d8e9f5', '#edf6fc', '#b6cfe0'],
    leafDropColors: ['#edf6ff', '#ffffff', '#cfe3f5'],
    fruitColors: [
      { body: '#d94854', highlight: '#ff949d' },
    ],
    waterSurface: '#92bad4',
    waterDeep: '#567c99',
  },
};

export function sampleSkyPalette(
  season: Season,
  timeOfDay: number,
  cloudCover: number,
  rainIntensity: number
): SkyPalette {
  const frames = SKY_KEYFRAMES_BY_SEASON[season];
  const wrapped = ((timeOfDay % 1) + 1) % 1;

  let prev = frames[0];
  let next = frames[frames.length - 1];
  for (let i = 0; i < frames.length - 1; i++) {
    if (wrapped >= frames[i].t && wrapped <= frames[i + 1].t) {
      prev = frames[i];
      next = frames[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, next.t - prev.t);
  const t = (wrapped - prev.t) / span;

  let skyTop = lerpColor(prev.palette.skyTop, next.palette.skyTop, t);
  let skyMid = lerpColor(prev.palette.skyMid, next.palette.skyMid, t);
  let skyHorizon = lerpColor(prev.palette.skyHorizon, next.palette.skyHorizon, t);
  let farHill = lerpColor(prev.palette.farHill, next.palette.farHill, t);
  let midHill = lerpColor(prev.palette.midHill, next.palette.midHill, t);
  let cloudLight = lerpColor(prev.palette.cloudLight, next.palette.cloudLight, t);
  let cloudShade = lerpColor(prev.palette.cloudShade, next.palette.cloudShade, t);
  const sunColor = lerpColor(prev.palette.sunColor, next.palette.sunColor, t);
  const moonColor = lerpColor(prev.palette.moonColor, next.palette.moonColor, t);
  let ambientTint = lerpColor(prev.palette.ambientTint, next.palette.ambientTint, t);
  let ambientAlpha = prev.palette.ambientAlpha + (next.palette.ambientAlpha - prev.palette.ambientAlpha) * t;

  // Apply overcast / shaded / rainy atmospheric desaturation & cool dimming
  const overcastMix = Math.min(0.65, cloudCover * 0.3 + rainIntensity * 0.48);
  if (overcastMix > 0.01) {
    const nightDarkness = Math.max(0, Math.min(1, ambientAlpha * 2));
    const overcastSky = lerpColor('#6f8296', '#182130', nightDarkness);
    const overcastHorizon = lerpColor('#9fb0bf', '#263245', nightDarkness);
    skyTop = lerpColor(skyTop, overcastSky, overcastMix * 0.75);
    skyMid = lerpColor(skyMid, overcastSky, overcastMix * 0.65);
    skyHorizon = lerpColor(skyHorizon, overcastHorizon, overcastMix * 0.65);
    farHill = lerpColor(farHill, overcastSky, overcastMix * 0.45);
    midHill = lerpColor(midHill, overcastSky, overcastMix * 0.35);
    cloudLight = lerpColor(cloudLight, overcastHorizon, overcastMix * 0.7);
    cloudShade = lerpColor(cloudShade, overcastSky, overcastMix * 0.75);
    ambientTint = lerpColor(ambientTint, '#243142', overcastMix * 0.6);
    ambientAlpha = Math.min(0.62, ambientAlpha + overcastMix * 0.22);
  }

  return {
    skyTop,
    skyMid,
    skyHorizon,
    farHill,
    midHill,
    cloudLight,
    cloudShade,
    sunColor,
    moonColor,
    ambientTint,
    ambientAlpha,
  };
}
