import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pipette, X } from 'lucide-react';

interface ColorPickerModalProps {
  open: boolean;
  initialColor: string;
  onClose: () => void;
  onSelect: (color: string) => void;
  onStartEyedropper?: () => void;
}

const PRESET_COLORS = [
  '#000000',
  '#FFFFFF',
  '#F44336',
  '#E91E63',
  '#9C27B0',
  '#673AB7',
  '#3F51B5',
  '#2196F3',
  '#00BCD4',
  '#009688',
  '#4CAF50',
  '#8BC34A',
  '#CDDC39',
  '#FFEB3B',
  '#FFC107',
  '#FF9800',
  '#FF5722',
  '#795548',
  '#9E9E9E',
  '#607D8B',
];

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { h: 207, s: 0.85, v: 0.95 };
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

function isValidHex(val: string): boolean {
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(val.trim());
}

export const ColorPickerModal: React.FC<ColorPickerModalProps> = ({
  open,
  initialColor,
  onClose,
  onSelect,
  onStartEyedropper,
}) => {
  const [hue, setHue] = useState(207);
  const [sat, setSat] = useState(0.85);
  const [val, setVal] = useState(0.95);
  const [hexInput, setHexInput] = useState('#2196F3');
  const [tab, setTab] = useState<'custom' | 'presets'>('custom');

  const svRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    const safe = isValidHex(initialColor) ? initialColor.toUpperCase() : '#2196F3';
    const hsv = hexToHsv(safe);
    setHue(hsv.h);
    setSat(hsv.s);
    setVal(hsv.v);
    setHexInput(safe);
    setTab('custom');
  }, [open, initialColor]);

  const activeHex = useMemo(() => hsvToHex(hue, sat, val), [hue, sat, val]);

  if (!open) return null;

  const updateSvFromPointer = (clientX: number, clientY: number) => {
    const el = svRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ns = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const nv = 1 - Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    setSat(ns);
    setVal(nv);
    setHexInput(hsvToHex(hue, ns, nv));
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 animate-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Color Picker"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[340px] overflow-hidden rounded-2xl border border-white/10 bg-[#1B1B1B] text-white shadow-2xl animate-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#141414] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span
              className="h-5 w-5 rounded-full border border-white/25 shadow-inner"
              style={{ backgroundColor: activeHex }}
            />
            <span className="text-sm font-semibold">Color Picker</span>
          </div>
          <div className="flex items-center gap-1">
            {onStartEyedropper && (
              <button
                type="button"
                aria-label="Pick color from page"
                onClick={() => {
                  onClose();
                  onStartEyedropper();
                }}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#FFB300] hover:bg-white/10 cursor-pointer"
                title="Eyedropper"
              >
                <Pipette className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              aria-label="Close color picker"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#9E9E9E] hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3.5">
          {tab === 'custom' ? (
            <>
              {/* Saturation / Value gradient square */}
              <div
                ref={svRef}
                role="slider"
                tabIndex={0}
                aria-label="Color saturation and brightness"
                aria-valuetext={activeHex}
                className="relative h-44 w-full touch-none overflow-hidden rounded-xl border border-white/15 cursor-crosshair"
                style={{
                  backgroundColor: `hsl(${Math.round(hue)}, 100%, 50%)`,
                }}
                onPointerDown={(e) => {
                  draggingRef.current = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateSvFromPointer(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (!draggingRef.current) return;
                  updateSvFromPointer(e.clientX, e.clientY);
                }}
                onPointerUp={() => {
                  draggingRef.current = false;
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent" />
                <div
                  className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.65)]"
                  style={{
                    left: `${sat * 100}%`,
                    top: `${(1 - val) * 100}%`,
                    backgroundColor: activeHex,
                  }}
                />
              </div>

              {/* Hue slider */}
              <div className="flex items-center gap-3">
                <div
                  className="h-9 w-9 shrink-0 rounded-lg border border-white/20"
                  style={{ backgroundColor: activeHex }}
                />
                <div className="flex-1">
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={hue}
                    aria-label="Hue"
                    onChange={(e) => {
                      const nh = Number(e.target.value);
                      setHue(nh);
                      setHexInput(hsvToHex(nh, sat, val));
                    }}
                    className="h-3 w-full cursor-pointer appearance-none rounded-full"
                    style={{
                      background:
                        'linear-gradient(to right, #FF0000, #FFFF00, #00FF00, #00FFFF, #0000FF, #FF00FF, #FF0000)',
                    }}
                  />
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-[11px] font-medium text-[#9E9E9E]">HEX</span>
                    <input
                      type="text"
                      value={hexInput}
                      aria-label="Hex color value"
                      onChange={(e) => {
                        const raw = e.target.value;
                        setHexInput(raw);
                        if (isValidHex(raw)) {
                          const hsv = hexToHsv(raw);
                          setHue(hsv.h);
                          setSat(hsv.s);
                          setVal(hsv.v);
                        }
                      }}
                      className="w-full rounded-lg border border-white/15 bg-[#121212] px-2.5 py-1.5 font-mono text-xs uppercase text-white outline-none focus:border-[#FFB300]"
                    />
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-5 gap-2.5 py-1">
              {PRESET_COLORS.map((hex) => {
                const selected = activeHex.toUpperCase() === hex.toUpperCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select color ${hex}`}
                    onClick={() => {
                      const hsv = hexToHsv(hex);
                      setHue(hsv.h);
                      setSat(hsv.s);
                      setVal(hsv.v);
                      setHexInput(hex);
                    }}
                    className={`h-10 w-full rounded-xl border transition-transform active:scale-95 cursor-pointer ${
                      selected
                        ? 'border-[#FFB300] ring-2 ring-[#FFB300]/50'
                        : 'border-white/20'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                );
              })}
            </div>
          )}

          {/* Action Bar: PRESETS / SELECT */}
          <div className="flex items-center justify-between border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={() => setTab((t) => (t === 'presets' ? 'custom' : 'presets'))}
              className="rounded-lg px-3 py-2 text-xs font-bold tracking-wide text-[#2196F3] hover:bg-[#2196F3]/10 cursor-pointer"
            >
              {tab === 'presets' ? 'CUSTOM' : 'PRESETS'}
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-[#9E9E9E] hover:bg-white/10 cursor-pointer"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelect(activeHex);
                  onClose();
                }}
                className="rounded-lg bg-[#FFB300] px-4 py-2 text-xs font-bold tracking-wide text-black hover:bg-[#FFC107] cursor-pointer"
              >
                SELECT
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
