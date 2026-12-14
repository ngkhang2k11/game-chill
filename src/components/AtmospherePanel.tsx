import React from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { AtmosphereTarget, BiomeType, Season, WeatherType } from '../types/game';

interface AtmospherePanelProps {
  open: boolean;
  onClose: () => void;
  target: AtmosphereTarget;
  currentBiome: BiomeType;
  onBiomeChange: (biome: BiomeType) => void;
  onSeasonChange: (season: Season) => void;
  onWeatherChange: (weather: WeatherType) => void;
  onTimeChange: (timeOfDay: number) => void;
  onAutoCycleChange: (auto: boolean) => void;
  onCycleSpeedChange: (speed: number) => void;
  audioEnabled: boolean;
  audioVolume: number;
  onAudioToggle: () => void;
  onVolumeChange: (vol: number) => void;
}

const BIOMES: Array<{ id: BiomeType; label: string }> = [
  { id: 'meadow', label: 'Thảo nguyên' },
  { id: 'bamboo_grove', label: 'Rừng trúc' },
  { id: 'pine_highland', label: 'Đồi thông' },
  { id: 'wetland_marsh', label: 'Đầm sen' },
  { id: 'ancient_sanctuary', label: 'Rừng thiêng' },
];

const SEASONS: Array<{ id: Season; label: string }> = [
  { id: 'spring', label: 'Xuân' },
  { id: 'summer', label: 'Hạ' },
  { id: 'autumn', label: 'Thu' },
  { id: 'winter', label: 'Đông' },
];

const WEATHERS: Array<{ id: WeatherType; label: string }> = [
  { id: 'sunny', label: 'Trời nắng' },
  { id: 'shaded', label: 'Râm bóng mây' },
  { id: 'misty', label: 'Sương mù' },
  { id: 'rainy', label: 'Mưa nhẹ' },
  { id: 'rainbow', label: 'Cầu vồng' },
  { id: 'breezy', label: 'Gió lá bay' },
];

const TIME_PRESETS: Array<{ label: string; value: number }> = [
  { label: 'Bình minh', value: 0.25 },
  { label: 'Ban ngày', value: 0.46 },
  { label: 'Hoàng hôn', value: 0.74 },
  { label: 'Ban đêm', value: 0.96 },
];

export function formatTimeOfDay(timeOfDay: number): string {
  const wrapped = ((timeOfDay % 1) + 1) % 1;
  const totalMinutes = Math.floor(wrapped * 24 * 60);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export const AtmospherePanel: React.FC<AtmospherePanelProps> = ({
  open,
  onClose,
  target,
  currentBiome,
  onBiomeChange,
  onSeasonChange,
  onWeatherChange,
  onTimeChange,
  onAutoCycleChange,
  onCycleSpeedChange,
  audioEnabled,
  audioVolume,
  onAudioToggle,
  onVolumeChange,
}) => {
  if (!open) return null;

  return (
    <aside
      aria-label="Bảng chỉnh nhanh bầu không khí"
      className="fixed top-16 right-4 z-30 w-[332px] max-w-[calc(100vw-2rem)] rounded-xl border border-white/12 bg-[#0d131d]/85 backdrop-blur-md p-5 text-stone-100 shadow-2xl"
    >
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <h2 className="font-display text-base font-semibold tracking-tight text-amber-100">
          Bầu không khí
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng bảng chỉnh nhanh"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 space-y-4">
        {/* Hệ sinh thái */}
        <div>
          <div className="text-xs font-medium text-stone-300 mb-2">Hệ sinh thái</div>
          <div className="flex flex-wrap gap-1.5">
            {BIOMES.map((b) => {
              const active = currentBiome === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onBiomeChange(b.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-emerald-200 text-stone-950'
                      : 'bg-white/6 text-stone-200 hover:bg-white/12'
                  }`}
                >
                  {b.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mùa */}
        <div>
          <div className="text-xs font-medium text-stone-300 mb-2">Mùa trong năm</div>
          <div className="grid grid-cols-4 gap-1.5">
            {SEASONS.map((s) => {
              const active = target.season === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSeasonChange(s.id)}
                  className={`px-2 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-amber-200 text-stone-950'
                      : 'bg-white/6 text-stone-200 hover:bg-white/12'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Thời tiết */}
        <div>
          <div className="text-xs font-medium text-stone-300 mb-2">Thời tiết</div>
          <div className="flex flex-wrap gap-1.5">
            {WEATHERS.map((w) => {
              const active = target.weather === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onWeatherChange(w.id)}
                  className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-amber-200 text-stone-950'
                      : 'bg-white/6 text-stone-200 hover:bg-white/12'
                  }`}
                >
                  {w.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Thời gian */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-stone-300">Thời gian</span>
            <span className="font-mono-tabular text-xs text-amber-200">
              {formatTimeOfDay(target.timeOfDay)}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={0.999}
            step={0.005}
            value={target.timeOfDay}
            aria-label="Điều chỉnh giờ trong ngày"
            onChange={(e) => onTimeChange(parseFloat(e.target.value))}
            className="w-full accent-amber-200 cursor-pointer mb-2.5"
          />

          <div className="grid grid-cols-4 gap-1.5 mb-3">
            {TIME_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onTimeChange(p.value)}
                className="px-1.5 py-1.5 text-[11px] font-medium rounded-lg bg-white/6 text-stone-200 hover:bg-white/12 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => onAutoCycleChange(!target.autoCycle)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                target.autoCycle
                  ? 'bg-emerald-300/20 text-emerald-200 border border-emerald-300/30'
                  : 'bg-white/6 text-stone-300 hover:bg-white/12'
              }`}
            >
              {target.autoCycle ? 'Tự động trôi: Bật' : 'Tự động trôi: Tạm dừng'}
            </button>

            {target.autoCycle && (
              <div className="flex items-center gap-1">
                {[
                  { label: '1×', val: 1 },
                  { label: '3×', val: 3 },
                  { label: '6×', val: 6 },
                ].map((sp) => (
                  <button
                    key={sp.val}
                    type="button"
                    onClick={() => onCycleSpeedChange(sp.val)}
                    className={`px-2 py-1 text-[11px] font-mono-tabular rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      target.cycleSpeed === sp.val
                        ? 'bg-amber-200 text-stone-950 font-medium'
                        : 'bg-white/6 text-stone-300 hover:bg-white/12'
                    }`}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Âm thanh */}
        <div className="pt-3 border-t border-white/10">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-stone-300">Âm thanh thiên nhiên</span>
            <button
              type="button"
              onClick={onAudioToggle}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg bg-white/6 text-stone-200 hover:bg-white/12 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {audioEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{audioEnabled ? 'Đang bật' : 'Đã tắt'}</span>
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={audioVolume}
            aria-label="Âm lượng"
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            className="w-full accent-amber-200 cursor-pointer"
          />
        </div>
      </div>
    </aside>
  );
};
