import React, { useEffect, useRef, useState } from 'react';
import {
  Activity, ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, ChartNoAxesCombined,
  Database, FileSpreadsheet, Fingerprint, LockKeyhole, Menu, ShieldCheck, Sparkles,
  Target, WalletCards, X,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import './landing.css';
import { LocalAiDownload, MotionDashboard, MotionInterlude } from './LandingMotion';

interface LandingPageProps {
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onEnterDemo: () => void;
  hostedAuth?: {
    signedIn: boolean;
    signIn: () => Promise<{ error?: string }>;
    signOut: () => Promise<void>;
    error: string | null;
  };
}

const timeline = [24, 28, 22, 39, 32, 44, 42, 58, 50, 64, 61, 79, 72, 86, 78, 92];
const walkthrough = [
  { title: 'Track spending', heading: 'Find where your money goes.', detail: 'Review transactions by account and category. Add records manually or import a statement with CSV.', image: '/assets/aistudio/download_60dc5296.jpg', icon: WalletCards },
  { title: 'Look ahead', heading: 'See what next month could cost.', detail: 'Compare spending estimates with your recorded history and check how upcoming bills affect the cash you have available.', image: '/assets/companion-wave.webp', icon: ChartNoAxesCombined },
  { title: 'Save toward a goal', heading: 'Turn a target into a plan.', detail: 'Enter a monthly contribution to see when a goal might be within reach. Try a different amount to compare scenarios.', image: '/assets/aistudio/download__2__8b04477f.jpg', icon: Target },
];

const examples = [
  { question: 'How much went to groceries?', answer: 'You recorded ₹8,400 in groceries this month.' },
  { question: 'And last month?', answer: 'You recorded ₹9,750 in groceries last month. That’s ₹1,350 more than this month so far.' },
  { question: 'What bills are due?', answer: 'Your sample records show rent of ₹24,000 and internet of ₹999 coming up.' },
];

const rupees = (value: number) => '₹' + value.toLocaleString('en-IN');

export function LandingPage({ onOpenAuth, onEnterDemo, hostedAuth }: LandingPageProps) {
  const [startingSignIn, setStartingSignIn] = useState(false);
  const startSignIn = async () => {
    if (!hostedAuth) return;
    setStartingSignIn(true);
    const result = await hostedAuth.signIn();
    if (result.error) setStartingSignIn(false);
  };
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [example, setExample] = useState(1);
  const [contribution, setContribution] = useState(6000);
  const stage = useRef<HTMLElement>(null);
  const tour = useRef<HTMLElement>(null);
  const privacy = useRef<HTMLDialogElement>(null);
  const step = walkthrough[activeStep];
  const signup = () => onOpenAuth('signup');

  useEffect(() => {
    const hero = stage.current;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!hero) return;
    const chapters = [...(tour.current?.querySelectorAll<HTMLElement>('[data-chapter]') ?? [])].reverse();
    let frame = 0;
    const update = () => {
      frame = 0;
      if (!preference.matches && innerWidth > 700 && chapters.length) {
        const line = innerHeight * .43;
        const chapter = chapters.find(entry => entry.getBoundingClientRect().top <= line);
        if (chapter && chapters[0].getBoundingClientRect().bottom > 0) setActiveStep(Number(chapter.dataset.chapter));
      }
      const offset = preference.matches ? 0 : Math.min(window.scrollY * .22, 150);
      hero.style.setProperty('--hero-shift', `${offset}px`);
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    preference.addEventListener('change', request);
    request();
    return () => {
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      preference.removeEventListener('change', request);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="fc-landing" id="top">
      <header className="fc-nav fc-width">
        <a className="fc-wordmark" href="#top"><BrandLogo size={31} /> Finance<span>Companion</span></a>
        <nav className={menuOpen ? 'fc-nav-links is-open' : 'fc-nav-links'} aria-label="Main navigation">
          <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
          <a href="#forecasting" onClick={() => setMenuOpen(false)}>Forecasts</a>
          <a href="#launch-film" onClick={() => setMenuOpen(false)}>Watch</a>
          <a href="#model" onClick={() => setMenuOpen(false)}>Private AI</a>
          <a href="#local-ai" onClick={() => setMenuOpen(false)}>Download</a>
          <a href="#founder" onClick={() => setMenuOpen(false)}>About</a>
          <button type="button" onClick={() => { setMenuOpen(false); privacy.current?.showModal(); }}>Privacy</button>
        </nav>
        <div className="fc-nav-actions">
          {import.meta.env.VITE_PUBLIC_DEMO === 'true' ? (
            <>
              {hostedAuth && (hostedAuth.signedIn ? (
                <button className="fc-signin" onClick={hostedAuth.signOut}>Sign out</button>
              ) : (
                <button className="fc-signin" disabled={startingSignIn} onClick={startSignIn} aria-label="Sign in with Google">
                  {startingSignIn ? 'Opening Google…' : 'Sign in'}
                </button>
              ))}
              <button className="fc-btn fc-btn-primary" onClick={onEnterDemo}>Open demo</button>
            </>
          ) : <>
            <button className="fc-signin" onClick={() => onOpenAuth('signin')}>Sign in</button>
            <button className="fc-btn fc-btn-primary fc-nav-start" onClick={signup}>Get started <ArrowRight size={15} /></button>
          </>}
          <button className="fc-menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      <main>
        {hostedAuth?.error && <p role="alert" className="fc-width py-3">{hostedAuth.error}</p>}
        {hostedAuth?.signedIn && <p role="status" className="fc-width py-3">Signed in with Google. The hosted dashboard uses fictional data.</p>}
        <section className="fc-stage" ref={stage} aria-labelledby="fc-hero-title">
          <div className="fc-stage-art" aria-hidden="true" />
          <div className="fc-width fc-stage-main">
            <div className="fc-hero-copy">
              <a className="fc-kicker" href="#model"><span /> Private finance intelligence <ArrowRight size={13} /></a>
              <h1 id="fc-hero-title">Financial clarity<br /><em>grows</em> with you.</h1>
              <p>See where your money goes, plan for what’s ahead, and ask questions about your own financial records.</p>
              <button className="fc-btn fc-btn-primary fc-hero-action" onClick={onEnterDemo}>Try for free <ArrowRight size={18} /></button>
              <div className="fc-hero-foot"><ShieldCheck size={15} /> {import.meta.env.VITE_PUBLIC_DEMO === 'true' ? 'Public preview · Fictional data only' : 'No card or sign-in needed for the demo'}</div>
            </div>

            <div className="fc-hero-cards" id="features">
              <a className="fc-glass-card" href="#tour">
                <div className="fc-card-title"><span><Database size={19} /></span><h2>See it all together</h2></div>
                <p>Bring accounts, transactions, budgets, bills, and savings goals into one view.</p>
                <div className="fc-data-art" aria-hidden="true">
                  <div><WalletCards /><FileSpreadsheet /><Target /><CalendarDays /></div>
                  <i /><i /><i /><i /><span><BrandLogo size={36} /></span>
                </div>
              </a>
              <a className="fc-glass-card" href="#forecasting">
                <div className="fc-card-title"><span><Activity size={19} /></span><h2>Look a month ahead</h2></div>
                <p>Spot spending patterns and estimate upcoming expenses from your own history.</p>
                <div className="fc-card-plot" aria-hidden="true">{timeline.map((value, index) => <i key={index} style={{ height: value + '%', '--bar-delay': index * 30 + 'ms' } as React.CSSProperties} />)}</div>
              </a>
              <a className="fc-glass-card" href="#model">
                <div className="fc-card-title"><span><ShieldCheck size={19} /></span><h2>Ask privately</h2></div>
                <p>Ask a follow-up without sending your financial records to an outside AI provider.</p>
                <div className="fc-radar" aria-hidden="true"><i /><i /><i /><span><Fingerprint size={29} /></span><b /><b /><b /></div>
              </a>
            </div>

            <div className="fc-capabilities" aria-label="Supported features">
              <span><WalletCards size={19} /> Accounts</span><span><FileSpreadsheet size={19} /> CSV import</span>
              <span><CalendarDays size={19} /> Bills</span><span><Target size={19} /> Savings goals</span><span><Sparkles size={19} /> Private AI</span>
            </div>
          </div>
        </section>

        <section className="fc-width fc-section fc-film" id="launch-film" aria-labelledby="fc-film-title">
          <div className="fc-film-copy fc-scroll-in">
            <h2 id="fc-film-title">See it<br /><em>in action.</em></h2>
            <p>Watch a 32-second preview of the dashboard, spending breakdowns, and savings goals.</p>
            <button className="fc-btn fc-btn-outline" onClick={onEnterDemo}>Try the interactive demo <ArrowRight size={16} /></button>
          </div>
          <figure className="fc-film-screen fc-scroll-in">
            <video aria-label="Finance Companion launch film" controls playsInline preload="none" poster="/media/launch.webp">
              <source src="/media/launch.mp4" type="video/mp4" />
              <a href="/media/launch.mp4">Open the launch film</a>
            </video>
            <figcaption>Finance Companion launch film · Sample data</figcaption>
          </figure>
        </section>

        <MotionInterlude onEnterDemo={onEnterDemo} />

        <section className="fc-width fc-section fc-tour" id="tour" ref={tour} aria-labelledby="fc-tour-title">
          <div className="fc-section-heading fc-scroll-in">
            <h2 id="fc-tour-title">Your money, <em>in focus.</em></h2>
            <p>Follow the workflow from everyday transactions to plans for the months ahead.</p>
          </div>
          <div className="fc-tour-layout">
            <div className="fc-tour-steps">
              {walkthrough.map(({ title, heading, detail, icon: Icon }, index) => (
                <article key={title} className="fc-chapter" data-chapter={index}>
                  <button type="button" aria-pressed={activeStep === index} onClick={() => setActiveStep(index)}>
                    <Icon size={17} /> {title}
                  </button>
                  <h3>{heading}</h3><p>{detail}</p>
                </article>
              ))}
            </div>
            <div className="fc-tour-sticky">
              <article className="fc-tour-panel" key={step.title}>
                <img src={step.image} alt="" loading="lazy" decoding="async" />
                <div className="fc-tour-content">
                  <p>{step.title}</p><h3>{step.heading}</h3>
                  <button className="fc-btn fc-btn-primary" onClick={onEnterDemo}>Open the demo <ArrowUpRight size={16} /></button>
                </div>
              </article>
              <div className="fc-tour-progress" aria-hidden="true">{walkthrough.map((item, index) => <i key={item.title} data-active={activeStep === index} />)}</div>
            </div>
          </div>
        </section>

        <MotionDashboard />

        <section className="fc-width fc-section fc-forecast" id="forecasting" aria-labelledby="fc-forecast-title">
          <div className="fc-section-heading fc-scroll-in"><h2 id="fc-forecast-title">Make a plan.<br /><em>Then try another.</em></h2>
            <p>Use spending estimates to prepare for next month, or change a savings contribution to see how the timeline moves.</p></div>
          <div className="fc-forecast-grid">
            <article className="fc-preview fc-scroll-in">
              <div className="fc-preview-header"><span><Activity size={16} /> Spending outlook</span><span className="fc-sample">Sample data</span></div>
              <div className="fc-preview-body">
                <p>Estimated next month</p><strong>₹32,000–₹39,000</strong>
                <div className="fc-plot" role="img" aria-label="Illustrative spending trend across four weeks">
                  {timeline.map((value, index) => <i key={index} style={{ height: value + '%' }} />)}
                </div>
                <div className="fc-axis"><span>Week 1</span><span>Week 2</span><span>Week 3</span><span>Week 4</span></div>
              </div>
              <div className="fc-preview-footer"><ChartNoAxesCombined size={15} /> Estimates reflect the recorded spending range</div>
            </article>
            <article className="fc-calculator fc-scroll-in">
              <div className="fc-preview-header"><span><Target size={16} /> Goal calculator</span><span className="fc-sample">Illustration</span></div>
              <div className="fc-calculator-body">
                <p><strong>₹60,000</strong> left to save</p>
                <label htmlFor="fc-contribution">Monthly contribution <strong>{rupees(contribution)}</strong></label>
                <input id="fc-contribution" type="range" min={2000} max={15000} step={500} value={contribution} onChange={event => setContribution(Number(event.target.value))} aria-valuetext={rupees(contribution) + ' per month'} />
                <div className="fc-axis"><span>₹2,000</span><span>₹15,000</span></div>
                <p className="fc-calculator-result"><output htmlFor="fc-contribution" aria-live="polite">{Math.ceil(60000 / contribution)} months</output><span>With equal monthly contributions</span></p>
              </div>
            </article>
          </div>
        </section>

        <section className="fc-model" id="model" aria-labelledby="fc-model-title">
          <div className="fc-width fc-section fc-model-layout">
            <div className="fc-scroll-in">
              <h2 id="fc-model-title">Ask naturally.<br /><em>Get real numbers.</em></h2>
              <p>The local Qwen model interprets your question and its follow-ups. Finance Companion checks your signed-in account and calculates the answer from your records.</p>
              <ul>
                <li><Sparkles size={18} /> A small model interprets your question.</li>
                <li><Database size={18} /> Your account data stays with the finance engine.</li>
                <li><LockKeyhole size={18} /> No third-party AI service receives the chat.</li>
              </ul>
            </div>
            <div className="fc-preview fc-model-chat fc-scroll-in">
              <div className="fc-preview-header"><span><Sparkles size={17} /> Ask Finance Companion</span><span className="fc-sample">Example conversation</span></div>
              <div className="fc-chat-examples" role="group" aria-label="Example questions">
                {examples.map((item, index) => <button type="button" key={item.question} aria-pressed={example === index} onClick={() => setExample(index)}>{item.question}</button>)}
              </div>
              <div className="fc-chat-thread" key={example} aria-live="polite">
                {example === 1 && <p className="fc-chat-context">Earlier question · {examples[0].question}</p>}
                <p className="fc-chat-question">{examples[example].question}</p>
                <p className="fc-chat-answer">{examples[example].answer}</p>
              </div>
              <div className="fc-preview-footer"><ShieldCheck size={15} /> Read-only answers from recorded data</div>
            </div>
          </div>
        </section>

        <LocalAiDownload />

        <section className="fc-width fc-section fc-faq" aria-labelledby="fc-faq-title">
          <div className="fc-section-heading fc-scroll-in"><h2 id="fc-faq-title">Common <em>questions.</em></h2></div>
          <details><summary>Where do forecasts come from?</summary><p>Finance Companion uses recorded income and spending patterns. Forecasts show a range when there is enough history.</p></details>
          <details><summary>Can I try it without entering my financial data?</summary><p>Yes. The free demo includes fictional accounts and transactions. You can explore the dashboard and ask about those sample records.</p></details>
          <details><summary>Can I connect my bank?</summary><p>You can import a CSV statement today. Live bank sync is planned and requires an approved provider.</p></details>
          <details><summary>Does the AI move money?</summary><p>The assistant reads your records and helps you compare scenarios. Your financial decisions stay with you.</p></details>
        </section>

        <section className="fc-width fc-section fc-founder" id="founder" aria-labelledby="fc-founder-title">
          <div className="fc-founder-mark" aria-hidden="true">M<span>.</span></div>
          <div className="fc-scroll-in">
            <p className="fc-founder-label">The maker</p>
            <h2 id="fc-founder-title">Madhavan TR</h2>
            <p>I’m building Finance Companion to make everyday money easier to track and the next financial decision easier to understand.</p>
          </div>
        </section>

        <section className="fc-closing fc-width" aria-labelledby="fc-closing-title">
          <div><h2 id="fc-closing-title">See it with <em>sample data.</em></h2><p>Explore the dashboard before adding any of your own financial records.</p></div>
          <button className="fc-btn fc-btn-primary" onClick={onEnterDemo}>Try for free <ArrowUpRight size={17} /></button>
        </section>
      </main>

      <footer className="fc-footer fc-width">
        <a className="fc-wordmark" href="#top"><BrandLogo size={26} /> Finance<span>Companion</span></a>
        <div><a href="#top">Back to top <ArrowDown size={14} /></a><button type="button" onClick={() => privacy.current?.showModal()}>Privacy</button></div>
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
