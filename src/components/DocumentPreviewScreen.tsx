import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  FileText,
  MoreVertical,
  Printer,
  RotateCw,
  Save,
  ScanText,
  Share2,
  Star,
  StickyNote,
  Type,
  X,
} from 'lucide-react';
import { DocItem } from '../types/scanner';
import { renderEditedPageToDataUrl } from '../utils/editorCanvas';

interface DocumentPreviewScreenProps {
  doc: DocItem;
  pageIndex: number;
  onChangePageIndex: (idx: number) => void;
  onBack: () => void;
  onEdit: () => void;
  onOpenPdf: () => void;
  onShare: (renderedUrl: string) => void;
  onOpenSaveSheet: (renderedUrl: string, approxKB: number) => void;
  onPrint: () => void;
  onOpenPdfOptions: () => void;
  onRename: () => void;
  onRotate: () => void;
  onSaveNote: (note: string) => void;
  onToggleFavourite: () => void;
  onToast: (msg: string) => void;
}

export const DocumentPreviewScreen: React.FC<DocumentPreviewScreenProps> = ({
  doc,
  pageIndex,
  onChangePageIndex,
  onBack,
  onEdit,
  onOpenPdf,
  onShare,
  onOpenSaveSheet,
  onPrint,
  onOpenPdfOptions,
  onRename,
  onRotate,
  onSaveNote,
  onToggleFavourite,
  onToast,
}) => {
  const safeIdx = Math.max(0, Math.min(doc.pages.length - 1, pageIndex));
  const rawSrc = doc.pages[safeIdx] || '';

  const [rendered, setRendered] = useState<{ url: string; approxKB: number }>({
    url: rawSrc,
    approxKB: 180,
  });
  const [rendering, setRendering] = useState(false);

  const [ocrOpen, setOcrOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState(doc.note || '');

  useEffect(() => {
    setNoteDraft(doc.note || '');
  }, [doc.id, doc.note]);

  useEffect(() => {
    let cancelled = false;
    if (!rawSrc) return;
    setRendering(true);
    renderEditedPageToDataUrl(rawSrc, doc.editState, doc.rotation || 0, 0.88, 1200)
      .then((res) => {
        if (!cancelled) {
          setRendered({ url: res.dataUrl, approxKB: res.approxKB });
        }
      })
      .catch(() => {
        if (!cancelled) setRendered({ url: rawSrc, approxKB: 180 });
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });
    return () => {
      cancelled = true;
    };
  }, [rawSrc, doc.editState, doc.rotation]);

  const ocrText =
    doc.ocrText ||
    `Document: ${doc.title}\n\nDetected ${doc.pages.length} page${doc.pages.length > 1 ? 's' : ''} ready for export or search. Tap Copy to place this text on your clipboard.`;

  return (
    <div className="fixed inset-0 z-40 mx-auto flex w-full max-w-[430px] flex-col bg-black text-white">
      {/* Top App Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-[#0D0D0D] px-2">
        <div className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to documents"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-[15px] font-semibold text-white">
              {doc.title}
            </h1>
            <p className="text-[11px] text-[#9E9E9E] tabular-nums">
              {doc.sizeLabel} · {doc.pages.length} page{doc.pages.length > 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenPdfOptions}
          aria-label="PDF options"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
        >
          <MoreVertical className="h-5 w-5" />
        </button>
      </header>

      {/* Main Viewer Canvas */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#060606] p-4">
        <div className="relative flex max-h-full max-w-full items-center justify-center">
          <img
            src={rendered.url}
            alt={`${doc.title} page ${safeIdx + 1}`}
            className={`max-h-[calc(100dvh-160px)] max-w-full rounded-sm object-contain shadow-2xl transition-opacity ${
              rendering ? 'opacity-70' : 'opacity-100'
            }`}
          />
        </div>

        {/* Multi-page arrows */}
        {doc.pages.length > 1 && (
          <>
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => onChangePageIndex(safeIdx - 1)}
              aria-label="Previous page"
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white disabled:opacity-25 hover:bg-black/85 cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              disabled={safeIdx >= doc.pages.length - 1}
              onClick={() => onChangePageIndex(safeIdx + 1)}
              aria-label="Next page"
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white disabled:opacity-25 hover:bg-black/85 cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {/* Floating Page Indicator Pill (e.g., "1/1") */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-white/15 bg-black/75 px-3.5 py-1 text-xs font-semibold text-white tabular-nums backdrop-blur-sm">
          {safeIdx + 1}/{doc.pages.length}
        </div>
      </div>

      {/* Bottom Scrollable Action Bar */}
      <nav
        aria-label="Document actions"
        className="no-scrollbar flex h-[74px] shrink-0 items-center gap-1 overflow-x-auto border-t border-white/10 bg-[#121212] px-2"
      >
        {[
          { id: 'edit', label: 'Edit', icon: Edit3, action: onEdit, accent: false },
          { id: 'open_pdf', label: 'Open PDF', icon: FileText, action: onOpenPdf, accent: false },
          { id: 'share', label: 'Share', icon: Share2, action: () => onShare(rendered.url), accent: false },
          {
            id: 'save',
            label: 'Save',
            icon: Save,
            action: () => onOpenSaveSheet(rendered.url, rendered.approxKB),
            accent: true,
          },
          { id: 'print', label: 'Print', icon: Printer, action: onPrint, accent: false },
          { id: 'ocr', label: 'Image to Text', icon: ScanText, action: () => setOcrOpen(true), accent: false },
          { id: 'rename', label: 'Rename', icon: Type, action: onRename, accent: false },
          { id: 'rotate', label: 'Rotate', icon: RotateCw, action: onRotate, accent: false },
          { id: 'note', label: 'Note', icon: StickyNote, action: () => setNoteOpen(true), accent: false },
          {
            id: 'fav',
            label: 'Favourite',
            icon: Star,
            action: onToggleFavourite,
            accent: doc.isFavourite,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.action}
              className={`flex h-full min-w-[66px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl px-1.5 hover:bg-white/5 cursor-pointer ${
                item.accent ? 'text-[#FFB300]' : 'text-[#E0E0E0]'
              }`}
            >
              <Icon
                className={`h-5 w-5 ${
                  item.id === 'fav' && doc.isFavourite ? 'fill-[#FFB300]' : ''
                }`}
              />
              <span className="whitespace-nowrap text-[10px] font-medium">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* OCR Modal */}
      {ocrOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 animate-fade"
          role="dialog"
          aria-modal="true"
          aria-label="Image to Text OCR"
          onClick={() => setOcrOpen(false)}
        >
          <div
            className="w-full max-w-[350px] overflow-hidden rounded-2xl border border-white/10 bg-[#1B1B1B] animate-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#2196F3] px-4 py-3 text-white">
              <span className="text-sm font-semibold">Image to Text (OCR)</span>
              <button
                type="button"
                onClick={() => setOcrOpen(false)}
                className="rounded-full p-1 hover:bg-white/15 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="max-h-52 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-[#121212] p-3 text-xs leading-relaxed text-[#E0E0E0]">
                {ocrText}
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(ocrText).catch(() => {});
                  onToast('OCR text copied');
                  setOcrOpen(false);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB300] py-2.5 text-sm font-bold text-black cursor-pointer"
              >
                <Copy className="h-4 w-4" />
                Copy Text
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Note Modal */}
      {noteOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 animate-fade"
          role="dialog"
          aria-modal="true"
          aria-label="Document Note"
          onClick={() => setNoteOpen(false)}
        >
          <div
            className="w-full max-w-[350px] overflow-hidden rounded-2xl border border-white/10 bg-[#1B1B1B] animate-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#2196F3] px-4 py-3 text-white">
              <span className="text-sm font-semibold">Document Note</span>
              <button
                type="button"
                onClick={() => setNoteOpen(false)}
                className="rounded-full p-1 hover:bg-white/15 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <textarea
                rows={4}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Add notes or reminders for this scan..."
                className="w-full rounded-xl border border-white/15 bg-[#121212] p-3 text-sm text-white outline-none focus:border-[#FFB300]"
              />
              <button
                type="button"
                onClick={() => {
                  onSaveNote(noteDraft);
                  setNoteOpen(false);
                  onToast('Note saved');
                }}
                className="w-full rounded-xl bg-[#FFB300] py-2.5 text-sm font-bold text-black cursor-pointer"
              >
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
