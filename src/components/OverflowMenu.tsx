import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  CheckSquare,
  ChevronRight,
  CreditCard,
  FileImage,
  FileText,
  FolderPlus,
  Grid2x2,
  Grid3x3,
  Image as ImageIcon,
  Import,
  List,
  RefreshCw,
  UserSquare2,
  Wrench,
} from 'lucide-react';
import { SortOption, ViewMode } from '../types/scanner';

type MenuSubView = 'root' | 'import' | 'sort' | 'view';

interface OverflowMenuProps {
  open: boolean;
  onClose: () => void;
  viewMode: ViewMode;
  sortBy: SortOption;
  onChangeViewMode: (mode: ViewMode) => void;
  onChangeSort: (sort: SortOption) => void;
  onEnterSelect: () => void;
  onCreateFolder: () => void;
  onSyncNow: () => void;
  onOpenPdfTools: () => void;
  onOpenExportChoice: () => void;
  onImportAction: (kind: 'pdf' | 'gallery' | 'passport' | 'idcard') => void;
}

export const OverflowMenu: React.FC<OverflowMenuProps> = ({
  open,
  onClose,
  viewMode,
  sortBy,
  onChangeViewMode,
  onChangeSort,
  onEnterSelect,
  onCreateFolder,
  onSyncNow,
  onOpenPdfTools,
  onOpenExportChoice,
  onImportAction,
}) => {
  const [subView, setSubView] = useState<MenuSubView>('root');

  useEffect(() => {
    if (open) {
      setSubView('root');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const rowClass =
    'flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[15px] text-white hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-center bg-black/40 animate-fade"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[430px] pointer-events-none">
        <div
          role="menu"
          aria-label="More options"
          className="pointer-events-auto absolute right-2 top-14 w-56 overflow-hidden rounded-xl bg-[#1E1E1E] py-1.5 text-white shadow-2xl border border-white/10 animate-pop"
        >
          {subView === 'root' && (
            <>
              <button
                type="button"
                role="menuitem"
                className={rowClass}
                onClick={() => {
                  onOpenExportChoice();
                  onClose();
                }}
              >
                <span className="flex items-center gap-3">
                  <FileImage className="h-[18px] w-[18px] text-[#9E9E9E]" />
                  <span>PDF / JPG</span>
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                className={rowClass}
                onClick={() => setSubView('import')}
              >
                <span className="flex items-center gap-3">
                  <Import className="h-[18px] w-[18px] text-[#9E9E9E]" />
                  <span>Import</span>
                </span>
                <ChevronRight className="h-4 w-4 text-[#9E9E9E]" />
              </button>

              <button
                type="button"
                role="menuitem"
                className={rowClass}
                onClick={() => {
                  onOpenPdfTools();
                  onClose();
                }}
              >
                <span className="flex items-center gap-3">
                  <Wrench className="h-[18px] w-[18px] text-[#9E9E9E]" />
                  <span>PDF Tools</span>
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                className={rowClass}
                onClick={() => setSubView('sort')}
              >
                <span className="flex items-center gap-3">
                  <ArrowUpDown className="h-[18px] w-[18px] text-[#9E9E9E]" />
                  <span>Sort By</span>
                </span>
                <ChevronRight className="h-4 w-4 text-[#9E9E9E]" />
              </button>

              <button
                type="button"
                role="menuitem"
                className={rowClass}
                onClick={() => {
                  onEnterSelect();
                  onClose();
                }}
              >
                <span className="flex items-center gap-3">
                  <CheckSquare className="h-[18px] w-[18px] text-[#9E9E9E]" />
                  <span>Select</span>
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                className={rowClass}
                onClick={() => {
                  onCreateFolder();
                  onClose();
                }}
              >
                <span className="flex items-center gap-3">
                  <FolderPlus className="h-[18px] w-[18px] text-[#9E9E9E]" />
                  <span>Create Folder</span>
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                className={rowClass}
                onClick={() => {
                  onSyncNow();
                  onClose();
                }}
              >
                <span className="flex items-center gap-3">
                  <RefreshCw className="h-[18px] w-[18px] text-[#9E9E9E]" />
                  <span>Sync now</span>
                </span>
              </button>

              <div className="my-1 border-t border-white/10" />

              <button
                type="button"
                role="menuitem"
                className={rowClass}
                onClick={() => setSubView('view')}
              >
                <span className="flex items-center gap-3">
                  <Grid2x2 className="h-[18px] w-[18px] text-[#9E9E9E]" />
                  <span>View Mode</span>
                </span>
                <ChevronRight className="h-4 w-4 text-[#9E9E9E]" />
              </button>
            </>
          )}

          {subView === 'import' && (
            <>
              <button
                type="button"
                className="flex w-full items-center gap-2 border-b border-white/10 px-4 py-2.5 text-sm font-semibold text-[#FFB300] hover:bg-white/5 cursor-pointer"
                onClick={() => setSubView('root')}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Import</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={rowClass}
                onClick={() => {
                  onImportAction('pdf');
                  onClose();
                }}
              >
                <span className="flex items-center gap-3">
                  <FileText className="h-[18px] w-[18px] text-red-400" />
                  <span>PDF</span>
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={rowClass}
                onClick={() => {
                  onImportAction('gallery');
                  onClose();
                }}
              >
                <span className="flex items-center gap-3">
                  <ImageIcon className="h-[18px] w-[18px] text-emerald-400" />
                  <span>Gallery</span>
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={rowClass}
                onClick={() => {
                  onImportAction('passport');
                  onClose();
                }}
              >
                <span className="flex items-center gap-3">
                  <UserSquare2 className="h-[18px] w-[18px] text-sky-400" />
                  <span>Passport Photo</span>
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={rowClass}
                onClick={() => {
                  onImportAction('idcard');
                  onClose();
                }}
              >
                <span className="flex items-center gap-3">
                  <CreditCard className="h-[18px] w-[18px] text-[#FFB300]" />
                  <span>Photo ID Card</span>
                </span>
              </button>
            </>
          )}

          {subView === 'sort' && (
            <>
              <button
                type="button"
                className="flex w-full items-center gap-2 border-b border-white/10 px-4 py-2.5 text-sm font-semibold text-[#FFB300] hover:bg-white/5 cursor-pointer"
                onClick={() => setSubView('root')}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Sort By</span>
              </button>
              {(
                [
                  { id: 'date_desc', label: 'Date (Newest)' },
                  { id: 'date_asc', label: 'Date (Oldest)' },
                  { id: 'name_asc', label: 'Name (A–Z)' },
                  { id: 'count_desc', label: 'Item Count' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="menuitem"
                  className={rowClass}
                  onClick={() => {
                    onChangeSort(opt.id);
                    onClose();
                  }}
                >
                  <span>{opt.label}</span>
                  {sortBy === opt.id && <Check className="h-4 w-4 text-[#FFB300]" />}
                </button>
              ))}
            </>
          )}

          {subView === 'view' && (
            <>
              <button
                type="button"
                className="flex w-full items-center gap-2 border-b border-white/10 px-4 py-2.5 text-sm font-semibold text-[#FFB300] hover:bg-white/5 cursor-pointer"
                onClick={() => setSubView('root')}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>View Mode</span>
              </button>
              {(
                [
                  { id: 'grid', label: 'Grid', icon: Grid2x2 },
                  { id: 'grid3', label: 'Grid 3X3', icon: Grid3x3 },
                  { id: 'list', label: 'List', icon: List },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="menuitem"
                    className={rowClass}
                    onClick={() => {
                      onChangeViewMode(opt.id);
                      onClose();
                    }}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-[18px] w-[18px] text-[#9E9E9E]" />
                      <span>{opt.label}</span>
                    </span>
                    {viewMode === opt.id && <Check className="h-4 w-4 text-[#FFB300]" />}
                  </button>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
