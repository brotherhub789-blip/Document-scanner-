import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Cloud,
  Download,
  FileDown,
  FileText,
  FileType2,
  FolderTree,
  Globe,
  HardDriveDownload,
  History,
  Image as ImageIcon,
  Lock,
  Mail,
  Palette,
  RotateCcw,
  ScanText,
  SlidersHorizontal,
  Smartphone,
  Star,
  Tag,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  AppTheme,
  ColorFilter,
  OCR_LANGUAGES,
  PdfOrientation,
  PdfPageSize,
  ScannerSettings,
  ScanQuality,
} from '../types/scanner';
import { formatDocumentTemplateName, getFilterLabel } from '../utils/scannerLogic';
import { ToggleSwitch } from './ToggleSwitch';
import { BlueDialog } from './BlueDialog';

interface SettingsScreenProps {
  settings: ScannerSettings;
  userEmail: string | null;
  onBack: () => void;
  onUpdateSettings: (patch: Partial<ScannerSettings>) => void;
  onResetSettings: () => void;
  onExportBackup: () => void;
  onImportBackupClick: () => void;
  onSyncNow: () => void;
  onOpenSignIn: () => void;
  onToast: (message: string) => void;
}

type ActiveModal =
  | null
  | 'theme'
  | 'pdf'
  | 'template'
  | 'quality'
  | 'filter'
  | 'ocr'
  | 'language'
  | 'protect'
  | 'reset';

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  userEmail,
  onBack,
  onUpdateSettings,
  onResetSettings,
  onExportBackup,
  onImportBackupClick,
  onSyncNow,
  onOpenSignIn,
  onToast,
}) => {
  const [modal, setModal] = useState<ActiveModal>(null);
  const [templateDraft, setTemplateDraft] = useState(settings.documentTemplateName);
  const [pinDraft, setPinDraft] = useState(settings.protectPin || '');

  const isLight = settings.theme === 'light';
  const bgPage = isLight
    ? 'bg-[#F5F5F5] text-neutral-900'
    : settings.theme === 'slate'
    ? 'bg-[#0F1318] text-white'
    : 'bg-black text-white';

  const groupBg = isLight
    ? 'bg-white border-neutral-200'
    : settings.theme === 'slate'
    ? 'bg-[#192028] border-white/10'
    : 'bg-[#121212] border-white/[0.06]';

  const dividerCls = isLight ? 'border-neutral-200' : 'border-white/[0.06]';
  const subtitleCls = isLight ? 'text-neutral-500' : 'text-[#9E9E9E]';

  const rowCls =
    'flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer';

  const themeLabel =
    settings.theme === 'amoled'
      ? 'AMOLED Black'
      : settings.theme === 'slate'
      ? 'Slate Dark'
      : settings.theme === 'light'
      ? 'Light'
      : 'Dark';

  return (
    <div className={`flex min-h-[100dvh] flex-col ${bgPage}`}>
      {/* Header */}
      <header
        className={`sticky top-0 z-30 flex h-14 items-center gap-2 border-b px-2 backdrop-blur-md ${
          isLight
            ? 'bg-white/95 border-neutral-200 text-neutral-900'
            : 'bg-[#0D0D0D]/95 border-white/[0.06] text-white'
        }`}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Back from Settings"
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-[19px] font-semibold tracking-tight">Settings</h1>
      </header>

      <main className="flex-1 overflow-y-auto px-3 pb-10 pt-3 space-y-5">
        {/* APP UI */}
        <section>
          <h2 className="mb-1.5 px-2 text-[12px] font-bold tracking-wider text-[#FFB300]">
            APP UI
          </h2>
          <div className={`overflow-hidden rounded-2xl border divide-y ${groupBg} ${dividerCls}`}>
            <button type="button" onClick={() => setModal('theme')} className={rowCls}>
              <div className="flex items-center gap-3 min-w-0">
                <Palette className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Theme</p>
                  <p className={`text-[12px] ${subtitleCls}`}>{themeLabel}</p>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 shrink-0 ${subtitleCls}`} />
            </button>

            <div className={rowCls} onClick={() => onUpdateSettings({ favouriteDocuments: !settings.favouriteDocuments })}>
              <div className="flex items-center gap-3 min-w-0">
                <Star className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Favourite Documents</p>
                  <p className={`text-[12px] ${subtitleCls}`}>Show star icons on favourite scans</p>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.favouriteDocuments}
                onChange={(v) => onUpdateSettings({ favouriteDocuments: v })}
                ariaLabel="Toggle Favourite Documents"
              />
            </div>

            <div className={rowCls} onClick={() => onUpdateSettings({ quickAccess: !settings.quickAccess })}>
              <div className="flex items-center gap-3 min-w-0">
                <Zap className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Quick Access</p>
                  <p className={`text-[12px] ${subtitleCls}`}>Show Quick Access strip on home</p>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.quickAccess}
                onChange={(v) => onUpdateSettings({ quickAccess: v })}
                ariaLabel="Toggle Quick Access"
              />
            </div>

            <div className={rowCls} onClick={() => onUpdateSettings({ tags: !settings.tags })}>
              <div className="flex items-center gap-3 min-w-0">
                <Tag className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Tags</p>
                  <p className={`text-[12px] ${subtitleCls}`}>Show tag filter chips bar</p>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.tags}
                onChange={(v) => onUpdateSettings({ tags: v })}
                ariaLabel="Toggle Tags"
              />
            </div>
          </div>
        </section>

        {/* PDF */}
        <section>
          <h2 className="mb-1.5 px-2 text-[12px] font-bold tracking-wider text-[#FFB300]">
            PDF
          </h2>
          <div className={`overflow-hidden rounded-2xl border ${groupBg}`}>
            <button type="button" onClick={() => setModal('pdf')} className={rowCls}>
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">PDF Settings</p>
                  <p className={`text-[12px] font-mono ${subtitleCls}`}>
                    {settings.pdfPageSize.toUpperCase()} · {settings.pdfOrientation} · {settings.pdfMargins}mm margin
                  </p>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 shrink-0 ${subtitleCls}`} />
            </button>
          </div>
        </section>

        {/* DOCUMENT */}
        <section>
          <h2 className="mb-1.5 px-2 text-[12px] font-bold tracking-wider text-[#FFB300]">
            DOCUMENT
          </h2>
          <div className={`overflow-hidden rounded-2xl border divide-y ${groupBg} ${dividerCls}`}>
            <div className={rowCls}>
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <HardDriveDownload className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[14.5px] font-medium truncate">Import &amp; export</p>
                  <p className={`text-[12px] ${subtitleCls}`}>JSON backup &amp; restore</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onImportBackupClick}
                  className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] font-medium hover:bg-white/10 cursor-pointer"
                >
                  Import
                </button>
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="rounded-lg bg-[#FFB300]/20 px-2.5 py-1 text-[11px] font-semibold text-[#FFB300] hover:bg-[#FFB300]/30 cursor-pointer"
                >
                  Export
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setTemplateDraft(settings.documentTemplateName);
                setModal('template');
              }}
              className={rowCls}
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileType2 className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[14.5px] font-medium">Document Template Name</p>
                  <p className={`text-[12px] font-mono truncate ${subtitleCls}`}>
                    {formatDocumentTemplateName(settings.documentTemplateName)}
                  </p>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 shrink-0 ${subtitleCls}`} />
            </button>

            <button type="button" onClick={() => setModal('quality')} className={rowCls}>
              <div className="flex items-center gap-3">
                <SlidersHorizontal className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Scan Quality</p>
                  <p className={`text-[12px] capitalize ${subtitleCls}`}>
                    {settings.scanQuality}
                  </p>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 shrink-0 ${subtitleCls}`} />
            </button>

            <button type="button" onClick={() => setModal('filter')} className={rowCls}>
              <div className="flex items-center gap-3">
                <Palette className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Default Color Filter</p>
                  <p className={`text-[12px] ${subtitleCls}`}>
                    {getFilterLabel(settings.defaultColorFilter)}
                  </p>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 shrink-0 ${subtitleCls}`} />
            </button>

            <button
              type="button"
              onClick={userEmail ? onSyncNow : onOpenSignIn}
              className={rowCls}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Cloud className="h-[18px] w-[18px] text-[#2196F3] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[14.5px] font-medium">Cloud Sync</p>
                  <p className={`truncate text-[12px] ${subtitleCls}`}>
                    {userEmail
                      ? `${userEmail}${settings.lastSyncedAt ? ` · Synced` : ''}`
                      : 'Sign in to enable sync'}
                  </p>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 shrink-0 ${subtitleCls}`} />
            </button>

            <button
              type="button"
              onClick={() => {
                setPinDraft(settings.protectPin || '');
                setModal('protect');
              }}
              className={rowCls}
            >
              <div className="flex items-center gap-3">
                <Lock className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Protect Document</p>
                  <p className={`text-[12px] ${subtitleCls}`}>
                    {settings.protectDocument ? 'PIN lock enabled' : 'Off'}
                  </p>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 shrink-0 ${subtitleCls}`} />
            </button>

            <div className={rowCls} onClick={() => onUpdateSettings({ autoSaveGallery: !settings.autoSaveGallery })}>
              <div className="flex items-center gap-3 min-w-0">
                <Download className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Auto save into gallery</p>
                  <p className={`text-[12px] ${subtitleCls}`}>Download copy on capture</p>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.autoSaveGallery}
                onChange={(v) => onUpdateSettings({ autoSaveGallery: v })}
                ariaLabel="Toggle Auto save into gallery"
              />
            </div>
          </div>
        </section>

        {/* OCR */}
        <section>
          <h2 className="mb-1.5 px-2 text-[12px] font-bold tracking-wider text-[#FFB300]">
            OCR
          </h2>
          <div className={`overflow-hidden rounded-2xl border ${groupBg}`}>
            <button type="button" onClick={() => setModal('ocr')} className={rowCls}>
              <div className="flex items-center gap-3">
                <ScanText className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">OCR setting</p>
                  <p className={`text-[12px] ${subtitleCls}`}>
                    {settings.ocrLanguage} · Auto-detect {settings.ocrAutoDetect ? 'On' : 'Off'}
                  </p>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 shrink-0 ${subtitleCls}`} />
            </button>
          </div>
        </section>

        {/* APP */}
        <section>
          <h2 className="mb-1.5 px-2 text-[12px] font-bold tracking-wider text-[#FFB300]">
            APP
          </h2>
          <div className={`overflow-hidden rounded-2xl border divide-y ${groupBg} ${dividerCls}`}>
            <button type="button" onClick={() => setModal('language')} className={rowCls}>
              <div className="flex items-center gap-3">
                <Globe className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Language Settings</p>
                  <p className={`text-[12px] ${subtitleCls}`}>{settings.appLanguage}</p>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 shrink-0 ${subtitleCls}`} />
            </button>

            <a
              href="mailto:support@docscanner.app?subject=Doc%20Scanner%20Feedback"
              className={rowCls}
            >
              <div className="flex items-center gap-3">
                <Mail className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Send to Email</p>
                  <p className={`text-[12px] ${subtitleCls}`}>Send feedback or bug report</p>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 shrink-0 ${subtitleCls}`} />
            </a>

            <div className={rowCls} onClick={() => onUpdateSettings({ recentDocOnHome: !settings.recentDocOnHome })}>
              <div className="flex items-center gap-3 min-w-0">
                <History className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Recent Document on Home</p>
                  <p className={`text-[12px] ${subtitleCls}`}>Highlight newest scans first</p>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.recentDocOnHome}
                onChange={(v) => onUpdateSettings({ recentDocOnHome: v })}
                ariaLabel="Toggle Recent Document on Home"
              />
            </div>

            <div className={rowCls} onClick={() => onUpdateSettings({ enableSystemGallery: !settings.enableSystemGallery })}>
              <div className="flex items-center gap-3 min-w-0">
                <ImageIcon className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Enable System Gallery</p>
                  <p className={`text-[12px] ${subtitleCls}`}>Allow multi-image picker uploads</p>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.enableSystemGallery}
                onChange={(v) => onUpdateSettings({ enableSystemGallery: v })}
                ariaLabel="Toggle Enable System Gallery"
              />
            </div>

            <div className={rowCls} onClick={() => onUpdateSettings({ cameraAsHome: !settings.cameraAsHome })}>
              <div className="flex items-center gap-3 min-w-0">
                <Smartphone className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Set camera as home</p>
                  <p className={`text-[12px] ${subtitleCls}`}>Launch directly into scanner</p>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.cameraAsHome}
                onChange={(v) => onUpdateSettings({ cameraAsHome: v })}
                ariaLabel="Toggle Set camera as home"
              />
            </div>

            <div className={rowCls} onClick={() => onUpdateSettings({ captureSound: !settings.captureSound })}>
              <div className="flex items-center gap-3 min-w-0">
                {settings.captureSound ? (
                  <Volume2 className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                ) : (
                  <VolumeX className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                )}
                <div>
                  <p className="text-[14.5px] font-medium">Capture sound</p>
                  <p className={`text-[12px] ${subtitleCls}`}>Play tone on shutter press</p>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.captureSound}
                onChange={(v) => onUpdateSettings({ captureSound: v })}
                ariaLabel="Toggle Capture sound"
              />
            </div>

            <div className={rowCls} onClick={() => onUpdateSettings({ volumeButtonsCapture: !settings.volumeButtonsCapture })}>
              <div className="flex items-center gap-3 min-w-0">
                <SlidersHorizontal className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Volume buttons to capture</p>
                  <p className={`text-[12px] ${subtitleCls}`}>Use hardware keys as shutter</p>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.volumeButtonsCapture}
                onChange={(v) => onUpdateSettings({ volumeButtonsCapture: v })}
                ariaLabel="Toggle Volume buttons to capture"
              />
            </div>

            <div className={rowCls} onClick={() => onUpdateSettings({ folderNavigationPath: !settings.folderNavigationPath })}>
              <div className="flex items-center gap-3 min-w-0">
                <FolderTree className="h-[18px] w-[18px] text-[#9E9E9E] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Folder Navigation Path</p>
                  <p className={`text-[12px] ${subtitleCls}`}>Show breadcrumbs inside folders</p>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.folderNavigationPath}
                onChange={(v) => onUpdateSettings({ folderNavigationPath: v })}
                ariaLabel="Toggle Folder Navigation Path"
              />
            </div>

            <button
              type="button"
              onClick={() => setModal('reset')}
              className={rowCls}
            >
              <div className="flex items-center gap-3 text-red-400">
                <RotateCcw className="h-[18px] w-[18px] shrink-0" />
                <div>
                  <p className="text-[14.5px] font-medium">Reset Setting</p>
                  <p className={`text-[12px] ${subtitleCls}`}>Restore default preferences</p>
                </div>
              </div>
            </button>
          </div>
        </section>

        {/* Version Footer */}
        <footer className="pt-2 pb-4 text-center">
          <p className={`text-[12.5px] font-mono ${subtitleCls}`}>Version : 1.0.0</p>
        </footer>
      </main>

      {/* DIALOGS */}
      <BlueDialog open={modal === 'theme'} title="Choose Theme" onClose={() => setModal(null)}>
        <div className="space-y-2">
          {(
            [
              { id: 'dark', label: 'Dark (Default)', desc: 'Pure black with #121212 cards' },
              { id: 'amoled', label: 'AMOLED Black', desc: 'Maximum OLED battery savings' },
              { id: 'slate', label: 'Slate Dark', desc: 'Cool charcoal dark surface' },
              { id: 'light', label: 'Light', desc: 'High-contrast daylight UI' },
            ] as { id: AppTheme; label: string; desc: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                onUpdateSettings({ theme: opt.id });
                setModal(null);
              }}
              className={`flex w-full items-center justify-between rounded-xl border p-3 text-left cursor-pointer ${
                settings.theme === opt.id
                  ? 'border-[#FFB300] bg-[#FFB300]/15'
                  : 'border-white/10 bg-[#121212]'
              }`}
            >
              <div>
                <p className="text-sm font-semibold">{opt.label}</p>
                <p className="text-xs text-[#9E9E9E]">{opt.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </BlueDialog>

      <BlueDialog open={modal === 'pdf'} title="PDF Settings" onClose={() => setModal(null)}>
        <div className="space-y-4">
          <div>
            <p className="text-xs text-[#9E9E9E] mb-1.5">Page Size</p>
            <div className="grid grid-cols-3 gap-2">
              {(['a4', 'letter', 'legal'] as PdfPageSize[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onUpdateSettings({ pdfPageSize: sz })}
                  className={`rounded-xl border py-2 text-xs font-semibold uppercase cursor-pointer ${
                    settings.pdfPageSize === sz
                      ? 'border-[#FFB300] bg-[#FFB300]/20 text-[#FFB300]'
                      : 'border-white/15 bg-[#121212] text-white'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs text-[#9E9E9E] mb-1.5">Orientation</p>
            <div className="grid grid-cols-2 gap-2">
              {(['portrait', 'landscape'] as PdfOrientation[]).map((ori) => (
                <button
                  key={ori}
                  type="button"
                  onClick={() => onUpdateSettings({ pdfOrientation: ori })}
                  className={`rounded-xl border py-2 text-xs font-semibold capitalize cursor-pointer ${
                    settings.pdfOrientation === ori
                      ? 'border-[#FFB300] bg-[#FFB300]/20 text-[#FFB300]'
                      : 'border-white/15 bg-[#121212] text-white'
                  }`}
                >
                  {ori}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-[#9E9E9E]">Page Margin</span>
              <span className="font-mono text-[#FFB300]">{settings.pdfMargins} mm</span>
            </div>
            <input
              type="range"
              min={0}
              max={20}
              step={2}
              value={settings.pdfMargins}
              onChange={(e) =>
                onUpdateSettings({ pdfMargins: Number(e.target.value) })
              }
              className="w-full accent-[#FFB300]"
            />
          </div>

          <button
            type="button"
            onClick={() => setModal(null)}
            className="w-full rounded-xl bg-[#FFB300] py-2.5 text-sm font-semibold text-black cursor-pointer"
          >
            Save PDF Settings
          </button>
        </div>
      </BlueDialog>

      <BlueDialog
        open={modal === 'template'}
        title="Document Template Name"
        onClose={() => setModal(null)}
      >
        <p className="text-xs text-[#9E9E9E] mb-2">
          Available tokens: <code className="text-[#FFB300]">{'{date}'}</code>,{' '}
          <code className="text-[#FFB300]">{'{time}'}</code>
        </p>
        <input
          type="text"
          value={templateDraft}
          onChange={(e) => setTemplateDraft(e.target.value)}
          className="w-full rounded-xl border border-white/20 bg-[#121212] px-3 py-2 text-sm font-mono text-white outline-none focus:border-[#2196F3]"
        />
        <p className="mt-2 text-xs text-[#BDBDBD]">
          Preview: <span className="font-mono text-white">{formatDocumentTemplateName(templateDraft)}</span>
        </p>
        <button
          type="button"
          onClick={() => {
            onUpdateSettings({ documentTemplateName: templateDraft || 'DocScanner_{date}_{time}' });
            setModal(null);
            onToast('Template updated');
          }}
          className="mt-4 w-full rounded-xl bg-[#FFB300] py-2.5 text-sm font-semibold text-black cursor-pointer"
        >
          Save Template
        </button>
      </BlueDialog>

      <BlueDialog open={modal === 'quality'} title="Scan Quality" onClose={() => setModal(null)}>
        <div className="space-y-2">
          {(['low', 'medium', 'high', 'ultra'] as ScanQuality[]).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                onUpdateSettings({ scanQuality: q });
                setModal(null);
              }}
              className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm capitalize cursor-pointer ${
                settings.scanQuality === q
                  ? 'border-[#FFB300] bg-[#FFB300]/15 text-[#FFB300] font-semibold'
                  : 'border-white/10 bg-[#121212]'
              }`}
            >
              <span>{q}</span>
            </button>
          ))}
        </div>
      </BlueDialog>

      <BlueDialog open={modal === 'filter'} title="Default Color Filter" onClose={() => setModal(null)}>
        <div className="space-y-2">
          {(['original', 'magic', 'bw', 'grayscale'] as ColorFilter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                onUpdateSettings({ defaultColorFilter: f });
                setModal(null);
              }}
              className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm cursor-pointer ${
                settings.defaultColorFilter === f
                  ? 'border-[#FFB300] bg-[#FFB300]/15 text-[#FFB300] font-semibold'
                  : 'border-white/10 bg-[#121212]'
              }`}
            >
              <span>{getFilterLabel(f)}</span>
            </button>
          ))}
        </div>
      </BlueDialog>

      <BlueDialog open={modal === 'ocr'} title="OCR Settings" onClose={() => setModal(null)}>
        <div className="space-y-4">
          <div>
            <label htmlFor="settings-ocr-lang" className="block text-xs text-[#9E9E9E] mb-1">
              Default OCR Language
            </label>
            <select
              id="settings-ocr-lang"
              value={settings.ocrLanguage}
              onChange={(e) => onUpdateSettings({ ocrLanguage: e.target.value })}
              className="w-full rounded-xl border border-white/20 bg-[#121212] px-3 py-2.5 text-sm text-white outline-none focus:border-[#2196F3]"
            >
              {OCR_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm">Auto-detect document language</span>
            <ToggleSwitch
              checked={settings.ocrAutoDetect}
              onChange={(v) => onUpdateSettings({ ocrAutoDetect: v })}
              ariaLabel="Toggle OCR Auto-detect"
            />
          </div>
          <button
            type="button"
            onClick={() => setModal(null)}
            className="w-full rounded-xl bg-[#2196F3] py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            Done
          </button>
        </div>
      </BlueDialog>

      <BlueDialog open={modal === 'language'} title="App Language" onClose={() => setModal(null)}>
        <div className="grid grid-cols-2 gap-2">
          {OCR_LANGUAGES.map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => {
                onUpdateSettings({ appLanguage: lang });
                setModal(null);
                onToast(`Language set to ${lang}`);
              }}
              className={`rounded-xl border py-2.5 text-sm cursor-pointer ${
                settings.appLanguage === lang
                  ? 'border-[#FFB300] bg-[#FFB300]/15 text-[#FFB300] font-semibold'
                  : 'border-white/10 bg-[#121212]'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
      </BlueDialog>

      <BlueDialog open={modal === 'protect'} title="Protect Document" onClose={() => setModal(null)}>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm">Enable App PIN Lock</span>
            <ToggleSwitch
              checked={settings.protectDocument}
              onChange={(v) => onUpdateSettings({ protectDocument: v })}
              ariaLabel="Toggle PIN Lock"
            />
          </div>
          <input
            type="password"
            maxLength={6}
            inputMode="numeric"
            value={pinDraft}
            onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, ''))}
            placeholder="4–6 digit PIN"
            className="w-full rounded-xl border border-white/20 bg-[#121212] px-3 py-2 text-sm font-mono tracking-widest text-white outline-none focus:border-[#2196F3]"
          />
          <button
            type="button"
            onClick={() => {
              onUpdateSettings({
                protectPin: pinDraft,
                protectDocument: pinDraft.length >= 4 ? true : settings.protectDocument,
              });
              setModal(null);
              onToast('Protection settings saved');
            }}
            className="w-full rounded-xl bg-[#FFB300] py-2.5 text-sm font-semibold text-black cursor-pointer"
          >
            Save
          </button>
        </div>
      </BlueDialog>

      <BlueDialog open={modal === 'reset'} title="Reset Settings" onClose={() => setModal(null)}>
        <p className="text-sm text-[#BDBDBD]">
          Reset all app preferences to factory defaults? Your saved folders and scanned documents will remain safe.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setModal(null)}
            className="rounded-xl px-4 py-2 text-sm text-[#9E9E9E] hover:bg-white/10 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onResetSettings();
              setModal(null);
            }}
            className="flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            <FileDown className="h-4 w-4 hidden" />
            <span>Reset</span>
          </button>
        </div>
      </BlueDialog>
    </div>
  );
};
