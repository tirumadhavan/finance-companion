import React, { useRef, useState } from 'react';
import { ArrowRight, CirclePlay, X } from 'lucide-react';

const visitKey = 'fc_walkthrough_prompt_dismissed_v1';

function wasDismissed() {
  try {
    return localStorage.getItem(visitKey) === 'true';
  } catch {
    return false;
  }
}

export function useWalkthroughHelp() {
  const [showWelcome, setShowWelcome] = useState(() => !wasDismissed());
  const [isOpen, setIsOpen] = useState(false);
  const dismiss = () => {
    setShowWelcome(false);
    try { localStorage.setItem(visitKey, 'true'); } catch { /* Available for this session. */ }
  };
  return {
    showWelcome,
    isOpen,
    dismiss,
    open: () => { dismiss(); setIsOpen(true); },
    close: () => setIsOpen(false),
  };
}

export function WalkthroughWelcome({ onWatch, onDismiss }: { onWatch: () => void; onDismiss: () => void }) {
  return <section aria-label="Getting started" className="mx-auto mb-5 flex max-w-7xl flex-wrap items-center justify-between gap-4 rounded-2xl border border-lime-100/20 bg-emerald-950/45 p-4 sm:p-5">
    <div className="flex items-start gap-3">
      <CirclePlay size={22} className="mt-0.5 shrink-0 text-[#def996]" aria-hidden="true" />
      <div>
        <h2 className="font-semibold text-[#f4f6f0]">New to Finance Companion?</h2>
        <p className="mt-1 text-sm text-[#b4beb3]">Take a 46-second tour of the dashboard, Insights, and local AI setup.</p>
      </div>
    </div>
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={onWatch} className="inline-flex items-center gap-2 rounded-full bg-[#def996] px-4 py-2 text-sm font-semibold text-[#13200e]">Watch walkthrough <ArrowRight size={16} aria-hidden="true" /></button>
      <button type="button" onClick={onDismiss} className="rounded-full border border-white/15 px-4 py-2 text-sm text-[#dbe4d7]">Maybe later</button>
    </div>
  </section>;
}

export function WalkthroughDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    const active = document.activeElement;
    dialog.current?.showModal();
    return () => {
      if (active instanceof HTMLElement && active.isConnected) active.focus();
    };
  }, []);

  return <dialog
    ref={dialog}
    onClose={onClose}
    aria-labelledby="fc-walkthrough-title"
    className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-[#101a14] text-[#f3f7ef] shadow-2xl backdrop:bg-black/80"
  >
    <div className="flex items-start justify-between gap-4 p-4 sm:p-6">
      <div>
        <h2 id="fc-walkthrough-title" className="text-lg font-semibold">Finance Companion walkthrough</h2>
        <p className="mt-1 text-sm text-[#b4beb3]">46 seconds · Example screens use fictional data</p>
      </div>
      <form method="dialog">
        <button type="submit" aria-label="Close walkthrough" className="rounded-lg p-2 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#def996]"><X size={20} aria-hidden="true" /></button>
      </form>
    </div>
    <video className="aspect-video w-full bg-black" aria-label="Dashboard walkthrough" controls playsInline preload="none" poster="/media/walkthrough.webp">
      <source src="/media/walkthrough.mp4" type="video/mp4" />
      <a href="/media/walkthrough.mp4">Open the walkthrough video</a>
    </video>
    <details className="p-4 text-sm text-[#b4beb3] sm:p-6">
      <summary className="cursor-pointer font-semibold text-[#f3f7ef]">Read the walkthrough summary</summary>
      <ol className="mt-3 list-decimal space-y-2 pl-5">
        <li>Start at the dashboard to find balances, spending, upcoming bills, and savings goals.</li>
        <li>Open Insights to ask about your spending or explore a purchase scenario with sample data.</li>
        <li>For private Qwen chat, download the Windows setup from the homepage and use it with the local app.</li>
      </ol>
    </details>
  </dialog>;
}
