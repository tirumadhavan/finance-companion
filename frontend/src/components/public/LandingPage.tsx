import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  ArrowRight,
  WalletCards,
  PieChart,
  Target,
  CalendarClock,
  Sparkles,
  Layers,
  CheckCircle2,
  RefreshCw,
  TrendingUp,
  Menu,
  X,
  ExternalLink,
  ChevronRight,
  Shield,
  FileCheck
} from 'lucide-react';

interface LandingPageProps {
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onEnterDemo: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenAuth,
  onEnterDemo,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#080b09] text-[#F5F5F0] antialiased selection:bg-[#42D392]/30 selection:text-[#F5F5F0] overflow-x-hidden relative">
      {/* Ambient background glows */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          className="absolute -top-40 left-1/4 w-[800px] h-[800px] rounded-full opacity-40 blur-[160px]"
          style={{
            background:
              'radial-gradient(circle, rgba(66, 211, 146, 0.18) 0%, rgba(20, 80, 50, 0.05) 60%, transparent 80%)',
          }}
        />
        <div
          className="absolute top-1/2 -right-40 w-[600px] h-[600px] rounded-full opacity-30 blur-[150px]"
          style={{
            background:
              'radial-gradient(circle, rgba(16, 185, 129, 0.12) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* Navigation Bar */}
      <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-[#080b09]/80 border-b border-white/6 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Brand */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => scrollTo('hero')}>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#165a3d] to-[#42D392] flex items-center justify-center text-white shadow-lg shadow-[#42D392]/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="font-editorial text-lg sm:text-xl font-bold tracking-tight text-[#F5F5F0]">
              Finance Companion
            </span>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-[#8E9A92]">
            <button
              onClick={() => scrollTo('hero')}
              className="hover:text-[#F5F5F0] transition-colors"
            >
              Home
            </button>
            <button
              onClick={() => scrollTo('features')}
              className="hover:text-[#F5F5F0] transition-colors"
            >
              Features
            </button>
            <button
              onClick={() => scrollTo('how-it-works')}
              className="hover:text-[#F5F5F0] transition-colors"
            >
              How It Works
            </button>
            <button
              onClick={() => scrollTo('privacy')}
              className="hover:text-[#F5F5F0] transition-colors"
            >
              Privacy
            </button>
          </nav>

          {/* Action CTAs */}
          <div className="hidden sm:flex items-center gap-3">
            <button
              onClick={() => onOpenAuth('signin')}
              className="px-4 py-2 text-xs font-semibold text-[#8E9A92] hover:text-[#F5F5F0] transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              onClick={() => onOpenAuth('signup')}
              className="px-5 py-2.5 rounded-full bg-[#42D392] hover:bg-[#34c783] text-[#080b09] font-bold text-xs tracking-wide shadow-lg shadow-[#42D392]/20 transition-all cursor-pointer"
            >
              Get Started
            </button>
          </div>

          {/* Mobile hamburger */}
          <div className="sm:hidden flex items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-[#8E9A92] hover:text-[#F5F5F0] hover:bg-white/6"
              aria-label="Toggle Navigation"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="sm:hidden border-b border-white/8 bg-[#0b100d]/95 backdrop-blur-2xl p-4 space-y-3 animate-in slide-in-from-top duration-200">
            <button
              onClick={() => scrollTo('hero')}
              className="w-full text-left py-2 text-sm text-[#8E9A92] hover:text-[#F5F5F0]"
            >
              Home
            </button>
            <button
              onClick={() => scrollTo('features')}
              className="w-full text-left py-2 text-sm text-[#8E9A92] hover:text-[#F5F5F0]"
            >
              Features
            </button>
            <button
              onClick={() => scrollTo('how-it-works')}
              className="w-full text-left py-2 text-sm text-[#8E9A92] hover:text-[#F5F5F0]"
            >
              How It Works
            </button>
            <button
              onClick={() => scrollTo('privacy')}
              className="w-full text-left py-2 text-sm text-[#8E9A92] hover:text-[#F5F5F0]"
            >
              Privacy
            </button>
            <div className="pt-3 border-t border-white/8 flex flex-col gap-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('signin');
                }}
                className="w-full py-2.5 rounded-xl bg-white/6 text-xs font-semibold text-[#F5F5F0] text-center"
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('signup');
                }}
                className="w-full py-2.5 rounded-xl bg-[#42D392] text-xs font-bold text-[#080b09] text-center shadow-lg shadow-[#42D392]/20"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="hero" className="relative z-10 pt-16 sm:pt-24 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Text Column */}
          <div className="lg:col-span-6 space-y-6 sm:space-y-8 text-center lg:text-left">
            {/* Emerald Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#165a3d]/30 border border-[#42D392]/30 text-[#42D392] text-[11px] font-semibold tracking-wider uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              <span>YOUR MONEY, MORE CLEARLY</span>
            </div>

            {/* Main Headline */}
            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#F5F5F0] leading-[1.12]">
              Make your money <br />
              <span className="text-[#42D392] drop-shadow-[0_0_35px_rgba(66,211,146,0.3)]">
                work for you.
              </span>
            </h1>

            {/* Supporting Copy */}
            <p className="text-sm sm:text-base text-[#8E9A92] max-w-xl mx-auto lg:mx-0 leading-relaxed font-normal">
              Track your accounts, understand your spending, set goals and build a healthier financial future — all in one place.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 sm:gap-4 pt-2">
              <button
                onClick={() => onOpenAuth('signup')}
                className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-[#42D392] hover:bg-[#34c783] text-[#080b09] font-bold text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 shadow-xl shadow-[#42D392]/25 hover:shadow-[#42D392]/40 transition-all cursor-pointer group"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={() => onOpenAuth('signin')}
                className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-white/6 hover:bg-white/10 text-xs sm:text-sm font-semibold text-[#F5F5F0] border border-white/10 transition-all cursor-pointer"
              >
                Sign In
              </button>

              <button
                onClick={onEnterDemo}
                className="w-full sm:w-auto px-6 py-3.5 rounded-full text-xs sm:text-sm font-medium text-[#42D392] hover:text-[#34c783] hover:bg-[#42D392]/5 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Try Demo Mode</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* 3 Trust Badges */}
            <div className="grid grid-cols-3 gap-3 pt-6 border-t border-white/8 max-w-md mx-auto lg:mx-0 text-left">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F5F5F0]">
                  <ShieldCheck className="w-4 h-4 text-[#42D392]" />
                  <span>Secure</span>
                </div>
                <p className="text-[10px] text-[#8E9A92] leading-tight">
                  Your data stays private
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F5F5F0]">
                  <FileCheck className="w-4 h-4 text-[#42D392]" />
                  <span>Connected</span>
                </div>
                <p className="text-[10px] text-[#8E9A92] leading-tight">
                  Link your accounts
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F5F5F0]">
                  <RefreshCw className="w-4 h-4 text-[#42D392]" />
                  <span>Always updated</span>
                </div>
                <p className="text-[10px] text-[#8E9A92] leading-tight">
                  Real-time insights
                </p>
              </div>
            </div>
          </div>

          {/* Right Product Preview Mockup (Perspective Frosted Glass Card) */}
          <div className="lg:col-span-6 relative">
            {/* Atmospheric mountain glow */}
            <div className="absolute -inset-4 bg-gradient-to-tr from-[#165a3d]/20 to-transparent rounded-3xl blur-2xl pointer-events-none" />

            <div className="relative rounded-3xl bg-[#0c120f]/90 border border-white/12 p-5 sm:p-7 shadow-2xl backdrop-blur-2xl space-y-6">
              {/* Mock Top bar */}
              <div className="flex items-center justify-between pb-4 border-b border-white/8">
                <div>
                  <p className="text-xs text-[#8E9A92]">Good morning, Alex</p>
                  <p className="text-[11px] text-[#8E9A92]/70">Here's your financial overview for today.</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#165a3d]/40 border border-[#42D392]/30 text-[10px] font-semibold text-[#42D392]">
                  Live Overview
                </span>
              </div>

              {/* Total Balance Card */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-7 space-y-1">
                  <p className="text-xs text-[#8E9A92] font-medium">Total Balance</p>
                  <p className="font-editorial text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F5F0]">
                    ₹4,89,232.00
                  </p>
                  <div className="flex items-center gap-1.5 text-xs text-[#42D392] font-semibold pt-1">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>+12% vs last month</span>
                  </div>
                </div>

                {/* Donut representation */}
                <div className="sm:col-span-5 p-3 rounded-2xl bg-white/4 border border-white/6 flex items-center justify-between">
                  <div className="w-16 h-16 rounded-full border-4 border-[#42D392] border-t-emerald-300 border-r-teal-500 border-b-cyan-600 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-[#F5F5F0]">54%</span>
                  </div>
                  <div className="text-[10px] space-y-0.5 text-[#8E9A92]">
                    <p className="text-[#F5F5F0] font-medium">Housing 54%</p>
                    <p>Food 18%</p>
                    <p>Transport 12%</p>
                    <p>Other 16%</p>
                  </div>
                </div>
              </div>

              {/* Recent Transactions Snippet */}
              <div className="space-y-2.5 pt-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#F5F5F0]">Recent Transactions</span>
                  <span className="text-[11px] text-[#42D392] cursor-pointer" onClick={() => onOpenAuth('signin')}>View all</span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/4 border border-white/6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#42D392]/15 text-[#42D392] flex items-center justify-center text-xs font-bold">
                        S
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#F5F5F0]">Spotify Premium</p>
                        <p className="text-[10px] text-[#8E9A92]">Entertainment · Today</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-rose-400">-₹799.00</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/4 border border-white/6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-teal-500/15 text-teal-400 flex items-center justify-center text-xs font-bold">
                        N
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#F5F5F0]">Nature's Basket</p>
                        <p className="text-[10px] text-[#8E9A92]">Groceries · Yesterday</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-rose-400">-₹4,250.00</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/4 border border-white/6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center text-xs font-bold">
                        T
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#F5F5F0]">Tech Salary Deposit</p>
                        <p className="text-[10px] text-[#8E9A92]">Income · 24 Oct</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#42D392]">+₹1,85,000.00</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative z-10 py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-white/6">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <h2 className="font-editorial text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F5F0]">
            Everything you need <br />
            <span className="text-[#42D392]">to stay in control</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#8E9A92] leading-relaxed">
            Powerful tools, simple insights. Finance Companion gives you a complete view of your finances, so you can make better decisions, today and tomorrow.
          </p>
        </div>

        {/* 6 Feature Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="group p-6 rounded-3xl bg-[#0c120f]/80 border border-white/8 hover:border-[#42D392]/40 hover:bg-white/4 transition-all duration-300 relative flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#165a3d]/30 text-[#42D392] flex items-center justify-center">
                <WalletCards className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#F5F5F0] group-hover:text-[#42D392] transition-colors">
                  Track Your Accounts
                </h3>
                <p className="text-xs text-[#8E9A92] leading-relaxed mt-1.5">
                  See all your bank accounts, credit cards, investments and wallets in one secure place with precise balance updates.
                </p>
              </div>
            </div>
            <div className="pt-4 flex items-center text-[11px] font-semibold text-[#42D392] gap-1 group-hover:translate-x-1 transition-transform">
              <span>Explore Accounts</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Card 2 */}
          <div className="group p-6 rounded-3xl bg-[#0c120f]/80 border border-white/8 hover:border-[#42D392]/40 hover:bg-white/4 transition-all duration-300 relative flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#165a3d]/30 text-[#42D392] flex items-center justify-center">
                <PieChart className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#F5F5F0] group-hover:text-[#42D392] transition-colors">
                  Smart Budgets
                </h3>
                <p className="text-xs text-[#8E9A92] leading-relaxed mt-1.5">
                  Set limits, track categorized spending, receive threshold alerts and build healthier monthly spending habits.
                </p>
              </div>
            </div>
            <div className="pt-4 flex items-center text-[11px] font-semibold text-[#42D392] gap-1 group-hover:translate-x-1 transition-transform">
              <span>View Budgets</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Card 3 */}
          <div className="group p-6 rounded-3xl bg-[#0c120f]/80 border border-white/8 hover:border-[#42D392]/40 hover:bg-white/4 transition-all duration-300 relative flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#165a3d]/30 text-[#42D392] flex items-center justify-center">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#F5F5F0] group-hover:text-[#42D392] transition-colors">
                  Savings Goals
                </h3>
                <p className="text-xs text-[#8E9A92] leading-relaxed mt-1.5">
                  Turn your dreams into plans with targeted goal tracking, milestone projections, and atomic fund allocations.
                </p>
              </div>
            </div>
            <div className="pt-4 flex items-center text-[11px] font-semibold text-[#42D392] gap-1 group-hover:translate-x-1 transition-transform">
              <span>Track Goals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Card 4 */}
          <div className="group p-6 rounded-3xl bg-[#0c120f]/80 border border-white/8 hover:border-[#42D392]/40 hover:bg-white/4 transition-all duration-300 relative flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#165a3d]/30 text-[#42D392] flex items-center justify-center">
                <CalendarClock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#F5F5F0] group-hover:text-[#42D392] transition-colors">
                  Bill Reminders
                </h3>
                <p className="text-xs text-[#8E9A92] leading-relaxed mt-1.5">
                  Never miss a payment with upcoming bill schedules, recurring cadence detection, and one-click atomic bill settlements.
                </p>
              </div>
            </div>
            <div className="pt-4 flex items-center text-[11px] font-semibold text-[#42D392] gap-1 group-hover:translate-x-1 transition-transform">
              <span>Manage Bills</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Card 5 */}
          <div className="group p-6 rounded-3xl bg-[#0c120f]/80 border border-white/8 hover:border-[#42D392]/40 hover:bg-white/4 transition-all duration-300 relative flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#165a3d]/30 text-[#42D392] flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#F5F5F0] group-hover:text-[#42D392] transition-colors">
                  Financial Insights
                </h3>
                <p className="text-xs text-[#8E9A92] leading-relaxed mt-1.5">
                  Calculated directly from your database records: real net worth trajectory, monthly savings rate, and category breakdowns.
                </p>
              </div>
            </div>
            <div className="pt-4 flex items-center text-[11px] font-semibold text-[#42D392] gap-1 group-hover:translate-x-1 transition-transform">
              <span>View Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Card 6 */}
          <div className="group p-6 rounded-3xl bg-[#0c120f]/80 border border-white/8 hover:border-[#42D392]/40 hover:bg-white/4 transition-all duration-300 relative flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#165a3d]/30 text-[#42D392] flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#F5F5F0] group-hover:text-[#42D392] transition-colors">
                  Multi-Account Support
                </h3>
                <p className="text-xs text-[#8E9A92] leading-relaxed mt-1.5">
                  Seamlessly organize savings, checking, credit cards, investments and wallets with atomic double-entry balance transfers.
                </p>
              </div>
            </div>
            <div className="pt-4 flex items-center text-[11px] font-semibold text-[#42D392] gap-1 group-hover:translate-x-1 transition-transform">
              <span>See Structure</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="relative z-10 py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-white/6">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <h2 className="font-editorial text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F5F0]">
            How it works
          </h2>
          <p className="text-xs sm:text-sm text-[#8E9A92] leading-relaxed">
            Get started in minutes and take control of your financial life.
          </p>
        </div>

        {/* 4 Steps */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
          {/* Step 1 */}
          <div className="space-y-3 text-center md:text-left">
            <div className="w-12 h-12 rounded-2xl bg-[#165a3d]/30 text-[#42D392] border border-[#42D392]/30 flex items-center justify-center text-sm font-bold mx-auto md:mx-0">
              1
            </div>
            <h3 className="text-sm font-bold text-[#F5F5F0]">1. Create your account</h3>
            <p className="text-xs text-[#8E9A92] leading-relaxed">
              Sign up with your email and a secure password. Your account is isolated and protected.
            </p>
          </div>

          {/* Step 2 */}
          <div className="space-y-3 text-center md:text-left">
            <div className="w-12 h-12 rounded-2xl bg-[#165a3d]/30 text-[#42D392] border border-[#42D392]/30 flex items-center justify-center text-sm font-bold mx-auto md:mx-0">
              2
            </div>
            <h3 className="text-sm font-bold text-[#F5F5F0]">2. Connect your accounts</h3>
            <p className="text-xs text-[#8E9A92] leading-relaxed">
              Add accounts manually or connect through a supported provider (with your explicit consent).
            </p>
          </div>

          {/* Step 3 */}
          <div className="space-y-3 text-center md:text-left">
            <div className="w-12 h-12 rounded-2xl bg-[#165a3d]/30 text-[#42D392] border border-[#42D392]/30 flex items-center justify-center text-sm font-bold mx-auto md:mx-0">
              3
            </div>
            <h3 className="text-sm font-bold text-[#F5F5F0]">3. See your full picture</h3>
            <p className="text-xs text-[#8E9A92] leading-relaxed">
              View your transactions, budgets, goals and insights aggregated in real time in one unified dashboard.
            </p>
          </div>

          {/* Step 4 */}
          <div className="space-y-3 text-center md:text-left">
            <div className="w-12 h-12 rounded-2xl bg-[#165a3d]/30 text-[#42D392] border border-[#42D392]/30 flex items-center justify-center text-sm font-bold mx-auto md:mx-0">
              4
            </div>
            <h3 className="text-sm font-bold text-[#F5F5F0]">4. Keep growing</h3>
            <p className="text-xs text-[#8E9A92] leading-relaxed">
              Stay ahead of bills, monitor savings progress, and make smarter, confident financial decisions.
            </p>
          </div>
        </div>
      </section>

      {/* Privacy Section */}
      <section id="privacy" className="relative z-10 py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-white/6">
        <div className="rounded-3xl bg-[#0c120f]/80 border border-white/10 p-8 sm:p-12 lg:p-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Text */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#165a3d]/30 border border-[#42D392]/30 text-[#42D392] text-[11px] font-semibold">
              <Lock className="w-3.5 h-3.5" />
              <span>PRIVACY & SECURITY FIRST</span>
            </div>

            <h2 className="font-editorial text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F5F0]">
              Your data. Your control.
            </h2>

            <p className="text-xs sm:text-sm text-[#8E9A92] leading-relaxed">
              We take your privacy seriously. You are always in control of your financial records, and every backend endpoint strictly isolates data to your authenticated account.
            </p>

            <div className="space-y-3.5 pt-2">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#42D392] shrink-0 mt-0.5" />
                <p className="text-xs text-[#F5F5F0] leading-relaxed">
                  <strong>Explicit Consent:</strong> Bank synchronization requires a supported provider and your explicit approval.
                </p>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#42D392] shrink-0 mt-0.5" />
                <p className="text-xs text-[#F5F5F0] leading-relaxed">
                  <strong>Revocable Access:</strong> You can disconnect or revoke third-party permissions at any time.
                </p>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#42D392] shrink-0 mt-0.5" />
                <p className="text-xs text-[#F5F5F0] leading-relaxed">
                  <strong>Isolated Storage:</strong> Financial records are restricted to your verified Supabase identity via authenticated queries.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowPrivacyModal(true)}
              className="mt-4 px-6 py-3 rounded-full bg-white/8 hover:bg-white/12 text-xs font-semibold text-[#F5F5F0] border border-white/10 transition-all cursor-pointer"
            >
              Learn more about privacy
            </button>
          </div>

          {/* Right Visual Badge */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-3xl bg-gradient-to-tr from-[#0a2318] to-[#123827] border border-[#42D392]/30 flex flex-col items-center justify-center p-8 text-center shadow-2xl shadow-[#42D392]/10">
              <div className="w-20 h-20 rounded-2xl bg-[#42D392]/20 text-[#42D392] flex items-center justify-center mb-4">
                <Shield className="w-10 h-10" />
              </div>
              <p className="text-sm font-bold text-[#F5F5F0]">Protected Infrastructure</p>
              <p className="text-[11px] text-[#8E9A92] mt-1">
                Cryptographically verified JWT tokens and atomic PostgreSQL database isolation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="relative z-10 py-24 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#165a3d]/30 border border-[#42D392]/30 text-[#42D392] text-[11px] font-semibold tracking-wider uppercase">
          <span>TAKE CONTROL TODAY</span>
        </div>

        <h2 className="font-editorial text-3xl sm:text-5xl font-bold tracking-tight text-[#F5F5F0]">
          Ready to build a healthier <br />
          <span className="text-[#42D392]">financial future?</span>
        </h2>

        <p className="text-xs sm:text-sm text-[#8E9A92] max-w-lg mx-auto leading-relaxed">
          Create your account and get started in just a few minutes.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={() => onOpenAuth('signup')}
            className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-[#42D392] hover:bg-[#34c783] text-[#080b09] font-bold text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 shadow-xl shadow-[#42D392]/25 transition-all cursor-pointer"
          >
            <span>Get Started</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onOpenAuth('signin')}
            className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-white/6 hover:bg-white/10 text-xs sm:text-sm font-semibold text-[#F5F5F0] border border-white/10 transition-all cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/8 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E9A92]">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-[#165a3d] to-[#42D392] flex items-center justify-center text-white">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <span className="font-bold text-[#F5F5F0]">Finance Companion</span>
          </div>

          <div className="flex items-center gap-6">
            <button onClick={() => scrollTo('features')} className="hover:text-[#F5F5F0]">
              Features
            </button>
            <button onClick={() => scrollTo('how-it-works')} className="hover:text-[#F5F5F0]">
              How It Works
            </button>
            <button onClick={() => setShowPrivacyModal(true)} className="hover:text-[#F5F5F0]">
              Privacy Policy
            </button>
          </div>

          <p className="text-[11px] text-[#8E9A92]/70">
            © 2026 Finance Companion. All rights reserved.
          </p>
        </div>
      </footer>

      {/* Privacy Explanation Modal */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-md"
            onClick={() => setShowPrivacyModal(false)}
          />
          <div className="relative w-full max-w-lg bg-[#0e1411] border border-white/12 rounded-3xl p-6 sm:p-8 text-[#F5F5F0] shadow-2xl z-10 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-lg font-bold">Privacy & Data Governance</h3>
              <button
                onClick={() => setShowPrivacyModal(false)}
                className="p-1 rounded-xl text-[#8E9A92] hover:text-white hover:bg-white/6"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs text-[#8E9A92] leading-relaxed">
              <p>
                <strong>User Ownership:</strong> Your private financial records are restricted exclusively to your verified account. All backend database operations enforce user identification checks.
              </p>
              <p>
                <strong>Bank Integrations:</strong> Finance Companion does not store your bank passwords or UPI PINs. Future bank synchronization relies strictly on RBI-regulated Account Aggregator consent or licensed banking APIs.
              </p>
              <p>
                <strong>Data Export & Deletion:</strong> You have the right to export your transaction records as CSV or clear your local simulated demo data at any time from Settings.
              </p>
            </div>
            <button
              onClick={() => setShowPrivacyModal(false)}
              className="w-full mt-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#F5F5F0]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
