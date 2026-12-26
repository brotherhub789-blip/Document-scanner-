export type ViewMode = 'list' | 'grid' | 'grid3';

export type SortOption = 'date_desc' | 'date_asc' | 'name_asc' | 'count_desc';

export type ColorFilter = 'original' | 'magic' | 'bw' | 'grayscale';

export type ScanQuality = 'low' | 'medium' | 'high' | 'ultra';

export type CameraMode =
  | 'Photo'
  | 'ID Card'
  | 'Document'
  | 'Book'
  | 'Signature'
  | 'QR Scanner'
  | 'OCR Text';

export type AppScreen = 'home' | 'camera' | 'settings';

export type ActiveDrawerSection =
  | 'all'
  | 'favourite'
  | 'trash';

export type AppTheme = 'dark' | 'amoled' | 'slate' | 'light';

export type PdfPageSize = 'a4' | 'letter' | 'legal';

export type PdfOrientation = 'portrait' | 'landscape';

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
