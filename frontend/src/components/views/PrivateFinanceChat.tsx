import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, RotateCcw, Square } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { financeApi } from '../../services/financeApi';

interface Turn {
  question: string;
  answer?: string;
  error?: string;
}

const suggestions = ['Where did my money go last month?', 'How much did I spend on groceries?', 'What bills are due?', 'Can I spend ₹5,000?'];

export function PrivateFinanceChat({ token, privacyMode }: { token: string; privacyMode: boolean }) {
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState(false);
  const context = useRef<{ plan: unknown; question?: string }>({ plan: null });
  const active = useRef<AbortController | null>(null);
  const transcript = useRef<HTMLDivElement>(null);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [turns]);

  const send = async (value: string, retry = false) => {
    const question = value.trim();
    if (!question || active.current) return;

    const controller = new AbortController();
    active.current = controller;
    setInput('');
    setPending(true);
    setTurns(existing => [...(retry ? existing.slice(0, -1) : existing).slice(-19), { question }]);
    try {
      const result = await financeApi.askFinanceChat({
        question,
        previous: context.current.plan,
        lastQuestion: context.current.question,
        hidden: privacyMode,
      }, token, controller.signal);
      if (!controller.signal.aborted) {
        if (result.plan) context.current = { plan: result.plan, question };
        setTurns(existing => [...existing.slice(0, -1), { question, answer: result.answer }]);
      }
    } catch (error) {
      if (!controller.signal.aborted) setTurns(existing => [...existing.slice(0, -1), {
        question, error: error instanceof Error ? error.message : 'Local AI chat is unavailable.',
      }]);
    } finally {
      if (active.current === controller) {
        active.current = null;
        setPending(false);
      }
    }
  };

  const stop = () => {
    active.current?.abort();
    active.current = null;
    setPending(false);
    setTurns(existing => existing.slice(0, -1));
  };

  const clear = () => {
    stop();
    setTurns([]);
    setInput('');
    context.current = { plan: null };
  };

  return (
    <section aria-labelledby="companion-title" className="workspace-assistant min-w-0 rounded-3xl border border-emerald-200/20 p-5 sm:p-7">
      <div className="flex items-start gap-3">
        <BrandLogo size={40} className="border border-emerald-300/25" />
        <div className="grow">
          <h2 id="companion-title" className="text-xl font-semibold text-white">Ask Finance Companion</h2>
          <p className="mt-1 text-sm text-emerald-100/70">Private AI · Runs on this computer</p>
        </div>
        <button type="button" aria-label="Clear chat" title="Clear chat" className="workspace-secondary" disabled={!turns.length} onClick={clear}>
          <RotateCcw size={15} aria-hidden="true" />
        </button>
      </div>
      {!turns.length && <div className="mt-5 flex flex-wrap gap-2" aria-label="Suggested questions">
        {suggestions.map(prompt => <button type="button" className="workspace-prompt" key={prompt} onClick={() => void send(prompt)}>{prompt}</button>)}
      </div>}
      <div ref={transcript} role="log" aria-label="Finance chat messages" aria-live="polite" className="mt-4 max-h-96 space-y-3 overflow-y-auto">
        {turns.map((turn, index) => <div key={index} className="workspace-reply space-y-2 text-sm leading-relaxed">
          <p className="ml-auto w-fit max-w-[92%] break-words rounded-2xl rounded-br-sm bg-emerald-100/15 px-4 py-2.5 text-emerald-50">{turn.question}</p>
          <div className="mr-3 whitespace-pre-line break-words rounded-2xl rounded-bl-sm border border-white/10 bg-black/25 px-4 py-2.5 text-white/90">
            {turn.answer ?? turn.error ?? 'Checking your records…'}
            {turn.error && index === turns.length - 1 && <button type="button" className="ml-2 underline text-emerald-200" onClick={() => void send(turn.question, true)}>Retry</button>}
          </div>
        </div>)}
      </div>
      <form className="mt-4" onSubmit={event => { event.preventDefault(); void send(input); }}>
        <label className="sr-only" htmlFor="private-finance-question">Ask Finance Companion</label>
        <div className="workspace-composer">
          <input id="private-finance-question" maxLength={400} value={input} onChange={event => setInput(event.target.value)}
            placeholder={turns.length ? 'Ask a follow-up…' : 'Ask about your spending, income, or bills…'} required />
          {pending ? <button type="button" aria-label="Stop response" onClick={stop}><Square size={15} /></button> :
            <button type="submit" aria-label="Send question" disabled={!input.trim()}><ArrowUp size={19} /></button>}
        </div>
      </form>
    </section>
  );
}
