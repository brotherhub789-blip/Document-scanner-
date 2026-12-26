import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Crown,
  Download,
  FileArchive,
  Heart,
  HelpCircle,
  LogIn,
  PenTool,
  QrCode,
  ScanLine,
  Settings,
  ShieldCheck,
  Star,
  Tag,
  Trash2,
  UserCircle2,
  Wrench,
  X,
} from 'lucide-react';
import { ActiveDrawerSection } from '../types/scanner';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface NavigationDrawerProps {
  open: boolean;
  onClose: () => void;
  userEmail: string | null;
  activeSection: ActiveDrawerSection;
  favouriteCount: number;
  trashCount: number;
  onSelectSection: (section: ActiveDrawerSection) => void;
  onSignInClick: () => void;
  onOpenManageTags: () => void;
  onOpenPdfTools: () => void;
  onOpenSignaturePad: () => void;
  onOpenQrScanner: () => void;
  onOpenQrGenerator: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onOpenSupport: () => void;
  onExportBackup: () => void;
}

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  open,
  onClose,
  userEmail,
  activeSection,
  favouriteCount,
  trashCount,
  onSelectSection,
  onSignInClick,
  onOpenManageTags,
  onOpenPdfTools,
  onOpenSignaturePad,
  onOpenQrScanner,
  onOpenQrGenerator,
  onOpenSettings,
  onOpenHelp,
  onOpenSupport,
  onExportBackup,
}) => {
  const [moreExpanded, setMoreExpanded] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  if (!open) return null;

  const menuItems = [
    {
      id: 'favourite',
      label: 'Favourite',
      icon: Star,
      bg: 'bg-[#FFB300]',
      badge: favouriteCount > 0 ? favouriteCount : undefined,
      active: activeSection === 'favourite',
      onClick: () => {
        onSelectSection('favourite');
        onClose();
      },
    },
    {
      id: 'tags',
      label: 'Manage tags',
      icon: Tag,
      bg: 'bg-[#26A69A]',
      onClick: () => {
        onOpenManageTags();
        onClose();
      },
    },
    {
      id: 'trash',
      label: 'Trash',
      icon: Trash2,
      bg: 'bg-[#EF5350]',
      badge: trashCount > 0 ? trashCount : undefined,
      active: activeSection === 'trash',
      onClick: () => {
        onSelectSection('trash');
        onClose();
      },
    },
    {
      id: 'pdf-tools',
      label: 'PDF Tools',
      icon: Wrench,
      bg: 'bg-[#E53935]',
      onClick: () => {
        onOpenPdfTools();
        onClose();
      },
    },
    {
      id: 'signature',
      label: 'Signature',
      icon: PenTool,
      bg: 'bg-[#5C6BC0]',
      onClick: () => {
        onOpenSignaturePad();
        onClose();
      },
    },
    {
      id: 'qr-scanner',
      label: 'QR Scanner',
      icon: ScanLine,
      bg: 'bg-[#00ACC1]',
      onClick: () => {
        onOpenQrScanner();
        onClose();
      },
    },
    {
      id: 'qr-generator',
      label: 'QR Generator',
      icon: QrCode,
      bg: 'bg-[#7E57C2]',
      onClick: () => {
        onOpenQrGenerator();
        onClose();
      },
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      bg: 'bg-[#607D8B]',
      onClick: () => {
        onOpenSettings();
        onClose();
      },
    },
    {
      id: 'help',
      label: 'Help and FAQ',
      icon: HelpCircle,
      bg: 'bg-[#29B6F6]',
      onClick: () => {
        onOpenHelp();
        onClose();
      },
    },
    {
      id: 'support',
      label: 'Support Development',
      icon: Heart,
      bg: 'bg-[#EC407A]',
      onClick: () => {
        onOpenSupport();
        onClose();
      },
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-center bg-black/65 animate-fade"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[430px] h-full flex pointer-events-none">
        <aside
          aria-label="Side navigation"
          className="pointer-events-auto flex h-full w-[82%] max-w-[310px] flex-col bg-[#121212] text-white shadow-2xl border-r border-white/10 animate-drawer overflow-y-auto"
        >
          {/* Sign in top bar */}
          <div className="flex items-center justify-between gap-2 bg-[#1A1A1A] px-4 pt-5 pb-4 border-b border-white/5">
            <button
              type="button"
              onClick={() => {
                onSignInClick();
                onClose();
              }}
              className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer group"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2196F3]/20 text-[#2196F3]">
                {userEmail ? (
                  <UserCircle2 className="h-7 w-7" />
                ) : (
                  <LogIn className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-white">
                  {userEmail ? userEmail : 'Sign in to sync documents'}
                </p>
                <p className="text-[12px] text-[#9E9E9E]">
                  {userEmail ? 'Cloud backup ready' : 'Tap to connect account'}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#9E9E9E] hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Green Full Version banner */}
          <div className="mx-3 mt-3 flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#1B5E20] to-[#2E7D32] px-3.5 py-2.5 text-white shadow-sm">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15">
              <Crown className="h-4 w-4 text-[#FFD54F]" />
            </div>
            <span className="text-[13.5px] font-semibold tracking-tight">
              Full Version Activated!
            </span>
          </div>

          {/* Primary All Docs return shortcut when viewing filtered drawer section */}
          {activeSection !== 'all' && (
            <button
              type="button"
              onClick={() => {
                onSelectSection('all');
                onClose();
              }}
              className="mx-3 mt-2 rounded-lg bg-[#FFB300]/15 px-3 py-2 text-left text-xs font-medium text-[#FFB300] hover:bg-[#FFB300]/25 transition-colors cursor-pointer"
            >
              ← Back to All documents
            </button>
          )}

          {/* Colorful Circular Icon List Items */}
          <nav className="mt-2 flex-1 px-2 pb-4">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={`flex w-full items-center gap-3.5 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    item.active
                      ? 'bg-[#FFB300]/15 text-[#FFB300]'
                      : 'text-white hover:bg-white/8'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${item.bg} text-white shadow-sm`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="flex-1 text-[14.5px] font-medium">
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span className="text-xs font-mono tabular-nums text-[#9E9E9E]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Collapsible More section */}
            <div className="mt-2 border-t border-white/10 pt-2">
              <button
                type="button"
                aria-expanded={moreExpanded}
                onClick={() => setMoreExpanded((v) => !v)}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[14px] font-medium text-[#9E9E9E] hover:bg-white/8 hover:text-white transition-colors cursor-pointer"
              >
                <span>More</span>
                {moreExpanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>

              {moreExpanded && (
                <div className="mt-1 space-y-0.5 pl-2">
                  {!isInstalled && (isInstallable || isIOS) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isInstallable) {
                          void install();
                        } else if (isIOS) {
                          setShowIOSGuide((v) => !v);
                        }
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] text-[#FFB300] hover:bg-white/8 cursor-pointer"
                    >
                      <Download className="h-4 w-4" />
                      <span>{isIOS ? 'Install on iOS' : 'Install App'}</span>
                    </button>
                  )}

                  {showIOSGuide && (
                    <div className="mx-3 mb-2 rounded-lg bg-[#1E1E1E] p-3 text-xs text-[#BDBDBD] border border-white/10">
                      Tap the <strong>Share</strong> icon in Safari, then select{' '}
                      <strong>Add to Home Screen</strong>.
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onExportBackup();
                      onClose();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] text-[#E0E0E0] hover:bg-white/8 cursor-pointer"
                  >
                    <FileArchive className="h-4 w-4 text-[#9E9E9E]" />
                    <span>Export Backup JSON</span>
                  </button>

                  <div className="flex items-center gap-3 px-3 py-2.5 text-[13px] text-[#9E9E9E]">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    <span>All scans stay local on device</span>
                  </div>
                </div>
              )}
            </div>
          </nav>

          <div className="border-t border-white/10 px-5 py-3 text-[11px] font-mono text-[#757575]">
            Doc Scanner · Version 1.0.0
          </div>
        </aside>
      </div>
    </div>
  );
};
