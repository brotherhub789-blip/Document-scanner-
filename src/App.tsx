import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileDown, Image as ImageIcon, WifiOff } from 'lucide-react';
import {
  ActiveDrawerSection,
  AppScreen,
  AppStateData,
  CameraMode,
  ColorFilter,
  DEFAULT_SETTINGS,
  DocItem,
  DocumentEditState,
  FolderItem,
  ScannerSettings,
  SortOption,
  ViewMode,
  createDefaultEditState,
} from './types/scanner';
import {
  formatDocumentTemplateName,
  nextUniqueFolderName,
} from './utils/scannerLogic';
import { exportBackupJson, loadAppState, saveAppState } from './utils/storage';
import {
  downloadEditedImageAsJpg,
  downloadImageAsJpg,
  exportDocumentsToPdf,
} from './utils/pdfExport';
import { formatSizeLabelFromKB, renderEditedPageToDataUrl } from './utils/editorCanvas';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { HomeScreen } from './components/HomeScreen';
import { NavigationDrawer } from './components/NavigationDrawer';
import { OverflowMenu } from './components/OverflowMenu';
import { CameraScreen } from './components/CameraScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { CropPerspectiveScreen } from './components/CropPerspectiveScreen';
import { DocumentEditorScreen } from './components/DocumentEditorScreen';
import { DocumentPreviewScreen } from './components/DocumentPreviewScreen';
import { SaveCompressSheet, SaveExportOptions } from './components/SaveCompressSheet';
import {
  HeaderFooterSettingsScreen,
  PdfOptionsSheet,
  PrintPreviewScreen,
} from './components/PrintAndPdfSettings';
import { BlueDialog } from './components/BlueDialog';
import {
  HelpFaqDialog,
  ManageTagsDialog,
  PdfToolsDialog,
  QrGeneratorDialog,
  SignaturePadDialog,
  SupportDialog,
} from './components/ToolModals';

export default function App() {
  const [data, setData] = useState<AppStateData>(() => loadAppState());
  const [screen, setScreen] = useState<AppScreen>(() =>
    loadAppState().settings.cameraAsHome ? 'camera' : 'home'
  );
  const [cameraInitialMode, setCameraInitialMode] = useState<CameraMode>('Document');
  const [activeTag, setActiveTag] = useState<string>('All docs');
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [drawerSection, setDrawerSection] = useState<ActiveDrawerSection>('all');

  // Overlays & menus
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [overflowOpen, setOverflowOpen] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [activePageIndex, setActivePageIndex] = useState<number>(0);

  // Pending Crop workflow state
  const [pendingCrop, setPendingCrop] = useState<{
    images: string[];
    currentIndex: number;
    croppedPages: string[];
    meta?: string;
    mode: CameraMode;
    filter: ColorFilter;
    rotation: number;
    appendToDocId?: string;
  } | null>(null);

  // Save & Compress / PDF Options sheets
  const [saveSheetState, setSaveSheetState] = useState<{
    open: boolean;
    thumbnailUrl: string;
    baseSizeKB: number;
  }>({ open: false, thumbnailUrl: '', baseSizeKB: 120 });
  const [pdfOptionsOpen, setPdfOptionsOpen] = useState(false);
  const [hfReturnScreen, setHfReturnScreen] = useState<AppScreen>('preview');

  // Dialogs
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [folderNameDraft, setFolderNameDraft] = useState('');
  const [renameTarget, setRenameTarget] = useState<{
    type: 'folder' | 'doc';
    id: string;
    name: string;
  } | null>(null);
  const [signInOpen, setSignInOpen] = useState(false);
  const [emailDraft, setEmailDraft] = useState('');
  const [manageTagsOpen, setManageTagsOpen] = useState(false);
  const [pdfToolsOpen, setPdfToolsOpen] = useState(false);
  const [signatureOpen, setSignatureOpen] = useState(false);
  const [qrGenOpen, setQrGenOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [exportChoiceOpen, setExportChoiceOpen] = useState(false);

  // Toast message
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const sideDocInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const isOnline = useOnlineStatus();

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  };

  // Persist to localStorage on every state update
  useEffect(() => {
    saveAppState(data);
  }, [data]);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const html = document.documentElement;
    if (data.settings.theme === 'light') {
      html.classList.remove('dark');
    } else {
      html.classList.add('dark');
    }
  }, [data.settings.theme]);

  const favouriteCount = useMemo(
    () =>
      data.folders.filter((f) => !f.isTrashed && f.isFavourite).length +
      data.documents.filter((d) => !d.isTrashed && d.isFavourite).length,
    [data.folders, data.documents]
  );

  const trashCount = useMemo(
    () =>
      data.folders.filter((f) => f.isTrashed).length +
      data.documents.filter((d) => d.isTrashed).length,
    [data.folders, data.documents]
  );

  const activeDoc = useMemo(
    () => data.documents.find((d) => d.id === activeDocId) || null,
    [data.documents, activeDocId]
  );

  const lastThumbnail = useMemo(() => {
    const latest = data.documents.find((d) => !d.isTrashed);
    return latest?.pages[0] || null;
  }, [data.documents]);

  // Actions
  const updateSettings = (patch: Partial<ScannerSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = folderNameDraft.trim();
    if (!raw) return;
    const uniqueName = nextUniqueFolderName(raw, data.folders);
    const now = new Date().toISOString();
    const newFolder: FolderItem = {
      id: `folder-${Date.now()}`,
      name: uniqueName,
      parentId: currentFolderId,
      createdAt: now,
      updatedAt: now,
      tags: activeTag !== 'All docs' ? [activeTag] : [],
      isFavourite: false,
      isNew: true,
    };
    setData((prev) => ({
      ...prev,
      folders: [newFolder, ...prev.folders],
    }));
    setFolderNameDraft('');
    setCreateFolderOpen(false);
    showToast(`Folder "${uniqueName}" created`);
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget) return;
    const cleaned = renameTarget.name.trim();
    if (!cleaned) return;
    const now = new Date().toISOString();
    if (renameTarget.type === 'folder') {
      setData((prev) => ({
        ...prev,
        folders: prev.folders.map((f) =>
          f.id === renameTarget.id ? { ...f, name: cleaned, updatedAt: now } : f
        ),
      }));
    } else {
      setData((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === renameTarget.id ? { ...d, title: cleaned, updatedAt: now } : d
        ),
      }));
    }
    setRenameTarget(null);
    showToast('Renamed successfully');
  };

  const handleGalleryFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const imageDataUrls: string[] = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const url = await new Promise<string | null>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });
      if (url) imageDataUrls.push(url);
    }

    if (imageDataUrls.length > 0) {
      setPendingCrop({
        images: imageDataUrls,
        currentIndex: 0,
        croppedPages: [],
        mode: 'Document',
        filter: data.settings.defaultColorFilter,
        rotation: 0,
      });
      setScreen('crop');
    }
    e.target.value = '';
  };

  const handleSideDocFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeDoc) {
      e.target.value = '';
      return;
    }
    const url = await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
    if (url) {
      setPendingCrop({
        images: [url],
        currentIndex: 0,
        croppedPages: [],
        mode: 'Document',
        filter: activeDoc.filter,
        rotation: 0,
        appendToDocId: activeDoc.id,
      });
      setScreen('crop');
    }
    e.target.value = '';
  };

  const handleBackupImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<AppStateData>;
        if (Array.isArray(parsed.folders) && Array.isArray(parsed.documents)) {
          setData((prev) => ({
            ...prev,
            folders: parsed.folders!,
            documents: parsed.documents!,
            tags: Array.isArray(parsed.tags) ? parsed.tags : prev.tags,
            settings: parsed.settings
              ? {
                  ...prev.settings,
                  ...parsed.settings,
                  headerFooter: {
                    ...prev.settings.headerFooter,
                    ...(parsed.settings.headerFooter || {}),
                    margins: {
                      ...prev.settings.headerFooter.margins,
                      ...(parsed.settings.headerFooter?.margins || {}),
                    },
                  },
                }
              : prev.settings,
          }));
          showToast('Backup restored successfully');
        } else {
          showToast('Invalid backup file format');
        }
      } catch {
        showToast('Could not read backup file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCaptureComplete = (payload: {
    dataUrl: string;
    mode: CameraMode;
    filter: ColorFilter;
    rotation: number;
    meta?: string;
  }) => {
    setPendingCrop({
      images: [payload.dataUrl],
      currentIndex: 0,
      croppedPages: [],
      mode: payload.mode,
      filter: payload.filter,
      rotation: payload.rotation,
      meta: payload.meta,
    });
    setScreen('crop');
  };

  const handleCropConfirm = (croppedDataUrl: string, rotationDeg: number) => {
    if (!pendingCrop) return;
    const nextCropped = [...pendingCrop.croppedPages, croppedDataUrl];

    if (pendingCrop.currentIndex + 1 < pendingCrop.images.length) {
      setPendingCrop({
        ...pendingCrop,
        currentIndex: pendingCrop.currentIndex + 1,
        croppedPages: nextCropped,
      });
      return;
    }

    const now = new Date().toISOString();
    if (pendingCrop.appendToDocId) {
      const targetId = pendingCrop.appendToDocId;
      let nextPageIdx = 0;
      setData((prev) => ({
        ...prev,
        documents: prev.documents.map((d) => {
          if (d.id !== targetId) return d;
          nextPageIdx = d.pages.length;
          return {
            ...d,
            pages: [...d.pages, ...nextCropped],
            updatedAt: now,
          };
        }),
      }));
      setPendingCrop(null);
      setActiveDocId(targetId);
      setActivePageIndex(nextPageIdx);
      setScreen('editor');
      showToast('Added page to document');
      return;
    }

    const prefix = formatDocumentTemplateName(data.settings.documentTemplateName);
    const title = pendingCrop.meta ? `${prefix} (${pendingCrop.meta})` : `${prefix}`;
    const approxKB = Math.max(24, Math.round((croppedDataUrl.length * 0.75) / 1024));
    const newDoc: DocItem = {
      id: `doc-${Date.now()}`,
      title,
      folderId: currentFolderId,
      tags:
        pendingCrop.mode === 'ID Card'
          ? ['ID Card']
          : activeTag !== 'All docs'
          ? [activeTag]
          : [],
      createdAt: now,
      updatedAt: now,
      pages: nextCropped,
      isFavourite: false,
      isNew: true,
      filter: pendingCrop.filter,
      rotation: rotationDeg,
      sizeLabel: formatSizeLabelFromKB(approxKB * nextCropped.length),
      ocrText:
        pendingCrop.mode === 'OCR Text'
          ? `Extracted (${pendingCrop.meta || data.settings.ocrLanguage}): Sample document scan text ready for copy.`
          : undefined,
      editState: createDefaultEditState(pendingCrop.filter),
    };

    setData((prev) => ({
      ...prev,
      documents: [newDoc, ...prev.documents],
    }));

    setPendingCrop(null);
    setActiveDocId(newDoc.id);
    setActivePageIndex(0);
    setScreen('editor');
  };

  const handleSaveEditorChanges = async (
    docId: string,
    editState: DocumentEditState,
    rotation: number
  ) => {
    const legacyFilter: ColorFilter =
      editState.filterId === 'bw' ||
      editState.filterId === 'sharp_black' ||
      editState.filterId === 'carbon_black' ||
      editState.filterId === 'ocv_black'
        ? 'bw'
        : editState.filterId === 'gray'
        ? 'grayscale'
        : editState.filterId === 'original'
        ? 'original'
        : 'magic';

    const target = data.documents.find((d) => d.id === docId);
    let updatedSizeLabel = target?.sizeLabel || '120 KB';
    if (target?.pages[0]) {
      try {
        const res = await renderEditedPageToDataUrl(target.pages[0], editState, rotation, 0.86, 1200);
        updatedSizeLabel = formatSizeLabelFromKB(res.approxKB * target.pages.length);
      } catch {
        // Keep existing label if canvas unavailable
      }
    }

    setData((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === docId
          ? {
              ...d,
              editState,
              rotation,
              filter: legacyFilter,
              sizeLabel: updatedSizeLabel,
              updatedAt: new Date().toISOString(),
            }
          : d
      ),
    }));

    setScreen('preview');
    showToast('Edits applied');
  };

  const handleExecuteSaveSheet = async (opts: SaveExportOptions) => {
    if (!activeDoc) return;
    setSaveSheetState((s) => ({ ...s, open: false }));

    if (opts.fileName !== activeDoc.title) {
      setData((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === activeDoc.id ? { ...d, title: opts.fileName, updatedAt: new Date().toISOString() } : d
        ),
      }));
    }

    const docToSave: DocItem = { ...activeDoc, title: opts.fileName };

    if (opts.passwordEnabled && opts.password.trim()) {
      showToast('Password noted (standard PDF download)');
    }

    if (opts.destination === 'cloud') {
      updateSettings({ lastSyncedAt: new Date().toISOString() });
      showToast('Saved to cloud sync queue');
      return;
    }

    if (opts.destination === 'email') {
      if (opts.format === 'pdf') {
        await handleExportPdf([docToSave], opts.fileName, opts.jpegQuality, opts.targetMaxDim, opts.searchableOcr);
      } else {
        await downloadEditedImageAsJpg(docToSave, {
          fileName: opts.fileName,
          jpegQuality: opts.jpegQuality,
          targetMaxDim: opts.targetMaxDim,
          longImage: opts.createLongImage,
        });
      }
      showToast(`Prepared "${opts.fileName}" for email`);
      return;
    }

    if (opts.format === 'jpg' || opts.createLongImage) {
      await downloadEditedImageAsJpg(docToSave, {
        fileName: opts.fileName,
        jpegQuality: opts.jpegQuality,
        targetMaxDim: opts.targetMaxDim,
        longImage: opts.createLongImage,
      });
      showToast(opts.createLongImage ? 'Saved Long Image JPG' : 'Saved JPG');
      return;
    }

    await handleExportPdf(
      [docToSave],
      opts.fileName,
      opts.jpegQuality,
      opts.targetMaxDim,
      opts.searchableOcr
    );
    if (opts.createZip) {
      showToast('Exported PDF (ZIP packaging ready)');
    }
  };

  const handleExportPdf = async (
    docs: DocItem[],
    fileName?: string,
    jpegQuality?: number,
    targetMaxDim?: number,
    includeOcrText?: boolean
  ) => {
    if (docs.length === 0) {
      showToast('No documents to export');
      return;
    }
    try {
      showToast('Generating PDF...');
      const res = await exportDocumentsToPdf(docs, data.settings, {
        fileName,
        jpegQuality,
        targetMaxDim,
        includeOcrText,
      });
      showToast(`Exported ${res.fileName} (${res.pageCount} pg)`);
    } catch {
      showToast('PDF export failed — please try again');
    }
  };

  const cycleViewMode = () => {
    const order: ViewMode[] = ['list', 'grid', 'grid3'];
    const next = order[(order.indexOf(data.viewMode) + 1) % order.length];
    setData((prev) => ({ ...prev, viewMode: next }));
    showToast(`View: ${next === 'grid3' ? 'Grid 3X3' : next === 'grid' ? 'Grid' : 'List'}`);
  };

  const handleSyncNow = () => {
    const ts = new Date().toISOString();
    updateSettings({ lastSyncedAt: ts });
    showToast('All documents synced locally');
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#060606] flex justify-center">
      {/* Hidden File Inputs */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleGalleryFiles}
        className="hidden"
      />
      <input
        ref={sideDocInputRef}
        type="file"
        accept="image/*"
        onChange={handleSideDocFile}
        className="hidden"
      />
      <input
        ref={backupInputRef}
        type="file"
        accept="application/json"
        onChange={handleBackupImport}
        className="hidden"
      />

      {/* Android Smartphone-sized App Shell */}
      <div className="relative w-full max-w-[430px] min-h-[100dvh] bg-black shadow-2xl md:border-x md:border-[#1E1E1E] overflow-x-clip">
        {screen === 'home' && (
          <HomeScreen
            folders={data.folders}
            documents={data.documents}
            tags={data.tags}
            activeTag={activeTag}
            currentFolderId={currentFolderId}
            section={drawerSection}
            viewMode={data.viewMode}
            sortBy={data.sortBy}
            settings={data.settings}
            selectionMode={selectionMode}
            selectedIds={selectedIds}
            onOpenDrawer={() => setDrawerOpen(true)}
            onOpenOverflow={() => setOverflowOpen(true)}
            onCycleViewMode={cycleViewMode}
            onSelectTag={(tag) => {
              setActiveTag(tag);
              setCurrentFolderId(null);
            }}
            onOpenFolder={(id) => {
              setCurrentFolderId(id);
              setSelectionMode(false);
              setSelectedIds([]);
            }}
            onBackSection={() => setDrawerSection('all')}
            onOpenCamera={() => {
              setCameraInitialMode('Document');
              setScreen('camera');
            }}
            onOpenGalleryUpload={() => galleryInputRef.current?.click()}
            onToggleSelectItem={(id) => {
              setSelectedIds((prev) =>
                prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
              );
            }}
            onSelectAll={(ids) => setSelectedIds(ids)}
            onCancelSelect={() => {
              setSelectionMode(false);
              setSelectedIds([]);
            }}
            onExportSelectedPdf={() => {
              const selectedDocs = data.documents.filter((d) =>
                selectedIds.includes(d.id)
              );
              void handleExportPdf(selectedDocs);
              setSelectionMode(false);
              setSelectedIds([]);
            }}
            onDeleteSelected={() => {
              const now = new Date().toISOString();
              setData((prev) => ({
                ...prev,
                documents: prev.documents.map((d) =>
                  selectedIds.includes(d.id)
                    ? { ...d, isTrashed: true, trashedAt: now }
                    : d
                ),
              }));
              showToast(`Moved ${selectedIds.length} item(s) to Trash`);
              setSelectionMode(false);
              setSelectedIds([]);
            }}
            onOpenDocPreview={(doc) => {
              setActiveDocId(doc.id);
              setActivePageIndex(0);
              setScreen('preview');
            }}
            onToggleFolderFavourite={(id) =>
              setData((prev) => ({
                ...prev,
                folders: prev.folders.map((f) =>
                  f.id === id ? { ...f, isFavourite: !f.isFavourite } : f
                ),
              }))
            }
            onToggleDocFavourite={(id) =>
              setData((prev) => ({
                ...prev,
                documents: prev.documents.map((d) =>
                  d.id === id ? { ...d, isFavourite: !d.isFavourite } : d
                ),
              }))
            }
            onRenameItem={(type, id, currentName) =>
              setRenameTarget({ type, id, name: currentName })
            }
            onTrashFolder={(id) => {
              const now = new Date().toISOString();
              setData((prev) => ({
                ...prev,
                folders: prev.folders.map((f) =>
                  f.id === id ? { ...f, isTrashed: true, trashedAt: now } : f
                ),
              }));
              showToast('Folder moved to Trash');
            }}
            onTrashDoc={(id) => {
              const now = new Date().toISOString();
              setData((prev) => ({
                ...prev,
                documents: prev.documents.map((d) =>
                  d.id === id ? { ...d, isTrashed: true, trashedAt: now } : d
                ),
              }));
              showToast('Document moved to Trash');
            }}
            onRestoreFolder={(id) => {
              setData((prev) => ({
                ...prev,
                folders: prev.folders.map((f) =>
                  f.id === id ? { ...f, isTrashed: false, trashedAt: undefined } : f
                ),
              }));
              showToast('Folder restored');
            }}
            onRestoreDoc={(id) => {
              setData((prev) => ({
                ...prev,
                documents: prev.documents.map((d) =>
                  d.id === id ? { ...d, isTrashed: false, trashedAt: undefined } : d
                ),
              }));
              showToast('Document restored');
            }}
            onPermanentDeleteFolder={(id) => {
              setData((prev) => ({
                ...prev,
                folders: prev.folders.filter((f) => f.id !== id),
              }));
              showToast('Folder deleted');
            }}
            onPermanentDeleteDoc={(id) => {
              setData((prev) => ({
                ...prev,
                documents: prev.documents.filter((d) => d.id !== id),
              }));
              showToast('Document deleted');
            }}
            onExportSingleDocPdf={(doc) => void handleExportPdf([doc])}
            onExportFolderPdf={(folder) => {
              const docs = data.documents.filter(
                (d) => !d.isTrashed && d.folderId === folder.id
              );
              void handleExportPdf(docs, folder.name);
            }}
            onDownloadDocJpg={(doc) => {
              downloadImageAsJpg(doc);
              showToast('Saved JPG');
            }}
            onEmptyTrash={() => {
              setData((prev) => ({
                ...prev,
                folders: prev.folders.filter((f) => !f.isTrashed),
                documents: prev.documents.filter((d) => !d.isTrashed),
              }));
              showToast('Trash emptied');
            }}
          />
        )}

        {screen === 'camera' && (
          <CameraScreen
            initialMode={cameraInitialMode}
            defaultFilter={data.settings.defaultColorFilter}
            defaultQuality={data.settings.scanQuality}
            captureSoundEnabled={data.settings.captureSound}
            ocrLanguage={data.settings.ocrLanguage}
            lastThumbnail={lastThumbnail}
            onBack={() => setScreen('home')}
            onCaptureComplete={handleCaptureComplete}
            onOpenSignaturePad={() => setSignatureOpen(true)}
            onToast={showToast}
          />
        )}

        {screen === 'crop' && pendingCrop && (
          <CropPerspectiveScreen
            imageSrc={pendingCrop.images[pendingCrop.currentIndex]}
            pageIndexLabel={
              pendingCrop.images.length > 1
                ? `${pendingCrop.currentIndex + 1}/${pendingCrop.images.length}`
                : undefined
            }
            onCancel={() => {
              const hadAppend = Boolean(pendingCrop.appendToDocId);
              setPendingCrop(null);
              setScreen(hadAppend ? 'editor' : 'home');
            }}
            onConfirm={handleCropConfirm}
          />
        )}

        {screen === 'editor' && activeDoc && (
          <DocumentEditorScreen
            doc={activeDoc}
            pageIndex={activePageIndex}
            savedSignatures={data.signatures}
            onBack={() => setScreen('preview')}
            onSaveEdit={(id, nextEdit, rot) => void handleSaveEditorChanges(id, nextEdit, rot)}
            onSaveNewSignature={(dataUrl) => {
              setData((prev) => ({
                ...prev,
                signatures: [
                  {
                    id: `sig-${Date.now()}`,
                    name: `Signature ${prev.signatures.length + 1}`,
                    dataUrl,
                    createdAt: new Date().toISOString(),
                  },
                  ...prev.signatures,
                ],
              }));
            }}
            onAddSideDocPage={() => sideDocInputRef.current?.click()}
            onToast={showToast}
          />
        )}

        {screen === 'preview' && activeDoc && (
          <DocumentPreviewScreen
            doc={activeDoc}
            pageIndex={activePageIndex}
            onChangePageIndex={setActivePageIndex}
            onBack={() => setScreen('home')}
            onEdit={() => setScreen('editor')}
            onOpenPdf={() => void handleExportPdf([activeDoc])}
            onShare={async (renderedUrl) => {
              if (navigator.share) {
                try {
                  await navigator.share({ title: activeDoc.title, text: activeDoc.title });
                  return;
                } catch {
                  // Fall back to download copy
                }
              }
              const a = document.createElement('a');
              a.href = renderedUrl;
              a.download = `${activeDoc.title.replace(/\s+/g, '_')}.jpg`;
              a.click();
              showToast('Ready to share — image downloaded');
            }}
            onOpenSaveSheet={(renderedUrl, approxKB) =>
              setSaveSheetState({ open: true, thumbnailUrl: renderedUrl, baseSizeKB: approxKB })
            }
            onPrint={() => setScreen('print')}
            onOpenPdfOptions={() => setPdfOptionsOpen(true)}
            onRename={() =>
              setRenameTarget({ type: 'doc', id: activeDoc.id, name: activeDoc.title })
            }
            onRotate={() => {
              setData((prev) => ({
                ...prev,
                documents: prev.documents.map((d) =>
                  d.id === activeDoc.id
                    ? { ...d, rotation: ((d.rotation || 0) + 90) % 360, updatedAt: new Date().toISOString() }
                    : d
                ),
              }));
              showToast('Rotated 90°');
            }}
            onSaveNote={(note) => {
              setData((prev) => ({
                ...prev,
                documents: prev.documents.map((d) =>
                  d.id === activeDoc.id ? { ...d, note, updatedAt: new Date().toISOString() } : d
                ),
              }));
            }}
            onToggleFavourite={() => {
              setData((prev) => ({
                ...prev,
                documents: prev.documents.map((d) =>
                  d.id === activeDoc.id ? { ...d, isFavourite: !d.isFavourite } : d
                ),
              }));
            }}
            onToast={showToast}
          />
        )}

        {screen === 'print' && activeDoc && (
          <PrintPreviewScreen
            doc={activeDoc}
            settings={data.settings}
            onBack={() => setScreen('preview')}
            onOpenPdfOptions={() => setPdfOptionsOpen(true)}
            onExportPdf={() => void handleExportPdf([activeDoc])}
            onToast={showToast}
          />
        )}

        {screen === 'header_footer' && (
          <HeaderFooterSettingsScreen
            value={data.settings.headerFooter}
            onChange={(nextHf) => updateSettings({ headerFooter: nextHf })}
            onBack={() => setScreen(hfReturnScreen)}
          />
        )}

        {screen === 'settings' && (
          <SettingsScreen
            settings={data.settings}
            userEmail={data.userEmail}
            onBack={() => setScreen('home')}
            onUpdateSettings={updateSettings}
            onResetSettings={() => {
              setData((prev) => ({
                ...prev,
                settings: {
                  ...DEFAULT_SETTINGS,
                  headerFooter: {
                    ...DEFAULT_SETTINGS.headerFooter,
                    margins: { ...DEFAULT_SETTINGS.headerFooter.margins },
                  },
                },
              }));
              showToast('Settings reset to defaults');
            }}
            onExportBackup={() => {
              exportBackupJson(data);
              showToast('Backup JSON downloaded');
            }}
            onImportBackupClick={() => backupInputRef.current?.click()}
            onSyncNow={handleSyncNow}
            onOpenSignIn={() => setSignInOpen(true)}
            onToast={showToast}
          />
        )}

        {/* Side Navigation Drawer */}
        <NavigationDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          userEmail={data.userEmail}
          activeSection={drawerSection}
          favouriteCount={favouriteCount}
          trashCount={trashCount}
          onSelectSection={(sec) => {
            setDrawerSection(sec);
            setCurrentFolderId(null);
            setScreen('home');
          }}
          onSignInClick={() => setSignInOpen(true)}
          onOpenManageTags={() => setManageTagsOpen(true)}
          onOpenPdfTools={() => setPdfToolsOpen(true)}
          onOpenSignaturePad={() => setSignatureOpen(true)}
          onOpenQrScanner={() => {
            setCameraInitialMode('QR Scanner');
            setScreen('camera');
          }}
          onOpenQrGenerator={() => setQrGenOpen(true)}
          onOpenSettings={() => setScreen('settings')}
          onOpenHelp={() => setHelpOpen(true)}
          onOpenSupport={() => setSupportOpen(true)}
          onExportBackup={() => {
            exportBackupJson(data);
            showToast('Backup JSON downloaded');
          }}
        />

        {/* 3-Dot Overflow Menu */}
        <OverflowMenu
          open={overflowOpen}
          onClose={() => setOverflowOpen(false)}
          viewMode={data.viewMode}
          sortBy={data.sortBy}
          onChangeViewMode={(mode: ViewMode) => {
            setData((prev) => ({ ...prev, viewMode: mode }));
            showToast(
              `View mode: ${mode === 'grid3' ? 'Grid 3X3' : mode === 'grid' ? 'Grid' : 'List'}`
            );
          }}
          onChangeSort={(sort: SortOption) => {
            setData((prev) => ({ ...prev, sortBy: sort }));
            showToast('Sort order updated');
          }}
          onEnterSelect={() => {
            setSelectionMode(true);
            setSelectedIds([]);
          }}
          onCreateFolder={() => {
            setFolderNameDraft('');
            setCreateFolderOpen(true);
          }}
          onSyncNow={handleSyncNow}
          onOpenPdfTools={() => setPdfToolsOpen(true)}
          onOpenExportChoice={() => setExportChoiceOpen(true)}
          onImportAction={(kind) => {
            if (kind === 'gallery' || kind === 'pdf') {
              galleryInputRef.current?.click();
            } else if (kind === 'passport') {
              setCameraInitialMode('Photo');
              setScreen('camera');
            } else if (kind === 'idcard') {
              setCameraInitialMode('ID Card');
              setScreen('camera');
            }
          }}
        />

        {/* Create Folder Dialog */}
        <BlueDialog
          open={createFolderOpen}
          title="Create Folder"
          onClose={() => setCreateFolderOpen(false)}
        >
          <form onSubmit={handleCreateFolder}>
            <label
              htmlFor="new-folder-name"
              className="mb-1.5 block text-xs text-[#9E9E9E]"
            >
              Folder Name
            </label>
            <input
              id="new-folder-name"
              type="text"
              autoFocus
              value={folderNameDraft}
              onChange={(e) => setFolderNameDraft(e.target.value)}
              placeholder="e.g., Receipts 2026"
              className="w-full rounded-xl border border-white/20 bg-[#121212] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#2196F3]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateFolderOpen(false)}
                className="rounded-xl px-4 py-2 text-sm text-[#9E9E9E] hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!folderNameDraft.trim()}
                className="rounded-xl bg-[#FFB300] px-5 py-2 text-sm font-semibold text-black disabled:opacity-40 cursor-pointer"
              >
                Create
              </button>
            </div>
          </form>
        </BlueDialog>

        {/* Rename Dialog */}
        <BlueDialog
          open={Boolean(renameTarget)}
          title={renameTarget?.type === 'folder' ? 'Rename Folder' : 'Rename Document'}
          onClose={() => setRenameTarget(null)}
        >
          <form onSubmit={handleRenameSubmit}>
            <input
              type="text"
              autoFocus
              value={renameTarget?.name || ''}
              onChange={(e) =>
                setRenameTarget((prev) => (prev ? { ...prev, name: e.target.value } : null))
              }
              aria-label="New name"
              className="w-full rounded-xl border border-white/20 bg-[#121212] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#2196F3]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="rounded-xl px-4 py-2 text-sm text-[#9E9E9E] hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#FFB300] px-5 py-2 text-sm font-semibold text-black cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        </BlueDialog>

        {/* PDF / JPG Export Choice Dialog */}
        <BlueDialog
          open={exportChoiceOpen}
          title="Export as PDF / JPG"
          onClose={() => setExportChoiceOpen(false)}
        >
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                setExportChoiceOpen(false);
                setPdfToolsOpen(true);
              }}
              className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#121212] p-3.5 text-left hover:bg-white/5 cursor-pointer"
            >
              <FileDown className="h-5 w-5 text-[#FFB300]" />
              <div>
                <p className="text-sm font-semibold">Export Multi-Page PDF</p>
                <p className="text-xs text-[#9E9E9E]">Combine selected scans into one PDF</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setExportChoiceOpen(false);
                const first = data.documents.find((d) => !d.isTrashed);
                if (first) {
                  downloadImageAsJpg(first);
                  showToast(`Saved "${first.title}" as JPG`);
                } else {
                  showToast('No documents to export');
                }
              }}
              className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#121212] p-3.5 text-left hover:bg-white/5 cursor-pointer"
            >
              <ImageIcon className="h-5 w-5 text-emerald-400" />
              <div>
                <p className="text-sm font-semibold">Save Latest as JPG</p>
                <p className="text-xs text-[#9E9E9E]">Download image directly to device</p>
              </div>
            </button>
          </div>
        </BlueDialog>

        {/* Sign In Dialog */}
        <BlueDialog
          open={signInOpen}
          title="Sync Account"
          onClose={() => setSignInOpen(false)}
        >
          {data.userEmail ? (
            <div>
              <p className="text-sm text-[#BDBDBD]">
                Connected as <strong className="text-white">{data.userEmail}</strong>.
              </p>
              <button
                type="button"
                onClick={() => {
                  setData((prev) => ({ ...prev, userEmail: null }));
                  setSignInOpen(false);
                  showToast('Signed out');
                }}
                className="mt-4 w-full rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                Sign out
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const email = emailDraft.trim();
                if (!email) return;
                setData((prev) => ({ ...prev, userEmail: email }));
                setEmailDraft('');
                setSignInOpen(false);
                showToast(`Signed in as ${email}`);
              }}
            >
              <p className="mb-3 text-xs text-[#9E9E9E]">
                Link your email locally to display sync status. Your documents always remain stored offline on this device.
              </p>
              <input
                type="email"
                required
                value={emailDraft}
                onChange={(e) => setEmailDraft(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/20 bg-[#121212] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#2196F3]"
              />
              <button
                type="submit"
                className="mt-4 w-full rounded-xl bg-[#FFB300] py-2.5 text-sm font-semibold text-black cursor-pointer"
              >
                Continue
              </button>
            </form>
          )}
        </BlueDialog>

        {/* Feature Modals */}
        <ManageTagsDialog
          open={manageTagsOpen}
          tags={data.tags}
          onClose={() => setManageTagsOpen(false)}
          onAddTag={(tag) => {
            if (data.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) return;
            setData((prev) => ({ ...prev, tags: [...prev.tags, tag] }));
            showToast(`Added tag "${tag}"`);
          }}
          onDeleteTag={(tag) => {
            setData((prev) => ({
              ...prev,
              tags: prev.tags.filter((t) => t !== tag),
              documents: prev.documents.map((d) => ({
                ...d,
                tags: d.tags.filter((t) => t !== tag),
              })),
            }));
            if (activeTag === tag) setActiveTag('All docs');
          }}
        />

        <PdfToolsDialog
          open={pdfToolsOpen}
          documents={data.documents}
          onClose={() => setPdfToolsOpen(false)}
          onMergeExportPdf={(docs, name) => void handleExportPdf(docs, name)}
          onUploadForPdf={() => galleryInputRef.current?.click()}
        />

        <SignaturePadDialog
          open={signatureOpen}
          signatures={data.signatures}
          onClose={() => setSignatureOpen(false)}
          onSaveSignature={(dataUrl) => {
            setData((prev) => ({
              ...prev,
              signatures: [
                {
                  id: `sig-${Date.now()}`,
                  name: `Signature ${prev.signatures.length + 1}`,
                  dataUrl,
                  createdAt: new Date().toISOString(),
                },
                ...prev.signatures,
              ],
            }));
            showToast('Signature saved');
          }}
          onDeleteSignature={(id) =>
            setData((prev) => ({
              ...prev,
              signatures: prev.signatures.filter((s) => s.id !== id),
            }))
          }
        />

        <QrGeneratorDialog open={qrGenOpen} onClose={() => setQrGenOpen(false)} />

        {activeDoc && (
          <SaveCompressSheet
            open={saveSheetState.open}
            doc={activeDoc}
            thumbnailUrl={saveSheetState.thumbnailUrl || activeDoc.pages[0] || ''}
            baseSizeKB={saveSheetState.baseSizeKB}
            onClose={() => setSaveSheetState((s) => ({ ...s, open: false }))}
            onExecuteSave={(opts) => void handleExecuteSaveSheet(opts)}
            onOpenWatermark={() => setScreen('editor')}
          />
        )}

        <PdfOptionsSheet
          open={pdfOptionsOpen}
          settings={data.settings}
          onClose={() => setPdfOptionsOpen(false)}
          onPrint={() => setScreen('print')}
          onUpdateHeaderFooter={(patch) =>
            updateSettings({
              headerFooter: { ...data.settings.headerFooter, ...patch },
            })
          }
          onUpdatePdfPageSize={(sz) => updateSettings({ pdfPageSize: sz })}
          onOpenHeaderFooter={() => {
            setHfReturnScreen(screen === 'print' ? 'print' : 'preview');
            setScreen('header_footer');
          }}
          onOpenPdfSettings={() => setScreen('settings')}
          onToast={showToast}
        />

        <HelpFaqDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
        <SupportDialog open={supportOpen} onClose={() => setSupportOpen(false)} />

        {/* Offline Banner */}
        {!isOnline && (
          <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 flex items-center gap-2 rounded-full bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-black shadow-lg">
            <WifiOff className="h-3.5 w-3.5" />
            <span>Offline Mode</span>
          </div>
        )}

        {/* Toast Notification */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#242424] border border-white/15 px-4 py-2 text-[12.5px] font-medium text-white shadow-2xl whitespace-nowrap animate-pop"
          >
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
