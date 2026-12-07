import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download } from 'lucide-react';

type SupportedPlatform = 'Windows' | 'macOS' | 'Linux' | 'Android' | 'iOS' | 'other';

type NavigatorWithPlatformHints = Navigator & {
  userAgentData?: { platform?: string };
};

function detectPlatform(): SupportedPlatform {
  const navigatorWithHints = navigator as NavigatorWithPlatformHints;
  const platform = `${navigatorWithHints.userAgentData?.platform ?? ''} ${navigator.platform ?? ''}`.toLowerCase();
  const userAgent = navigator.userAgent.toLowerCase();

  if (/android/.test(userAgent)) return 'Android';
  if (/iphone|ipad|ipod/.test(userAgent) || (/macintosh/.test(userAgent) && navigator.maxTouchPoints > 1)) return 'iOS';
  if (/windows|win32|win64/.test(platform) || /windows/.test(userAgent)) return 'Windows';
  if (/mac|darwin/.test(platform) || /mac os/.test(userAgent)) return 'macOS';
  if (/linux|x11/.test(platform) || /linux/.test(userAgent)) return 'Linux';
  return 'other';
}

const windowsDownloadUrl = (import.meta.env.VITE_WINDOWS_DOWNLOAD_URL ?? '').trim();

export function DeviceDownloadControl() {
  const platform = detectPlatform();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };

    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
    };
  }, [open]);

  if (platform === 'Windows' && windowsDownloadUrl) {
    return (
      <a className="top-action download-action" href={windowsDownloadUrl} download aria-label="Download Aura Studio for Windows x64">
        <Download size={15} aria-hidden="true" />
        <span>Download</span>
      </a>
    );
  }

  const platformLabel = platform === 'other' ? 'this device' : platform;

  return (
    <div className="device-download" ref={containerRef}>
      <button
        ref={triggerRef}
        className="top-action download-action"
        type="button"
        aria-label={`Download Aura Studio for ${platformLabel}`}
        aria-expanded={open}
        aria-controls={open ? 'aura-download-panel' : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <Download size={15} aria-hidden="true" />
        <span>Download</span>
        <ChevronDown size={13} aria-hidden="true" />
      </button>
      {open && (
        <div className="download-popover" id="aura-download-panel" role="region" aria-label="Aura Studio downloads">
          <div className="download-popover-heading">
            <strong>Get Aura Studio</strong>
            <span>Recommended for {platformLabel}</span>
          </div>
          {platform === 'Windows' ? (
            <p className="download-status" aria-live="polite">
              The Windows x64 portable app is ready, but this site does not have a public download URL configured yet.
            </p>
          ) : (
            <p className="download-status" aria-live="polite">
              A native app for {platformLabel} is not available yet. The only packaged desktop build is Windows x64.
            </p>
          )}
          <p className="download-build-note">Downloads are separate from the browser workspace.</p>
        </div>
      )}
    </div>
  );
}
