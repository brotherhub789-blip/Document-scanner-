import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Maximize2,
  RotateCcw,
  RotateCw,
  Scan,
  X,
} from 'lucide-react';
import { CropQuad } from '../types/scanner';
import {
  clampQuadPoint,
  cropQuadToDataUrl,
  getAutoCropQuad,
  getFullCropQuad,
} from '../utils/editorCanvas';

interface CropPerspectiveScreenProps {
  imageSrc: string;
  pageIndexLabel?: string;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string, rotation: number) => void;
}

type CornerKey = keyof CropQuad;

export const CropPerspectiveScreen: React.FC<CropPerspectiveScreenProps> = ({
  imageSrc,
  pageIndexLabel,
  onCancel,
  onConfirm,
}) => {
  const [quad, setQuad] = useState<CropQuad>(() => getAutoCropQuad());
  const [isFullCrop, setIsFullCrop] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [processing, setProcessing] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const activeCornerRef = useRef<CornerKey | null>(null);

  // Track rendered image rect inside stage so crop handles align tightly to the photo
  const [imgBox, setImgBox] = useState({ left: 0, top: 0, width: 320, height: 420 });

  const recomputeBox = () => {
    const stage = stageRef.current;
    const img = imgRef.current;
    if (!stage || !img || !img.naturalWidth || !img.naturalHeight) return;
    const sw = stage.clientWidth - 28;
    const sh = stage.clientHeight - 28;
    const swap = rotation % 180 !== 0;
    const iw = swap ? img.naturalHeight : img.naturalWidth;
    const ih = swap ? img.naturalWidth : img.naturalHeight;
    const scale = Math.min(sw / iw, sh / ih);
    const rw = Math.max(80, iw * scale);
    const rh = Math.max(80, ih * scale);
    setImgBox({
      left: (stage.clientWidth - rw) / 2,
      top: (stage.clientHeight - rh) / 2,
      width: rw,
      height: rh,
    });
  };

  useEffect(() => {
    recomputeBox();
    window.addEventListener('resize', recomputeBox);
    return () => window.removeEventListener('resize', recomputeBox);
  }, [rotation, imageSrc]);

  const updateCornerFromPointer = (clientX: number, clientY: number) => {
    const key = activeCornerRef.current;
    const stage = stageRef.current;
    if (!key || !stage) return;
    const rect = stage.getBoundingClientRect();
    const nx = (clientX - rect.left - imgBox.left) / Math.max(1, imgBox.width);
    const ny = (clientY - rect.top - imgBox.top) / Math.max(1, imgBox.height);
    const pt = clampQuadPoint({ x: nx, y: ny });
    setIsFullCrop(false);
    setQuad((prev) => ({ ...prev, [key]: pt }));
  };

  const toggleAutoFullCrop = () => {
    if (isFullCrop) {
      setQuad(getAutoCropQuad());
      setIsFullCrop(false);
    } else {
      setQuad(getFullCropQuad());
      setIsFullCrop(true);
    }
  };

  const handleConfirm = async () => {
    setProcessing(true);
    try {
      const cropped = await cropQuadToDataUrl(imageSrc, quad, rotation);
      onConfirm(cropped, 0);
    } catch {
      onConfirm(imageSrc, rotation);
    } finally {
      setProcessing(false);
    }
  };

  const pts = [quad.tl, quad.tr, quad.br, quad.bl];
  const polyPoints = pts
    .map((p) => `${p.x * imgBox.width},${p.y * imgBox.height}`)
    .join(' ');

  // Swap width/height styling when rotated 90/270 so CSS image matches rotated bounding box
  const swap = rotation % 180 !== 0;

  return (
    <div className="fixed inset-0 z-50 mx-auto flex w-full max-w-[430px] flex-col bg-black text-white">
      {/* Top Status Strip */}
      <div className="flex h-12 shrink-0 items-center justify-between px-4">
        <span className="text-sm font-semibold tracking-wide text-white">
          Crop &amp; Perspective
        </span>
        {pageIndexLabel && (
          <span className="rounded-full bg-[#1E1E1E] px-2.5 py-0.5 text-[11px] font-semibold text-[#FFB300] tabular-nums">
            {pageIndexLabel}
          </span>
        )}
      </div>

      {/* Interactive Crop Canvas Area */}
      <div
        ref={stageRef}
        className="relative flex-1 overflow-hidden bg-[#050505] select-none touch-none"
      >
        {/* Base Image centered inside calculated box */}
        <div
          className="absolute flex items-center justify-center"
          style={{
            left: imgBox.left,
            top: imgBox.top,
            width: imgBox.width,
            height: imgBox.height,
          }}
        >
          <img
            ref={imgRef}
            src={imageSrc}
            alt="Scan to crop"
            draggable={false}
            onLoad={recomputeBox}
            className="pointer-events-none select-none object-contain"
            style={{
              width: swap ? imgBox.height : imgBox.width,
              height: swap ? imgBox.width : imgBox.height,
              maxWidth: 'none',
              maxHeight: 'none',
              transform: `rotate(${rotation}deg)`,
            }}
          />
        </div>

        {/* SVG Blue Crop Frame & Dark Outer Scrim */}
        <svg
          className="absolute pointer-events-none"
          style={{
            left: imgBox.left,
            top: imgBox.top,
            width: imgBox.width,
            height: imgBox.height,
          }}
          viewBox={`0 0 ${imgBox.width} ${imgBox.height}`}
        >
          <defs>
            <mask id="crop-cutout-mask">
              <rect x="0" y="0" width={imgBox.width} height={imgBox.height} fill="white" />
              <polygon points={polyPoints} fill="black" />
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width={imgBox.width}
            height={imgBox.height}
            fill="rgba(0,0,0,0.52)"
            mask="url(#crop-cutout-mask)"
          />
          <polygon
            points={polyPoints}
            fill="rgba(33,150,243,0.08)"
            stroke="#2196F3"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Edge midpoint guides */}
          {(
            [
              [quad.tl, quad.tr],
              [quad.tr, quad.br],
              [quad.br, quad.bl],
              [quad.bl, quad.tl],
            ] as const
          ).map(([a, b], i) => (
            <circle
              key={i}
              cx={((a.x + b.x) / 2) * imgBox.width}
              cy={((a.y + b.y) / 2) * imgBox.height}
              r="4"
              fill="#2196F3"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          ))}
        </svg>

        {/* Draggable 4-Corner Blue Handles */}
        {(['tl', 'tr', 'br', 'bl'] as CornerKey[]).map((key) => {
          const p = quad[key];
          return (
            <button
              key={key}
              type="button"
              aria-label={`Drag ${key.toUpperCase()} crop corner`}
              className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center touch-none cursor-grab active:cursor-grabbing"
              style={{
                left: imgBox.left + p.x * imgBox.width,
                top: imgBox.top + p.y * imgBox.height,
              }}
              onPointerDown={(e) => {
                activeCornerRef.current = key;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (activeCornerRef.current !== key) return;
                updateCornerFromPointer(e.clientX, e.clientY);
              }}
              onPointerUp={() => {
                activeCornerRef.current = null;
              }}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#2196F3] shadow-lg">
                <span className="h-2 w-2 rounded-full bg-white" />
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom Action Bar */}
      <div className="flex h-[76px] shrink-0 items-center justify-around border-t border-white/10 bg-[#121212] px-2">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel crop"
          className="flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[#E0E0E0] hover:bg-white/10 cursor-pointer"
        >
          <X className="h-5 w-5" />
          <span className="text-[11px]">Cancel</span>
        </button>

        <button
          type="button"
          onClick={toggleAutoFullCrop}
          aria-label={isFullCrop ? 'Auto crop' : 'Full crop'}
          className="flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[#2196F3] hover:bg-white/10 cursor-pointer"
        >
          {isFullCrop ? <Scan className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
          <span className="text-[11px]">{isFullCrop ? 'Auto' : 'Full'}</span>
        </button>

        <button
          type="button"
          onClick={() => setRotation((r) => (r + 270) % 360)}
          aria-label="Rotate left"
          className="flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[#E0E0E0] hover:bg-white/10 cursor-pointer"
        >
          <RotateCcw className="h-5 w-5" />
          <span className="text-[11px]">Left</span>
        </button>

        <button
          type="button"
          onClick={() => setRotation((r) => (r + 90) % 360)}
          aria-label="Rotate right"
          className="flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[#E0E0E0] hover:bg-white/10 cursor-pointer"
        >
          <RotateCw className="h-5 w-5" />
          <span className="text-[11px]">Right</span>
        </button>

        <button
          type="button"
          disabled={processing}
          onClick={() => void handleConfirm()}
          aria-label="Confirm crop"
          className="flex flex-col items-center gap-1 rounded-xl bg-[#FFB300] px-4 py-1.5 text-black shadow-md hover:bg-[#FFC107] disabled:opacity-50 cursor-pointer"
        >
          <Check className="h-5 w-5 stroke-[2.5]" />
          <span className="text-[11px] font-bold">{processing ? 'Wait...' : 'Next'}</span>
        </button>
      </div>
    </div>
  );
};
