import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  FileSliders,
  Maximize2,
  Minus,
  PaintBucket,
  Plus,
  Printer,
  Settings,
  Square,
  X,
} from 'lucide-react';
import {
  DocItem,
  HeaderFooterSettings,
  PageNumberStyle,
  PdfOrientation,
  PdfPageSize,
  ScannerSettings,
} from '../types/scanner';
import { formatPageNumber, renderEditedPageToDataUrl } from '../utils/editorCanvas';
import { ToggleSwitch } from './ToggleSwitch';

interface PrintPreviewScreenProps {
  doc: DocItem;
  settings: ScannerSettings;
  onBack: () => void;
  onOpenPdfOptions: () => void;
  onExportPdf: () => void;
  onToast: (msg: string) => void;
}

export const PrintPreviewScreen: React.FC<PrintPreviewScreenProps> = ({
  doc,
  settings,
  onBack,
  onOpenPdfOptions,
  onExportPdf,
  onToast,
}) => {
  const [copies, setCopies] = useState(1);
  const [colorMode, setColorMode] = useState<'color' | 'bw'>('color');
  const [orientation, setOrientation] = useState<PdfOrientation>(settings.pdfOrientation);
  const [renderedUrl, setRenderedUrl] = useState(doc.pages[0] || '');

  useEffect(() => {
    let cancelled = false;
    if (!doc.pages[0]) return;
    renderEditedPageToDataUrl(doc.pages[0], doc.editState, doc.rotation || 0, 0.88, 1200)
      .then((res) => {
        if (!cancelled) setRenderedUrl(res.dataUrl);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [doc.pages, doc.editState, doc.rotation]);

  const hf = settings.headerFooter;
  const pageNumLabel =
    hf.enabled && hf.showPageNumber && hf.showOnFirstPage
      ? formatPageNumber(hf.pageNumberFormat, 1, doc.pages.length, hf.numberingStyle)
      : '';

  const marginPad = hf.pageMarginEnabled
    ? {
        paddingTop: Math.min(36, Math.max(8, hf.margins.top * 0.55)),
        paddingRight: Math.min(36, Math.max(8, hf.margins.right * 0.55)),
        paddingBottom: Math.min(36, Math.max(8, hf.margins.bottom * 0.55)),
        paddingLeft: Math.min(36, Math.max(8, hf.margins.left * 0.55)),
      }
    : { padding: 8 };

  const handlePrint = () => {
    onToast(`Preparing ${copies} ${colorMode === 'bw' ? 'B&W' : 'Color'} copy...`);
    window.setTimeout(() => {
      try {
        window.print();
      } catch {
        onExportPdf();
      }
    }, 150);
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto flex w-full max-w-[430px] flex-col bg-black text-white">
      {/* Header (hidden when printing) */}
      <header className="print-hide flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-[#0D0D0D] px-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-[16px] font-semibold">Print Preview</h1>
        </div>
        <button
          type="button"
          onClick={onOpenPdfOptions}
          aria-label="PDF options"
          className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#2196F3] hover:bg-white/10 cursor-pointer"
        >
          PDF Options
        </button>
      </header>

      {/* Live Page Preview */}
      <div className="flex flex-1 items-center justify-center overflow-auto bg-[#080808] p-5">
        <div
          className={`print-page relative flex flex-col justify-between shadow-2xl transition-all ${
            orientation === 'landscape' ? 'w-full max-w-[360px] aspect-[297/210]' : 'w-[260px] aspect-[210/297]'
          }`}
          style={{
            backgroundColor: hf.bgColor || '#FFFFFF',
            ...marginPad,
          }}
        >
          {hf.enabled && hf.headerText && (
            <p className="text-center text-[9px] font-medium text-neutral-600 truncate">
              {hf.headerText}
            </p>
          )}
          <div className="flex flex-1 items-center justify-center overflow-hidden my-1">
            <img
              src={renderedUrl}
              alt="Print preview page"
              className="max-h-full max-w-full object-contain"
              style={
                colorMode === 'bw' ? { filter: 'grayscale(1) contrast(1.25)' } : undefined
              }
            />
          </div>
          {(hf.enabled && (hf.footerText || pageNumLabel)) && (
            <div className="flex items-center justify-between text-[9px] text-neutral-600">
              <span className="truncate">{hf.footerText}</span>
              <span className="ml-auto tabular-nums">{pageNumLabel}</span>
            </div>
          )}
        </div>
      </div>

      {/* Print Controls Panel (hidden when printing) */}
      <div className="print-hide shrink-0 space-y-3.5 border-t border-white/10 bg-[#141414] px-4 py-4">
        {/* Copies Counter */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-white">Copies</span>
          <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-[#1E1E1E] px-2 py-1">
            <button
              type="button"
              aria-label="Decrease copies"
              onClick={() => setCopies((c) => Math.max(1, c - 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2A2A2A] text-white hover:bg-[#3A3A3A] cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-6 text-center text-sm font-bold text-[#FFB300] tabular-nums">
              {copies}
            </span>
            <button
              type="button"
              aria-label="Increase copies"
              onClick={() => setCopies((c) => Math.min(20, c + 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2A2A2A] text-white hover:bg-[#3A3A3A] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Color / B&W */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-white">Color</span>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#1E1E1E] p-1">
            {(
              [
                { id: 'color', label: 'Color' },
                { id: 'bw', label: 'B&W' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setColorMode(opt.id)}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                  colorMode === opt.id
                    ? 'bg-[#2196F3] text-white'
                    : 'text-[#BDBDBD]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Portrait / Landscape */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-white">Orientation</span>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#1E1E1E] p-1">
            {(
              [
                { id: 'portrait', label: 'Portrait' },
                { id: 'landscape', label: 'Landscape' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOrientation(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  orientation === opt.id
                    ? 'bg-[#2196F3] text-white'
                    : 'text-[#BDBDBD]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB300] py-3 text-sm font-bold text-black hover:bg-[#FFC107] cursor-pointer"
        >
          <Printer className="h-4.5 w-4.5" />
          Print Document
        </button>
      </div>
    </div>
  );
};

interface PdfOptionsSheetProps {
  open: boolean;
  settings: ScannerSettings;
  onClose: () => void;
  onPrint: () => void;
  onUpdateHeaderFooter: (patch: Partial<HeaderFooterSettings>) => void;
  onUpdatePdfPageSize: (size: PdfPageSize) => void;
  onOpenHeaderFooter: () => void;
  onOpenPdfSettings: () => void;
  onToast: (msg: string) => void;
}

const PDF_BG_SWATCHES = ['#FFFFFF', '#FFF8E1', '#F3F4F6', '#E3F2FD', '#121212'];

export const PdfOptionsSheet: React.FC<PdfOptionsSheetProps> = ({
  open,
  settings,
  onClose,
  onPrint,
  onUpdateHeaderFooter,
  onUpdatePdfPageSize,
  onOpenHeaderFooter,
  onOpenPdfSettings,
  onToast,
}) => {
  const [subPicker, setSubPicker] = useState<'none' | 'bg' | 'size'>('none');

  if (!open) return null;

  const hf = settings.headerFooter;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end justify-center bg-black/70 animate-fade"
      role="dialog"
      aria-modal="true"
      aria-label="PDF Options"
      onClick={() => {
        setSubPicker('none');
        onClose();
      }}
    >
      <div
        className="w-full max-w-[430px] overflow-hidden rounded-t-3xl border-t border-white/15 bg-[#191919] pb-5 pt-3 text-white animate-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/25" />
        <div className="flex items-center justify-between px-4 pb-2.5 border-b border-white/10">
          <h3 className="text-sm font-semibold">PDF Options</h3>
          <button
            type="button"
            onClick={() => {
              setSubPicker('none');
              onClose();
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#9E9E9E] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-white/10 px-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onPrint();
            }}
            className="flex w-full items-center gap-3.5 px-3 py-3.5 text-left text-sm hover:bg-white/5 cursor-pointer"
          >
            <Printer className="h-5 w-5 text-[#FFB300]" />
            <span>Print</span>
          </button>

          <div className="flex w-full items-center justify-between px-3 py-3">
            <div className="flex items-center gap-3.5 text-sm">
              <Square className="h-5 w-5 text-[#2196F3]" />
              <span>Add Margin on PDF Page</span>
            </div>
            <ToggleSwitch
              checked={hf.pageMarginEnabled}
              onChange={(val) => {
                onUpdateHeaderFooter({ pageMarginEnabled: val });
                onToast(val ? 'PDF margin enabled' : 'PDF margin disabled');
              }}
              ariaLabel="Add Margin on PDF Page"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPdfSettings();
            }}
            className="flex w-full items-center gap-3.5 px-3 py-3.5 text-left text-sm hover:bg-white/5 cursor-pointer"
          >
            <Settings className="h-5 w-5 text-[#BDBDBD]" />
            <span>PDF Settings</span>
          </button>

          <div>
            <button
              type="button"
              onClick={() => setSubPicker(subPicker === 'size' ? 'none' : 'size')}
              className="flex w-full items-center justify-between px-3 py-3.5 text-left text-sm hover:bg-white/5 cursor-pointer"
            >
              <span className="flex items-center gap-3.5">
                <Maximize2 className="h-5 w-5 text-emerald-400" />
                <span>Resize</span>
              </span>
              <span className="text-xs uppercase text-[#FFB300] font-semibold">
                {settings.pdfPageSize}
              </span>
            </button>
            {subPicker === 'size' && (
              <div className="flex gap-2 px-3 pb-3">
                {(['a4', 'letter', 'legal'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => {
                      onUpdatePdfPageSize(sz);
                      onToast(`Page size set to ${sz.toUpperCase()}`);
                      setSubPicker('none');
                    }}
                    className={`flex-1 rounded-lg py-2 text-xs font-semibold uppercase cursor-pointer ${
                      settings.pdfPageSize === sz
                        ? 'bg-[#2196F3] text-white'
                        : 'bg-[#262626] text-[#BDBDBD]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <button
              type="button"
              onClick={() => setSubPicker(subPicker === 'bg' ? 'none' : 'bg')}
              className="flex w-full items-center justify-between px-3 py-3.5 text-left text-sm hover:bg-white/5 cursor-pointer"
            >
              <span className="flex items-center gap-3.5">
                <PaintBucket className="h-5 w-5 text-purple-400" />
                <span>Change PDF background color</span>
              </span>
              <span
                className="h-5 w-5 rounded-full border border-white/30"
                style={{ backgroundColor: hf.bgColor }}
              />
            </button>
            {subPicker === 'bg' && (
              <div className="flex items-center justify-around px-3 pb-3">
                {PDF_BG_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Background ${hex}`}
                    onClick={() => {
                      onUpdateHeaderFooter({ bgColor: hex });
                      onToast(`PDF background set to ${hex}`);
                    }}
                    className={`h-8 w-8 rounded-full border-2 cursor-pointer ${
                      hf.bgColor === hex
                        ? 'border-[#FFB300] scale-110'
                        : 'border-white/25'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenHeaderFooter();
            }}
            className="flex w-full items-center gap-3.5 px-3 py-3.5 text-left text-sm hover:bg-white/5 cursor-pointer"
          >
            <FileSliders className="h-5 w-5 text-cyan-400" />
            <span>Header &amp; Footer Setting</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface HeaderFooterSettingsScreenProps {
  value: HeaderFooterSettings;
  onChange: (next: HeaderFooterSettings) => void;
  onBack: () => void;
}

export const HeaderFooterSettingsScreen: React.FC<HeaderFooterSettingsScreenProps> = ({
  value,
  onChange,
  onBack,
}) => {
  const patch = (partial: Partial<HeaderFooterSettings>) =>
    onChange({ ...value, ...partial });

  const patchMargin = (side: keyof HeaderFooterSettings['margins'], num: number) =>
    onChange({
      ...value,
      margins: {
        ...value.margins,
        [side]: Math.max(0, Math.min(72, num)),
      },
    });

  const samplePageNumber = formatPageNumber(
    value.pageNumberFormat,
    1,
    3,
    value.numberingStyle
  );

  return (
    <div className="min-h-[100dvh] w-full bg-black text-white flex flex-col">
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-white/10 bg-[#0D0D0D] px-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-[16px] font-semibold">Header &amp; Footer Setting</h1>
      </header>

      <div className="flex-1 space-y-5 p-4 pb-10">
        {/* Master Enable Toggle */}
        <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#141414] px-4 py-3.5">
          <div>
            <p className="text-sm font-semibold text-white">
              Enable header and footer setting
            </p>
            <p className="text-[11px] text-[#9E9E9E]">
              Apply margins, headers, footers &amp; page numbers on PDF export
            </p>
          </div>
          <ToggleSwitch
            checked={value.enabled}
            onChange={(val) => patch({ enabled: val })}
            ariaLabel="Enable header and footer setting"
          />
        </div>

        {/* Optional Header / Footer Text */}
        <section className="space-y-2">
          <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-[#FFB300]">
            Header &amp; Footer Text
          </h2>
          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141414] p-4">
            <div>
              <label className="mb-1 block text-xs text-[#9E9E9E]">Header Text</label>
              <input
                type="text"
                value={value.headerText}
                onChange={(e) => patch({ headerText: e.target.value })}
                placeholder="e.g., Company Confidential"
                className="w-full rounded-xl border border-white/15 bg-[#1E1E1E] px-3 py-2 text-sm text-white outline-none focus:border-[#FFB300]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#9E9E9E]">Footer Text</label>
              <input
                type="text"
                value={value.footerText}
                onChange={(e) => patch({ footerText: e.target.value })}
                placeholder="e.g., Scanned with Doc Scanner"
                className="w-full rounded-xl border border-white/15 bg-[#1E1E1E] px-3 py-2 text-sm text-white outline-none focus:border-[#FFB300]"
              />
            </div>
          </div>
        </section>

        {/* PDF Margin */}
        <section className="space-y-2">
          <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-[#FFB300]">
            PDF Margin
          </h2>
          <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#141414] px-4">
            <div className="flex items-center justify-between py-3.5">
              <span className="text-sm text-white">PDF Page Margin</span>
              <ToggleSwitch
                checked={value.pageMarginEnabled}
                onChange={(val) => patch({ pageMarginEnabled: val })}
                ariaLabel="PDF Page Margin"
              />
            </div>
            <div className="py-3.5 space-y-2.5">
              <p className="text-sm font-medium text-white">Set Margin For Document</p>
              <p className="text-xs text-[#9E9E9E]">
                left: {value.margins.left}, right: {value.margins.right}, top: {value.margins.top}, bottom: {value.margins.bottom}
              </p>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {(['left', 'right', 'top', 'bottom'] as const).map((side) => (
                  <label
                    key={side}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#1E1E1E] px-3 py-2 text-xs"
                  >
                    <span className="capitalize text-[#BDBDBD]">{side}</span>
                    <input
                      type="number"
                      min={0}
                      max={72}
                      value={value.margins[side]}
                      onChange={(e) => patchMargin(side, Number(e.target.value) || 0)}
                      className="w-12 bg-transparent text-right font-semibold text-[#FFB300] outline-none tabular-nums"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* PDF Page Number */}
        <section className="space-y-2">
          <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-[#FFB300]">
            PDF Page Number
          </h2>
          <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#141414] px-4">
            <div className="flex items-center justify-between py-3.5">
              <span className="text-sm text-white">Show Page Number</span>
              <ToggleSwitch
                checked={value.showPageNumber}
                onChange={(val) => patch({ showPageNumber: val })}
                ariaLabel="Show Page Number"
              />
            </div>
            <div className="flex items-center justify-between py-3.5">
              <span className="text-sm text-white">Show On First Page</span>
              <ToggleSwitch
                checked={value.showOnFirstPage}
                onChange={(val) => patch({ showOnFirstPage: val })}
                ariaLabel="Show On First Page"
              />
            </div>
            <div className="py-3.5 space-y-2">
              <label className="block text-sm text-white">Numbering style</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'numeric', label: '1, 2, 3' },
                    { id: 'roman_lower', label: 'i, ii, iii' },
                    { id: 'roman_upper', label: 'I, II, III' },
                  ] as Array<{ id: PageNumberStyle; label: string }>
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => patch({ numberingStyle: st.id })}
                    className={`rounded-xl py-2 text-xs font-semibold cursor-pointer ${
                      value.numberingStyle === st.id
                        ? 'bg-[#2196F3] text-white'
                        : 'bg-[#1E1E1E] text-[#BDBDBD]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="py-3.5 space-y-2">
              <label className="block text-sm text-white">Page Number Format</label>
              <input
                type="text"
                value={value.pageNumberFormat}
                onChange={(e) => patch({ pageNumberFormat: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-[#1E1E1E] px-3 py-2 text-xs text-white outline-none focus:border-[#FFB300]"
              />
              <p className="text-[11px] text-[#9E9E9E]">
                Preview: <span className="text-[#FFB300]">{samplePageNumber}</span>
              </p>
            </div>
            <div className="py-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-white">Format Page Number Text Size</span>
                <span className="text-sm font-bold text-[#FFB300] tabular-nums">
                  {value.pageNumberTextSize}
                </span>
              </div>
              <input
                type="range"
                min={8}
                max={24}
                value={value.pageNumberTextSize}
                aria-label="Page number text size"
                onChange={(e) => patch({ pageNumberTextSize: Number(e.target.value) })}
                className="h-1.5 w-full cursor-pointer accent-[#FFB300]"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
