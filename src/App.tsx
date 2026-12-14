import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { AtmospherePanel, formatTimeOfDay } from './components/AtmospherePanel';
import { TitleOverlay } from './components/TitleOverlay';
import { NatureAudioEngine } from './engine/audio';
import { LOGICAL_HEIGHT, PixelWorldRenderer } from './engine/renderer';
import { InputState, WorldSimulation } from './engine/simulation';
import { AtmosphereTarget, BiomeType, GameState, Season, WeatherType } from './types/game';

const BIOME_NAMES: Record<BiomeType, string> = {
  meadow: 'Thảo nguyên hoa',
  bamboo_grove: 'Rừng trúc',
  pine_highland: 'Đồi thông',
  wetland_marsh: 'Đầm sen',
  ancient_sanctuary: 'Rừng thiêng',
};

const SEASON_NAMES: Record<Season, string> = {
  spring: 'Mùa Xuân',
  summer: 'Mùa Hạ',
  autumn: 'Mùa Thu',
  winter: 'Mùa Đông',
};

const WEATHER_NAMES: Record<WeatherType, string> = {
  sunny: 'Trời nắng',
  shaded: 'Râm bóng mây',
  misty: 'Sương mù',
  rainy: 'Mưa nhẹ',
  rainbow: 'Cầu vồng',
  breezy: 'Gió nhẹ',
};

function getTimeLabel(t: number): string {
  const w = ((t % 1) + 1) % 1;
  if (w >= 0.2 && w < 0.34) return 'Bình minh';
  if (w >= 0.34 && w < 0.65) return 'Ban ngày';
  if (w >= 0.65 && w < 0.82) return 'Hoàng hôn';
  return 'Ban đêm';
}

const STORAGE_KEY = 'lac_buoc_rung_mo_prefs';

interface SavedPrefs {
  audioEnabled: boolean;
  audioVolume: number;
}

function loadPrefs(): SavedPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedPrefs>;
      return {
        audioEnabled: typeof parsed.audioEnabled === 'boolean' ? parsed.audioEnabled : true,
        audioVolume: typeof parsed.audioVolume === 'number' ? parsed.audioVolume : 0.55,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { audioEnabled: true, audioVolume: 0.55 };
}

export default function App() {
  const initialPrefs = loadPrefs();

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [hudHidden, setHudHidden] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(initialPrefs.audioEnabled);
  const [audioVolume, setAudioVolume] = useState(initialPrefs.audioVolume);
  const [showControlsHint, setShowControlsHint] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<WorldSimulation | null>(null);
  const rendererRef = useRef<PixelWorldRenderer | null>(null);
  const audioRef = useRef<NatureAudioEngine | null>(null);

  if (!simRef.current) simRef.current = new WorldSimulation();
  if (!rendererRef.current) rendererRef.current = new PixelWorldRenderer();
  if (!audioRef.current) {
    const engine = new NatureAudioEngine();
    engine.setEnabled(initialPrefs.audioEnabled);
    engine.setVolume(initialPrefs.audioVolume);
    audioRef.current = engine;
  }

  const [hudAtmosphere, setHudAtmosphere] = useState<AtmosphereTarget>(() => ({
    ...simRef.current!.target,
  }));
  const [hudBiome, setHudBiome] = useState<BiomeType>(() => simRef.current!.getCurrentBiome());

  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    fast: false,
    jumpRequested: false,
  });

  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ audioEnabled, audioVolume })
      );
    } catch {
      // ignore storage errors
    }
  }, [audioEnabled, audioVolume]);

  // Resize canvas to crisp integer-aligned viewport dimensions
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const sim = simRef.current;
      if (!canvas || !sim) return;

      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w;
      canvas.height = h;

      const aspect = w / Math.max(1, h);
      sim.logicalWidth = Math.max(160, Math.min(340, Math.round(LOGICAL_HEIGHT * aspect)));
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        inputRef.current.left = true;
        if (gameStateRef.current === 'PLAYING') setShowControlsHint(false);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        inputRef.current.right = true;
        if (gameStateRef.current === 'PLAYING') setShowControlsHint(false);
      } else if (e.key === 'Shift') {
        inputRef.current.fast = true;
      } else if (e.key === ' ' || e.code === 'Space') {
        if (gameStateRef.current === 'PLAYING') {
          e.preventDefault();
          inputRef.current.jumpRequested = true;
        }
      } else if (e.key === 'h' || e.key === 'H') {
        if (gameStateRef.current === 'PLAYING') {
          setHudHidden((prev) => !prev);
          setPanelOpen(false);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        inputRef.current.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        inputRef.current.right = false;
      } else if (e.key === 'Shift') {
        inputRef.current.fast = false;
      }
    };

    const onBlur = () => {
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.fast = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Main requestAnimationFrame loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const frame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const sim = simRef.current!;
      const renderer = rendererRef.current!;
      const audio = audioRef.current!;
      const canvas = canvasRef.current;

      sim.step(dt, inputRef.current, audio, gameStateRef.current === 'PLAYING');
      inputRef.current.jumpRequested = false;

      if (canvas) {
        renderer.render(canvas, {
          cameraX: sim.cameraX,
          logicalWidth: sim.logicalWidth,
          elapsedTime: sim.elapsedTime,
          season: sim.target.season,
          visuals: sim.visuals,
          chunks: sim.getActiveChunks(),
          clouds: sim.clouds,
          leaves: sim.leaves,
          fruits: sim.fruits,
          raindrops: sim.raindrops,
          splashes: sim.splashes,
          waterRipples: sim.waterRipples,
          fireflies: sim.fireflies,
          shootingStars: sim.shootingStars,
          sparkles: sim.sparkles,
          spirit: sim.spirit,
        });
      }

      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.25) {
        hudSyncAccum = 0;
        setHudAtmosphere({ ...sim.target });
        setHudBiome(sim.getCurrentBiome());
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    return () => {
      audioRef.current?.dispose();
    };
  }, []);

  const handleStart = useCallback(() => {
    audioRef.current?.initAndResume();
    setGameState('PLAYING');
  }, []);

  const handleBiomeChange = useCallback((biome: BiomeType) => {
    const sim = simRef.current!;
    sim.jumpToBiome(biome);
    setHudBiome(sim.getCurrentBiome());
  }, []);

  const handleSeasonChange = useCallback((season: Season) => {
    const sim = simRef.current!;
    sim.setSeason(season);
    setHudAtmosphere({ ...sim.target });
  }, []);

  const handleWeatherChange = useCallback((weather: WeatherType) => {
    const sim = simRef.current!;
    sim.target.weather = weather;
    setHudAtmosphere({ ...sim.target });
  }, []);

  const handleTimeChange = useCallback((timeOfDay: number) => {
    const sim = simRef.current!;
    sim.target.timeOfDay = timeOfDay;
    setHudAtmosphere({ ...sim.target });
  }, []);

  const handleAutoCycleChange = useCallback((auto: boolean) => {
    const sim = simRef.current!;
    sim.target.autoCycle = auto;
    setHudAtmosphere({ ...sim.target });
  }, []);

  const handleCycleSpeedChange = useCallback((speed: number) => {
    const sim = simRef.current!;
    sim.target.cycleSpeed = speed;
    setHudAtmosphere({ ...sim.target });
  }, []);

  const handleAudioToggle = useCallback(() => {
    audioRef.current?.initAndResume();
    setAudioEnabled((prev) => {
      const next = !prev;
      audioRef.current?.setEnabled(next);
      return next;
    });
  }, []);

  const handleVolumeChange = useCallback((vol: number) => {
    audioRef.current?.initAndResume();
    setAudioVolume(vol);
    audioRef.current?.setVolume(vol);
    if (vol > 0 && !audioEnabled) {
      setAudioEnabled(true);
      audioRef.current?.setEnabled(true);
    }
  }, [audioEnabled]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameState !== 'PLAYING') return;
    audioRef.current?.initAndResume();
    const xRatio = e.clientX / Math.max(1, window.innerWidth);
    if (xRatio < 0.38) {
      inputRef.current.left = true;
      inputRef.current.right = false;
      setShowControlsHint(false);
    } else if (xRatio > 0.62) {
      inputRef.current.right = true;
      inputRef.current.left = false;
      setShowControlsHint(false);
    } else {
      inputRef.current.jumpRequested = true;
    }
  };

  const handleCanvasPointerUp = () => {
    inputRef.current.left = false;
    inputRef.current.right = false;
  };

  return (
    <main className="relative w-full h-full overflow-hidden select-none bg-[#0b1018]">
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        onPointerLeave={handleCanvasPointerUp}
        className="pixel-canvas block w-full h-full cursor-pointer"
      />

      {gameState === 'TITLE_MENU' && <TitleOverlay onStart={handleStart} />}

      {gameState === 'PLAYING' && !hudHidden && (
        <>
          <header className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between gap-4 px-5 py-3.5 pointer-events-none">
            {/* Quiet unboxed atmospheric status text (Zero-pill discipline) */}
            <div className="pointer-events-auto flex items-center gap-2 text-xs sm:text-sm text-stone-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              <span className="font-display font-medium text-amber-100 whitespace-nowrap shrink-0">
                Lạc Bước Rừng Mơ
              </span>
              <span aria-hidden="true" className="text-stone-400">·</span>
              <span className="whitespace-nowrap shrink-0 text-emerald-200">{BIOME_NAMES[hudBiome]}</span>
              <span aria-hidden="true" className="text-stone-400 hidden sm:inline">·</span>
              <span className="whitespace-nowrap shrink-0 hidden sm:inline">{SEASON_NAMES[hudAtmosphere.season]}</span>
              <span aria-hidden="true" className="text-stone-400">·</span>
              <span className="whitespace-nowrap shrink-0">
                {getTimeLabel(hudAtmosphere.timeOfDay)} ({formatTimeOfDay(hudAtmosphere.timeOfDay)})
              </span>
              <span aria-hidden="true" className="text-stone-400 hidden md:inline">·</span>
              <span className="whitespace-nowrap shrink-0 hidden md:inline">
                {WEATHER_NAMES[hudAtmosphere.weather]}
              </span>
            </div>

            {/* Compact action controls */}
            <div className="pointer-events-auto flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleAudioToggle}
                aria-label={audioEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className="flex h-9 items-center gap-1.5 px-3 rounded-lg border border-white/12 bg-[#0d131d]/70 backdrop-blur-sm text-xs font-medium text-stone-100 hover:bg-[#0d131d]/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {audioEnabled ? <Volume2 className="h-3.5 w-3.5 text-amber-200" /> : <VolumeX className="h-3.5 w-3.5 text-stone-400" />}
                <span className="hidden sm:inline">{audioEnabled ? 'Âm thanh' : 'Tắt tiếng'}</span>
              </button>

              <button
                type="button"
                onClick={() => setPanelOpen((prev) => !prev)}
                aria-expanded={panelOpen}
                className={`flex h-9 items-center gap-1.5 px-3.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  panelOpen
                    ? 'border-amber-200/40 bg-amber-200 text-stone-950'
                    : 'border-white/12 bg-[#0d131d]/70 backdrop-blur-sm text-stone-100 hover:bg-[#0d131d]/90'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Chỉnh thời tiết &amp; mùa</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setHudHidden(true);
                  setPanelOpen(false);
                }}
                aria-label="Ẩn giao diện"
                title="Ẩn giao diện (H)"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-[#0d131d]/70 backdrop-blur-sm text-stone-200 hover:bg-[#0d131d]/90 hover:text-white transition-colors shrink-0 cursor-pointer"
              >
                <EyeOff className="h-3.5 w-3.5" />
              </button>
            </div>
          </header>

          <AtmospherePanel
            open={panelOpen}
            onClose={() => setPanelOpen(false)}
            target={hudAtmosphere}
            currentBiome={hudBiome}
            onBiomeChange={handleBiomeChange}
            onSeasonChange={handleSeasonChange}
            onWeatherChange={handleWeatherChange}
            onTimeChange={handleTimeChange}
            onAutoCycleChange={handleAutoCycleChange}
            onCycleSpeedChange={handleCycleSpeedChange}
            audioEnabled={audioEnabled}
            audioVolume={audioVolume}
            onAudioToggle={handleAudioToggle}
            onVolumeChange={handleVolumeChange}
          />

          {showControlsHint && (
            <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none text-center px-4">
              <p className="text-xs text-stone-100/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] whitespace-nowrap">
                Giữ A / D hoặc chạm hai bên màn hình để đi dạo · Shift để lướt nhanh · Space để nhún nhẹ
              </p>
            </div>
          )}
        </>
      )}

      {gameState === 'PLAYING' && hudHidden && (
        <button
          type="button"
          onClick={() => setHudHidden(false)}
          aria-label="Hiện giao diện"
          className="fixed top-3.5 right-4 z-20 flex h-9 items-center gap-1.5 px-3 rounded-lg bg-[#0d131d]/40 text-xs font-medium text-stone-200/75 opacity-40 hover:opacity-100 hover:bg-[#0d131d]/80 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>Hiện</span>
        </button>
      )}
    </main>
  );
}
