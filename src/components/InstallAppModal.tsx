import { useEffect, useRef, useState } from 'react';
import { Download, MoreVertical, PlusSquare, Share, X } from 'lucide-react';
import type { AppLanguage } from '../lib/theme';

interface InstallAppModalProps {
  open: boolean;
  isIos: boolean;
  language: AppLanguage;
  onClose: () => void;
}

type PlatformTab = 'android' | 'ios';

export function InstallAppModal({
  open,
  isIos,
  language,
  onClose,
}: InstallAppModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [platform, setPlatform] = useState<PlatformTab>(() => (isIos ? 'ios' : 'android'));
  const isTaglish = language === 'taglish';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setPlatform(isIos ? 'ios' : 'android');
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, isIos]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => onCloseRef.current();
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="fare-dialog"
      aria-labelledby="install-app-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="install-app-title" className="section-heading">
            {isTaglish ? 'I-install ang ppc trike.' : 'Install ppc trike.'}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
            {isTaglish
              ? 'Idagdag sa Home Screen ng iyong phone para mabilis mabuksan kahit walang internet.'
              : 'Add this guide to your Home Screen for quick full-screen access anytime.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            dialogRef.current?.close();
            onClose();
          }}
          aria-label="Close install instructions"
          className="tap-target flex shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Platform Switcher — Both Android & iPhone supported clearly */}
      <div
        className="surface-inner mt-4 grid grid-cols-2 gap-1 p-1"
        role="tablist"
        aria-label="Choose your device"
      >
        <button
          type="button"
          role="tab"
          aria-selected={platform === 'android'}
          onClick={() => setPlatform('android')}
          className="min-h-[36px] rounded-[10px] text-xs font-semibold transition"
          style={
            platform === 'android'
              ? {
                  background: 'var(--accent-primary)',
                  color: 'var(--accent-primary-ink)',
                }
              : { color: 'var(--ink-secondary)' }
          }
        >
          Android / Chrome
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={platform === 'ios'}
          onClick={() => setPlatform('ios')}
          className="min-h-[36px] rounded-[10px] text-xs font-semibold transition"
          style={
            platform === 'ios'
              ? {
                  background: 'var(--accent-primary)',
                  color: 'var(--accent-primary-ink)',
                }
              : { color: 'var(--ink-secondary)' }
          }
        >
          iPhone / Safari
        </button>
      </div>

      <ol className="mt-3.5 space-y-2.5 text-xs text-[var(--ink-primary)]">
        {platform === 'ios' ? (
          <>
            <li className="surface-inner flex items-start gap-2.5 p-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[11px] font-bold text-[var(--accent-primary-ink)]">
                1
              </span>
              <div className="leading-relaxed">
                {isTaglish ? (
                  <>
                    Pindutin ang <strong>Share</strong> icon{' '}
                    <Share className="inline h-3.5 w-3.5 align-text-bottom" /> sa ibaba ng iyong
                    browser.
                  </>
                ) : (
                  <>
                    Tap the <strong>Share</strong> button{' '}
                    <Share className="inline h-3.5 w-3.5 align-text-bottom" /> in your browser
                    toolbar.
                  </>
                )}
              </div>
            </li>
            <li className="surface-inner flex items-start gap-2.5 p-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[11px] font-bold text-[var(--accent-primary-ink)]">
                2
              </span>
              <div className="leading-relaxed">
                {isTaglish ? (
                  <>
                    Mag-scroll pababa at pindutin ang{' '}
                    <strong>Add to Home Screen</strong>{' '}
                    <PlusSquare className="inline h-3.5 w-3.5 align-text-bottom" />, tapos{' '}
                    <strong>Add</strong>.
                  </>
                ) : (
                  <>
                    Scroll down and tap <strong>Add to Home Screen</strong>{' '}
                    <PlusSquare className="inline h-3.5 w-3.5 align-text-bottom" />, then tap{' '}
                    <strong>Add</strong>.
                  </>
                )}
              </div>
            </li>
          </>
        ) : (
          <>
            <li className="surface-inner flex items-start gap-2.5 p-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[11px] font-bold text-[var(--accent-primary-ink)]">
                1
              </span>
              <div className="leading-relaxed">
                {isTaglish ? (
                  <>
                    Buksan ang browser menu{' '}
                    <MoreVertical className="inline h-3.5 w-3.5 align-text-bottom" /> sa kanang
                    itaas (Chrome / Edge / Brave).
                  </>
                ) : (
                  <>
                    Tap your browser menu{' '}
                    <MoreVertical className="inline h-3.5 w-3.5 align-text-bottom" /> in the
                    top-right corner (Chrome, Edge, or Brave).
                  </>
                )}
              </div>
            </li>
            <li className="surface-inner flex items-start gap-2.5 p-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[11px] font-bold text-[var(--accent-primary-ink)]">
                2
              </span>
              <div className="leading-relaxed">
                {isTaglish ? (
                  <>
                    Pindutin ang <strong>Install app</strong> o <strong>Add to Home screen</strong>{' '}
                    <Download className="inline h-3.5 w-3.5 align-text-bottom" />.
                  </>
                ) : (
                  <>
                    Select <strong>Install app</strong> or <strong>Add to Home screen</strong>{' '}
                    <Download className="inline h-3.5 w-3.5 align-text-bottom" /> to save it on your
                    phone.
                  </>
                )}
              </div>
            </li>
          </>
        )}
      </ol>

      <form method="dialog" className="mt-5">
        <button
          type="submit"
          autoFocus
          onClick={() => onClose()}
          className="tap-target w-full rounded-[var(--radius-inner)] font-semibold transition"
          style={{
            background: 'var(--accent-primary)',
            color: 'var(--accent-primary-ink)',
          }}
        >
          {isTaglish ? 'Naiintindihan' : 'Got it'}
        </button>
      </form>
    </dialog>
  );
}
