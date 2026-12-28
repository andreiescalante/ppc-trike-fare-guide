import { useEffect, useRef } from 'react';
import { Download, MoreVertical, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import type { AppLanguage } from '../lib/theme';

interface InstallAppModalProps {
  open: boolean;
  isIos: boolean;
  language: AppLanguage;
  onClose: () => void;
}

export function InstallAppModal({
  open,
  isIos,
  language,
  onClose,
}: InstallAppModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const isTaglish = language === 'taglish';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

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
          <span
            className="badge-pill inline-flex items-center gap-1 border border-[var(--border-hairline)] px-2.5 py-0.5"
            style={{
              background: 'var(--accent-primary-soft)',
              color: 'var(--ink-primary)',
            }}
          >
            <Smartphone className="h-3.5 w-3.5" />
            Offline App (PWA)
          </span>
          <h2 id="install-app-title" className="section-heading mt-1.5">
            {isTaglish ? 'I-install ang ppc trike.' : 'Install ppc trike.'}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            dialogRef.current?.close();
            onClose();
          }}
          aria-label="Close install instructions"
          className="tap-target flex items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
        {isTaglish
          ? 'Idagdag sa Home Screen ng iyong phone para gumana nang mabilis kahit walang mobile data o Wi-Fi.'
          : 'Add this guide to your Home Screen for full-screen access and instant offline tricycle fare lookups without mobile data.'}
      </p>

      <ol className="mt-4 space-y-2.5 text-xs text-[var(--ink-primary)]">
        {isIos ? (
          <>
            <li className="surface-inner flex items-start gap-2.5 p-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[11px] font-bold text-[var(--accent-primary-ink)]">
                1
              </span>
              <div className="leading-relaxed">
                {isTaglish ? (
                  <>
                    Pindutin ang <strong>Share</strong> icon{' '}
                    <Share className="inline h-3.5 w-3.5 align-text-bottom" /> sa ibaba ng Safari.
                  </>
                ) : (
                  <>
                    Tap the <strong>Share</strong> button{' '}
                    <Share className="inline h-3.5 w-3.5 align-text-bottom" /> in Safari’s bottom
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
                    <PlusSquare className="inline h-3.5 w-3.5 align-text-bottom" />.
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
                    Open your browser menu{' '}
                    <MoreVertical className="inline h-3.5 w-3.5 align-text-bottom" /> in the
                    top-right corner (or address bar install icon on desktop).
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
                    <Download className="inline h-3.5 w-3.5 align-text-bottom" /> to install.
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
