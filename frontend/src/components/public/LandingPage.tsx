import React, { useRef, useState } from 'react';
import { Activity, ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, ChartNoAxesCombined, Layers3, LockKeyhole, Menu, Target, X } from 'lucide-react';
import './landing.css';

interface LandingPageProps {
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onEnterDemo: () => void;
}

const timeline = [22, 28, 24, 39, 32, 44, 42, 58, 50, 64, 61, 79, 72, 86, 78, 92];

const walkthrough = [
  { title: 'Track spending', heading: 'Find where your money goes.', detail: 'Review transactions by account and category. Add records manually or import a statement with CSV.', image: '/assets/aistudio/download_60dc5296.jpg' },
  { title: 'Look ahead', heading: 'See what next month could cost.', detail: 'Compare spending estimates with your recorded history and check how upcoming bills affect the cash you have available.', image: '/assets/companion-wave.webp' },
  { title: 'Save toward a goal', heading: 'Turn a target into a plan.', detail: 'Enter a monthly contribution to see when a goal might be within reach. Try a different amount to compare scenarios.', image: '/assets/aistudio/download__2__8b04477f.jpg' },
];

export function LandingPage({ onOpenAuth, onEnterDemo }: LandingPageProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const step = walkthrough[activeStep];
  const privacy = useRef<HTMLDialogElement>(null);
  const signup = () => onOpenAuth('signup');

  return (
    <div className="fc-landing" id="top">
      <header className="fc-nav fc-width">
        <a className="fc-wordmark" href="#top"><Layers3 size={20} aria-hidden="true" /> Finance<span>Companion</span></a>
        <nav className={menuOpen ? 'fc-nav-links is-open' : 'fc-nav-links'} aria-label="Main navigation">
          <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
          <a href="#forecasting" onClick={() => setMenuOpen(false)}>Forecasting</a>
          <button onClick={() => { setMenuOpen(false); privacy.current?.showModal(); }}>Privacy</button>
        </nav>
        <div className="fc-nav-actions">
          <button className="fc-signin" onClick={() => onOpenAuth('signin')}>Sign in</button>
          <button className="fc-btn fc-btn-outline fc-nav-start" onClick={signup}>Get started <ArrowUpRight size={15} /></button>
          <button className="fc-menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      <main>
        <section className="fc-hero fc-width" aria-labelledby="fc-hero-title">
          <div className="fc-hero-copy">
            <p className="fc-kicker"><span /> Personal finance intelligence</p>
            <h1 id="fc-hero-title">See your money.<br /><em>Think ahead.</em></h1>
            <p className="fc-lead">Understand where your money goes, see what next month could cost, and make plans around the numbers you actually have.</p>
            <div className="fc-actions">
              <button className="fc-btn fc-btn-primary" onClick={onEnterDemo}>Try Demo Mode <ArrowUpRight size={18} /></button>
              <button className="fc-btn fc-btn-outline" onClick={signup}>Create account <ArrowRight size={17} /></button>
            </div>
          </div>
          <div className="fc-visual">
            <div className="fc-orbit fc-orbit-one" aria-hidden="true" /><div className="fc-orbit fc-orbit-two" aria-hidden="true" />
            <div className="fc-preview">
              <div className="fc-preview-header"><span><Activity size={16} /> Portfolio overview</span><span className="fc-sample">Sample data</span></div>
              <div className="fc-preview-body">
                <p>Recorded net worth</p><strong>₹2,48,620<span>.00</span></strong>
                <div className="fc-plot" role="img" aria-label="Illustrative portfolio trend rising across four weeks">
                  {timeline.map((value, index) => <i key={index} style={{ height: value + '%' }} />)}
                </div>
                <div className="fc-axis"><span>Week 1</span><span>Week 2</span><span>Week 3</span><span>Week 4</span></div>
              </div>
              <div className="fc-preview-footer"><LockKeyhole size={13} /> Recorded balances and transactions</div>
            </div>
            <div className="fc-float">
              <ChartNoAxesCombined size={19} /><div><span>Next-month estimate</span><strong>₹32k–₹39k</strong></div>
            </div>
          </div>
          <a className="fc-scroll" href="#features"><ArrowDown size={15} /> Explore features</a>
        </section>

        <section className="fc-features fc-width" id="features" aria-labelledby="fc-features-title">
          <div className="fc-section-heading"><h2 id="fc-features-title">Know where you stand.</h2><p>Connect your day-to-day decisions to your longer-term plans.</p></div>
          <div className="fc-grid">
            <article id="forecasting"><ChartNoAxesCombined /><h3>Forecast spending</h3><p>Estimate month-end and next-month expenses from your recorded history, with a range based on past spending.</p></article>
            <article><CalendarDays /><h3>Plan for bills</h3><p>Keep track of what’s due and estimate how much cash you’ll have left after bills and planned savings.</p></article>
            <article><Target /><h3>Test a savings plan</h3><p>See how different monthly contributions might change when you reach a goal.</p></article>
          </div>
        </section>
        <section className="fc-tour fc-width" aria-labelledby="fc-tour-title">
          <div className="fc-section-heading">
            <h2 id="fc-tour-title">Take a closer look.</h2>
            <p>Explore how the dashboard helps with everyday decisions.</p>
          </div>
          <div className="fc-tour-controls" role="group" aria-label="Explore the app">
            {walkthrough.map((item, index) => <button type="button" key={item.title}
              aria-pressed={activeStep === index} onClick={() => setActiveStep(index)}>{item.title}</button>)}
          </div>
          <article className="fc-tour-panel" key={step.title}>
            <img src={step.image} alt="" loading="lazy" decoding="async" />
            <div className="fc-tour-content">
              <h3>{step.heading}</h3>
              <p>{step.detail}</p>
              <button className="fc-btn fc-btn-primary" onClick={onEnterDemo}>Open the demo <ArrowUpRight size={16} /></button>
            </div>
          </article>
        </section>

        <section className="fc-faq fc-width" aria-labelledby="fc-faq-title">
          <div className="fc-section-heading"><h2 id="fc-faq-title">Common questions</h2></div>
          <details><summary>Where do forecasts come from?</summary><p>Finance Companion uses recorded income and spending patterns. Forecasts show a range when there is enough history.</p></details>
          <details><summary>Can I try it without entering my financial data?</summary><p>Yes. Demo Mode includes fictional accounts and transactions. You can explore the dashboard and ask the assistant questions about those sample records.</p></details>
          <details><summary>Can I connect my bank?</summary><p>You can import a CSV statement today. Live bank sync is planned and requires an approved provider.</p></details>
        </section>

        <section className="fc-closing fc-width">
          <div><LockKeyhole size={21} /><h2>Start with a demo.</h2><p>Explore the dashboard with fictional transactions before entering your own.</p></div>
          <button className="fc-btn fc-btn-primary" onClick={onEnterDemo}>Explore the demo <ArrowUpRight size={17} /></button>
        </section>
      </main>

      <footer className="fc-footer fc-width">
        <a className="fc-wordmark" href="#top"><Layers3 size={18} aria-hidden="true" /> Finance<span>Companion</span></a>
        <button onClick={() => privacy.current?.showModal()}>Privacy</button>
      </footer>
      <dialog className="fc-dialog" ref={privacy} aria-labelledby="fc-privacy-title">
        <form method="dialog"><button className="fc-close" aria-label="Close privacy information"><X size={22} /></button></form>
        <h2 id="fc-privacy-title">Privacy and your data</h2>
        <p>Signed-in financial records are scoped to your account. The demo uses fictional records stored in your browser.</p>
        <p>Import or export transactions with CSV. Current bank syncing uses a fictional provider for testing. Finance Companion does not collect bank passwords or UPI PINs.</p>
        <form method="dialog"><button className="fc-btn fc-btn-outline">Close</button></form>
      </dialog>
    </div>
  );
}
