import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Brush,
  Check,
  Copy,
  Crop,
  Droplets,
  Eraser,
  FlipHorizontal2,
  FlipVertical2,
  Highlighter,
  ImagePlus,
  Layers,
  MoreHorizontal,
  PenLine,
  Pipette,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Shapes,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Stamp,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import {
  BrushStroke,
  DocItem,
  DocumentEditState,
  EDITOR_FILTERS,
  EditorAdjustments,
  ImageOverlay,
  SavedSignature,
  ShapeOverlay,
  SignatureOverlay,
  StickerOverlay,
  TextOverlay,
  createDefaultEditState,
} from '../types/scanner';
import {
  clamp,
  copyRegionFromImage,
  getEditorFilterCss,
} from '../utils/editorCanvas';
import { ColorPickerModal } from './ColorPickerModal';
import { ToggleSwitch } from './ToggleSwitch';

interface DocumentEditorScreenProps {
  doc: DocItem;
  pageIndex: number;
  savedSignatures: SavedSignature[];
  onBack: () => void;
  onSaveEdit: (
    docId: string,
    editState: DocumentEditState,
    rotation: number
  ) => void;
  onSaveNewSignature: (dataUrl: string) => void;
  onAddSideDocPage: () => void;
  onToast: (msg: string) => void;
}

type EditorTool =
  | 'crop_rotate'
  | 'filter'
  | 'eraser'
  | 'signature'
  | 'watermark'
  | 'highlight'
  | 'text'
  | 'doodle'
  | 'copy'
  | 'adjust'
  | 'shapes'
  | 'overlay'
  | 'color_effect';

const FONT_OPTIONS = [
  { label: 'Sans', value: '"DM Sans", sans-serif' },
  { label: 'Serif', value: 'Georgia, serif' },
  { label: 'Mono', value: '"JetBrains Mono", monospace' },
  { label: 'Cursive', value: 'cursive' },
];

const QUICK_COLORS = ['#000000', '#FFFFFF', '#FFB300', '#2196F3', '#F44336', '#4CAF50', '#9C27B0'];

const STICKERS = ['✅', '❌', '⭐', '🔥', '📌', '⚠️', '✔️', '✍️', '📎', '🔒', '💡', '💯', '📄', '🏷️', '👍', '🎯'];

const SHAPE_KINDS: Array<{ id: ShapeOverlay['kind']; label: string }> = [
  { id: 'rect', label: 'Box' },
  { id: 'circle', label: 'Circle' },
  { id: 'arrow', label: 'Arrow' },
  { id: 'line', label: 'Line' },
  { id: 'check', label: 'Check' },
  { id: 'star', label: 'Star' },
];

export const DocumentEditorScreen: React.FC<DocumentEditorScreenProps> = ({
  doc,
  pageIndex,
  savedSignatures,
  onBack,
  onSaveEdit,
  onSaveNewSignature,
  onAddSideDocPage,
  onToast,
}) => {
  const imageSrc = doc.pages[pageIndex] || doc.pages[0] || '';

  const [edit, setEdit] = useState<DocumentEditState>(() =>
    doc.editState
      ? JSON.parse(JSON.stringify(doc.editState))
      : createDefaultEditState(doc.filter)
  );
  const [rotation, setRotation] = useState<number>(doc.rotation || 0);

  // Undo / Redo stacks
  const [history, setHistory] = useState<DocumentEditState[]>([]);
  const [future, setFuture] = useState<DocumentEditState[]>([]);

  const pushHistory = (next: DocumentEditState) => {
    setHistory((h) => [...h.slice(-24), JSON.parse(JSON.stringify(edit))]);
    setFuture([]);
    setEdit(next);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [JSON.parse(JSON.stringify(edit)), ...f.slice(0, 24)]);
    setEdit(prev);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h.slice(-24), JSON.parse(JSON.stringify(edit))]);
    setEdit(next);
  };

  // Active tool & sub-states
  const [activeTool, setActiveTool] = useState<EditorTool>('filter');
  const [moreOpen, setMoreOpen] = useState(false);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [sigSheetOpen, setSigSheetOpen] = useState(false);
  const [sigTab, setSigTab] = useState<'capture' | 'create' | 'text' | 'existing'>('create');
  const [sigTextDraft, setSigTextDraft] = useState('Your Name');
  const [sigStrokeWidth, setSigStrokeWidth] = useState(4);
  const [sigColor, setSigColor] = useState('#111827');

  // Brush / Eraser / Doodle / Highlight state
  const [brushMode, setBrushMode] = useState<'eraser' | 'brush'>('eraser');
  const [brushSize, setBrushSize] = useState(28);
  const [brushColor, setBrushColor] = useState('#FFB300');
  const [highlightColor, setHighlightColor] = useState('#FFEB3B');
  const [highlightOpacity, setHighlightOpacity] = useState(0.42);
  const [doodleErase, setDoodleErase] = useState(false);

  // Adjust sub-state
  const [adjustKey, setAdjustKey] = useState<keyof EditorAdjustments>('brightness');

  // Selection for draggable overlays
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [selectedSigId, setSelectedSigId] = useState<string | null>(null);
  const [selectedImgId, setSelectedImgId] = useState<string | null>(null);
  const [selectedShapeId, setSelectedShapeId] = useState<string | null>(null);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);

  // Text editing modal
  const [editingTextModal, setEditingTextModal] = useState<{ id: string; value: string } | null>(null);
  const [textSubMode, setTextSubMode] = useState<'main' | 'font' | 'color' | 'bg' | 'opacity' | 'spacing'>('main');

  // Color Picker modal & Eyedropper
  const [colorPickerTarget, setColorPickerTarget] = useState<
    null | 'brush' | 'text' | 'textBg' | 'watermark' | 'copyTint' | 'highlight' | 'shape'
  >(null);
  const [eyedropperActive, setEyedropperActive] = useState(false);
  const [eyedropperTarget, setEyedropperTarget] = useState<
    'brush' | 'text' | 'textBg' | 'watermark' | 'copyTint' | 'highlight' | 'shape'
  >('brush');
  const [eyedropperRing, setEyedropperRing] = useState({ x: 0.5, y: 0.5, color: '#FFFFFF' });

  // Copy marquee selection
  const [copyRect, setCopyRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const copyStartRef = useRef<{ x: number; y: number } | null>(null);

  // Drawing stroke state
  const activeStrokeRef = useRef<BrushStroke | null>(null);
  const [liveStroke, setLiveStroke] = useState<BrushStroke | null>(null);

  // Drag overlay state
  const dragRef = useRef<{
    kind: 'text' | 'sig' | 'img' | 'shape' | 'sticker';
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const picInputRef = useRef<HTMLInputElement | null>(null);
  const sigCaptureInputRef = useRef<HTMLInputElement | null>(null);

  // Create signature canvas refs
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sigDrawingRef = useRef(false);

  const [pageSize, setPageSize] = useState({ width: 320, height: 420 });

  const recomputePageBox = () => {
    const stage = stageRef.current;
    const img = imgRef.current;
    if (!stage || !img || !img.naturalWidth || !img.naturalHeight) return;
    const sw = stage.clientWidth - 24;
    const sh = stage.clientHeight - 24;
    const swap = rotation % 180 !== 0;
    const iw = swap ? img.naturalHeight : img.naturalWidth;
    const ih = swap ? img.naturalWidth : img.naturalHeight;
    const scale = Math.min(sw / iw, sh / ih);
    setPageSize({
      width: Math.max(100, iw * scale),
      height: Math.max(100, ih * scale),
    });
  };

  useEffect(() => {
    recomputePageBox();
    window.addEventListener('resize', recomputePageBox);
    return () => window.removeEventListener('resize', recomputePageBox);
  }, [rotation, imageSrc]);

  // Keep an offscreen pixel sampling canvas in sync for eyedropper
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        sampleCanvasRef.current = c;
      }
    };
    img.src = imageSrc;
  }, [imageSrc]);

  const sampleColorAt = (nx: number, ny: number): string => {
    const c = sampleCanvasRef.current;
    if (!c) return '#FFFFFF';
    const ctx = c.getContext('2d');
    if (!ctx) return '#FFFFFF';
    const px = Math.max(0, Math.min(c.width - 1, Math.round(nx * c.width)));
    const py = Math.max(0, Math.min(c.height - 1, Math.round(ny * c.height)));
    const d = ctx.getImageData(px, py, 1, 1).data;
    const toHex = (v: number) => v.toString(16).padStart(2, '0');
    return `#${toHex(d[0])}${toHex(d[1])}${toHex(d[2])}`.toUpperCase();
  };

  const applyPickedColor = (target: typeof eyedropperTarget, hex: string) => {
    if (target === 'brush') setBrushColor(hex);
    else if (target === 'highlight') setHighlightColor(hex);
    else if (target === 'watermark') {
      pushHistory({ ...edit, watermark: { ...edit.watermark, color: hex } });
    } else if (target === 'text' && selectedTextId) {
      pushHistory({
        ...edit,
        texts: edit.texts.map((t) => (t.id === selectedTextId ? { ...t, color: hex } : t)),
      });
    } else if (target === 'textBg' && selectedTextId) {
      pushHistory({
        ...edit,
        texts: edit.texts.map((t) => (t.id === selectedTextId ? { ...t, bgColor: hex } : t)),
      });
    } else if (target === 'copyTint' && selectedImgId) {
      pushHistory({
        ...edit,
        images: edit.images.map((im) =>
          im.id === selectedImgId ? { ...im, tintColor: hex } : im
        ),
      });
    } else if (target === 'shape' && selectedShapeId) {
      pushHistory({
        ...edit,
        shapes: edit.shapes.map((sh) =>
          sh.id === selectedShapeId ? { ...sh, color: hex } : sh
        ),
      });
    }
  };

  const baseFilterCss = useMemo(
    () =>
      getEditorFilterCss(
        edit.filterId,
        edit.filterIntensity,
        edit.adjustments,
        edit.colorEffect
      ),
    [edit.filterId, edit.filterIntensity, edit.adjustments, edit.colorEffect]
  );

  const selectedText = edit.texts.find((t) => t.id === selectedTextId) || null;
  const selectedImg = edit.images.find((i) => i.id === selectedImgId) || null;

  const clearSelection = () => {
    setSelectedTextId(null);
    setSelectedSigId(null);
    setSelectedImgId(null);
    setSelectedShapeId(null);
    setSelectedStickerId(null);
  };

  const addNewText = () => {
    const id = `txt-${Date.now()}`;
    const nextText: TextOverlay = {
      id,
      text: 'Double Tap to Edit',
      x: 0.5,
      y: 0.45,
      fontSize: 42,
      fontFamily: '"DM Sans", sans-serif',
      color: '#111827',
      bgColor: '#FFFFFF',
      align: 'center',
      flipH: false,
      flipV: false,
      texture: 'none',
      opacity: 1,
      shadow: false,
      letterSpacing: 0,
      rotation: 0,
    };
    pushHistory({ ...edit, texts: [...edit.texts, nextText] });
    clearSelection();
    setSelectedTextId(id);
    setActiveTool('text');
  };

  const addSignatureOverlay = (dataUrl: string) => {
    const id = `sig-ov-${Date.now()}`;
    const ov: SignatureOverlay = {
      id,
      dataUrl,
      x: 0.55,
      y: 0.72,
      width: 0.38,
      opacity: 1,
      rotation: 0,
    };
    pushHistory({ ...edit, signatures: [...edit.signatures, ov] });
    clearSelection();
    setSelectedSigId(id);
    setSigSheetOpen(false);
    onToast('Signature placed — drag to position');
  };

  const addImageOverlay = (dataUrl: string, heightRatio = 1) => {
    const id = `img-ov-${Date.now()}`;
    const ov: ImageOverlay = {
      id,
      dataUrl,
      x: 0.5,
      y: 0.5,
      width: 0.36,
      heightRatio,
      opacity: 1,
      tintColor: 'none',
      blendMode: 'source-over',
      flipH: false,
      flipV: false,
      rotation: 0,
    };
    pushHistory({ ...edit, images: [...edit.images, ov] });
    clearSelection();
    setSelectedImgId(id);
  };

  const addShapeOverlay = (kind: ShapeOverlay['kind']) => {
    const id = `shp-${Date.now()}`;
    const sh: ShapeOverlay = {
      id,
      kind,
      x: 0.5,
      y: 0.5,
      size: 0.24,
      color: '#FFB300',
      opacity: 0.95,
      strokeWidth: 8,
    };
    pushHistory({ ...edit, shapes: [...edit.shapes, sh] });
    clearSelection();
    setSelectedShapeId(id);
  };

  const addStickerOverlay = (emoji: string) => {
    const id = `stk-${Date.now()}`;
    const st: StickerOverlay = {
      id,
      emoji,
      x: 0.5,
      y: 0.5,
      size: 92,
      rotation: 0,
    };
    pushHistory({ ...edit, stickers: [...edit.stickers, st] });
    clearSelection();
    setSelectedStickerId(id);
    setStickerOpen(false);
  };

  const isDrawingTool =
    !eyedropperActive &&
    (activeTool === 'eraser' || activeTool === 'doodle' || activeTool === 'highlight');

  const getNormalizedPoint = (clientX: number, clientY: number) => {
    const box = pageBoxRef.current?.getBoundingClientRect();
    if (!box) return { x: 0.5, y: 0.5 };
    return {
      x: clamp((clientX - box.left) / box.width, 0, 1),
      y: clamp((clientY - box.top) / box.height, 0, 1),
    };
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (eyedropperActive) {
      e.currentTarget.setPointerCapture(e.pointerId);
      const pt = getNormalizedPoint(e.clientX, e.clientY);
      const col = sampleColorAt(pt.x, pt.y);
      setEyedropperRing({ x: pt.x, y: pt.y, color: col });
      return;
    }

    if (activeTool === 'copy') {
      e.currentTarget.setPointerCapture(e.pointerId);
      const pt = getNormalizedPoint(e.clientX, e.clientY);
      copyStartRef.current = pt;
      setCopyRect({ x: pt.x, y: pt.y, w: 0.02, h: 0.02 });
      return;
    }

    if (isDrawingTool) {
      e.currentTarget.setPointerCapture(e.pointerId);
      const pt = getNormalizedPoint(e.clientX, e.clientY);
      const toolType: BrushStroke['tool'] =
        activeTool === 'highlight'
          ? 'highlight'
          : activeTool === 'eraser'
          ? brushMode === 'eraser'
            ? 'eraser'
            : 'brush'
          : doodleErase
          ? 'eraser'
          : 'doodle';

      const stroke: BrushStroke = {
        id: `str-${Date.now()}`,
        tool: toolType,
        color:
          toolType === 'eraser'
            ? '#FFFFFF'
            : activeTool === 'highlight'
            ? highlightColor
            : brushColor,
        size: activeTool === 'highlight' ? Math.max(24, brushSize) : brushSize,
        opacity: activeTool === 'highlight' ? highlightOpacity : 1,
        points: [pt],
      };
      activeStrokeRef.current = stroke;
      setLiveStroke(stroke);
      return;
    }

    clearSelection();
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (eyedropperActive) {
      const pt = getNormalizedPoint(e.clientX, e.clientY);
      setEyedropperRing({ x: pt.x, y: pt.y, color: sampleColorAt(pt.x, pt.y) });
      return;
    }

    if (activeTool === 'copy' && copyStartRef.current) {
      const pt = getNormalizedPoint(e.clientX, e.clientY);
      const start = copyStartRef.current;
      setCopyRect({
        x: Math.min(start.x, pt.x),
        y: Math.min(start.y, pt.y),
        w: Math.abs(pt.x - start.x),
        h: Math.abs(pt.y - start.y),
      });
      return;
    }

    if (activeStrokeRef.current) {
      const pt = getNormalizedPoint(e.clientX, e.clientY);
      activeStrokeRef.current = {
        ...activeStrokeRef.current,
        points: [...activeStrokeRef.current.points, pt],
      };
      setLiveStroke(activeStrokeRef.current);
      return;
    }

    if (dragRef.current) {
      const box = pageBoxRef.current?.getBoundingClientRect();
      if (!box) return;
      const dx = (e.clientX - dragRef.current.startX) / box.width;
      const dy = (e.clientY - dragRef.current.startY) / box.height;
      const nx = clamp(dragRef.current.origX + dx, 0.04, 0.96);
      const ny = clamp(dragRef.current.origY + dy, 0.04, 0.96);
      const { kind, id } = dragRef.current;

      setEdit((prev) => {
        if (kind === 'text') {
          return {
            ...prev,
            texts: prev.texts.map((t) => (t.id === id ? { ...t, x: nx, y: ny } : t)),
          };
        }
        if (kind === 'sig') {
          return {
            ...prev,
            signatures: prev.signatures.map((s) =>
              s.id === id ? { ...s, x: nx, y: ny } : s
            ),
          };
        }
        if (kind === 'img') {
          return {
            ...prev,
            images: prev.images.map((im) =>
              im.id === id ? { ...im, x: nx, y: ny } : im
            ),
          };
        }
        if (kind === 'shape') {
          return {
            ...prev,
            shapes: prev.shapes.map((sh) =>
              sh.id === id ? { ...sh, x: nx, y: ny } : sh
            ),
          };
        }
        return {
          ...prev,
          stickers: prev.stickers.map((st) =>
            st.id === id ? { ...st, x: nx, y: ny } : st
          ),
        };
      });
    }
  };

  const handleStagePointerUp = () => {
    if (eyedropperActive) {
      applyPickedColor(eyedropperTarget, eyedropperRing.color);
      setEyedropperActive(false);
      onToast(`Picked ${eyedropperRing.color}`);
      return;
    }

    if (activeTool === 'copy' && copyStartRef.current && copyRect) {
      copyStartRef.current = null;
      if (copyRect.w < 0.05 || copyRect.h < 0.05) {
        setCopyRect(null);
      }
      return;
    }

    if (activeStrokeRef.current) {
      const done = activeStrokeRef.current;
      activeStrokeRef.current = null;
      setLiveStroke(null);
      pushHistory({ ...edit, strokes: [...edit.strokes, done] });
      return;
    }

    if (dragRef.current) {
      dragRef.current = null;
    }
  };

  const handlePasteCopiedRegion = async () => {
    if (!copyRect) return;
    try {
      const { dataUrl, heightRatio } = await copyRegionFromImage(imageSrc, copyRect);
      addImageOverlay(dataUrl, heightRatio);
      setCopyRect(null);
      onToast('Region pasted — drag to position');
    } catch {
      onToast('Could not copy region');
    }
  };

  // Signature create canvas handlers
  const getSigCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = sigCanvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const r = c.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * c.width,
      y: ((e.clientY - r.top) / r.height) * c.height,
    };
  };

  const clearSigCanvas = () => {
    const c = sigCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, c.width, c.height);
  };

  const confirmDrawnSignature = () => {
    const c = sigCanvasRef.current;
    if (!c) return;
    const dataUrl = c.toDataURL('image/png');
    onSaveNewSignature(dataUrl);
    addSignatureOverlay(dataUrl);
  };

  const confirmTextSignature = () => {
    const c = document.createElement('canvas');
    c.width = 560;
    c.height = 180;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = sigColor;
    ctx.font = 'italic 700 68px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sigTextDraft.trim() || 'Signature', c.width / 2, c.height / 2);
    const dataUrl = c.toDataURL('image/png');
    onSaveNewSignature(dataUrl);
    addSignatureOverlay(dataUrl);
  };

  const handleUploadPicture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const probe = new Image();
        probe.onload = () => {
          addImageOverlay(reader.result as string, probe.naturalHeight / Math.max(1, probe.naturalWidth));
          onToast('Picture added');
        };
        probe.src = reader.result;
      }
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const handleCaptureSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSaveNewSignature(reader.result);
        addSignatureOverlay(reader.result);
      }
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const allStrokes = liveStroke ? [...edit.strokes, liveStroke] : edit.strokes;
  const swap = rotation % 180 !== 0;

  return (
    <div className="fixed inset-0 z-50 mx-auto flex w-full max-w-[430px] flex-col bg-black text-white">
      <input
        ref={picInputRef}
        type="file"
        accept="image/*"
        onChange={handleUploadPicture}
        className="hidden"
      />
      <input
        ref={sigCaptureInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleCaptureSignatureUpload}
        className="hidden"
      />

      {/* Top App Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-[#0D0D0D] px-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={history.length === 0}
            onClick={handleUndo}
            aria-label="Undo"
            className="flex h-9 w-9 items-center justify-center rounded-full text-white disabled:opacity-30 hover:bg-white/10 cursor-pointer"
          >
            <Undo2 className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={handleRedo}
            aria-label="Redo"
            className="flex h-9 w-9 items-center justify-center rounded-full text-white disabled:opacity-30 hover:bg-white/10 cursor-pointer"
          >
            <Redo2 className="h-4.5 w-4.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSaveEdit(doc.id, edit, rotation)}
          aria-label="Apply edits"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#FFB300] hover:bg-white/10 cursor-pointer"
        >
          <Check className="h-6 w-6 stroke-[2.6]" />
        </button>
      </header>

      {/* Center Interactive Document Canvas */}
      <div
        ref={stageRef}
        className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#060606] p-3 select-none"
      >
        {eyedropperActive && (
          <div className="pointer-events-none absolute top-2 z-30 rounded-full border border-[#FFB300]/60 bg-black/80 px-3 py-1 text-[11px] font-medium text-[#FFB300]">
            Drag ring to pick color from page
          </div>
        )}

        <div
          ref={pageBoxRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          className={`relative overflow-hidden bg-white shadow-2xl touch-none ${
            eyedropperActive
              ? 'cursor-crosshair'
              : isDrawingTool || activeTool === 'copy'
              ? 'cursor-crosshair'
              : 'cursor-default'
          }`}
          style={{ width: pageSize.width, height: pageSize.height }}
        >
          {/* Base Filtered Image */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Document page being edited"
              draggable={false}
              onLoad={recomputePageBox}
              style={{
                width: swap ? pageSize.height : pageSize.width,
                height: swap ? pageSize.width : pageSize.height,
                maxWidth: 'none',
                maxHeight: 'none',
                filter: baseFilterCss,
                transform: `rotate(${rotation + edit.fineAngle}deg) scaleX(${edit.flipH ? -1 : 1}) scaleY(${edit.flipV ? -1 : 1})`,
              }}
            />
          </div>

          {/* Overlay Effects */}
          {edit.overlayEffect === 'vignette' && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle, rgba(0,0,0,0) 45%, rgba(0,0,0,0.45) 100%)',
              }}
            />
          )}
          {edit.overlayEffect === 'border' && (
            <div className="pointer-events-none absolute inset-0 border-[6px] border-[#1E1E1E]" />
          )}
          {edit.overlayEffect === 'grid' && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(33,150,243,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(33,150,243,0.18) 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            />
          )}

          {/* SVG Strokes Layer */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {allStrokes.map((st) => {
              const d = st.points
                .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x * 100} ${p.y * 100}`)
                .join(' ');
              const sw = Math.max(0.4, (st.size / 1000) * 100);
              return (
                <path
                  key={st.id}
                  d={st.points.length === 1 ? `${d} l 0.1 0.1` : d}
                  fill="none"
                  stroke={st.tool === 'eraser' ? '#FFFFFF' : st.color}
                  strokeWidth={sw}
                  strokeOpacity={st.opacity}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={
                    st.tool === 'highlight' ? { mixBlendMode: 'multiply' } : undefined
                  }
                />
              );
            })}
          </svg>

          {/* Watermark Layer */}
          {edit.watermark.enabled && edit.watermark.text.trim() && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {edit.watermark.repeat ? (
                <div className="grid h-[140%] w-[140%] -translate-x-[20%] -translate-y-[20%] grid-cols-3 place-items-center">
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <span
                      key={idx}
                      className="whitespace-nowrap font-bold"
                      style={{
                        color: edit.watermark.color,
                        opacity: edit.watermark.opacity,
                        fontSize: Math.max(10, (edit.watermark.size / 1000) * pageSize.width),
                        transform: `rotate(${edit.watermark.angle}deg)`,
                      }}
                    >
                      {edit.watermark.text}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <span
                    className="whitespace-nowrap font-bold"
                    style={{
                      color: edit.watermark.color,
                      opacity: edit.watermark.opacity,
                      fontSize: Math.max(12, (edit.watermark.size / 1000) * pageSize.width),
                      transform: `rotate(${edit.watermark.angle}deg)`,
                    }}
                  >
                    {edit.watermark.text}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Image / Copied Overlays */}
          {edit.images.map((ov) => {
            const isSel = selectedImgId === ov.id;
            return (
              <div
                key={ov.id}
                onPointerDown={(e) => {
                  if (isDrawingTool || eyedropperActive || activeTool === 'copy') return;
                  e.stopPropagation();
                  clearSelection();
                  setSelectedImgId(ov.id);
                  e.currentTarget.setPointerCapture(e.pointerId);
                  dragRef.current = {
                    kind: 'img',
                    id: ov.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: ov.x,
                    origY: ov.y,
                  };
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 touch-none cursor-move ${
                  isSel ? 'ring-2 ring-[#FFB300]' : ''
                }`}
                style={{
                  left: `${ov.x * 100}%`,
                  top: `${ov.y * 100}%`,
                  width: `${ov.width * 100}%`,
                  opacity: ov.opacity,
                  mixBlendMode: ov.blendMode === 'source-over' ? 'normal' : ov.blendMode,
                  transform: `translate(-50%, -50%) rotate(${ov.rotation}deg) scaleX(${ov.flipH ? -1 : 1}) scaleY(${ov.flipV ? -1 : 1})`,
                }}
              >
                <img
                  src={ov.dataUrl}
                  alt="Overlay"
                  draggable={false}
                  className="pointer-events-none block w-full select-none"
                />
                {ov.tintColor !== 'none' && (
                  <div
                    className="pointer-events-none absolute inset-0 opacity-25"
                    style={{ backgroundColor: ov.tintColor }}
                  />
                )}
                {isSel && (
                  <span className="absolute -left-1.5 -top-1.5 h-3 w-3 rounded-full bg-[#FFB300] border border-black" />
                )}
              </div>
            );
          })}

          {/* Shapes */}
          {edit.shapes.map((sh) => {
            const isSel = selectedShapeId === sh.id;
            const pxW = sh.size * pageSize.width;
            return (
              <div
                key={sh.id}
                onPointerDown={(e) => {
                  if (isDrawingTool || eyedropperActive || activeTool === 'copy') return;
                  e.stopPropagation();
                  clearSelection();
                  setSelectedShapeId(sh.id);
                  e.currentTarget.setPointerCapture(e.pointerId);
                  dragRef.current = {
                    kind: 'shape',
                    id: sh.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: sh.x,
                    origY: sh.y,
                  };
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 touch-none cursor-move ${
                  isSel ? 'ring-1 ring-[#FFB300] ring-offset-1 ring-offset-transparent' : ''
                }`}
                style={{
                  left: `${sh.x * 100}%`,
                  top: `${sh.y * 100}%`,
                  width: pxW,
                  height: pxW * 0.85,
                  opacity: sh.opacity,
                }}
              >
                <svg viewBox="0 0 100 85" className="h-full w-full overflow-visible">
                  {sh.kind === 'rect' && (
                    <rect x="6" y="10" width="88" height="65" fill="none" stroke={sh.color} strokeWidth="6" />
                  )}
                  {sh.kind === 'circle' && (
                    <circle cx="50" cy="42" r="36" fill="none" stroke={sh.color} strokeWidth="6" />
                  )}
                  {sh.kind === 'line' && (
                    <line x1="6" y1="42" x2="94" y2="42" stroke={sh.color} strokeWidth="6" strokeLinecap="round" />
                  )}
                  {sh.kind === 'arrow' && (
                    <path
                      d="M8 42 H90 M68 22 L90 42 L68 62"
                      fill="none"
                      stroke={sh.color}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {sh.kind === 'check' && (
                    <path
                      d="M16 44 L40 68 L84 18"
                      fill="none"
                      stroke={sh.color}
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {sh.kind === 'star' && (
                    <polygon
                      points="50,6 62,32 91,36 70,56 75,84 50,70 25,84 30,56 9,36 38,32"
                      fill="none"
                      stroke={sh.color}
                      strokeWidth="5"
                      strokeLinejoin="round"
                    />
                  )}
                </svg>
              </div>
            );
          })}

          {/* Signatures */}
          {edit.signatures.map((sig) => {
            const isSel = selectedSigId === sig.id;
            return (
              <div
                key={sig.id}
                onPointerDown={(e) => {
                  if (isDrawingTool || eyedropperActive || activeTool === 'copy') return;
                  e.stopPropagation();
                  clearSelection();
                  setSelectedSigId(sig.id);
                  e.currentTarget.setPointerCapture(e.pointerId);
                  dragRef.current = {
                    kind: 'sig',
                    id: sig.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: sig.x,
                    origY: sig.y,
                  };
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 touch-none cursor-move ${
                  isSel ? 'border border-dashed border-[#FFB300] p-0.5' : ''
                }`}
                style={{
                  left: `${sig.x * 100}%`,
                  top: `${sig.y * 100}%`,
                  width: `${sig.width * 100}%`,
                  opacity: sig.opacity,
                  transform: `translate(-50%, -50%) rotate(${sig.rotation}deg)`,
                }}
              >
                <img
                  src={sig.dataUrl}
                  alt="Placed signature"
                  draggable={false}
                  className="pointer-events-none block w-full select-none"
                />
                {isSel && (
                  <>
                    <button
                      type="button"
                      aria-label="Delete signature"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        pushHistory({
                          ...edit,
                          signatures: edit.signatures.filter((s) => s.id !== sig.id),
                        });
                        setSelectedSigId(null);
                      }}
                      className="absolute -right-2.5 -top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      aria-label="Resize signature"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        pushHistory({
                          ...edit,
                          signatures: edit.signatures.map((s) =>
                            s.id === sig.id
                              ? { ...s, width: s.width >= 0.6 ? 0.28 : s.width + 0.08 }
                              : s
                          ),
                        });
                      }}
                      className="absolute -bottom-2 -right-2 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#FFB300] text-black cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </>
                )}
              </div>
            );
          })}

          {/* Text Overlays with yellow corner handles */}
          {edit.texts.map((tx) => {
            const isSel = selectedTextId === tx.id;
            const fs = Math.max(10, (tx.fontSize / 1000) * pageSize.width);
            return (
              <div
                key={tx.id}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setEditingTextModal({ id: tx.id, value: tx.text });
                }}
                onPointerDown={(e) => {
                  if (isDrawingTool || eyedropperActive || activeTool === 'copy') return;
                  e.stopPropagation();
                  clearSelection();
                  setSelectedTextId(tx.id);
                  setActiveTool('text');
                  e.currentTarget.setPointerCapture(e.pointerId);
                  dragRef.current = {
                    kind: 'text',
                    id: tx.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: tx.x,
                    origY: tx.y,
                  };
                }}
                className={`absolute whitespace-pre-wrap touch-none cursor-move px-2 py-1 ${
                  isSel ? 'border-[1.5px] border-[#FFB300]' : ''
                }`}
                style={{
                  left: `${tx.x * 100}%`,
                  top: `${tx.y * 100}%`,
                  fontSize: fs,
                  fontFamily: tx.fontFamily,
                  color: tx.color,
                  backgroundColor:
                    tx.bgColor === 'transparent' ? undefined : tx.bgColor,
                  textAlign: tx.align,
                  opacity: tx.opacity,
                  letterSpacing: tx.letterSpacing,
                  textShadow: tx.shadow ? '1px 2px 4px rgba(0,0,0,0.45)' : undefined,
                  transform: `translate(-50%, -50%) rotate(${tx.rotation}deg) scaleX(${tx.flipH ? -1 : 1}) scaleY(${tx.flipV ? -1 : 1})`,
                  fontWeight: 700,
                }}
              >
                {tx.text}
                {isSel && (
                  <>
                    <span className="pointer-events-none absolute -left-1.5 -top-1.5 h-3 w-3 rounded-full border border-black bg-[#FFB300]" />
                    <span className="pointer-events-none absolute -right-1.5 -top-1.5 h-3 w-3 rounded-full border border-black bg-[#FFB300]" />
                    <span className="pointer-events-none absolute -left-1.5 -bottom-1.5 h-3 w-3 rounded-full border border-black bg-[#FFB300]" />
                    <span className="pointer-events-none absolute -right-1.5 -bottom-1.5 h-3 w-3 rounded-full border border-black bg-[#FFB300]" />
                  </>
                )}
              </div>
            );
          })}

          {/* Stickers */}
          {edit.stickers.map((st) => {
            const isSel = selectedStickerId === st.id;
            return (
              <div
                key={st.id}
                onPointerDown={(e) => {
                  if (isDrawingTool || eyedropperActive || activeTool === 'copy') return;
                  e.stopPropagation();
                  clearSelection();
                  setSelectedStickerId(st.id);
                  e.currentTarget.setPointerCapture(e.pointerId);
                  dragRef.current = {
                    kind: 'sticker',
                    id: st.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: st.x,
                    origY: st.y,
                  };
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 leading-none touch-none cursor-move ${
                  isSel ? 'ring-1 ring-[#FFB300] rounded-lg' : ''
                }`}
                style={{
                  left: `${st.x * 100}%`,
                  top: `${st.y * 100}%`,
                  fontSize: Math.max(18, (st.size / 1000) * pageSize.width),
                  transform: `translate(-50%, -50%) rotate(${st.rotation}deg)`,
                }}
              >
                {st.emoji}
              </div>
            );
          })}

          {/* Copy Selection Marquee */}
          {activeTool === 'copy' && copyRect && (
            <div
              className="pointer-events-none absolute border-2 border-dashed border-[#2196F3] bg-[#2196F3]/15"
              style={{
                left: `${copyRect.x * 100}%`,
                top: `${copyRect.y * 100}%`,
                width: `${copyRect.w * 100}%`,
                height: `${copyRect.h * 100}%`,
              }}
            />
          )}

          {/* Eyedropper Ring */}
          {eyedropperActive && (
            <div
              className="pointer-events-none absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 shadow-xl"
              style={{
                left: `${eyedropperRing.x * 100}%`,
                top: `${eyedropperRing.y * 100}%`,
                borderColor: eyedropperRing.color,
                boxShadow: '0 0 0 2px #000, 0 0 12px rgba(0,0,0,0.6)',
              }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-white ring-1 ring-black" />
            </div>
          )}
        </div>
      </div>

      {/* Tool Sub-Bar */}
      <div className="shrink-0 border-t border-white/10 bg-[#141414] px-3 py-2.5">
        {/* CROP ROTATE */}
        {activeTool === 'crop_rotate' && (
          <div className="space-y-2.5">
            <div className="flex flex-col items-center">
              <span className="mb-1 text-xs font-semibold text-[#FFB300] tabular-nums">
                {edit.fineAngle.toFixed(1)}°
              </span>
              {/* Degree tick marks */}
              <div className="relative w-full px-1">
                <div className="flex justify-between px-1 pb-1">
                  {Array.from({ length: 19 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`w-[1px] ${
                        idx === 9
                          ? 'h-3 bg-[#FFB300]'
                          : idx % 3 === 0
                          ? 'h-2.5 bg-white/60'
                          : 'h-1.5 bg-white/25'
                      }`}
                    />
                  ))}
                </div>
                <input
                  type="range"
                  min={-45}
                  max={45}
                  step={0.5}
                  value={edit.fineAngle}
                  aria-label="Straighten angle"
                  onChange={(e) => setEdit({ ...edit, fineAngle: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer accent-[#FFB300]"
                />
              </div>
            </div>
            <div className="flex items-center justify-around pt-0.5">
              <button
                type="button"
                onClick={() => pushHistory({ ...edit, flipH: !edit.flipH })}
                className="flex flex-col items-center gap-0.5 text-[10px] text-[#E0E0E0] hover:text-[#FFB300] cursor-pointer"
              >
                <FlipHorizontal2 className="h-4.5 w-4.5" />
                <span>Flip H</span>
              </button>
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 270) % 360)}
                className="flex flex-col items-center gap-0.5 text-[10px] text-[#E0E0E0] hover:text-[#FFB300] cursor-pointer"
              >
                <RotateCcw className="h-4.5 w-4.5" />
                <span>Rotate L</span>
              </button>
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="flex flex-col items-center gap-0.5 text-[10px] text-[#E0E0E0] hover:text-[#FFB300] cursor-pointer"
              >
                <RotateCw className="h-4.5 w-4.5" />
                <span>Rotate R</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEdit({ ...edit, fineAngle: 0, flipH: false, flipV: false });
                  setRotation(0);
                }}
                className="rounded-lg border border-white/15 px-2.5 py-1 text-[10px] text-[#9E9E9E] hover:text-white cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        )}

        {/* COLOR FILTER */}
        {activeTool === 'filter' && (
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 px-1">
              <span className="text-[10px] font-medium text-[#9E9E9E]">Intensity</span>
              <input
                type="range"
                min={0}
                max={100}
                value={edit.filterIntensity}
                aria-label="Filter intensity"
                onChange={(e) =>
                  setEdit({ ...edit, filterIntensity: Number(e.target.value) })
                }
                className="h-1.5 flex-1 cursor-pointer accent-[#FFB300]"
              />
              <span className="w-8 text-right text-[10px] font-semibold text-[#FFB300] tabular-nums">
                {edit.filterIntensity}%
              </span>
            </div>
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
              {EDITOR_FILTERS.map((f) => {
                const active = edit.filterId === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => pushHistory({ ...edit, filterId: f.id })}
                    className="flex shrink-0 flex-col items-center gap-1 cursor-pointer"
                  >
                    <div
                      className={`h-14 w-11 overflow-hidden rounded-lg border-2 ${
                        active ? 'border-[#FFB300]' : 'border-white/15'
                      }`}
                    >
                      <img
                        src={imageSrc}
                        alt={f.label}
                        className="h-full w-full object-cover"
                        style={{ filter: getEditorFilterCss(f.id, 100) }}
                      />
                    </div>
                    <span
                      className={`max-w-[54px] truncate text-[9.5px] font-medium ${
                        active ? 'text-[#FFB300]' : 'text-[#BDBDBD]'
                      }`}
                    >
                      {f.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ERASER TOOL */}
        {activeTool === 'eraser' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-[#9E9E9E]">Size</span>
              <input
                type="range"
                min={6}
                max={90}
                value={brushSize}
                aria-label="Brush size"
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="h-1.5 flex-1 cursor-pointer accent-[#FFB300]"
              />
              <span className="w-7 text-right text-[10px] text-[#FFB300] tabular-nums">
                {brushSize}
              </span>
            </div>
            <div className="flex items-center justify-around">
              <button
                type="button"
                onClick={() => setBrushMode('brush')}
                className={`flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] cursor-pointer ${
                  brushMode === 'brush' ? 'text-[#FFB300] bg-white/5' : 'text-[#BDBDBD]'
                }`}
              >
                <Brush className="h-4.5 w-4.5" />
                <span>Color Brush</span>
              </button>
              <button
                type="button"
                onClick={() => setBrushMode('eraser')}
                className={`flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] cursor-pointer ${
                  brushMode === 'eraser' ? 'text-[#FFB300] bg-white/5' : 'text-[#BDBDBD]'
                }`}
              >
                <Eraser className="h-4.5 w-4.5" />
                <span>Erase</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEyedropperTarget('brush');
                  setEyedropperActive(true);
                }}
                className="flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] text-[#BDBDBD] hover:text-white cursor-pointer"
              >
                <Pipette className="h-4.5 w-4.5" />
                <span>Picker</span>
              </button>
              <button
                type="button"
                onClick={() => setColorPickerTarget('brush')}
                className="flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] text-[#BDBDBD] hover:text-white cursor-pointer"
              >
                <span
                  className="h-4.5 w-4.5 rounded-full border border-white/40"
                  style={{ backgroundColor: brushColor }}
                />
                <span>Color</span>
              </button>
            </div>
          </div>
        )}

        {/* HIGHLIGHT */}
        {activeTool === 'highlight' && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-[#9E9E9E]">Width</span>
              <input
                type="range"
                min={16}
                max={90}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="h-1.5 flex-1 accent-[#FFB300]"
              />
              <span className="text-[10px] text-[#9E9E9E]">Alpha</span>
              <input
                type="range"
                min={15}
                max={75}
                value={Math.round(highlightOpacity * 100)}
                onChange={(e) => setHighlightOpacity(Number(e.target.value) / 100)}
                className="h-1.5 w-20 accent-[#FFB300]"
              />
            </div>
            <div className="flex items-center justify-center gap-2.5">
              {['#FFEB3B', '#8BC34A', '#00BCD4', '#FF9800', '#E91E63'].map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Highlight ${c}`}
                  onClick={() => setHighlightColor(c)}
                  className={`h-7 w-7 rounded-full border-2 cursor-pointer ${
                    highlightColor === c ? 'border-white scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <button
                type="button"
                onClick={() => setColorPickerTarget('highlight')}
                className="rounded-lg border border-white/15 px-2.5 py-1 text-[10px] text-[#2196F3] cursor-pointer"
              >
                More
              </button>
            </div>
          </div>
        )}

        {/* DOODLE */}
        {activeTool === 'doodle' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-[#9E9E9E]">Brush Size</span>
              <input
                type="range"
                min={4}
                max={64}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="h-1.5 flex-1 accent-[#FFB300]"
              />
              <span className="w-7 text-right text-[10px] text-[#FFB300] tabular-nums">
                {brushSize}
              </span>
            </div>
            <div className="flex items-center justify-around">
              <button
                type="button"
                onClick={() => setDoodleErase(false)}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] cursor-pointer ${
                  !doodleErase ? 'text-[#FFB300]' : 'text-[#BDBDBD]'
                }`}
              >
                <Brush className="h-4.5 w-4.5" />
                <span>Brush</span>
              </button>
              <button
                type="button"
                onClick={() => setDoodleErase(true)}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] cursor-pointer ${
                  doodleErase ? 'text-[#FFB300]' : 'text-[#BDBDBD]'
                }`}
              >
                <Eraser className="h-4.5 w-4.5" />
                <span>Erase</span>
              </button>
              <button
                type="button"
                onClick={() => setColorPickerTarget('brush')}
                className="flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] text-[#BDBDBD] cursor-pointer"
              >
                <span
                  className="h-4.5 w-4.5 rounded-full border border-white/40"
                  style={{ backgroundColor: brushColor }}
                />
                <span>Color</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEyedropperTarget('brush');
                  setEyedropperActive(true);
                }}
                className="flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] text-[#BDBDBD] cursor-pointer"
              >
                <Pipette className="h-4.5 w-4.5" />
                <span>Color Picker</span>
              </button>
            </div>
          </div>
        )}

        {/* WATERMARK */}
        {activeTool === 'watermark' && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={edit.watermark.text}
                placeholder="Watermark text..."
                onChange={(e) =>
                  setEdit({
                    ...edit,
                    watermark: { ...edit.watermark, text: e.target.value, enabled: true },
                  })
                }
                className="flex-1 rounded-lg border border-white/15 bg-[#1E1E1E] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#FFB300]"
              />
              <ToggleSwitch
                checked={edit.watermark.enabled}
                onChange={(val) =>
                  pushHistory({ ...edit, watermark: { ...edit.watermark, enabled: val } })
                }
                ariaLabel="Enable watermark"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-[#9E9E9E]">Opacity</span>
              <input
                type="range"
                min={5}
                max={80}
                value={Math.round(edit.watermark.opacity * 100)}
                onChange={(e) =>
                  setEdit({
                    ...edit,
                    watermark: {
                      ...edit.watermark,
                      opacity: Number(e.target.value) / 100,
                    },
                  })
                }
                className="h-1.5 flex-1 accent-[#FFB300]"
              />
              <button
                type="button"
                onClick={() =>
                  setEdit({
                    ...edit,
                    watermark: { ...edit.watermark, repeat: !edit.watermark.repeat },
                  })
                }
                className={`rounded-md px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                  edit.watermark.repeat
                    ? 'bg-[#2196F3] text-white'
                    : 'bg-[#242424] text-[#BDBDBD]'
                }`}
              >
                Tile
              </button>
              <button
                type="button"
                onClick={() => setColorPickerTarget('watermark')}
                className="h-6 w-6 rounded-full border border-white/30 cursor-pointer"
                style={{ backgroundColor: edit.watermark.color }}
                aria-label="Watermark color"
              />
            </div>
          </div>
        )}

        {/* TEXT SUB-BAR */}
        {activeTool === 'text' && (
          <div className="space-y-2">
            {textSubMode === 'font' && selectedText && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {FONT_OPTIONS.map((fo) => (
                  <button
                    key={fo.label}
                    type="button"
                    onClick={() =>
                      pushHistory({
                        ...edit,
                        texts: edit.texts.map((t) =>
                          t.id === selectedText.id ? { ...t, fontFamily: fo.value } : t
                        ),
                      })
                    }
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      selectedText.fontFamily === fo.value
                        ? 'bg-[#FFB300] text-black'
                        : 'bg-[#222] text-white'
                    }`}
                    style={{ fontFamily: fo.value }}
                  >
                    {fo.label}
                  </button>
                ))}
              </div>
            )}
            {textSubMode === 'opacity' && selectedText && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[#9E9E9E]">Opacity</span>
                <input
                  type="range"
                  min={15}
                  max={100}
                  value={Math.round(selectedText.opacity * 100)}
                  onChange={(e) =>
                    setEdit({
                      ...edit,
                      texts: edit.texts.map((t) =>
                        t.id === selectedText.id
                          ? { ...t, opacity: Number(e.target.value) / 100 }
                          : t
                      ),
                    })
                  }
                  className="h-1.5 flex-1 accent-[#FFB300]"
                />
                <span className="text-[10px] text-[#FFB300] tabular-nums">
                  {Math.round(selectedText.opacity * 100)}%
                </span>
              </div>
            )}
            {textSubMode === 'spacing' && selectedText && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[#9E9E9E]">Spacing</span>
                <input
                  type="range"
                  min={0}
                  max={14}
                  step={0.5}
                  value={selectedText.letterSpacing}
                  onChange={(e) =>
                    setEdit({
                      ...edit,
                      texts: edit.texts.map((t) =>
                        t.id === selectedText.id
                          ? { ...t, letterSpacing: Number(e.target.value) }
                          : t
                      ),
                    })
                  }
                  className="h-1.5 flex-1 accent-[#FFB300]"
                />
                <span className="text-[10px] text-[#FFB300] tabular-nums">
                  {selectedText.letterSpacing}px
                </span>
              </div>
            )}
            {(textSubMode === 'color' || textSubMode === 'bg') && selectedText && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {textSubMode === 'bg' && (
                  <button
                    type="button"
                    onClick={() =>
                      pushHistory({
                        ...edit,
                        texts: edit.texts.map((t) =>
                          t.id === selectedText.id ? { ...t, bgColor: 'transparent' } : t
                        ),
                      })
                    }
                    className="rounded-md border border-white/25 px-2 py-1 text-[10px] text-[#BDBDBD] cursor-pointer"
                  >
                    None
                  </button>
                )}
                {QUICK_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() =>
                      pushHistory({
                        ...edit,
                        texts: edit.texts.map((t) =>
                          t.id === selectedText.id
                            ? textSubMode === 'color'
                              ? { ...t, color: c }
                              : { ...t, bgColor: c }
                            : t
                        ),
                      })
                    }
                    className="h-6 w-6 shrink-0 rounded-full border border-white/30 cursor-pointer"
                    style={{ backgroundColor: c }}
                  />
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setColorPickerTarget(textSubMode === 'color' ? 'text' : 'textBg')
                  }
                  className="rounded-md bg-[#2196F3] px-2.5 py-1 text-[10px] font-semibold text-white cursor-pointer"
                >
                  Hex
                </button>
              </div>
            )}

            <div className="no-scrollbar flex items-center gap-3 overflow-x-auto pt-0.5 text-[10px] text-[#E0E0E0]">
              <button
                type="button"
                onClick={() => {
                  if (selectedText) {
                    setEditingTextModal({ id: selectedText.id, value: selectedText.text });
                  } else addNewText();
                }}
                className="flex shrink-0 flex-col items-center gap-0.5 hover:text-[#FFB300] cursor-pointer"
              >
                <PenLine className="h-4 w-4" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setTextSubMode(textSubMode === 'font' ? 'main' : 'font')}
                className="flex shrink-0 flex-col items-center gap-0.5 hover:text-[#FFB300] cursor-pointer"
              >
                <Type className="h-4 w-4" />
                <span>Font</span>
              </button>
              <button
                type="button"
                onClick={() => setTextSubMode(textSubMode === 'color' ? 'main' : 'color')}
                className="flex shrink-0 flex-col items-center gap-0.5 hover:text-[#FFB300] cursor-pointer"
              >
                <span className="h-4 w-4 rounded-full border border-white/40" style={{ backgroundColor: selectedText?.color || '#000' }} />
                <span>Color</span>
              </button>
              <button
                type="button"
                onClick={() => setTextSubMode(textSubMode === 'bg' ? 'main' : 'bg')}
                className="flex shrink-0 flex-col items-center gap-0.5 hover:text-[#FFB300] cursor-pointer"
              >
                <span className="h-4 w-4 rounded-sm border border-dashed border-white/60" style={{ backgroundColor: selectedText?.bgColor === 'transparent' ? 'transparent' : selectedText?.bgColor }} />
                <span>BG Color</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!selectedText) return;
                  const order: TextOverlay['align'][] = ['left', 'center', 'right'];
                  const next = order[(order.indexOf(selectedText.align) + 1) % order.length];
                  pushHistory({
                    ...edit,
                    texts: edit.texts.map((t) =>
                      t.id === selectedText.id ? { ...t, align: next } : t
                    ),
                  });
                }}
                className="flex shrink-0 flex-col items-center gap-0.5 hover:text-[#FFB300] cursor-pointer"
              >
                {selectedText?.align === 'left' ? (
                  <AlignLeft className="h-4 w-4" />
                ) : selectedText?.align === 'right' ? (
                  <AlignRight className="h-4 w-4" />
                ) : (
                  <AlignCenter className="h-4 w-4" />
                )}
                <span>Align</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!selectedText) return;
                  pushHistory({
                    ...edit,
                    texts: edit.texts.map((t) =>
                      t.id === selectedText.id ? { ...t, flipH: !t.flipH } : t
                    ),
                  });
                }}
                className="flex shrink-0 flex-col items-center gap-0.5 hover:text-[#FFB300] cursor-pointer"
              >
                <FlipHorizontal2 className="h-4 w-4" />
                <span>Flip H</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!selectedText) return;
                  pushHistory({
                    ...edit,
                    texts: edit.texts.map((t) =>
                      t.id === selectedText.id ? { ...t, flipV: !t.flipV } : t
                    ),
                  });
                }}
                className="flex shrink-0 flex-col items-center gap-0.5 hover:text-[#FFB300] cursor-pointer"
              >
                <FlipVertical2 className="h-4 w-4" />
                <span>Flip V</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!selectedText) return;
                  const texOrder: TextOverlay['texture'][] = ['none', 'paper', 'grain', 'stripe'];
                  const next = texOrder[(texOrder.indexOf(selectedText.texture) + 1) % texOrder.length];
                  pushHistory({
                    ...edit,
                    texts: edit.texts.map((t) =>
                      t.id === selectedText.id ? { ...t, texture: next } : t
                    ),
                  });
                  onToast(`Texture: ${next}`);
                }}
                className="flex shrink-0 flex-col items-center gap-0.5 hover:text-[#FFB300] cursor-pointer"
              >
                <Layers className="h-4 w-4" />
                <span>Texture</span>
              </button>
              <button
                type="button"
                onClick={() => setTextSubMode(textSubMode === 'opacity' ? 'main' : 'opacity')}
                className="flex shrink-0 flex-col items-center gap-0.5 hover:text-[#FFB300] cursor-pointer"
              >
                <Droplets className="h-4 w-4" />
                <span>Opacity</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!selectedText) return;
                  pushHistory({
                    ...edit,
                    texts: edit.texts.map((t) =>
                      t.id === selectedText.id ? { ...t, shadow: !t.shadow } : t
                    ),
                  });
                }}
                className="flex shrink-0 flex-col items-center gap-0.5 hover:text-[#FFB300] cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>Shadow</span>
              </button>
              <button
                type="button"
                onClick={() => setTextSubMode(textSubMode === 'spacing' ? 'main' : 'spacing')}
                className="flex shrink-0 flex-col items-center gap-0.5 hover:text-[#FFB300] cursor-pointer"
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>Spacing</span>
              </button>
              <button
                type="button"
                onClick={addNewText}
                className="flex shrink-0 flex-col items-center gap-0.5 text-[#FFB300] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add New</span>
              </button>
              <button
                type="button"
                disabled={!selectedText}
                onClick={() => {
                  if (!selectedText) return;
                  pushHistory({
                    ...edit,
                    texts: edit.texts.filter((t) => t.id !== selectedText.id),
                  });
                  setSelectedTextId(null);
                }}
                className="flex shrink-0 flex-col items-center gap-0.5 text-red-400 disabled:opacity-35 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        )}

        {/* COPY REGION */}
        {activeTool === 'copy' && (
          <div className="space-y-2">
            {copyRect ? (
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#BDBDBD]">Region selected</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCopyRect(null)}
                    className="rounded-lg bg-[#242424] px-3 py-1.5 text-[11px] text-[#E0E0E0] cursor-pointer"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => void handlePasteCopiedRegion()}
                    className="rounded-lg bg-[#FFB300] px-3.5 py-1.5 text-[11px] font-bold text-black cursor-pointer"
                  >
                    Paste Copy
                  </button>
                </div>
              </div>
            ) : selectedImg ? (
              <div className="flex items-center justify-around text-[10px] text-[#E0E0E0]">
                <button
                  type="button"
                  onClick={() => setColorPickerTarget('copyTint')}
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <span className="h-4 w-4 rounded-full border border-white/40" style={{ backgroundColor: selectedImg.tintColor === 'none' ? '#FFF' : selectedImg.tintColor }} />
                  <span>Color</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = selectedImg.opacity <= 0.4 ? 1 : Number((selectedImg.opacity - 0.2).toFixed(1));
                    pushHistory({
                      ...edit,
                      images: edit.images.map((im) =>
                        im.id === selectedImg.id ? { ...im, opacity: next } : im
                      ),
                    });
                    onToast(`Opacity: ${Math.round(next * 100)}%`);
                  }}
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <Droplets className="h-4 w-4" />
                  <span>Opacity</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const order: ImageOverlay['blendMode'][] = ['source-over', 'multiply', 'screen', 'overlay'];
                    const next = order[(order.indexOf(selectedImg.blendMode) + 1) % order.length];
                    pushHistory({
                      ...edit,
                      images: edit.images.map((im) =>
                        im.id === selectedImg.id ? { ...im, blendMode: next } : im
                      ),
                    });
                    onToast(`Blend: ${next}`);
                  }}
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <Layers className="h-4 w-4" />
                  <span>Blend</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    pushHistory({
                      ...edit,
                      images: edit.images.map((im) =>
                        im.id === selectedImg.id ? { ...im, flipH: !im.flipH } : im
                      ),
                    })
                  }
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <FlipHorizontal2 className="h-4 w-4" />
                  <span>Flip H</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    pushHistory({
                      ...edit,
                      images: edit.images.map((im) =>
                        im.id === selectedImg.id ? { ...im, flipV: !im.flipV } : im
                      ),
                    })
                  }
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <FlipVertical2 className="h-4 w-4" />
                  <span>Flip V</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    pushHistory({
                      ...edit,
                      images: edit.images.filter((im) => im.id !== selectedImg.id),
                    });
                    setSelectedImgId(null);
                  }}
                  className="flex flex-col items-center gap-0.5 text-red-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete</span>
                </button>
              </div>
            ) : (
              <p className="py-1 text-center text-[11px] text-[#9E9E9E]">
                Drag a box on the page to copy &amp; paste any region
              </p>
            )}
          </div>
        )}

        {/* ADJUST (from More) */}
        {activeTool === 'adjust' && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-16 text-[10px] capitalize text-[#9E9E9E]">
                {adjustKey}
              </span>
              <input
                type="range"
                min={-50}
                max={50}
                value={edit.adjustments[adjustKey]}
                onChange={(e) =>
                  setEdit({
                    ...edit,
                    adjustments: {
                      ...edit.adjustments,
                      [adjustKey]: Number(e.target.value),
                    },
                  })
                }
                className="h-1.5 flex-1 accent-[#FFB300]"
              />
              <span className="w-8 text-right text-[10px] font-semibold text-[#FFB300] tabular-nums">
                {edit.adjustments[adjustKey]}
              </span>
            </div>
            <div className="flex items-center justify-around">
              {(['brightness', 'contrast', 'saturation', 'exposure'] as const).map(
                (k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setAdjustKey(k)}
                    className={`rounded-lg px-2.5 py-1 text-[10.5px] font-medium capitalize cursor-pointer ${
                      adjustKey === k
                        ? 'bg-[#FFB300] text-black'
                        : 'text-[#BDBDBD] hover:bg-white/5'
                    }`}
                  >
                    {k}
                  </button>
                )
              )}
            </div>
          </div>
        )}

        {/* SHAPES (from More) */}
        {activeTool === 'shapes' && (
          <div className="flex items-center justify-around">
            {SHAPE_KINDS.map((sk) => (
              <button
                key={sk.id}
                type="button"
                onClick={() => addShapeOverlay(sk.id)}
                className="rounded-lg bg-[#222] px-2.5 py-1.5 text-[10.5px] font-medium text-white hover:bg-[#FFB300] hover:text-black cursor-pointer"
              >
                {sk.label}
              </button>
            ))}
          </div>
        )}

        {/* OVERLAY (from More) */}
        {activeTool === 'overlay' && (
          <div className="flex items-center justify-around">
            {(['none', 'vignette', 'border', 'grid'] as const).map((ov) => (
              <button
                key={ov}
                type="button"
                onClick={() => pushHistory({ ...edit, overlayEffect: ov })}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-medium capitalize cursor-pointer ${
                  edit.overlayEffect === ov
                    ? 'bg-[#FFB300] text-black'
                    : 'bg-[#222] text-white'
                }`}
              >
                {ov}
              </button>
            ))}
          </div>
        )}

        {/* COLOR EFFECT (from More) */}
        {activeTool === 'color_effect' && (
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
            {(['none', 'sepia', 'cool', 'warm', 'invert', 'vivid'] as const).map((ef) => (
              <button
                key={ef}
                type="button"
                onClick={() => pushHistory({ ...edit, colorEffect: ef })}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-[11px] font-medium capitalize cursor-pointer ${
                  edit.colorEffect === ef
                    ? 'bg-[#FFB300] text-black'
                    : 'bg-[#222] text-white'
                }`}
              >
                {ef}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Scrollable Main Toolbar */}
      <nav
        aria-label="Document editor tools"
        className="no-scrollbar flex h-[66px] shrink-0 items-center gap-1 overflow-x-auto border-t border-white/10 bg-[#0D0D0D] px-2"
      >
        {(
          [
            { id: 'crop_rotate', label: 'Crop Rotate', icon: Crop },
            { id: 'filter', label: 'Color Filter', icon: Sparkles },
            { id: 'eraser', label: 'Eraser Tool', icon: Eraser },
            { id: 'signature', label: 'Signature', icon: PenLine },
            { id: 'watermark', label: 'Watermark', icon: Stamp },
            { id: 'highlight', label: 'Highlight', icon: Highlighter },
            { id: 'text', label: 'Text', icon: Type },
            { id: 'doodle', label: 'Doodle', icon: Brush },
            { id: 'copy', label: 'Copy', icon: Copy },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = activeTool === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'signature') {
                  setSigSheetOpen(true);
                  return;
                }
                if (item.id === 'text' && edit.texts.length === 0) {
                  addNewText();
                  return;
                }
                setActiveTool(item.id);
              }}
              className={`flex h-full min-w-[66px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 cursor-pointer ${
                active ? 'text-[#FFB300]' : 'text-[#BDBDBD] hover:text-white'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="whitespace-nowrap text-[10px] font-medium">
                {item.label}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex h-full min-w-[60px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 text-[#BDBDBD] hover:text-white cursor-pointer"
        >
          <MoreHorizontal className="h-5 w-5" />
          <span className="text-[10px] font-medium">More</span>
        </button>
      </nav>

      {/* MORE Popup Grid */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 animate-fade"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full max-w-[430px] rounded-t-2xl border-t border-white/15 bg-[#1B1B1B] p-4 pb-6 animate-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-white">More Tools</span>
              <button
                type="button"
                aria-label="Close more tools"
                onClick={() => setMoreOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#9E9E9E] hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {[
                {
                  label: 'Adjust',
                  icon: SlidersHorizontal,
                  color: 'text-[#FFB300]',
                  action: () => setActiveTool('adjust'),
                },
                {
                  label: 'Picture',
                  icon: ImagePlus,
                  color: 'text-[#2196F3]',
                  action: () => picInputRef.current?.click(),
                },
                {
                  label: 'Shapes',
                  icon: Shapes,
                  color: 'text-emerald-400',
                  action: () => setActiveTool('shapes'),
                },
                {
                  label: 'Overlay',
                  icon: Layers,
                  color: 'text-purple-400',
                  action: () => setActiveTool('overlay'),
                },
                {
                  label: 'Color Effect',
                  icon: Droplets,
                  color: 'text-cyan-400',
                  action: () => setActiveTool('color_effect'),
                },
                {
                  label: 'Multi/Side Doc',
                  icon: Upload,
                  color: 'text-orange-400',
                  action: () => onAddSideDocPage(),
                },
                {
                  label: 'Stickers',
                  icon: Smile,
                  color: 'text-pink-400',
                  action: () => setStickerOpen(true),
                },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      t.action();
                    }}
                    className="flex flex-col items-center gap-1.5 rounded-xl bg-[#262626] p-3 hover:bg-[#303030] cursor-pointer"
                  >
                    <Icon className={`h-5 w-5 ${t.color}`} />
                    <span className="text-center text-[10.5px] font-medium text-[#E0E0E0]">
                      {t.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* STICKER PICKER */}
      {stickerOpen && (
        <div
          className="fixed inset-0 z-[65] flex items-end justify-center bg-black/60 animate-fade"
          onClick={() => setStickerOpen(false)}
        >
          <div
            className="w-full max-w-[430px] rounded-t-2xl border-t border-white/15 bg-[#1B1B1B] p-4 pb-6 animate-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold">Stickers</span>
              <button
                type="button"
                onClick={() => setStickerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#9E9E9E] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              {STICKERS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => addStickerOverlay(emoji)}
                  className="flex h-12 items-center justify-center rounded-xl bg-[#262626] text-2xl hover:bg-[#333] cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SIGNATURE BOTTOM SHEET */}
      {sigSheetOpen && (
        <div
          className="fixed inset-0 z-[65] flex items-end justify-center bg-black/70 animate-fade"
          role="dialog"
          aria-modal="true"
          aria-label="Signature"
          onClick={() => setSigSheetOpen(false)}
        >
          <div
            className="w-full max-w-[430px] overflow-hidden rounded-t-2xl border-t border-white/15 bg-[#181818] animate-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Tabs */}
            <div className="grid grid-cols-4 border-b border-white/10 bg-[#121212]">
              {(
                [
                  { id: 'capture', label: 'Capture' },
                  { id: 'create', label: 'Create' },
                  { id: 'text', label: 'Text' },
                  { id: 'existing', label: 'Existing' },
                ] as const
              ).map((tb) => (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => setSigTab(tb.id)}
                  className={`py-3 text-xs font-semibold cursor-pointer ${
                    sigTab === tb.id
                      ? 'border-b-2 border-[#FFB300] text-[#FFB300]'
                      : 'text-[#9E9E9E]'
                  }`}
                >
                  {tb.label}
                </button>
              ))}
            </div>

            <div className="p-4 space-y-3">
              {sigTab === 'capture' && (
                <div className="flex flex-col items-center gap-3 py-6">
                  <p className="text-center text-xs text-[#BDBDBD]">
                    Capture or upload a photo of your handwritten signature on white paper.
                  </p>
                  <button
                    type="button"
                    onClick={() => sigCaptureInputRef.current?.click()}
                    className="rounded-xl bg-[#2196F3] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
                  >
                    Capture Signature
                  </button>
                </div>
              )}

              {sigTab === 'create' && (
                <>
                  <div className="relative overflow-hidden rounded-xl border border-white/20 bg-white">
                    <canvas
                      ref={sigCanvasRef}
                      width={360}
                      height={170}
                      className="h-[170px] w-full touch-none cursor-crosshair"
                      onPointerDown={(e) => {
                        const c = sigCanvasRef.current;
                        const ctx = c?.getContext('2d');
                        if (!c || !ctx) return;
                        sigDrawingRef.current = true;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        const pt = getSigCanvasPoint(e);
                        ctx.beginPath();
                        ctx.strokeStyle = sigColor;
                        ctx.lineWidth = sigStrokeWidth;
                        ctx.lineCap = 'round';
                        ctx.lineJoin = 'round';
                        ctx.moveTo(pt.x, pt.y);
                      }}
                      onPointerMove={(e) => {
                        if (!sigDrawingRef.current) return;
                        const c = sigCanvasRef.current;
                        const ctx = c?.getContext('2d');
                        if (!c || !ctx) return;
                        const pt = getSigCanvasPoint(e);
                        ctx.lineTo(pt.x, pt.y);
                        ctx.stroke();
                      }}
                      onPointerUp={() => {
                        sigDrawingRef.current = false;
                      }}
                    />
                    <button
                      type="button"
                      onClick={clearSigCanvas}
                      className="absolute right-2.5 top-2.5 rounded-lg bg-[#2196F3] px-3 py-1 text-[11px] font-bold text-white shadow cursor-pointer"
                    >
                      CLEAR
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-[#9E9E9E]">Stroke</span>
                    <input
                      type="range"
                      min={2}
                      max={12}
                      value={sigStrokeWidth}
                      onChange={(e) => setSigStrokeWidth(Number(e.target.value))}
                      className="h-1.5 flex-1 accent-[#FFB300]"
                    />
                    <div className="flex gap-1.5">
                      {['#111827', '#1565C0', '#B71C1C'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setSigColor(c)}
                          className={`h-5 w-5 rounded-full border-2 cursor-pointer ${
                            sigColor === c ? 'border-[#FFB300]' : 'border-white/30'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={confirmDrawnSignature}
                    className="w-full rounded-xl bg-[#FFB300] py-2.5 text-sm font-bold text-black cursor-pointer"
                  >
                    Place Signature
                  </button>
                </>
              )}

              {sigTab === 'text' && (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={sigTextDraft}
                    onChange={(e) => setSigTextDraft(e.target.value)}
                    placeholder="Type your signature"
                    className="w-full rounded-xl border border-white/15 bg-[#121212] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FFB300]"
                  />
                  <div className="flex h-24 items-center justify-center rounded-xl bg-white">
                    <span
                      className="text-3xl font-bold italic"
                      style={{ color: sigColor, fontFamily: 'Georgia, serif' }}
                    >
                      {sigTextDraft || 'Signature'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={confirmTextSignature}
                    className="w-full rounded-xl bg-[#FFB300] py-2.5 text-sm font-bold text-black cursor-pointer"
                  >
                    Insert Text Signature
                  </button>
                </div>
              )}

              {sigTab === 'existing' && (
                <div className="max-h-52 space-y-2 overflow-y-auto">
                  {savedSignatures.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#9E9E9E]">
                      No saved signatures yet. Create one in the Create tab.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      {savedSignatures.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => addSignatureOverlay(s.dataUrl)}
                          className="flex h-20 items-center justify-center rounded-xl bg-white p-2 hover:ring-2 hover:ring-[#FFB300] cursor-pointer"
                        >
                          <img
                            src={s.dataUrl}
                            alt={s.name}
                            className="max-h-full max-w-full object-contain"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TEXT EDIT DIALOG */}
      {editingTextModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4"
          onClick={() => setEditingTextModal(null)}
        >
          <div
            className="w-full max-w-[340px] rounded-2xl border border-white/10 bg-[#1B1B1B] p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold text-white">Edit Text</h3>
            <textarea
              rows={3}
              autoFocus
              value={editingTextModal.value}
              onChange={(e) =>
                setEditingTextModal({ ...editingTextModal, value: e.target.value })
              }
              className="w-full rounded-xl border border-white/20 bg-[#121212] px-3 py-2 text-sm text-white outline-none focus:border-[#FFB300]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTextModal(null)}
                className="rounded-lg px-3.5 py-2 text-xs text-[#9E9E9E] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  pushHistory({
                    ...edit,
                    texts: edit.texts.map((t) =>
                      t.id === editingTextModal.id
                        ? { ...t, text: editingTextModal.value || 'Text' }
                        : t
                    ),
                  });
                  setEditingTextModal(null);
                }}
                className="rounded-lg bg-[#FFB300] px-4 py-2 text-xs font-bold text-black cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COLOR PICKER MODAL */}
      <ColorPickerModal
        open={Boolean(colorPickerTarget)}
        initialColor={
          colorPickerTarget === 'watermark'
            ? edit.watermark.color
            : colorPickerTarget === 'highlight'
            ? highlightColor
            : colorPickerTarget === 'text'
            ? selectedText?.color || '#000000'
            : colorPickerTarget === 'textBg'
            ? selectedText?.bgColor && selectedText.bgColor !== 'transparent'
              ? selectedText.bgColor
              : '#FFFFFF'
            : brushColor
        }
        onClose={() => setColorPickerTarget(null)}
        onSelect={(hex) => {
          if (colorPickerTarget) applyPickedColor(colorPickerTarget, hex);
        }}
        onStartEyedropper={() => {
          if (colorPickerTarget) {
            setEyedropperTarget(colorPickerTarget);
            setEyedropperActive(true);
          }
        }}
      />
    </div>
  );
};
