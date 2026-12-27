export type ViewMode = 'list' | 'grid' | 'grid3';

export type SortOption = 'date_desc' | 'date_asc' | 'name_asc' | 'count_desc';

export type ColorFilter = 'original' | 'magic' | 'bw' | 'grayscale';

export type EditorFilterId =
  | 'original'
  | 'carbon_black'
  | 'ocv_black'
  | 'gray'
  | 'color_pop'
  | 'soft_tone'
  | 'ocv_color'
  | 'sharp_black'
  | 'bw';

export type ScanQuality = 'low' | 'medium' | 'high' | 'ultra';

export type CameraMode =
  | 'Photo'
  | 'ID Card'
  | 'Document'
  | 'Book'
  | 'Signature'
  | 'QR Scanner'
  | 'OCR Text';

export type AppScreen =
  | 'home'
  | 'camera'
  | 'settings'
  | 'crop'
  | 'editor'
  | 'preview'
  | 'print'
  | 'header_footer';

export type ActiveDrawerSection =
  | 'all'
  | 'favourite'
  | 'trash';

export type AppTheme = 'dark' | 'amoled' | 'slate' | 'light';

export type PdfPageSize = 'a4' | 'letter' | 'legal';

export type PdfOrientation = 'portrait' | 'landscape';

export interface CropPoint {
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
}

export interface CropQuad {
  tl: CropPoint;
  tr: CropPoint;
  br: CropPoint;
  bl: CropPoint;
}

export interface EditorAdjustments {
  brightness: number; // -50..50
  contrast: number; // -50..50
  saturation: number; // -50..50
  exposure: number; // -50..50
}

export interface BrushStroke {
  id: string;
  tool: 'eraser' | 'brush' | 'doodle' | 'highlight';
  color: string;
  size: number; // relative px on 1000px base
  opacity: number; // 0..1
  points: CropPoint[];
}

export interface TextOverlay {
  id: string;
  text: string;
  x: number; // 0..1 normalized center
  y: number; // 0..1 normalized center
  fontSize: number; // px on 1000px base
  fontFamily: string;
  color: string;
  bgColor: string;
  align: 'left' | 'center' | 'right';
  flipH: boolean;
  flipV: boolean;
  texture: 'none' | 'paper' | 'grain' | 'stripe';
  opacity: number; // 0..1
  shadow: boolean;
  letterSpacing: number; // px
  rotation: number; // degrees
}

export interface SignatureOverlay {
  id: string;
  dataUrl: string;
  x: number; // 0..1 center
  y: number; // 0..1 center
  width: number; // 0..1 width ratio
  opacity: number;
  rotation: number;
}

export interface ImageOverlay {
  id: string;
  dataUrl: string;
  x: number; // 0..1 center
  y: number; // 0..1 center
  width: number; // 0..1 width ratio
  heightRatio: number; // height/width ratio
  opacity: number;
  tintColor: string;
  blendMode: 'source-over' | 'multiply' | 'screen' | 'overlay';
  flipH: boolean;
  flipV: boolean;
  rotation: number;
}

export interface ShapeOverlay {
  id: string;
  kind: 'rect' | 'circle' | 'arrow' | 'line' | 'check' | 'star';
  x: number;
  y: number;
  size: number; // 0..1 width ratio
  color: string;
  opacity: number;
  strokeWidth: number;
}

export interface StickerOverlay {
  id: string;
  emoji: string;
  x: number;
  y: number;
  size: number; // px on 1000px base
  rotation: number;
}

export interface WatermarkConfig {
  enabled: boolean;
  text: string;
  color: string;
  opacity: number; // 0.05..0.8
  size: number; // px on 1000px base
  angle: number; // degrees
  repeat: boolean;
}

export interface DocumentEditState {
  filterId: EditorFilterId;
  filterIntensity: number; // 0..100
  fineAngle: number; // -45..45
  flipH: boolean;
  flipV: boolean;
  adjustments: EditorAdjustments;
  colorEffect: 'none' | 'sepia' | 'cool' | 'warm' | 'invert' | 'vivid';
  overlayEffect: 'none' | 'vignette' | 'border' | 'grid';
  strokes: BrushStroke[];
  texts: TextOverlay[];
  signatures: SignatureOverlay[];
  images: ImageOverlay[];
  shapes: ShapeOverlay[];
  stickers: StickerOverlay[];
  watermark: WatermarkConfig;
}

export type PageNumberStyle = 'numeric' | 'roman_lower' | 'roman_upper';

export interface PdfMarginsConfig {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface HeaderFooterSettings {
  enabled: boolean;
  headerText: string;
  footerText: string;
  pageMarginEnabled: boolean;
  margins: PdfMarginsConfig;
  showPageNumber: boolean;
  showOnFirstPage: boolean;
  numberingStyle: PageNumberStyle;
  pageNumberFormat: string;
  pageNumberTextSize: number;
  bgColor: string;
}

export interface DocItem {
  id: string;
  title: string;
  folderId: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  pages: string[]; // image URLs or data URLs
  isFavourite: boolean;
  isNew?: boolean;
  isTrashed?: boolean;
  trashedAt?: string;
  filter: ColorFilter;
  rotation: number; // 0, 90, 180, 270
  sizeLabel: string;
  ocrText?: string;
  note?: string;
  editState?: DocumentEditState;
}

export interface FolderItem {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  isFavourite: boolean;
  isNew?: boolean;
  isTrashed?: boolean;
  trashedAt?: string;
}

export interface CameraQuickOptions {
  captureSound: boolean;
  focusSound: boolean;
  autoCrop: boolean;
  colorFilter: ColorFilter;
  imageRotation: number;
  spiritLevel: boolean;
  scanQuality: ScanQuality;
  gridOverlay: boolean;
  flashMode: 'off' | 'on' | 'auto';
  autoCapture: boolean;
}

export interface ScannerSettings {
  // APP UI
  theme: AppTheme;
  favouriteDocuments: boolean;
  quickAccess: boolean;
  tags: boolean;
  // PDF
  pdfPageSize: PdfPageSize;
  pdfOrientation: PdfOrientation;
  pdfMargins: number; // mm
  pdfQuality: ScanQuality;
  headerFooter: HeaderFooterSettings;
  // DOCUMENT
  documentTemplateName: string;
  scanQuality: ScanQuality;
  defaultColorFilter: ColorFilter;
  cloudSyncEnabled: boolean;
  protectDocument: boolean;
  protectPin: string;
  autoSaveGallery: boolean;
  // OCR
  ocrLanguage: string;
  ocrAutoDetect: boolean;
  // APP
  appLanguage: string;
  recentDocOnHome: boolean;
  enableSystemGallery: boolean;
  cameraAsHome: boolean;
  captureSound: boolean;
  volumeButtonsCapture: boolean;
  folderNavigationPath: boolean;
  lastSyncedAt: string | null;
}

export interface IdPhotoSize {
  id: string;
  label: string;
  dimensions: string;
  region: string;
  aspectRatio: number; // width / height
}

export interface SavedSignature {
  id: string;
  name: string;
  dataUrl: string;
  createdAt: string;
}

export interface AppStateData {
  folders: FolderItem[];
  documents: DocItem[];
  tags: string[];
  settings: ScannerSettings;
  signatures: SavedSignature[];
  viewMode: ViewMode;
  sortBy: SortOption;
  userEmail: string | null;
}

export const EDITOR_FILTERS: Array<{ id: EditorFilterId; label: string }> = [
  { id: 'original', label: 'Original' },
  { id: 'carbon_black', label: 'Carbon Black' },
  { id: 'ocv_black', label: 'OCVBlack' },
  { id: 'gray', label: 'Gray' },
  { id: 'color_pop', label: 'Color Pop' },
  { id: 'soft_tone', label: 'Soft Tone' },
  { id: 'ocv_color', label: 'OCVColor' },
  { id: 'sharp_black', label: 'Sharp Black' },
  { id: 'bw', label: 'B&W' },
];

export const DEFAULT_HEADER_FOOTER: HeaderFooterSettings = {
  enabled: false,
  headerText: '',
  footerText: '',
  pageMarginEnabled: true,
  margins: { left: 24, right: 24, top: 24, bottom: 24 },
  showPageNumber: true,
  showOnFirstPage: true,
  numberingStyle: 'numeric',
  pageNumberFormat: 'Page {current_page} of {total_count}',
  pageNumberTextSize: 14,
  bgColor: '#FFFFFF',
};

export function createDefaultEditState(legacyFilter?: ColorFilter): DocumentEditState {
  const mappedFilter: EditorFilterId =
    legacyFilter === 'bw'
      ? 'bw'
      : legacyFilter === 'grayscale'
      ? 'gray'
      : legacyFilter === 'magic'
      ? 'ocv_color'
      : 'original';

  return {
    filterId: mappedFilter,
    filterIntensity: 100,
    fineAngle: 0,
    flipH: false,
    flipV: false,
    adjustments: {
      brightness: 0,
      contrast: 0,
      saturation: 0,
      exposure: 0,
    },
    colorEffect: 'none',
    overlayEffect: 'none',
    strokes: [],
    texts: [],
    signatures: [],
    images: [],
    shapes: [],
    stickers: [],
    watermark: {
      enabled: false,
      text: 'CONFIDENTIAL',
      color: '#2196F3',
      opacity: 0.22,
      size: 56,
      angle: -30,
      repeat: true,
    },
  };
}

export const ID_PHOTO_SIZES: IdPhotoSize[] = [
  { id: 'us_2x2', label: '2x2 inches', dimensions: '51 × 51 mm', region: 'US Passport / Visa', aspectRatio: 1 },
  { id: 'eu_35x45', label: '35x45 mm', dimensions: '35 × 45 mm', region: 'EU / India / UK Passport', aspectRatio: 35 / 45 },
  { id: 'sq_600', label: '600x600 px', dimensions: '600 × 600 px', region: 'Digital Portal / DV', aspectRatio: 1 },
  { id: 'jp_35x35', label: '35x35 mm', dimensions: '35 × 35 mm', region: 'Standard Square ID', aspectRatio: 1 },
  { id: 'asia_3x4', label: '3x4 cm', dimensions: '30 × 40 mm', region: 'Student / Transit ID', aspectRatio: 3 / 4 },
  { id: 'card_4x6', label: '4x6 cm', dimensions: '40 × 60 mm', region: 'Print Sheet Portrait', aspectRatio: 4 / 6 },
];

export const OCR_LANGUAGES = [
  'English',
  'Hindi',
  'Spanish',
  'French',
  'German',
  'Japanese',
  'Arabic',
  'Portuguese',
];

export const DEFAULT_TAGS = ['All docs', 'Business Card', 'ID Card', 'Academic'];

export const DEFAULT_SETTINGS: ScannerSettings = {
  theme: 'dark',
  favouriteDocuments: true,
  quickAccess: true,
  tags: true,
  pdfPageSize: 'a4',
  pdfOrientation: 'portrait',
  pdfMargins: 8,
  pdfQuality: 'high',
  headerFooter: { ...DEFAULT_HEADER_FOOTER, margins: { ...DEFAULT_HEADER_FOOTER.margins } },
  documentTemplateName: 'DocScanner_{date}_{time}',
  scanQuality: 'high',
  defaultColorFilter: 'magic',
  cloudSyncEnabled: false,
  protectDocument: false,
  protectPin: '',
  autoSaveGallery: false,
  ocrLanguage: 'English',
  ocrAutoDetect: true,
  appLanguage: 'English',
  recentDocOnHome: true,
  enableSystemGallery: true,
  cameraAsHome: false,
  captureSound: true,
  volumeButtonsCapture: true,
  folderNavigationPath: true,
  lastSyncedAt: null,
};

export const CAMERA_MODES: CameraMode[] = [
  'Photo',
  'ID Card',
  'Document',
  'Book',
  'Signature',
  'QR Scanner',
  'OCR Text',
];
