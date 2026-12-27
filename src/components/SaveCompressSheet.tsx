import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Cloud,
  ExternalLink,
  Folder,
  Gauge,
  HardDrive,
  Mail,
  Maximize2,
  Save,
  Stamp,
  X,
} from 'lucide-react';
import { DocItem } from '../types/scanner';
import {
  estimateFileSizeKB,
  formatSizeLabelFromKB,
} from '../utils/editorCanvas';
import { ToggleSwitch } from './ToggleSwitch';

export interface SaveExportOptions {
  format: 'pdf' | 'jpg';
  fileName: string;
  passwordEnabled: boolean;
  password: string;
  searchableOcr: boolean;
  createLongImage: boolean;
  createZip: boolean;
  jpegQuality: number;
  targetMaxDim: number;
  destination: 'internal' | 'my_docs' | 'cloud' | 'email';
}

interface SaveCompressSheetProps {
  open: boolean;
  doc: DocItem;
  thumbnailUrl: string;
  baseSizeKB: number;
  onClose: () => void;
  onExecuteSave: (opts: SaveExportOptions) => void;
  onOpenWatermark: () => void;
}

export const SaveCompressSheet: React.FC<SaveCompressSheetProps> = ({
  open,
  doc,
  thumbnailUrl,
  baseSizeKB,
  onClose,
  onExecuteSave,
  onOpenWatermark,
}) => {
  const [fileName, setFileName] = useState(doc.title);
  const [format, setFormat] = useState<'pdf' | 'jpg'>('pdf');
  const [passwordEnabled, setPasswordEnabled] = useState(false);
  const [password, setPassword] = useState('');
  const [searchableOcr, setSearchableOcr] = useState(false);
  const [createLongImage, setCreateLongImage] = useState(false);
  const [createZip, setCreateZip] = useState(false);

  // Compress screen sub-view
  const [compressOpen, setCompressOpen] = useState(false);
  const [highCompression, setHighCompression] = useState(false);
  const [sliderLevel, setSliderLevel] = useState(72); // 0 = Low, 50 = Good, 100 = High

  // Sync filename when doc opens
  React.useEffect(() => {
    if (open) {
      setFileName(doc.title);
      setCompressOpen(false);
    }
  }, [open, doc.title]);

  const effectiveBaseKB = Math.max(32.33, baseSizeKB * Math.max(1, doc.pages.length));
  const estimatedKB = useMemo(
    () => estimateFileSizeKB(effectiveBaseKB, sliderLevel, highCompression),
    [effectiveBaseKB, sliderLevel, highCompression]
  );

  if (!open) return null;

  const computeQuality = () => {
    const baseQ = 0.28 + (sliderLevel / 100) * 0.64;
    return Math.max(0.18, Math.min(0.95, highCompression ? baseQ * 0.72 : baseQ));
  };

  const computeMaxDim = () => {
    if (highCompression) return Math.round(700 + (sliderLevel / 100) * 550);
    return Math.round(900 + (sliderLevel / 100) * 700);
  };

  const triggerSave = (destination: SaveExportOptions['destination']) => {
    onExecuteSave({
      format,
      fileName: fileName.trim() || doc.title,
      passwordEnabled,
      password,
      searchableOcr,
      createLongImage,
      createZip,
      jpegQuality: computeQuality(),
      targetMaxDim: computeMaxDim(),
      destination,
    });
  };

  // Full Compress Screen
  if (compressOpen) {
    const qualityLabel =
      sliderLevel < 35 ? 'Low' : sliderLevel < 75 ? 'Good' : 'High';

    return (
      <div className="fixed inset-0 z-[65] mx-auto flex w-full max-w-[430px] flex-col bg-black text-white animate-fade">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-[#0D0D0D] px-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCompressOpen(false)}
              aria-label="Back from compress"
              className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h2 className="text-[16px] font-semibold">Compress</h2>
          </div>
          <span className="rounded-full bg-[#1E1E1E] px-3 py-1 text-xs font-semibold text-[#FFB300] tabular-nums">
            {formatSizeLabelFromKB(estimatedKB)}
          </span>
        </header>

        {/* Preview Stage */}
        <div className="flex flex-1 flex-col items-center justify-center overflow-hidden bg-[#060606] p-5">
          <img
            src={thumbnailUrl}
            alt="Compression preview"
            className="max-h-[46dvh] max-w-full rounded-md object-contain shadow-2xl"
          />
          <div className="mt-4 flex items-center gap-3 text-xs text-[#9E9E9E]">
            <span>Original: {formatSizeLabelFromKB(effectiveBaseKB)}</span>
            <span className="text-[#2196F3] font-semibold">
              → {formatSizeLabelFromKB(estimatedKB)}
            </span>
          </div>
        </div>

        {/* Compression Controls Card */}
        <div className="shrink-0 space-y-4 border-t border-white/10 bg-[#141414] px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-white">High Compression</p>
              <p className="text-[11px] text-[#9E9E9E]">
                Reduces resolution slightly for smallest share size
              </p>
            </div>
            <ToggleSwitch
              checked={highCompression}
              onChange={setHighCompression}
              ariaLabel="High Compression"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9E9E9E]">Compression Level</span>
              <span className="font-semibold text-[#FFB300]">{qualityLabel}</span>
            </div>
            <input
              type="range"
              min={5}
              max={100}
              value={sliderLevel}
              aria-label="Compression quality slider"
              onChange={(e) => setSliderLevel(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer accent-[#FFB300]"
            />
            <div className="flex justify-between text-[11px] font-medium text-[#9E9E9E]">
              <span>Low</span>
              <span>Good</span>
              <span>High</span>
            </div>
          </div>
        </div>

        {/* Bottom Compress Bar */}
        <nav className="flex h-[68px] shrink-0 items-center justify-around border-t border-white/10 bg-[#0D0D0D] px-2">
          {[
            { label: 'Save as', icon: Save, action: () => triggerSave('internal') },
            { label: 'Open with', icon: ExternalLink, action: () => triggerSave('my_docs') },
            { label: 'Compress', icon: Gauge, action: () => setCompressOpen(false), active: true },
            {
              label: 'Watermark',
              icon: Stamp,
              action: () => {
                setCompressOpen(false);
                onClose();
                onOpenWatermark();
              },
            },
            {
              label: 'Size',
              icon: Maximize2,
              action: () => setSliderLevel((v) => (v > 50 ? 25 : 85)),
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className={`flex flex-col items-center gap-1 rounded-xl px-2 py-1 text-[10.5px] cursor-pointer ${
                  item.active ? 'text-[#FFB300]' : 'text-[#BDBDBD] hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    );
  }

  // Save Bottom Sheet
  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/75 animate-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Save Document"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] max-h-[90dvh] overflow-y-auto rounded-t-3xl border-t border-white/15 bg-[#161616] px-4 pb-6 pt-3 text-white shadow-2xl animate-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" />

        {/* Header: Thumbnail + Editable Name + File count & size */}
        <div className="flex items-center gap-3 pb-3 border-b border-white/10">
          <img
            src={thumbnailUrl}
            alt="Save thumbnail"
            className="h-14 w-11 shrink-0 rounded-lg border border-white/15 object-cover bg-white"
          />
          <div className="min-w-0 flex-1">
            <input
              type="text"
              value={fileName}
              aria-label="Output file name"
              onChange={(e) => setFileName(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#202020] px-2.5 py-1.5 text-sm font-semibold text-white outline-none focus:border-[#2196F3]"
            />
            <p className="mt-1 text-xs text-[#9E9E9E] tabular-nums">
              {doc.pages.length} Files | {formatSizeLabelFromKB(estimatedKB)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close save sheet"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#9E9E9E] hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Format Toggles: PDF | JPG (blue active highlight) */}
        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          {(['pdf', 'jpg'] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setFormat(fmt)}
              className={`rounded-xl py-2.5 text-sm font-bold uppercase tracking-wide transition-colors cursor-pointer ${
                format === fmt
                  ? 'bg-[#2196F3] text-white shadow-md'
                  : 'border border-white/15 bg-[#202020] text-[#BDBDBD]'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>

        {/* Toggle Switches */}
        <div className="mt-4 divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#1E1E1E] px-3.5">
          <div className="flex items-center justify-between py-3">
            <span className="text-[13.5px] text-white">Enable Password Protection</span>
            <ToggleSwitch
              checked={passwordEnabled}
              onChange={setPasswordEnabled}
              ariaLabel="Enable Password Protection"
            />
          </div>
          {passwordEnabled && (
            <div className="pb-3">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter document password"
                className="w-full rounded-lg border border-white/15 bg-[#121212] px-3 py-2 text-xs text-white outline-none focus:border-[#2196F3]"
              />
            </div>
          )}
          <div className="flex items-center justify-between py-3">
            <span className="text-[13.5px] text-white">Searchable PDF with OCR Text</span>
            <ToggleSwitch
              checked={searchableOcr}
              onChange={setSearchableOcr}
              ariaLabel="Searchable PDF with OCR Text"
            />
          </div>
          <div className="flex items-center justify-between py-3">
            <span className="text-[13.5px] text-white">Create Long Image</span>
            <ToggleSwitch
              checked={createLongImage}
              onChange={setCreateLongImage}
              ariaLabel="Create Long Image"
            />
          </div>
          <div className="flex items-center justify-between py-3">
            <span className="text-[13.5px] text-white">Create ZIP File</span>
            <ToggleSwitch
              checked={createZip}
              onChange={setCreateZip}
              ariaLabel="Create ZIP File"
            />
          </div>
        </div>

        {/* File size + blue "Compress Now" link */}
        <div className="mt-3.5 flex items-center justify-between rounded-xl bg-[#1E1E1E] px-3.5 py-2.5">
          <span className="text-xs text-[#BDBDBD] tabular-nums">
            File size: <strong className="text-white">{formatSizeLabelFromKB(estimatedKB)}</strong>
          </span>
          <button
            type="button"
            onClick={() => setCompressOpen(true)}
            className="text-xs font-bold text-[#2196F3] hover:underline cursor-pointer"
          >
            Compress Now
          </button>
        </div>

        {/* Save File to circular icon buttons */}
        <div className="mt-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#9E9E9E]">
            Save File to
          </p>
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { id: 'internal', label: 'Internal Storage', icon: HardDrive, bg: 'bg-[#FFB300] text-black' },
              { id: 'my_docs', label: 'My Documents', icon: Folder, bg: 'bg-[#2196F3] text-white' },
              { id: 'cloud', label: 'Save to Cloud', icon: Cloud, bg: 'bg-emerald-500 text-white' },
              { id: 'email', label: 'Send to Email', icon: Mail, bg: 'bg-rose-500 text-white' },
            ].map((dest) => {
              const Icon = dest.icon;
              return (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => triggerSave(dest.id as SaveExportOptions['destination'])}
                  className="flex flex-col items-center gap-1.5 cursor-pointer group"
                >
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-full shadow-md transition-transform group-active:scale-95 ${dest.bg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-[10.5px] leading-tight text-[#E0E0E0]">
                    {dest.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
