import {
  AppStateData,
  ColorFilter,
  DEFAULT_SETTINGS,
  DEFAULT_TAGS,
  DocItem,
  FolderItem,
  SortOption,
} from '../types/scanner';

// Seed thumbnails generated via generate_image
export const SEED_IMAGES = {
  invoice: '/src/assets/images/scan_invoice_doc_1798191031135.jpg',
  idCard: '/src/assets/images/scan_id_card_1798191031209.jpg',
  businessCard: '/src/assets/images/scan_business_card_1798191031353.jpg',
  academic: '/src/assets/images/scan_academic_notes_1798191030830.jpg',
};

export function createSeedData(): AppStateData {
  const folders: FolderItem[] = [
    {
      id: 'folder-invoices',
      name: 'Receipts & Invoices',
      parentId: null,
      createdAt: '2026-12-20T09:15:00.000Z',
      updatedAt: '2026-12-24T18:30:00.000Z',
      tags: ['Business Card'],
      isFavourite: true,
      isNew: true,
    },
    {
      id: 'folder-ids',
      name: 'Identity Documents',
      parentId: null,
      createdAt: '2026-11-12T11:00:00.000Z',
      updatedAt: '2026-12-22T14:20:00.000Z',
      tags: ['ID Card'],
      isFavourite: true,
      isNew: false,
    },
    {
      id: 'folder-academic',
      name: 'University Notes',
      parentId: null,
      createdAt: '2026-10-05T08:40:00.000Z',
      updatedAt: '2026-12-19T16:10:00.000Z',
      tags: ['Academic'],
      isFavourite: false,
      isNew: false,
    },
  ];

  const documents: DocItem[] = [
    {
      id: 'doc-invoice-01',
      title: 'Quantum Tech Invoice #0489',
      folderId: 'folder-invoices',
      tags: [],
      createdAt: '2026-12-24T18:30:00.000Z',
      updatedAt: '2026-12-24T18:30:00.000Z',
      pages: [SEED_IMAGES.invoice],
      isFavourite: true,
      isNew: true,
      filter: 'magic',
      rotation: 0,
      sizeLabel: '1.2 MB',
      ocrText: 'INVOICE — Quantum Technologies Inc. Total Amount Due: $1,318.28',
    },
    {
      id: 'doc-id-01',
      title: 'Employee Badge - John Doe',
      folderId: 'folder-ids',
      tags: ['ID Card'],
      createdAt: '2026-12-22T14:20:00.000Z',
      updatedAt: '2026-12-22T14:20:00.000Z',
      pages: [SEED_IMAGES.idCard],
      isFavourite: true,
      isNew: true,
      filter: 'original',
      rotation: 0,
      sizeLabel: '840 KB',
      ocrText: 'CORPORATE SOLUTIONS INC. — Employee ID: 10045783 — John R. Doe',
    },
    {
      id: 'doc-bizcard-01',
      title: 'Eliza Morgan - Studio Card',
      folderId: null,
      tags: ['Business Card'],
      createdAt: '2026-12-23T10:15:00.000Z',
      updatedAt: '2026-12-23T10:15:00.000Z',
      pages: [SEED_IMAGES.businessCard],
      isFavourite: false,
      isNew: true,
      filter: 'magic',
      rotation: 0,
      sizeLabel: '520 KB',
      ocrText: 'Eliza Morgan — Founder & Creative Director — eliza@morgan.design',
    },
    {
      id: 'doc-academic-01',
      title: 'Geometry Fundamentals Notes',
      folderId: 'folder-academic',
      tags: ['Academic'],
      createdAt: '2026-12-19T16:10:00.000Z',
      updatedAt: '2026-12-19T16:10:00.000Z',
      pages: [SEED_IMAGES.academic],
      isFavourite: false,
      isNew: false,
      filter: 'bw',
      rotation: 0,
      sizeLabel: '1.6 MB',
      ocrText: 'GEOMETRY FUNDAMENTALS — Interior Angles sum to 180°. Exterior Angle Theorem.',
    },
    {
      id: 'doc-invoice-02',
      title: 'Cloud Hosting Receipt Q4',
      folderId: 'folder-invoices',
      tags: ['Business Card'],
      createdAt: '2026-12-15T12:00:00.000Z',
      updatedAt: '2026-12-15T12:00:00.000Z',
      pages: [SEED_IMAGES.invoice],
      isFavourite: false,
      isNew: false,
      filter: 'grayscale',
      rotation: 0,
      sizeLabel: '960 KB',
    },
    {
      id: 'doc-academic-02',
      title: 'Triangle Theorems Reference',
      folderId: null,
      tags: ['Academic'],
      createdAt: '2026-12-21T09:05:00.000Z',
      updatedAt: '2026-12-21T09:05:00.000Z',
      pages: [SEED_IMAGES.academic],
      isFavourite: true,
      isNew: false,
      filter: 'magic',
      rotation: 0,
      sizeLabel: '1.1 MB',
    },
  ];

  return {
    folders,
    documents,
    tags: [...DEFAULT_TAGS],
    settings: { ...DEFAULT_SETTINGS },
    signatures: [],
    viewMode: 'list',
    sortBy: 'date_desc',
    userEmail: null,
  };
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDocumentTemplateName(
  template: string,
  now: Date = new Date()
): string {
  const yyyy = now.getFullYear().toString();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const sec = String(now.getSeconds()).padStart(2, '0');

  const base = (template || 'DocScanner_{date}_{time}').trim();
  return base
    .replaceAll('{date}', `${yyyy}-${mm}-${dd}`)
    .replaceAll('{time}', `${hh}${min}${sec}`)
    .replaceAll('{year}', yyyy)
    .replaceAll('{month}', mm)
    .replaceAll('{day}', dd);
}

export function getFolderItemCount(
  folderId: string,
  documents: DocItem[],
  folders: FolderItem[]
): number {
  const directDocs = documents.filter(
    (d) => !d.isTrashed && d.folderId === folderId
  ).length;
  const subFolders = folders.filter(
    (f) => !f.isTrashed && f.parentId === folderId
  );
  return (
    directDocs +
    subFolders.reduce(
      (sum, sub) => sum + getFolderItemCount(sub.id, documents, folders),
      0
    )
  );
}

export function getFolderBreadcrumbs(
  folderId: string | null,
  folders: FolderItem[]
): FolderItem[] {
  const trail: FolderItem[] = [];
  let currentId = folderId;
  const visited = new Set<string>();

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const found = folders.find((f) => f.id === currentId);
    if (!found) break;
    trail.unshift(found);
    currentId = found.parentId;
  }

  return trail;
}

export function filterItems(params: {
  folders: FolderItem[];
  documents: DocItem[];
  activeTag: string;
  searchQuery: string;
  currentFolderId: string | null;
  section: 'all' | 'favourite' | 'trash';
}): { folders: FolderItem[]; documents: DocItem[] } {
  const { folders, documents, activeTag, searchQuery, currentFolderId, section } = params;
  const query = searchQuery.trim().toLowerCase();
  const isTagFiltered = activeTag !== 'All docs' && section === 'all';

  let visibleFolders = folders.filter((f) => {
    if (section === 'trash') return Boolean(f.isTrashed);
    if (f.isTrashed) return false;
    if (section === 'favourite') return f.isFavourite;
    if (query) return f.name.toLowerCase().includes(query);
    if (isTagFiltered) return f.tags.includes(activeTag);
    return f.parentId === currentFolderId;
  });

  let visibleDocs = documents.filter((d) => {
    if (section === 'trash') return Boolean(d.isTrashed);
    if (d.isTrashed) return false;
    if (section === 'favourite') return d.isFavourite;
    if (query) {
      return (
        d.title.toLowerCase().includes(query) ||
        d.tags.some((t) => t.toLowerCase().includes(query))
      );
    }
    if (isTagFiltered) return d.tags.includes(activeTag);
    return d.folderId === currentFolderId;
  });

  return { folders: visibleFolders, documents: visibleDocs };
}

export function sortFolders(
  folders: FolderItem[],
  documents: DocItem[],
  sortBy: SortOption
): FolderItem[] {
  const copy = [...folders];
  copy.sort((a, b) => {
    switch (sortBy) {
      case 'name_asc':
        return a.name.localeCompare(b.name);
      case 'date_asc':
        return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      case 'count_desc':
        return (
          getFolderItemCount(b.id, documents, folders) -
          getFolderItemCount(a.id, documents, folders)
        );
      case 'date_desc':
      default:
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    }
  });
  return copy;
}

export function sortDocuments(docs: DocItem[], sortBy: SortOption): DocItem[] {
  const copy = [...docs];
  copy.sort((a, b) => {
    switch (sortBy) {
      case 'name_asc':
        return a.title.localeCompare(b.title);
      case 'date_asc':
        return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      case 'count_desc':
        return b.pages.length - a.pages.length;
      case 'date_desc':
      default:
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    }
  });
  return copy;
}

export function getFilterCss(filter: ColorFilter): string {
  switch (filter) {
    case 'magic':
      return 'contrast(1.18) saturate(1.15) brightness(1.04)';
    case 'bw':
      return 'grayscale(1) contrast(1.85) brightness(1.08)';
    case 'grayscale':
      return 'grayscale(1) contrast(1.1)';
    case 'original':
    default:
      return 'none';
  }
}

export function getFilterLabel(filter: ColorFilter): string {
  switch (filter) {
    case 'magic':
      return 'Magic Color';
    case 'bw':
      return 'B&W';
    case 'grayscale':
      return 'Grayscale';
    case 'original':
    default:
      return 'Original';
  }
}

export function nextUniqueFolderName(name: string, existingFolders: FolderItem[]): string {
  const trimmed = name.trim();
  if (!trimmed) return 'New Folder';
  const existingNames = new Set(
    existingFolders.filter((f) => !f.isTrashed).map((f) => f.name.toLowerCase())
  );
  if (!existingNames.has(trimmed.toLowerCase())) return trimmed;
  let counter = 2;
  while (existingNames.has(`${trimmed} (${counter})`.toLowerCase())) {
    counter++;
  }
  return `${trimmed} (${counter})`;
}

export function playShutterTone(enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.06);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.09);
  } catch {
    // Ignore audio errors on restricted devices
  }
}
