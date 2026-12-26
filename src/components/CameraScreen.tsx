import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Camera,
  Check,
  Crop,
  Gauge,
  Grid3x3,
  Image as ImageIcon,
  Palette,
  RotateCw,
  Settings,
  SlidersHorizontal,
  Volume2,
  Zap,
  ZapOff,
  Radio,
  Upload,
} from 'lucide-react';
import {
  CAMERA_MODES,
  CameraMode,
  CameraQuickOptions,
  ColorFilter,
  ID_PHOTO_SIZES,
  IdPhotoSize,
  OCR_LANGUAGES,
  ScanQuality,
} from '../types/scanner';
import {
  getFilterCss,
  getFilterLabel,
  playShutterTone,
  SEED_IMAGES,
} from '../utils/scannerLogic';
import { BlueDialog } from './BlueDialog';

interface CameraScreenProps {
  initialMode?: CameraMode;
  defaultFilter: ColorFilter;
  defaultQuality: ScanQuality;
  captureSoundEnabled: boolean;
  ocrLanguage: string;
  lastThumbnail: string | null;
  onBack: () => void;
  onCaptureComplete: (payload: {
    dataUrl: string;
    mode: CameraMode;
    filter: ColorFilter;
    rotation: number;
    meta?: string;
  }) => void;
  onOpenSignaturePad: () => void;
  onToast: (message: string) => void;
}

export const CameraScreen: React.FC<CameraScreenProps> = ({
  initialMode = 'Document',
  defaultFilter,
  defaultQuality,
  captureSoundEnabled,
  ocrLanguage,
  lastThumbnail,
  onBack,
  onCaptureComplete,
  onOpenSignaturePad,
  onToast,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraStatus, setCameraStatus] = useState<'loading' | 'live' | 'fallback'>('loading');
  const [mode, setMode] = useState<CameraMode>(initialMode);
  const [showQuickGrid, setShowQuickGrid] = useState(false);
  const [showToolsSheet, setShowToolsSheet] = useState(false);
  const [flashAnim, setFlashAnim] = useState(false);
  const [idCardDialogOpen, setIdCardDialogOpen] = useState(false);
  const [idCardSide, setIdCardSide] = useState<'single' | 'double'>('single');
  const [photoDialogOpen, setPhotoDialogOpen] = useState(false);
  const [selectedPhotoSize, setSelectedPhotoSize] = useState<IdPhotoSize>(ID_PHOTO_SIZES[0]);
  const [ocrDialogOpen, setOcrDialogOpen] = useState(false);
  const [selectedOcrLang, setSelectedOcrLang] = useState(ocrLanguage);
  const [ocrActiveReady, setOcrActiveReady] = useState(false);
  const [qrResult, setQrResult] = useState<string | null>(null);

  const [quick, setQuick] = useState<CameraQuickOptions>({
    captureSound: captureSoundEnabled,
    focusSound: true,
    autoCrop: true,
    colorFilter: defaultFilter,
    imageRotation: 0,
    spiritLevel: false,
    scanQuality: defaultQuality,
    gridOverlay: false,
    flashMode: 'off',
    autoCapture: false,
  });

  // Start camera stream with clean fallback if unavailable/denied
  useEffect(() => {
    let active = true;
    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (active) setCameraStatus('fallback');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraStatus('live');
      } catch {
        if (active) setCameraStatus('fallback');
      }
    }
    void startCamera();
    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Open mode-specific dialogs if mounted directly in that mode
  useEffect(() => {
    if (initialMode === 'ID Card') setIdCardDialogOpen(true);
    if (initialMode === 'Photo') setPhotoDialogOpen(true);
    if (initialMode === 'OCR Text') setOcrDialogOpen(true);
  }, [initialMode]);

  const handleModeSelect = (next: CameraMode) => {
    setMode(next);
    setQrResult(null);
    if (next === 'ID Card') {
      setIdCardDialogOpen(true);
    } else if (next === 'Photo') {
      setPhotoDialogOpen(true);
    } else if (next === 'OCR Text') {
      setOcrDialogOpen(true);
    } else if (next === 'Signature') {
      onOpenSignaturePad();
    }
  };

  const captureFrame = useCallback(() => {
    playShutterTone(quick.captureSound);
    setFlashAnim(true);
    setTimeout(() => setFlashAnim(false), 240);

    if (mode === 'QR Scanner') {
      setQrResult('https://docscanner.app/sample-verified-qr');
      onToast('QR code detected');
      return;
    }

    // If live video stream is running, grab real frame
    if (cameraStatus === 'live' && videoRef.current && videoRef.current.videoWidth > 0) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', quick.scanQuality === 'ultra' ? 0.95 : 0.85);
        onCaptureComplete({
          dataUrl,
          mode,
          filter: quick.colorFilter,
          rotation: quick.imageRotation,
          meta:
            mode === 'ID Card'
              ? idCardSide === 'double'
                ? 'Two side ID card'
                : 'Single side ID card'
              : mode === 'Photo'
              ? selectedPhotoSize.label
              : mode === 'OCR Text'
              ? `OCR (${selectedOcrLang})`
              : undefined,
        });
        return;
      }
    }

    // Fallback viewfinder capture using matching sample scan asset
    const fallbackSrc =
      mode === 'ID Card'
        ? SEED_IMAGES.idCard
        : mode === 'Book'
        ? SEED_IMAGES.academic
        : mode === 'Photo'
        ? SEED_IMAGES.idCard
        : SEED_IMAGES.invoice;

    onCaptureComplete({
      dataUrl: fallbackSrc,
      mode,
      filter: quick.colorFilter,
      rotation: quick.imageRotation,
      meta:
        mode === 'ID Card'
          ? idCardSide === 'double'
            ? 'Two side ID card'
            : 'Single side ID card'
          : mode === 'Photo'
          ? selectedPhotoSize.label
          : mode === 'OCR Text'
          ? `OCR (${selectedOcrLang})`
          : undefined,
    });
  }, [
    cameraStatus,
    idCardSide,
    mode,
    onCaptureComplete,
    onToast,
    quick.captureSound,
    quick.colorFilter,
    quick.imageRotation,
    quick.scanQuality,
    selectedOcrLang,
    selectedPhotoSize.label,
  ]);

  const handleGalleryFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onCaptureComplete({
          dataUrl: reader.result,
          mode,
          filter: quick.colorFilter,
          rotation: quick.imageRotation,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const cycleFlash = () => {
    setQuick((q) => ({
      ...q,
      flashMode: q.flashMode === 'off' ? 'on' : q.flashMode === 'on' ? 'auto' : 'off',
    }));
  };

  const cycleFilter = () => {
    const order: ColorFilter[] = ['original', 'magic', 'bw', 'grayscale'];
    setQuick((q) => ({
      ...q,
      colorFilter: order[(order.indexOf(q.colorFilter) + 1) % order.length],
    }));
  };

  const cycleQuality = () => {
    const order: ScanQuality[] = ['low', 'medium', 'high', 'ultra'];
    setQuick((q) => ({
      ...q,
      scanQuality: order[(order.indexOf(q.scanQuality) + 1) % order.length],
    }));
  };

  const quickGridItems = [
    {
      id: 'captureSound',
      label: 'Capture Sound',
      value: quick.captureSound ? 'On' : 'Off',
      active: quick.captureSound,
      icon: Volume2,
      onClick: () => setQuick((q) => ({ ...q, captureSound: !q.captureSound })),
    },
    {
      id: 'focusSound',
      label: 'Focus Sound',
      value: quick.focusSound ? 'On' : 'Off',
      active: quick.focusSound,
      icon: Radio,
      onClick: () => setQuick((q) => ({ ...q, focusSound: !q.focusSound })),
    },
    {
      id: 'autoCrop',
      label: 'Auto Crop',
      value: quick.autoCrop ? 'On' : 'Off',
      active: quick.autoCrop,
      icon: Crop,
      onClick: () => setQuick((q) => ({ ...q, autoCrop: !q.autoCrop })),
    },
    {
      id: 'colorFilter',
      label: 'Color Filter',
      value: getFilterLabel(quick.colorFilter),
      active: quick.colorFilter !== 'original',
      icon: Palette,
      onClick: cycleFilter,
    },
    {
      id: 'rotation',
      label: 'Image Rotation',
      value: `${quick.imageRotation}°`,
      active: quick.imageRotation !== 0,
      icon: RotateCw,
      onClick: () =>
        setQuick((q) => ({ ...q, imageRotation: (q.imageRotation + 90) % 360 })),
    },
    {
      id: 'spiritLevel',
      label: 'Spirit Level',
      value: quick.spiritLevel ? 'On' : 'Off',
      active: quick.spiritLevel,
      icon: Gauge,
      onClick: () => setQuick((q) => ({ ...q, spiritLevel: !q.spiritLevel })),
    },
    {
      id: 'scanQuality',
      label: 'Scan Quality',
      value: quick.scanQuality.toUpperCase(),
      active: quick.scanQuality === 'high' || quick.scanQuality === 'ultra',
      icon: SlidersHorizontal,
      onClick: cycleQuality,
    },
  ];

  const previewSample =
    mode === 'ID Card'
      ? SEED_IMAGES.idCard
      : mode === 'Book'
      ? SEED_IMAGES.academic
      : SEED_IMAGES.invoice;

  return (
    <div className="relative flex h-[100dvh] w-full flex-col bg-black text-white overflow-hidden">
      {/* Hidden gallery input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleGalleryFileChange}
        className="hidden"
      />

      {/* Top Camera Bar */}
      <header className="relative z-30 flex h-14 items-center justify-between bg-black/80 px-2 backdrop-blur-md border-b border-white/10">
        <button
          type="button"
          onClick={onBack}
          aria-label="Close camera"
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={cycleFlash}
            aria-label={`Flash ${quick.flashMode}`}
            className={`relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer ${
              quick.flashMode !== 'off' ? 'text-[#FFB300]' : 'text-white'
            }`}
          >
            {quick.flashMode === 'off' ? (
              <ZapOff className="h-5 w-5" />
            ) : (
              <Zap className="h-5 w-5" />
            )}
            {quick.flashMode === 'auto' && (
              <span className="absolute bottom-1 right-1 text-[8px] font-bold">A</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setQuick((q) => ({ ...q, gridOverlay: !q.gridOverlay }))}
            aria-label="Toggle grid overlay"
            className={`flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer ${
              quick.gridOverlay ? 'text-[#FFB300]' : 'text-white'
            }`}
          >
            <Grid3x3 className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setShowToolsSheet((v) => !v)}
            aria-label="Scanner tools"
            className={`flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer ${
              showToolsSheet ? 'text-[#FFB300]' : 'text-white'
            }`}
          >
            <Briefcase className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setShowQuickGrid((v) => !v)}
            aria-label="Camera quick settings"
            className={`flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer ${
              showQuickGrid ? 'text-[#FFB300]' : 'text-white'
            }`}
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Quick Settings Overlay Grid */}
      {showQuickGrid && (
        <div
          role="region"
          aria-label="Quick camera settings"
          className="absolute left-2 right-2 top-16 z-40 rounded-2xl border border-white/15 bg-[#121212]/95 p-3 shadow-2xl backdrop-blur-md animate-pop"
        >
          <div className="grid grid-cols-3 gap-2">
            {quickGridItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center transition-colors cursor-pointer ${
                    item.active
                      ? 'border-[#FFB300]/60 bg-[#FFB300]/15 text-[#FFB300]'
                      : 'border-white/10 bg-[#1E1E1E] text-[#E0E0E0] hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-[11px] font-medium leading-tight">
                    {item.label}
                  </span>
                  <span className="text-[10px] font-mono opacity-80">
                    {item.value}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Tools Quick Sheet */}
      {showToolsSheet && (
        <div className="absolute right-3 top-16 z-40 w-52 rounded-xl border border-white/15 bg-[#1E1E1E] p-2 shadow-2xl animate-pop">
          <button
            type="button"
            onClick={() => {
              setShowToolsSheet(false);
              setIdCardDialogOpen(true);
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-white hover:bg-white/10 cursor-pointer"
          >
            <span>ID Card Mode ({idCardSide})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowToolsSheet(false);
              setPhotoDialogOpen(true);
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-white hover:bg-white/10 cursor-pointer"
          >
            <span>ID Photo Size ({selectedPhotoSize.label})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowToolsSheet(false);
              fileInputRef.current?.click();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[#FFB300] hover:bg-white/10 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload Image File</span>
          </button>
        </div>
      )}

      {/* Camera Viewfinder Area */}
      <div className="relative flex-1 bg-[#080808] overflow-hidden">
        {/* Live video when available */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{
            filter: getFilterCss(quick.colorFilter),
            transform: `rotate(${quick.imageRotation}deg)`,
          }}
          className={`h-full w-full object-cover transition-opacity ${
            cameraStatus === 'live' ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Graceful Fallback Viewfinder when camera permission denied / unavailable */}
        {cameraStatus !== 'live' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6">
            <div className="relative w-full max-w-[300px] aspect-[3/4] rounded-xl overflow-hidden border border-white/15 bg-[#121212] shadow-2xl">
              <img
                src={previewSample}
                alt="Scanner preview target"
                referrerPolicy="no-referrer"
                style={{
                  filter: getFilterCss(quick.colorFilter),
                  transform: `rotate(${quick.imageRotation}deg)`,
                }}
                className="h-full w-full object-cover opacity-55"
              />
              {/* Scanning corner brackets */}
              <div className="pointer-events-none absolute inset-3">
                <span className="absolute left-0 top-0 h-7 w-7 border-l-3 border-t-3 border-[#FFB300] rounded-tl-md" />
                <span className="absolute right-0 top-0 h-7 w-7 border-r-3 border-t-3 border-[#FFB300] rounded-tr-md" />
                <span className="absolute left-0 bottom-0 h-7 w-7 border-l-3 border-b-3 border-[#FFB300] rounded-bl-md" />
                <span className="absolute right-0 bottom-0 h-7 w-7 border-r-3 border-b-3 border-[#FFB300] rounded-br-md" />
              </div>

              <div className="absolute inset-x-3 bottom-3 rounded-lg bg-black/75 px-3 py-2 text-center backdrop-blur-sm border border-white/10">
                <p className="text-[11.5px] font-medium text-white">
                  {cameraStatus === 'loading'
                    ? 'Starting camera…'
                    : 'Camera unavailable — tap shutter for demo scan or upload'}
                </p>
                {cameraStatus === 'fallback' && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#FFB300] px-3 py-1 text-[11px] font-semibold text-black cursor-pointer"
                  >
                    <Upload className="h-3 w-3" />
                    <span>Upload Image</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Rule of thirds 3x3 Grid Overlay */}
        {quick.gridOverlay && (
          <div className="pointer-events-none absolute inset-0 z-10 grid grid-cols-3 grid-rows-3">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div key={idx} className="border border-white/30" />
            ))}
          </div>
        )}

        {/* Spirit Level Overlay */}
        {quick.spiritLevel && (
          <div className="pointer-events-none absolute inset-x-8 top-1/2 z-20 -translate-y-1/2 flex items-center justify-center">
            <div className="h-[2px] w-full bg-[#FFB300]/70 relative flex items-center justify-center">
              <div className="h-4 w-4 rounded-full border-2 border-[#FFB300] bg-black/60 flex items-center justify-center">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </div>
            </div>
          </div>
        )}

        {/* BOOK Mode Yellow Horizontal Dashed Binding Line & Tip */}
        {mode === 'Book' && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center">
            <div className="absolute top-[22%] mx-5 rounded-xl bg-black/85 px-4 py-2 text-center border border-[#FFB300]/45 shadow-lg backdrop-blur-sm">
              <p className="text-[12.5px] font-medium text-[#FFD54F] leading-snug">
                Hold the device horizontally and match the yellow line in book&apos;s binding line
              </p>
            </div>
            <div
              data-testid="book-binding-line"
              className="w-full border-t-2 border-dashed border-[#FFC107]"
            />
          </div>
        )}

        {/* QR Scanner Frame */}
        {mode === 'QR Scanner' && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center">
            <div className="h-52 w-52 rounded-2xl border-2 border-[#FFB300] bg-black/10 relative">
              <div className="absolute inset-x-2 top-1/2 h-0.5 bg-[#FFB300]/80" />
            </div>
            {qrResult ? (
              <div className="pointer-events-auto mt-4 rounded-xl bg-[#1E1E1E] border border-emerald-500/40 px-4 py-2.5 text-center shadow-xl">
                <p className="text-[11px] text-emerald-400 font-semibold">QR Scanned</p>
                <p className="mt-0.5 text-xs font-mono text-white">{qrResult}</p>
              </div>
            ) : (
              <p className="mt-3 rounded-full bg-black/70 px-3 py-1 text-xs text-white/90">
                Align QR code inside frame
              </p>
            )}
          </div>
        )}

        {/* Active mode chip indicator */}
        <div className="pointer-events-none absolute left-3 top-3 z-20 flex items-center gap-2">
          <span className="rounded-full bg-black/70 border border-white/15 px-2.5 py-1 text-[11px] font-medium text-[#FFB300] backdrop-blur-sm">
            {mode === 'ID Card'
              ? `ID Card · ${idCardSide === 'double' ? 'Two side' : 'Single side'}`
              : mode === 'Photo'
              ? `Photo · ${selectedPhotoSize.label}`
              : mode === 'OCR Text' && ocrActiveReady
              ? `OCR · ${selectedOcrLang}`
              : `${mode} · ${getFilterLabel(quick.colorFilter)}`}
          </span>
        </div>

        {/* Shutter Flash Overlay */}
        {flashAnim && (
          <div className="pointer-events-none absolute inset-0 z-30 bg-white animate-flash" />
        )}
      </div>

      {/* Bottom Camera Controls */}
      <div className="relative z-30 bg-black px-3 pb-6 pt-2 border-t border-white/10">
        {/* Bottom Horizontal Mode Selector */}
        <div
          role="tablist"
          aria-label="Scanner capture modes"
          className="no-scrollbar mb-4 flex items-center gap-4 overflow-x-auto px-2 py-1"
        >
          {CAMERA_MODES.map((m) => {
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleModeSelect(m)}
                className={`shrink-0 whitespace-nowrap text-[13.5px] font-medium pb-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#FFB300] border-b-2 border-[#FFB300] font-semibold'
                    : 'text-[#9E9E9E] hover:text-white'
                }`}
              >
                {m}
              </button>
            );
          })}
        </div>

        {/* Shutter Row: AUTO | Large Amber Shutter | Gallery Thumbnail */}
        <div className="flex items-center justify-around px-4">
          <button
            type="button"
            onClick={() => setQuick((q) => ({ ...q, autoCapture: !q.autoCapture }))}
            aria-pressed={quick.autoCapture}
            className={`flex h-12 min-w-[60px] flex-col items-center justify-center rounded-xl border px-3 text-[11px] font-bold tracking-wider transition-colors cursor-pointer ${
              quick.autoCapture
                ? 'border-[#FFB300] bg-[#FFB300]/20 text-[#FFB300]'
                : 'border-white/25 bg-[#121212] text-[#BDBDBD]'
            }`}
          >
            AUTO
          </button>

          <button
            type="button"
            onClick={captureFrame}
            aria-label="Capture document"
            className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-white/90 bg-black p-1 active:scale-95 transition-transform cursor-pointer"
          >
            <span className="flex h-full w-full items-center justify-center rounded-full bg-[#FFB300] text-black shadow-lg">
              <Camera className="h-7 w-7 stroke-[2.2]" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Import from gallery"
            className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-white/30 bg-[#1E1E1E] hover:border-[#FFB300] transition-colors cursor-pointer"
          >
            {lastThumbnail ? (
              <img
                src={lastThumbnail}
                alt="Last scanned thumbnail"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <ImageIcon className="h-5 w-5 text-white" />
            )}
          </button>
        </div>
      </div>

      {/* ID Card Blue-Header Dialog */}
      <BlueDialog
        open={idCardDialogOpen}
        title="ID Card Scan Mode"
        onClose={() => setIdCardDialogOpen(false)}
      >
        <p className="mb-4 text-[13px] text-[#BDBDBD]">
          Choose whether to capture one side or combine both sides of your ID card onto a single page.
        </p>
        <div className="space-y-2.5">
          {(
            [
              {
                id: 'single',
                title: 'Single side ID card',
                desc: 'Capture the front side cleanly with auto edge enhancement.',
              },
              {
                id: 'double',
                title: 'Two side ID card',
                desc: 'Scan front and back sequentially onto one printable A4 page.',
              },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setIdCardSide(opt.id);
                setIdCardDialogOpen(false);
                onToast(`Selected: ${opt.title}`);
              }}
              className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                idCardSide === opt.id
                  ? 'border-[#2196F3] bg-[#2196F3]/15'
                  : 'border-white/10 bg-[#121212] hover:bg-white/5'
              }`}
            >
              <div>
                <p className="text-[14.5px] font-semibold text-white">{opt.title}</p>
                <p className="mt-0.5 text-[12px] text-[#9E9E9E]">{opt.desc}</p>
              </div>
              {idCardSide === opt.id && (
                <Check className="h-5 w-5 shrink-0 text-[#2196F3] mt-0.5" />
              )}
            </button>
          ))}
        </div>
      </BlueDialog>

      {/* ID Photo Editor Dialog */}
      <BlueDialog
        open={photoDialogOpen}
        title="ID Photo Editor"
        onClose={() => setPhotoDialogOpen(false)}
      >
        <p className="mb-3 text-[13px] text-[#BDBDBD]">
          Select a passport or ID photo size preset:
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          {ID_PHOTO_SIZES.map((preset) => {
            const active = selectedPhotoSize.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedPhotoSize(preset)}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#FFB300] bg-[#FFB300]/15 text-white'
                    : 'border-white/10 bg-[#121212] text-[#E0E0E0] hover:bg-white/5'
                }`}
              >
                <span className="text-[14px] font-semibold">{preset.label}</span>
                <span className="mt-0.5 font-mono text-[11px] text-[#9E9E9E]">
                  {preset.dimensions}
                </span>
                <span className="mt-1 text-[10.5px] text-[#9E9E9E]">{preset.region}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => {
            setPhotoDialogOpen(false);
            onToast(`ID Photo preset: ${selectedPhotoSize.label}`);
          }}
          className="mt-4 w-full rounded-xl bg-[#FFB300] py-2.5 text-sm font-semibold text-black hover:bg-[#FFC107] cursor-pointer"
        >
          Apply Preset
        </button>
      </BlueDialog>

      {/* OCR Text Blue-Header Info Dialog */}
      <BlueDialog
        open={ocrDialogOpen}
        title="OCR Text Recognition"
        onClose={() => setOcrDialogOpen(false)}
      >
        <p className="mb-3 text-[13px] text-[#BDBDBD] leading-relaxed">
          Extract editable text directly from scanned documents, receipts, or printed books. Select the primary language below.
        </p>
        <label
          htmlFor="ocr-language-select"
          className="mb-1.5 block text-xs font-medium text-[#9E9E9E]"
        >
          Recognition Language
        </label>
        <select
          id="ocr-language-select"
          value={selectedOcrLang}
          onChange={(e) => setSelectedOcrLang(e.target.value)}
          className="w-full rounded-xl border border-white/20 bg-[#121212] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#2196F3]"
        >
          {OCR_LANGUAGES.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setOcrDialogOpen(false)}
            className="rounded-xl px-4 py-2 text-sm text-[#9E9E9E] hover:bg-white/10 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              setOcrActiveReady(true);
              setOcrDialogOpen(false);
              onToast(`OCR ready (${selectedOcrLang})`);
            }}
            className="rounded-xl bg-[#2196F3] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E88E5] cursor-pointer"
          >
            Continue
          </button>
        </div>
      </BlueDialog>
    </div>
  );
};
