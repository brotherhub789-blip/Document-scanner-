import React, { useMemo, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  FileDown,
  Folder,
  FolderOpen,
  Grid2x2,
  Image as ImageIcon,
  List,
  Menu,
  MoreVertical,
  Pencil,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  ActiveDrawerSection,
  DocItem,
  FolderItem,
  ScannerSettings,
  SortOption,
  ViewMode,
} from '../types/scanner';
import {
  filterItems,
  formatShortDate,
  getFilterCss,
  getFolderBreadcrumbs,
  getFolderItemCount,
  sortDocuments,
  sortFolders,
} from '../utils/scannerLogic';

interface HomeScreenProps {
  folders: FolderItem[];
  documents: DocItem[];
  tags: string[];
  activeTag: string;
  currentFolderId: string | null;
  section: ActiveDrawerSection;
  viewMode: ViewMode;
  sortBy: SortOption;
  settings: ScannerSettings;
  selectionMode: boolean;
  selectedIds: string[];
  onOpenDrawer: () => void;
  onOpenOverflow: () => void;
  onCycleViewMode: () => void;
  onSelectTag: (tag: string) => void;
  onOpenFolder: (folderId: string | null) => void;
  onBackSection: () => void;
  onOpenCamera: () => void;
  onOpenGalleryUpload: () => void;
  onToggleSelectItem: (id: string) => void;
  onSelectAll: (ids: string[]) => void;
  onCancelSelect: () => void;
  onExportSelectedPdf: () => void;
  onDeleteSelected: () => void;
  onOpenDocPreview: (doc: DocItem) => void;
  onToggleFolderFavourite: (id: string) => void;
  onToggleDocFavourite: (id: string) => void;
  onRenameItem: (type: 'folder' | 'doc', id: string, currentName: string) => void;
  onTrashFolder: (id: string) => void;
  onTrashDoc: (id: string) => void;
  onRestoreFolder: (id: string) => void;
  onRestoreDoc: (id: string) => void;
  onPermanentDeleteFolder: (id: string) => void;
  onPermanentDeleteDoc: (id: string) => void;
  onExportSingleDocPdf: (doc: DocItem) => void;
  onExportFolderPdf: (folder: FolderItem) => void;
  onDownloadDocJpg: (doc: DocItem) => void;
  onEmptyTrash: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  folders,
  documents,
  tags,
  activeTag,
  currentFolderId,
  section,
  viewMode,
  sortBy,
  settings,
  selectionMode,
  selectedIds,
  onOpenDrawer,
  onOpenOverflow,
  onCycleViewMode,
  onSelectTag,
  onOpenFolder,
  onBackSection,
  onOpenCamera,
  onOpenGalleryUpload,
  onToggleSelectItem,
  onSelectAll,
  onCancelSelect,
  onExportSelectedPdf,
  onDeleteSelected,
  onOpenDocPreview,
  onToggleFolderFavourite,
  onToggleDocFavourite,
  onRenameItem,
  onTrashFolder,
  onTrashDoc,
  onRestoreFolder,
  onRestoreDoc,
  onPermanentDeleteFolder,
  onPermanentDeleteDoc,
  onExportSingleDocPdf,
  onExportFolderPdf,
  onDownloadDocJpg,
  onEmptyTrash,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickAccessOpen, setQuickAccessOpen] = useState(true);
  const [itemMenu, setItemMenu] = useState<{ type: 'folder' | 'doc'; id: string } | null>(null);

  const isLight = settings.theme === 'light';
  const bgMain =
    settings.theme === 'amoled'
      ? 'bg-black text-white'
      : settings.theme === 'slate'
      ? 'bg-[#0F1318] text-white'
      : isLight
      ? 'bg-[#F5F5F5] text-neutral-900'
      : 'bg-black text-white';

  const cardBg = isLight
    ? 'bg-white border-neutral-200 text-neutral-900'
    : settings.theme === 'slate'
    ? 'bg-[#192028] border-white/10 text-white'
    : 'bg-[#121212] border-white/[0.06] text-white';

  const appBarBg = isLight
    ? 'bg-white/95 border-neutral-200 text-neutral-900'
    : settings.theme === 'slate'
    ? 'bg-[#121820]/95 border-white/10 text-white'
    : 'bg-[#0D0D0D]/95 border-white/[0.06] text-white';

  const filtered = useMemo(
    () =>
      filterItems({
        folders,
        documents,
        activeTag,
        searchQuery,
        currentFolderId,
        section,
      }),
    [folders, documents, activeTag, searchQuery, currentFolderId, section]
  );

  const visibleFolders = useMemo(
    () => sortFolders(filtered.folders, documents, sortBy),
    [filtered.folders, documents, sortBy]
  );
  const visibleDocs = useMemo(
    () => sortDocuments(filtered.documents, sortBy),
    [filtered.documents, sortBy]
  );

  const quickAccessDocs = useMemo(() => {
    return documents
      .filter((d) => !d.isTrashed)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 6);
  }, [documents]);

  const breadcrumbs = useMemo(
    () => getFolderBreadcrumbs(currentFolderId, folders),
    [currentFolderId, folders]
  );

  const activeFolder = currentFolderId
    ? folders.find((f) => f.id === currentFolderId) || null
    : null;

  const headerTitle =
    section === 'favourite'
      ? 'Favourite'
      : section === 'trash'
      ? 'Trash'
      : activeFolder
      ? activeFolder.name
      : 'Doc Scanner';

  const allVisibleDocIds = visibleDocs.map((d) => d.id);

  const viewIcon =
    viewMode === 'list' ? (
      <Grid2x2 className="h-[21px] w-[21px]" />
    ) : viewMode === 'grid' ? (
      <List className="h-[21px] w-[21px]" />
    ) : (
      <Folder className="h-[21px] w-[21px]" />
    );

  return (
    <div className={`relative flex min-h-[100dvh] flex-col ${bgMain}`}>
      {/* Top App Bar */}
      <header
        className={`sticky top-0 z-30 flex h-14 items-center gap-1 border-b px-2 backdrop-blur-md ${appBarBg}`}
      >
        <button
          type="button"
          onClick={
            section !== 'all'
              ? onBackSection
              : currentFolderId
              ? () => onOpenFolder(activeFolder?.parentId ?? null)
              : onOpenDrawer
          }
          aria-label={
            section !== 'all' || currentFolderId ? 'Go back' : 'Open navigation drawer'
          }
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
        >
          <Menu className="h-[22px] w-[22px]" />
        </button>

        {!searchOpen ? (
          <h1 className="flex-1 truncate pl-1 text-[19px] font-semibold tracking-tight">
            {headerTitle}
          </h1>
        ) : (
          <div className="flex flex-1 items-center gap-2 rounded-full bg-white/10 px-3 py-1.5">
            <Search className="h-4 w-4 text-[#9E9E9E] shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search folders & docs..."
              aria-label="Search documents"
              className="w-full bg-transparent text-sm outline-none placeholder:text-[#9E9E9E]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="text-[#9E9E9E] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          aria-label={searchOpen ? 'Close search' : 'Search documents'}
          onClick={() => {
            setSearchOpen((v) => !v);
            if (searchOpen) setSearchQuery('');
          }}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
        >
          {searchOpen ? (
            <X className="h-[21px] w-[21px]" />
          ) : (
            <Search className="h-[21px] w-[21px]" />
          )}
        </button>

        <button
          type="button"
          aria-label="Switch view layout"
          onClick={onCycleViewMode}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
        >
          {viewIcon}
        </button>

        <button
          type="button"
          aria-label="More options"
          onClick={onOpenOverflow}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
        >
          <MoreVertical className="h-[21px] w-[21px]" />
        </button>
      </header>

      {/* Scrollable Content */}
      <main className="flex-1 overflow-y-auto px-3 pb-28 pt-2.5">
        {/* Horizontal scrollable Tag Chips */}
        {settings.tags && section === 'all' && !currentFolderId && (
          <div
            role="tablist"
            aria-label="Document tag filters"
            className="no-scrollbar -mx-3 mb-3 flex items-center gap-2 overflow-x-auto px-3 py-1"
          >
            {tags.map((tag) => {
              const active = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectTag(tag)}
                  className={`shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FFB300] text-black shadow-sm'
                      : isLight
                      ? 'border border-neutral-300 bg-white text-neutral-800 hover:border-neutral-400'
                      : 'border border-white/25 bg-[#121212] text-white/90 hover:border-white/50'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}

        {/* Folder Navigation Breadcrumb Path */}
        {settings.folderNavigationPath && section === 'all' && currentFolderId && (
          <nav
            aria-label="Folder navigation path"
            className="mb-3 flex flex-wrap items-center gap-1 rounded-lg bg-white/[0.04] px-3 py-2 text-[12.5px] text-[#9E9E9E]"
          >
            <button
              type="button"
              onClick={() => onOpenFolder(null)}
              className="hover:text-[#FFB300] font-medium cursor-pointer"
            >
              Home
            </button>
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={crumb.id}>
                <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                <button
                  type="button"
                  onClick={() => onOpenFolder(crumb.id)}
                  className={`cursor-pointer truncate max-w-[120px] ${
                    idx === breadcrumbs.length - 1
                      ? 'text-[#FFB300] font-semibold'
                      : 'hover:text-white'
                  }`}
                >
                  {crumb.name}
                </button>
              </React.Fragment>
            ))}
          </nav>
        )}

        {/* Trash empty banner button */}
        {section === 'trash' && (visibleFolders.length > 0 || visibleDocs.length > 0) && (
          <div className="mb-3 flex items-center justify-between rounded-xl bg-red-500/10 border border-red-500/25 px-3.5 py-2.5 text-xs">
            <span className="text-red-300">Items in Trash can be restored anytime</span>
            <button
              type="button"
              onClick={onEmptyTrash}
              className="font-semibold text-red-400 hover:text-red-300 cursor-pointer whitespace-nowrap ml-2"
            >
              Empty Trash
            </button>
          </div>
        )}

        {/* Collapsible Quick Access section */}
        {settings.quickAccess &&
          section === 'all' &&
          !currentFolderId &&
          !searchQuery &&
          activeTag === 'All docs' &&
          quickAccessDocs.length > 0 && (
            <section className="mb-4">
              <button
                type="button"
                aria-expanded={quickAccessOpen}
                onClick={() => setQuickAccessOpen((v) => !v)}
                className="mb-2 flex w-full items-center justify-between py-1 text-left cursor-pointer"
              >
                <span className="text-[14px] font-semibold text-[#E0E0E0] tracking-tight">
                  Quick Access
                </span>
                {quickAccessOpen ? (
                  <ChevronDown className="h-4 w-4 text-[#9E9E9E]" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-[#9E9E9E]" />
                )}
              </button>

              {quickAccessOpen && (
                <div className="no-scrollbar -mx-3 flex gap-2.5 overflow-x-auto px-3 pb-1">
                  {quickAccessDocs.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => onOpenDocPreview(doc)}
                      className={`group relative flex w-[124px] shrink-0 flex-col overflow-hidden rounded-xl border text-left transition-transform active:scale-[0.98] cursor-pointer ${cardBg}`}
                    >
                      <div className="relative h-[110px] w-full overflow-hidden bg-[#1E1E1E]">
                        <img
                          src={doc.pages[0]}
                          alt={doc.title}
                          referrerPolicy="no-referrer"
                          style={{
                            filter: getFilterCss(doc.filter),
                            transform: `rotate(${doc.rotation}deg)`,
                          }}
                          className="h-full w-full object-cover"
                        />
                        {doc.isNew && (
                          <span className="absolute bottom-1.5 right-1.5 rounded-full bg-[#FFB300] px-1.5 py-0.5 text-[9px] font-bold text-black shadow-sm leading-none">
                            new
                          </span>
                        )}
                      </div>
                      <div className="p-2">
                        <p className="truncate text-[11.5px] font-medium leading-tight">
                          {doc.title}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] font-mono text-[#9E9E9E]">
                          {doc.pages.length} {doc.pages.length === 1 ? 'pg' : 'pgs'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

        {/* Section Header */}
        <div className="mb-2 flex items-center justify-between px-0.5">
          <h2 className="text-[13px] font-medium text-[#9E9E9E]">
            {section === 'favourite'
              ? 'Starred Items'
              : section === 'trash'
              ? 'Deleted Items'
              : activeTag !== 'All docs'
              ? `${activeTag} (${visibleFolders.length + visibleDocs.length})`
              : `Folders & Documents (${visibleFolders.length + visibleDocs.length})`}
          </h2>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#757575]">
            {viewMode === 'grid3' ? '3×3 Grid' : viewMode === 'grid' ? 'Grid' : 'List'}
          </span>
        </div>

        {/* Empty State */}
        {visibleFolders.length === 0 && visibleDocs.length === 0 && (
          <div className={`mt-6 flex flex-col items-center justify-center rounded-2xl border p-8 text-center ${cardBg}`}>
            <FolderOpen className="h-12 w-12 text-[#2196F3]/70 mb-3" />
            <p className="text-[15px] font-semibold">No documents found</p>
            <p className="mt-1 text-[13px] text-[#9E9E9E] max-w-[240px]">
              {searchQuery
                ? `No matches for "${searchQuery}". Try another term.`
                : section === 'trash'
                ? 'Your Trash is empty.'
                : section === 'favourite'
                ? 'Star any folder or document to access it quickly here.'
                : 'Tap the amber camera button below to scan your first document.'}
            </p>
          </div>
        )}

        {/* Folders + Documents Layout (List / Grid / Grid 3X3) */}
        <div
          data-testid="items-container"
          data-view-mode={viewMode}
          className={
            viewMode === 'list'
              ? 'flex flex-col gap-2'
              : viewMode === 'grid'
              ? 'grid grid-cols-2 gap-2.5'
              : 'grid grid-cols-3 gap-2'
          }
        >
          {/* FOLDERS */}
          {visibleFolders.map((folder) => {
            const count = getFolderItemCount(folder.id, documents, folders);
            const isMenuOpen = itemMenu?.type === 'folder' && itemMenu.id === folder.id;

            if (viewMode === 'list') {
              return (
                <div
                  key={folder.id}
                  className={`relative flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${cardBg}`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenFolder(folder.id)}
                    className="flex flex-1 min-w-0 items-center gap-3 text-left cursor-pointer"
                  >
                    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2196F3]/15">
                      <Folder className="h-7 w-7 fill-[#2196F3] text-[#2196F3]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[15px] font-semibold">
                          {folder.name}
                        </span>
                        {folder.isNew && (
                          <span className="shrink-0 rounded-full bg-[#FFB300]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#FFB300] leading-none">
                            new
                          </span>
                        )}
                        {folder.isFavourite && settings.favouriteDocuments && (
                          <Star className="h-3.5 w-3.5 shrink-0 fill-[#FFB300] text-[#FFB300]" />
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[12px] text-[#9E9E9E]">
                        <span>{formatShortDate(folder.updatedAt)}</span>
                        <span className="inline-flex min-w-[26px] items-center justify-center rounded border border-[#9E9E9E]/50 px-1.5 py-0.2 font-mono text-[11px] tabular-nums text-[#E0E0E0]">
                          {count}
                        </span>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    aria-label={`Actions for ${folder.name}`}
                    onClick={() =>
                      setItemMenu(isMenuOpen ? null : { type: 'folder', id: folder.id })
                    }
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#9E9E9E] hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <MoreVertical className="h-[18px] w-[18px]" />
                  </button>

                  {isMenuOpen && (
                    <ItemActionPopover
                      type="folder"
                      isTrashed={Boolean(folder.isTrashed)}
                      isFavourite={folder.isFavourite}
                      onClose={() => setItemMenu(null)}
                      onPrimary={() => {
                        onOpenFolder(folder.id);
                        setItemMenu(null);
                      }}
                      onRename={() => {
                        onRenameItem('folder', folder.id, folder.name);
                        setItemMenu(null);
                      }}
                      onToggleFav={() => {
                        onToggleFolderFavourite(folder.id);
                        setItemMenu(null);
                      }}
                      onExportPdf={() => {
                        onExportFolderPdf(folder);
                        setItemMenu(null);
                      }}
                      onTrash={() => {
                        onTrashFolder(folder.id);
                        setItemMenu(null);
                      }}
                      onRestore={() => {
                        onRestoreFolder(folder.id);
                        setItemMenu(null);
                      }}
                      onPermanentDelete={() => {
                        onPermanentDeleteFolder(folder.id);
                        setItemMenu(null);
                      }}
                    />
                  )}
                </div>
              );
            }

            // Grid / Grid 3X3 folder card
            const compact = viewMode === 'grid3';
            return (
              <div
                key={folder.id}
                className={`relative flex flex-col overflow-hidden rounded-xl border ${cardBg} ${
                  compact ? 'p-2' : 'p-3'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onOpenFolder(folder.id)}
                  className="flex flex-1 flex-col items-start text-left cursor-pointer w-full min-w-0"
                >
                  <div className="flex w-full items-start justify-between">
                    <Folder
                      className={`${
                        compact ? 'h-8 w-8' : 'h-11 w-11'
                      } fill-[#2196F3] text-[#2196F3]`}
                    />
                    <span className="inline-flex min-w-[22px] items-center justify-center rounded border border-[#9E9E9E]/50 px-1 font-mono text-[10px] tabular-nums text-[#E0E0E0]">
                      {count}
                    </span>
                  </div>
                  <p
                    className={`mt-2 w-full truncate font-semibold ${
                      compact ? 'text-[11.5px]' : 'text-[13.5px]'
                    }`}
                  >
                    {folder.name}
                  </p>
                  {!compact && (
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#9E9E9E]">
                      <span className="truncate">{formatShortDate(folder.updatedAt)}</span>
                      {folder.isNew && (
                        <span className="rounded-full bg-[#FFB300]/20 px-1.5 py-0.2 text-[9px] font-semibold text-[#FFB300]">
                          new
                        </span>
                      )}
                    </div>
                  )}
                </button>
              </div>
            );
          })}

          {/* DOCUMENTS */}
          {visibleDocs.map((doc) => {
            const selected = selectedIds.includes(doc.id);
            const isMenuOpen = itemMenu?.type === 'doc' && itemMenu.id === doc.id;

            if (viewMode === 'list') {
              return (
                <div
                  key={doc.id}
                  className={`relative flex items-center gap-3 rounded-xl border px-3 py-2 transition-colors ${
                    selected
                      ? 'border-[#FFB300] bg-[#FFB300]/10'
                      : cardBg
                  }`}
                >
                  {selectionMode && (
                    <button
                      type="button"
                      aria-label={`Select ${doc.title}`}
                      onClick={() => onToggleSelectItem(doc.id)}
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#FFB300] bg-[#FFB300] text-black'
                          : 'border-[#9E9E9E] bg-transparent'
                      }`}
                    >
                      {selected && <Check className="h-4 w-4 stroke-[3]" />}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      selectionMode ? onToggleSelectItem(doc.id) : onOpenDocPreview(doc)
                    }
                    className="flex flex-1 min-w-0 items-center gap-3 text-left cursor-pointer"
                  >
                    <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[#1E1E1E] border border-white/10">
                      <img
                        src={doc.pages[0]}
                        alt={doc.title}
                        referrerPolicy="no-referrer"
                        style={{
                          filter: getFilterCss(doc.filter),
                          transform: `rotate(${doc.rotation}deg)`,
                        }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[14.5px] font-semibold">
                          {doc.title}
                        </span>
                        {doc.isNew && (
                          <span className="shrink-0 rounded-full bg-[#FFB300]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#FFB300] leading-none">
                            new
                          </span>
                        )}
                        {doc.isFavourite && settings.favouriteDocuments && (
                          <Star className="h-3.5 w-3.5 shrink-0 fill-[#FFB300] text-[#FFB300]" />
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[12px] text-[#9E9E9E]">
                        <span>{formatShortDate(doc.updatedAt)}</span>
                        <span className="inline-flex min-w-[24px] items-center justify-center rounded border border-[#9E9E9E]/50 px-1 font-mono text-[10.5px] tabular-nums text-[#E0E0E0]">
                          {doc.pages.length}
                        </span>
                        <span className="font-mono text-[11px]">{doc.sizeLabel}</span>
                      </div>
                    </div>
                  </button>

                  {!selectionMode && (
                    <button
                      type="button"
                      aria-label={`Actions for ${doc.title}`}
                      onClick={() =>
                        setItemMenu(isMenuOpen ? null : { type: 'doc', id: doc.id })
                      }
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#9E9E9E] hover:bg-white/10 hover:text-white cursor-pointer"
                    >
                      <MoreVertical className="h-[18px] w-[18px]" />
                    </button>
                  )}

                  {isMenuOpen && (
                    <ItemActionPopover
                      type="doc"
                      isTrashed={Boolean(doc.isTrashed)}
                      isFavourite={doc.isFavourite}
                      onClose={() => setItemMenu(null)}
                      onPrimary={() => {
                        onOpenDocPreview(doc);
                        setItemMenu(null);
                      }}
                      onRename={() => {
                        onRenameItem('doc', doc.id, doc.title);
                        setItemMenu(null);
                      }}
                      onToggleFav={() => {
                        onToggleDocFavourite(doc.id);
                        setItemMenu(null);
                      }}
                      onExportPdf={() => {
                        onExportSingleDocPdf(doc);
                        setItemMenu(null);
                      }}
                      onDownloadJpg={() => {
                        onDownloadDocJpg(doc);
                        setItemMenu(null);
                      }}
                      onTrash={() => {
                        onTrashDoc(doc.id);
                        setItemMenu(null);
                      }}
                      onRestore={() => {
                        onRestoreDoc(doc.id);
                        setItemMenu(null);
                      }}
                      onPermanentDelete={() => {
                        onPermanentDeleteDoc(doc.id);
                        setItemMenu(null);
                      }}
                    />
                  )}
                </div>
              );
            }

            // Grid & Grid 3X3 document card
            const compact = viewMode === 'grid3';
            return (
              <div
                key={doc.id}
                className={`relative flex flex-col overflow-hidden rounded-xl border transition-colors ${
                  selected ? 'border-[#FFB300] ring-1 ring-[#FFB300]' : ''
                } ${cardBg}`}
              >
                <button
                  type="button"
                  onClick={() =>
                    selectionMode ? onToggleSelectItem(doc.id) : onOpenDocPreview(doc)
                  }
                  className="flex flex-1 flex-col text-left cursor-pointer"
                >
                  <div
                    className={`relative w-full overflow-hidden bg-[#1E1E1E] ${
                      compact ? 'h-24' : 'h-36'
                    }`}
                  >
                    <img
                      src={doc.pages[0]}
                      alt={doc.title}
                      referrerPolicy="no-referrer"
                      style={{
                        filter: getFilterCss(doc.filter),
                        transform: `rotate(${doc.rotation}deg)`,
                      }}
                      className="h-full w-full object-cover"
                    />
                    {selectionMode && (
                      <span
                        className={`absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded border ${
                          selected
                            ? 'border-[#FFB300] bg-[#FFB300] text-black'
                            : 'border-white bg-black/50'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                    )}
                    {doc.isNew && !selectionMode && (
                      <span className="absolute right-1.5 top-1.5 rounded-full bg-[#FFB300] px-1.5 py-0.5 text-[9px] font-bold text-black leading-none">
                        new
                      </span>
                    )}
                  </div>
                  <div className={compact ? 'p-1.5' : 'p-2.5'}>
                    <p
                      className={`truncate font-semibold ${
                        compact ? 'text-[11px]' : 'text-[13px]'
                      }`}
                    >
                      {doc.title}
                    </p>
                    {!compact && (
                      <div className="mt-1 flex items-center justify-between text-[11px] text-[#9E9E9E]">
                        <span>{formatShortDate(doc.updatedAt)}</span>
                        <span className="rounded border border-[#9E9E9E]/50 px-1 font-mono text-[10px] tabular-nums text-[#E0E0E0]">
                          {doc.pages.length}
                        </span>
                      </div>
                    )}
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </main>

      {/* Bottom Multi-Select Action Bar */}
      {selectionMode && (
        <div className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-white/10 bg-[#1A1A1A] px-3 py-3 text-white shadow-2xl animate-sheet">
          <div className="mb-2 flex items-center justify-between text-xs text-[#9E9E9E]">
            <span className="font-mono tabular-nums text-white font-semibold">
              {selectedIds.length} selected
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectAll(allVisibleDocIds)}
                className="font-medium text-[#FFB300] hover:underline cursor-pointer"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={onCancelSelect}
                className="font-medium text-[#9E9E9E] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={onExportSelectedPdf}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#FFB300] px-4 py-2.5 text-sm font-semibold text-black disabled:opacity-40 cursor-pointer"
            >
              <FileDown className="h-4 w-4" />
              <span>Export PDF</span>
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={onDeleteSelected}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-red-600/20 border border-red-500/40 px-4 py-2.5 text-sm font-medium text-red-300 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              <span>Trash</span>
            </button>
          </div>
        </div>
      )}

      {/* Dual Floating Action Button (Amber Pill: Camera + Gallery) */}
      {!selectionMode && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-30 w-full max-w-[430px] -translate-x-1/2 px-5 flex justify-end">
          <div className="pointer-events-auto flex items-center overflow-hidden rounded-full bg-[#FFB300] text-black shadow-[0_8px_24px_rgba(255,179,0,0.35)]">
            <button
              type="button"
              onClick={onOpenCamera}
              aria-label="Open Camera Scanner"
              className="flex h-14 w-14 items-center justify-center hover:bg-[#FFC107] active:scale-95 transition cursor-pointer"
            >
              <Camera className="h-6 w-6 stroke-[2.2]" />
            </button>
            <span className="h-7 w-[1px] bg-black/20" aria-hidden="true" />
            <button
              type="button"
              onClick={onOpenGalleryUpload}
              aria-label="Upload from Gallery"
              className="flex h-14 w-14 items-center justify-center hover:bg-[#FFC107] active:scale-95 transition cursor-pointer"
            >
              <ImageIcon className="h-[22px] w-[22px] stroke-[2.2]" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface ItemActionPopoverProps {
  type: 'folder' | 'doc';
  isTrashed: boolean;
  isFavourite: boolean;
  onClose: () => void;
  onPrimary: () => void;
  onRename: () => void;
  onToggleFav: () => void;
  onExportPdf: () => void;
  onDownloadJpg?: () => void;
  onTrash: () => void;
  onRestore: () => void;
  onPermanentDelete: () => void;
}

const ItemActionPopover: React.FC<ItemActionPopoverProps> = ({
  type,
  isTrashed,
  isFavourite,
  onClose,
  onPrimary,
  onRename,
  onToggleFav,
  onExportPdf,
  onDownloadJpg,
  onTrash,
  onRestore,
  onPermanentDelete,
}) => {
  const cls =
    'flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-[13.5px] text-white hover:bg-white/10 cursor-pointer';

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        role="menu"
        className="absolute right-2 top-11 z-50 w-44 overflow-hidden rounded-xl bg-[#242424] py-1 shadow-2xl border border-white/10 animate-pop"
      >
        {!isTrashed ? (
          <>
            <button type="button" role="menuitem" className={cls} onClick={onPrimary}>
              <FolderOpen className="h-4 w-4 text-[#2196F3]" />
              <span>{type === 'folder' ? 'Open' : 'View'}</span>
            </button>
            <button type="button" role="menuitem" className={cls} onClick={onRename}>
              <Pencil className="h-4 w-4 text-[#9E9E9E]" />
              <span>Rename</span>
            </button>
            <button type="button" role="menuitem" className={cls} onClick={onToggleFav}>
              <Star
                className={`h-4 w-4 ${
                  isFavourite ? 'fill-[#FFB300] text-[#FFB300]' : 'text-[#9E9E9E]'
                }`}
              />
              <span>{isFavourite ? 'Unfavourite' : 'Favourite'}</span>
            </button>
            <button type="button" role="menuitem" className={cls} onClick={onExportPdf}>
              <FileDown className="h-4 w-4 text-[#FFB300]" />
              <span>Export PDF</span>
            </button>
            {onDownloadJpg && (
              <button type="button" role="menuitem" className={cls} onClick={onDownloadJpg}>
                <Download className="h-4 w-4 text-emerald-400" />
                <span>Save JPG</span>
              </button>
            )}
            <div className="my-1 border-t border-white/10" />
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-[13.5px] text-red-400 hover:bg-red-500/15 cursor-pointer"
              onClick={onTrash}
            >
              <Trash2 className="h-4 w-4" />
              <span>Move to Trash</span>
            </button>
          </>
        ) : (
          <>
            <button type="button" role="menuitem" className={cls} onClick={onRestore}>
              <RotateCcw className="h-4 w-4 text-emerald-400" />
              <span>Restore</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-[13.5px] text-red-400 hover:bg-red-500/15 cursor-pointer"
              onClick={onPermanentDelete}
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete Forever</span>
            </button>
          </>
        )}
      </div>
    </>
  );
};
