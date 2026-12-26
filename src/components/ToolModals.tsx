import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Eraser,
  FileDown,
  Heart,
  Plus,
  RotateCw,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  ColorFilter,
  DocItem,
  SavedSignature,
  ScannerSettings,
} from '../types/scanner';
import { getFilterCss, getFilterLabel } from '../utils/scannerLogic';
import { BlueDialog } from './BlueDialog';

/* -------------------- SIGNATURE PAD -------------------- */
interface SignaturePadDialogProps {
  open: boolean;
  signatures: SavedSignature[];
  onClose: () => void;
  onSaveSignature: (dataUrl: string) => void;
  onDeleteSignature: (id: string) => void;
}

export const SignaturePadDialog: React.FC<SignaturePadDialogProps> = ({
  open,
  signatures,
  onClose,
  onSaveSignature,
  onDeleteSignature,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const [hasInk, setHasInk] = useState(false);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasInk(false);
    }
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasInk) return;
    onSaveSignature(canvas.toDataURL('image/png'));
    clearCanvas();
  };

  return (
    <BlueDialog open={open} title="Signature Pad" onClose={onClose}>
      <p className="mb-2 text-xs text-[#9E9E9E]">
        Draw your signature below to stamp onto scanned PDFs.
      </p>
      <div className="overflow-hidden rounded-xl border border-white/20 bg-white">
        <canvas
          ref={canvasRef}
          width={320}
          height={150}
          onPointerDown={(e) => {
            const ctx = canvasRef.current?.getContext('2d');
            if (!ctx) return;
            drawing.current = true;
            const pos = getPos(e);
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = '#111827';
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return;
            const ctx = canvasRef.current?.getContext('2d');
            if (!ctx) return;
            const pos = getPos(e);
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
            setHasInk(true);
          }}
          onPointerUp={() => {
            drawing.current = false;
          }}
          className="h-[150px] w-full touch-none cursor-crosshair block"
        />
      </div>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={clearCanvas}
          className="flex items-center gap-1.5 rounded-xl border border-white/20 px-3.5 py-2 text-xs font-medium text-[#E0E0E0] hover:bg-white/10 cursor-pointer"
        >
          <Eraser className="h-3.5 w-3.5" />
          <span>Clear</span>
        </button>
        <button
          type="button"
          disabled={!hasInk}
          onClick={handleSave}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#FFB300] px-4 py-2 text-xs font-semibold text-black disabled:opacity-40 cursor-pointer"
        >
          <Check className="h-4 w-4" />
          <span>Save Signature</span>
        </button>
      </div>

      {signatures.length > 0 && (
        <div className="mt-4 border-t border-white/10 pt-3">
          <p className="mb-2 text-xs font-semibold text-[#FFB300]">
            Saved Signatures ({signatures.length})
          </p>
          <div className="space-y-2 max-h-36 overflow-y-auto">
            {signatures.map((sig) => (
              <div
                key={sig.id}
                className="flex items-center gap-2 rounded-lg bg-white p-1.5"
              >
                <img
                  src={sig.dataUrl}
                  alt={sig.name}
                  className="h-9 flex-1 object-contain"
                />
                <button
                  type="button"
                  aria-label={`Delete ${sig.name}`}
                  onClick={() => onDeleteSignature(sig.id)}
                  className="rounded p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </BlueDialog>
  );
};

/* -------------------- QR GENERATOR -------------------- */
interface QrGeneratorDialogProps {
  open: boolean;
  onClose: () => void;
}

export const QrGeneratorDialog: React.FC<QrGeneratorDialogProps> = ({
  open,
  onClose,
}) => {
  const [text, setText] = useState('https://docscanner.app');
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    if (!open || !text.trim()) return;
    QRCode.toDataURL(text.trim(), {
      width: 240,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' },
    })
      .then(setQrUrl)
      .catch(() => setQrUrl(''));
  }, [open, text]);

  return (
    <BlueDialog open={open} title="QR Generator" onClose={onClose}>
      <label htmlFor="qr-text-input" className="block text-xs text-[#9E9E9E] mb-1.5">
        Text, URL, or Contact Info
      </label>
      <input
        id="qr-text-input"
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Enter URL or text..."
        className="w-full rounded-xl border border-white/20 bg-[#121212] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#2196F3]"
      />

      <div className="mt-4 flex flex-col items-center rounded-xl bg-white p-4">
        {qrUrl ? (
          <img src={qrUrl} alt="Generated QR code" className="h-44 w-44" />
        ) : (
          <p className="py-12 text-xs text-neutral-500">Enter text to generate QR</p>
        )}
      </div>

      <button
        type="button"
        disabled={!qrUrl}
        onClick={() => {
          const a = document.createElement('a');
          a.href = qrUrl;
          a.download = 'doc-scanner-qr.png';
          a.click();
        }}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB300] py-2.5 text-sm font-semibold text-black disabled:opacity-40 cursor-pointer"
      >
        <Download className="h-4 w-4" />
        <span>Download QR PNG</span>
      </button>
    </BlueDialog>
  );
};

/* -------------------- MANAGE TAGS -------------------- */
interface ManageTagsDialogProps {
  open: boolean;
  tags: string[];
  onClose: () => void;
  onAddTag: (tag: string) => void;
  onDeleteTag: (tag: string) => void;
}

export const ManageTagsDialog: React.FC<ManageTagsDialogProps> = ({
  open,
  tags,
  onClose,
  onAddTag,
  onDeleteTag,
}) => {
  const [newTag, setNewTag] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTag.trim();
    if (!cleaned) return;
    onAddTag(cleaned);
    setNewTag('');
  };

  return (
    <BlueDialog open={open} title="Manage Tags" onClose={onClose}>
      <form onSubmit={handleSubmit} className="mb-4 flex gap-2">
        <input
          type="text"
          value={newTag}
          onChange={(e) => setNewTag(e.target.value)}
          placeholder="New tag name..."
          aria-label="New tag name"
          className="flex-1 rounded-xl border border-white/20 bg-[#121212] px-3 py-2 text-sm text-white outline-none focus:border-[#FFB300]"
        />
        <button
          type="submit"
          className="flex items-center gap-1 rounded-xl bg-[#FFB300] px-3.5 py-2 text-sm font-semibold text-black cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add</span>
        </button>
      </form>
      <div className="space-y-1.5">
        {tags.map((tag) => {
          const protectedTag = tag === 'All docs';
          return (
            <div
              key={tag}
              className="flex items-center justify-between rounded-xl bg-[#121212] px-3.5 py-2.5 border border-white/5"
            >
              <span className="flex items-center gap-2 text-sm">
                <Tag className="h-3.5 w-3.5 text-[#FFB300]" />
                {tag}
              </span>
              {!protectedTag && (
                <button
                  type="button"
                  aria-label={`Delete tag ${tag}`}
                  onClick={() => onDeleteTag(tag)}
                  className="text-[#9E9E9E] hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </BlueDialog>
  );
};

/* -------------------- PDF TOOLS DIALOG -------------------- */
interface PdfToolsDialogProps {
  open: boolean;
  documents: DocItem[];
  onClose: () => void;
  onMergeExportPdf: (docs: DocItem[], fileName: string) => void;
  onUploadForPdf: () => void;
}

export const PdfToolsDialog: React.FC<PdfToolsDialogProps> = ({
  open,
  documents,
  onClose,
  onMergeExportPdf,
  onUploadForPdf,
}) => {
  const activeDocs = documents.filter((d) => !d.isTrashed);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [fileName, setFileName] = useState('Merged_Documents');

  useEffect(() => {
    if (open) {
      setSelectedIds(activeDocs.slice(0, 3).map((d) => d.id));
    }
  }, [open]);

  const toggle = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <BlueDialog open={open} title="PDF Tools" onClose={onClose}>
      <p className="mb-3 text-xs text-[#9E9E9E]">
        Select documents to merge into one real multi-page downloadable PDF using jsPDF.
      </p>

      <label htmlFor="pdf-filename" className="block text-xs text-[#9E9E9E] mb-1">
        Output PDF Name
      </label>
      <input
        id="pdf-filename"
        type="text"
        value={fileName}
        onChange={(e) => setFileName(e.target.value)}
        className="mb-3 w-full rounded-xl border border-white/20 bg-[#121212] px-3 py-2 text-sm text-white outline-none focus:border-[#2196F3]"
      />

      <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
        {activeDocs.map((doc) => {
          const checked = selectedIds.includes(doc.id);
          return (
            <button
              key={doc.id}
              type="button"
              onClick={() => toggle(doc.id)}
              className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm cursor-pointer ${
                checked
                  ? 'border-[#FFB300] bg-[#FFB300]/10 text-white'
                  : 'border-white/10 bg-[#121212] text-[#BDBDBD]'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                  checked
                    ? 'border-[#FFB300] bg-[#FFB300] text-black'
                    : 'border-[#757575]'
                }`}
              >
                {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
              </span>
              <span className="flex-1 truncate">{doc.title}</span>
              <span className="font-mono text-[11px] text-[#9E9E9E]">
                {doc.pages.length}p
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <button
          type="button"
          disabled={selectedIds.length === 0}
          onClick={() => {
            const chosen = activeDocs.filter((d) => selectedIds.includes(d.id));
            onMergeExportPdf(chosen, fileName || 'Merged_Documents');
            onClose();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFB300] py-2.5 text-sm font-semibold text-black disabled:opacity-40 cursor-pointer"
        >
          <FileDown className="h-4 w-4" />
          <span>Merge &amp; Download PDF ({selectedIds.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            onUploadForPdf();
          }}
          className="w-full rounded-xl border border-white/15 py-2 text-xs font-medium text-[#E0E0E0] hover:bg-white/10 cursor-pointer"
        >
          Import Images to Convert
        </button>
      </div>
    </BlueDialog>
  );
};

/* -------------------- DOCUMENT PREVIEW & EDITOR -------------------- */
interface DocPreviewModalProps {
  doc: DocItem | null;
  tags: string[];
  settings: ScannerSettings;
  onClose: () => void;
  onUpdateDoc: (id: string, patch: Partial<DocItem>) => void;
  onExportPdf: (doc: DocItem) => void;
  onDownloadJpg: (doc: DocItem) => void;
}

export const DocPreviewModal: React.FC<DocPreviewModalProps> = ({
  doc,
  tags,
  onClose,
  onUpdateDoc,
  onExportPdf,
  onDownloadJpg,
}) => {
  const [pageIdx, setPageIdx] = useState(0);

  useEffect(() => {
    setPageIdx(0);
  }, [doc?.id]);

  if (!doc) return null;

  const filters: ColorFilter[] = ['original', 'magic', 'bw', 'grayscale'];
  const currentSrc = doc.pages[pageIdx] || doc.pages[0];

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black text-white max-w-[430px] mx-auto animate-fade"
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
    >
      <header className="flex h-14 items-center gap-2 bg-[#121212] px-2 border-b border-white/10">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close document preview"
          className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">{doc.title}</p>
          <p className="text-[11px] font-mono text-[#9E9E9E]">
            Page {pageIdx + 1} / {doc.pages.length} · {doc.sizeLabel}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onUpdateDoc(doc.id, { isFavourite: !doc.isFavourite })}
          aria-label="Toggle favourite"
          className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
        >
          <Star
            className={`h-5 w-5 ${
              doc.isFavourite ? 'fill-[#FFB300] text-[#FFB300]' : 'text-[#9E9E9E]'
            }`}
          />
        </button>
      </header>

      <div className="relative flex-1 flex items-center justify-center bg-[#080808] p-4 overflow-hidden">
        <img
          src={currentSrc}
          alt={doc.title}
          referrerPolicy="no-referrer"
          style={{
            filter: getFilterCss(doc.filter),
            transform: `rotate(${doc.rotation}deg)`,
          }}
          className="max-h-full max-w-full rounded-lg object-contain shadow-2xl transition-all duration-200"
        />
      </div>

      {/* OCR snippet if present */}
      {doc.ocrText && (
        <div className="bg-[#141414] border-t border-white/10 px-4 py-2 text-[11.5px] text-[#BDBDBD]">
          <span className="font-semibold text-[#FFB300]">OCR: </span>
          {doc.ocrText}
        </div>
      )}

      {/* Filter & Tag Controls */}
      <div className="bg-[#121212] border-t border-white/10 px-3 pt-3 pb-4 space-y-3">
        <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => onUpdateDoc(doc.id, { filter: f })}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer ${
                doc.filter === f
                  ? 'bg-[#FFB300] text-black font-semibold'
                  : 'bg-[#1E1E1E] text-[#E0E0E0] border border-white/10'
              }`}
            >
              {getFilterLabel(f)}
            </button>
          ))}
          <button
            type="button"
            aria-label="Rotate 90 degrees"
            onClick={() =>
              onUpdateDoc(doc.id, { rotation: (doc.rotation + 90) % 360 })
            }
            className="shrink-0 flex items-center gap-1 rounded-full bg-[#1E1E1E] border border-white/15 px-3 py-1.5 text-xs text-white cursor-pointer"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>Rotate</span>
          </button>
        </div>

        {/* Assign tags */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {tags
            .filter((t) => t !== 'All docs')
            .map((t) => {
              const has = doc.tags.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    const nextTags = has
                      ? doc.tags.filter((x) => x !== t)
                      : [...doc.tags, t];
                    onUpdateDoc(doc.id, { tags: nextTags });
                  }}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] border cursor-pointer ${
                    has
                      ? 'border-[#2196F3] bg-[#2196F3]/20 text-[#90CAF9]'
                      : 'border-white/15 text-[#9E9E9E]'
                  }`}
                >
                  {t}
                </button>
              );
            })}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onExportPdf(doc)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#FFB300] py-2.5 text-sm font-semibold text-black cursor-pointer"
          >
            <FileDown className="h-4 w-4" />
            <span>Export PDF</span>
          </button>
          <button
            type="button"
            onClick={() => onDownloadJpg(doc)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-[#1E1E1E] px-4 py-2.5 text-sm font-medium text-white cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>JPG</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------- HELP & SUPPORT -------------------- */
export const HelpFaqDialog: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const faqs = [
    {
      q: 'Where are my scanned documents stored?',
      a: 'All folders, scans, tags, and settings are saved locally in your browser via localStorage so your documents stay private and available offline.',
    },
    {
      q: 'How do I create a multi-page PDF?',
      a: 'Tap the 3-dot menu → Select, pick multiple documents, and tap Export PDF—or open PDF Tools from the side drawer to merge documents.',
    },
    {
      q: 'Why does the camera show a fallback preview?',
      a: 'If camera permission is denied or no webcam is attached, you can still tap the shutter for a demo scan or upload any photo from your gallery.',
    },
    {
      q: 'How can I install Doc Scanner on my phone?',
      a: 'Open the side menu → More → Install App on Android/Chrome, or use Safari Share → Add to Home Screen on iOS.',
    },
  ];

  return (
    <BlueDialog open={open} title="Help and FAQ" onClose={onClose}>
      <div className="space-y-2">
        {faqs.map((item, idx) => (
          <div key={item.q} className="rounded-xl bg-[#121212] border border-white/10">
            <button
              type="button"
              onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
              className="flex w-full items-center justify-between gap-2 px-3.5 py-3 text-left text-sm font-medium text-white cursor-pointer"
            >
              <span>{item.q}</span>
              {openIdx === idx ? (
                <ChevronDown className="h-4 w-4 shrink-0 text-[#FFB300]" />
              ) : (
                <ChevronRight className="h-4 w-4 shrink-0 text-[#9E9E9E]" />
              )}
            </button>
            {openIdx === idx && (
              <p className="px-3.5 pb-3 text-xs text-[#BDBDBD] leading-relaxed">
                {item.a}
              </p>
            )}
          </div>
        ))}
      </div>
    </BlueDialog>
  );
};

export const SupportDialog: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => (
  <BlueDialog open={open} title="Support Development" onClose={onClose}>
    <div className="flex flex-col items-center text-center py-2">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-pink-500/20 text-pink-400 mb-3">
        <Heart className="h-7 w-7 fill-pink-400" />
      </div>
      <p className="text-[15px] font-semibold text-white">Thanks for using Doc Scanner</p>
      <p className="mt-1.5 text-xs text-[#BDBDBD] leading-relaxed">
        Share this offline-ready PWA with friends and colleagues to support fast, privacy-first mobile scanning.
      </p>
      <button
        type="button"
        onClick={onClose}
        className="mt-4 w-full rounded-xl bg-[#FFB300] py-2.5 text-sm font-semibold text-black cursor-pointer"
      >
        Done
      </button>
    </div>
  </BlueDialog>
);
