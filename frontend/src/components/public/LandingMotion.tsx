import React from 'react';
import { ArrowRight, ChartNoAxesCombined, Download, Fingerprint, Monitor, Sparkles } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import './landing-motion.css';

const bars = [18, 24, 22, 37, 34, 46, 41, 61, 53, 68, 64, 77, 71, 89, 82, 98];

export function MotionInterlude({ onEnterDemo }: { onEnterDemo: () => void }) {
  return (
    <section className="fc-motion-band" aria-labelledby="fc-motion-title">
      <div className="fc-width fc-motion-layout">
        <div className="fc-scroll-in">
          <h2 id="fc-motion-title">Give your money<br /><em>a direction.</em></h2>
          <p>Find the patterns in your spending. See what your next move could change.</p>
          <button className="fc-btn fc-btn-primary" onClick={onEnterDemo}>Try the demo <ArrowRight size={17} /></button>
        </div>
        <div className="fc-helix-stage" aria-hidden="true">
          <div className="fc-motion-type">{Array.from({ length: 6 }, (_, index) => <span key={index}>Look ahead</span>)}</div>
          <div className="fc-helix"><i /><i /><i /><b /><b /></div>
        </div>
      </div>
    </section>
  );
}

export function MotionDashboard() {
  return (
    <section className="fc-width fc-ledger-reveal" aria-labelledby="fc-ledger-reveal-title">
      <div className="fc-ledger-word" aria-hidden="true">Monthly overview</div>
      <article className="fc-ledger-card">
        <div className="fc-preview-header"><span><BrandLogo size={20} /> Finance Companion</span><span className="fc-sample">Sample data</span></div>
        <div className="fc-preview-body">
          <p>Recorded spending this month</p>
          <strong>₹28,640</strong>
          <div className="fc-plot" aria-hidden="true">{bars.map((height, index) => <i key={index} style={{ height: height + '%' }} />)}</div>
        </div>
      </article>
      <h2 id="fc-ledger-reveal-title">Every number has a source.</h2>
      <p>Start with your recorded activity. See category totals, scheduled bills, and progress toward your goals in one place.</p>
    </section>
  );
}

export function LocalAiDownload() {
  return (
    <section className="fc-install" id="local-ai" aria-labelledby="fc-install-title">
      <div className="fc-width fc-section fc-install-layout">
        <div className="fc-scroll-in">
          <div className="fc-install-icon"><Monitor size={24} aria-hidden="true" /></div>
          <h2 id="fc-install-title">Run the AI on<br /><em>your computer.</em></h2>
          <p>Download the Windows setup script for Finance Companion’s local Qwen model. The model runs without an AI account, API key, or per-message fees.</p>
          <a className="fc-btn fc-btn-primary" href="/downloads/setup-local-ai.ps1" download>
            <Download size={17} /> Download Windows setup
          </a>
          <span className="fc-install-spec"><Fingerprint size={15} /> Local inference · About 1.9 GB for the model</span>
        </div>
        <div className="fc-install-card fc-scroll-in">
          <h3><ChartNoAxesCombined size={19} /> Setup checklist</h3>
          <ol>
            <li>Open your local Finance Companion checkout on Windows and install Python 3.12 and uv.</li>
            <li>Move the downloaded script to that checkout and run it from PowerShell.</li>
            <li>Start the local app with the same internal service token, sign in, and open Insights.</li>
          </ol>
          <code>.\setup-local-ai.ps1</code>
          <p><Sparkles size={15} /> Requires a local Finance Companion checkout. The browser demo uses fictional data and its built-in rule-based assistant.</p>
        </div>
      </div>
    </section>
  );
}
