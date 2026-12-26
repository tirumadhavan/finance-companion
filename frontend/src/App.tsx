import React, { useState, useEffect } from 'react';
import { WalkthroughDialog, WalkthroughWelcome, useWalkthroughHelp } from './components/ui/WalkthroughHelp';
import { BrandLogo } from './components/ui/BrandLogo';
import { AuthProvider, HostedDemoAuth, useAuth } from './context/AuthContext';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { LandingPage } from './components/public/LandingPage';
import { AuthModal } from './components/auth/AuthModal';
import { PasswordResetModal } from './components/auth/PasswordResetModal';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { MobileNav } from './components/layout/MobileNav';
import { SearchModal } from './components/layout/SearchModal';
import { AddTransactionModal } from './components/modals/AddTransactionModal';

// 8 Approved Dashboard Views (Preserved Exactly)
import { DashboardView } from './components/views/DashboardView';
import { TransactionsView } from './components/views/TransactionsView';
import { BudgetsView } from './components/views/BudgetsView';
import { SavingsGoalsView } from './components/views/SavingsGoalsView';
import { AccountsView } from './components/views/AccountsView';
import { UpcomingBillsView } from './components/views/UpcomingBillsView';
import { InsightsView } from './components/views/InsightsView';
import { SettingsView } from './components/views/SettingsView';

import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  Target,
  WalletCards,
  CalendarClock,
  Sparkles,
  SlidersHorizontal,
  X,
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';

const DashboardApp: React.FC<{ onNavigateHome: () => void }> = ({ onNavigateHome }) => {
  const {
    activeTab,
    setActiveTab,
    isAddTxModalOpen,
    setIsAddTxModalOpen,
    toastMessage,
    isLoadingData,
  } = useFinance();

  const { user, isDemoMode, signOut } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const walkthrough = useWalkthroughHelp();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
    { id: 'budgets', label: 'Budgets', icon: PieChart },
    { id: 'goals', label: 'Savings Goals', icon: Target },
    { id: 'accounts', label: 'Accounts', icon: WalletCards },
    { id: 'bills', label: 'Upcoming Bills', icon: CalendarClock },
    { id: 'insights', label: 'Insights', icon: Sparkles },
    { id: 'settings', label: 'Settings', icon: SlidersHorizontal },
  ];

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView />;
      case 'transactions':
        return <TransactionsView />;
      case 'budgets':
        return <BudgetsView />;
      case 'goals':
        return <SavingsGoalsView />;
      case 'accounts':
        return <AccountsView />;
      case 'bills':
        return <UpcomingBillsView />;
      case 'insights':
        return <InsightsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0c100e] text-[#F5F5F0] flex flex-col lg:flex-row antialiased selection:bg-[#42D392]/30 selection:text-[#F5F5F0] relative overflow-x-hidden">
      {/* Ambient chromatic light orbs for genuine frosted glass diffusion */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          className="absolute -top-40 -left-20 w-[650px] h-[650px] rounded-full opacity-60 blur-[130px]"
          style={{
            background:
              'radial-gradient(circle, rgba(66, 211, 146, 0.14) 0%, rgba(37, 106, 75, 0.05) 50%, transparent 70%)',
          }}
        />
        <div
          className="absolute top-1/4 -right-32 w-[700px] h-[700px] rounded-full opacity-50 blur-[140px]"
          style={{
            background:
              'radial-gradient(circle, rgba(229, 168, 75, 0.12) 0%, rgba(180, 115, 34, 0.04) 50%, transparent 70%)',
          }}
        />
        <div
          className="absolute -bottom-40 left-1/3 w-[600px] h-[600px] rounded-full opacity-40 blur-[150px]"
          style={{
            background:
              'radial-gradient(circle, rgba(96, 165, 250, 0.08) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Mobile Drawer Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-[#080b09]/85 backdrop-blur-xl"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 bg-[#0e1310]/95 backdrop-blur-2xl border-r border-white/10 p-5 z-50 flex flex-col justify-between animate-in slide-in-from-left duration-200">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/8">
                <span className="flex items-center gap-2 font-editorial font-bold text-base text-[#F5F5F0]">
                  <BrandLogo size={32} /> Finance Companion
                </span>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1.5 rounded-xl text-[#8E9A92] hover:text-[#F5F5F0] hover:bg-white/6"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="mt-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-white/10 text-[#42D392] font-semibold border border-white/15'
                          : 'text-[#8E9A92] hover:text-[#F5F5F0]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-white/8 space-y-2">
              <button
                onClick={onNavigateHome}
                className="w-full text-left py-2 px-3 rounded-xl bg-white/4 hover:bg-white/8 text-xs text-[#8E9A92] hover:text-[#F5F5F0] flex items-center justify-between"
              >
                <span>← Public Website</span>
              </button>
              <div className="text-[11px] text-[#8E9A92] px-1">
                <p className="font-medium text-[#F5F5F0]">
                  {user ? 'Authenticated Session' : 'Simulated Demo State'}
                </p>
                <p className="text-[10px] text-[#8E9A92]/60 mt-0.5">
                  {user?.email || 'Indian Rupee (INR ₹)'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 z-10 relative">
        {/* Banner if in Demo Mode */}
        {isDemoMode && !user && (
          <div className="bg-[#165a3d]/20 border-b border-[#42D392]/20 px-4 py-2 flex items-center justify-between text-xs text-[#8E9A92]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#42D392] animate-pulse" />
              <span>
                <strong>Simulated Demo Mode:</strong> You are exploring with local mock data.
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={onNavigateHome}
                className="text-[#42D392] hover:underline font-semibold"
              >
                {import.meta.env.VITE_PUBLIC_DEMO === 'true' ? 'Back to homepage' : 'Sign In to Save Cloud Data →'}
              </button>
            </div>
          </div>
        )}

        <TopBar
          onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          isMobileMenuOpen={isMobileMenuOpen}
          onOpenHelp={walkthrough.open}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {isLoadingData && (
            <div role="status" className="mb-3 mx-auto flex max-w-7xl items-center gap-2 text-xs text-emerald-100/70">
              <span className="w-3 h-3 border border-emerald-300 border-t-transparent rounded-full animate-spin motion-reduce:animate-none" aria-hidden="true" />
              <span>Updating financial records…</span>
            </div>
          )}
          {walkthrough.showWelcome && <WalkthroughWelcome onWatch={walkthrough.open} onDismiss={walkthrough.dismiss} />}
          {renderActiveView()}
        </main>

        {/* Mobile bottom navigation bar */}
        <MobileNav onOpenMore={() => setIsMobileMenuOpen(true)} />
      </div>

      {/* Global Modals */}
      <SearchModal />
      {walkthrough.isOpen && <WalkthroughDialog onClose={walkthrough.close} />}

      <AddTransactionModal
        isOpen={isAddTxModalOpen}
        onClose={() => setIsAddTxModalOpen(false)}
      />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-18 lg:bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-full frosted-glass-elevated border border-white/20 text-xs text-[#F5F5F0] shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200">
          <CheckCircle2 className="w-4 h-4 text-[#42D392] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};

const isHostedDemo = import.meta.env.VITE_PUBLIC_DEMO === 'true';

const MainRouter: React.FC = () => {
  const { user, isDemoMode, isLoading, enterDemoMode, isPasswordRecovery, authError, isConfigured, signInWithGoogle, signOut } = useAuth();

  // Track route ('/' | '/dashboard' | '/auth')
  const [currentPath, setCurrentPath] = useState<string>(() => {
    const p = window.location.pathname;
    if (p.startsWith('/dashboard')) return '/dashboard';
    if (p.startsWith('/auth')) return '/auth';
    return '/';
  });

  const [authModalOpen, setAuthModalOpen] = useState<boolean>(() => {
    return window.location.pathname.startsWith('/auth') || Boolean(authError);
  });

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');

  // Synchronize browser history
  useEffect(() => {
    const handlePopState = () => {
      const p = window.location.pathname;
      if (p.startsWith('/dashboard')) {
        setCurrentPath('/dashboard');
      } else if (p.startsWith('/auth')) {
        setCurrentPath('/auth');
        setAuthModalOpen(true);
      } else {
        setCurrentPath('/');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: string) => {
    if (path !== window.location.pathname) {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(path);
  };

  // Hosted sign-in lands on the homepage callback. Open the sample dashboard once
  // the Google session becomes available, while allowing navigation back home.
  const hostedSignedIn = isHostedDemo && Boolean(user) && !isLoading && !isPasswordRecovery;
  useEffect(() => {
    if (hostedSignedIn && window.location.pathname === '/') {
      window.history.replaceState({}, '', '/dashboard');
      setCurrentPath('/dashboard');
    }
  }, [hostedSignedIn]);

  // Automatically route authenticated users to /dashboard (e.g. returning from Google OAuth or restored session)
  useEffect(() => {
    if (!isHostedDemo && user && !isPasswordRecovery) {
      if (currentPath === '/' || currentPath === '/auth') {
        navigateTo('/dashboard');
        setAuthModalOpen(false);
      }
    }
  }, [user, isPasswordRecovery, currentPath]);

  // Open modal if an OAuth error was parsed from redirect
  useEffect(() => {
    if (authError) {
      setAuthModalOpen(true);
    }
  }, [authError]);

  const handleOpenAuth = (mode: 'signin' | 'signup') => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const handleEnterDemo = () => {
    enterDemoMode();
    navigateTo('/dashboard');
  };

  // If user is authenticated or in demo mode, and on /dashboard, render dashboard
  const isAuthorized = Boolean(user) || isDemoMode;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#080b09] flex flex-col items-center justify-center gap-3 text-xs text-[#8E9A92]">
        <span className="relative grid h-14 w-14 place-items-center" aria-hidden="true">
          <BrandLogo size={44} />
          <span className="absolute inset-0 rounded-full border border-emerald-300/30 border-t-emerald-300 animate-spin motion-reduce:animate-none" />
        </span>
        <span className="font-editorial text-sm font-semibold text-[#F5F5F0]">
          Finance Companion
        </span>
      </div>
    );
  }

  // Password Recovery Flow: prompt for new password before anything else
  if (isPasswordRecovery) {
    return (
      <>
        <LandingPage
          onOpenAuth={handleOpenAuth}
          onEnterDemo={handleEnterDemo}
        />
        <PasswordResetModal
          onSuccess={() => {
            navigateTo('/dashboard');
          }}
        />
      </>
    );
  }

  if (isHostedDemo && currentPath === '/dashboard') {
    return (
      <>
        {hostedSignedIn && (
          <div role="status" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b border-emerald-300/20 bg-[#14271e] px-4 py-2 text-center text-sm text-[#e5f5eb]">
            <span>Signed in with Google. This dashboard shows sample data.</span>
            <button type="button" className="underline underline-offset-4" onClick={() => void signOut()}>Sign out</button>
          </div>
        )}
        <HostedDemoAuth>
          <FinanceProvider>
            <DashboardApp onNavigateHome={() => navigateTo('/')} />
          </FinanceProvider>
        </HostedDemoAuth>
      </>
    );
  }

  // Routing conditions:
  // 1. If on /dashboard and authorized -> show dashboard
  if (currentPath === '/dashboard' && isAuthorized) {
    return (
      <FinanceProvider>
        <DashboardApp onNavigateHome={() => navigateTo('/')} />
      </FinanceProvider>
    );
  }

  // 2. Default: Public Landing Page
  return (
    <>
      <LandingPage
        onOpenAuth={handleOpenAuth}
        onEnterDemo={handleEnterDemo}
        hostedAuth={isHostedDemo && isConfigured ? {
          signedIn: Boolean(user),
          signIn: signInWithGoogle,
          signOut,
          error: authError,
        } : undefined}
      />

      {import.meta.env.VITE_PUBLIC_DEMO !== 'true' && <AuthModal
        isOpen={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          if (currentPath === '/auth') {
            navigateTo('/');
          }
        }}
        defaultMode={authMode}
        onSuccess={() => {
          setAuthModalOpen(false);
          navigateTo('/dashboard');
        }}
      />}
    </>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainRouter />
    </AuthProvider>
  );
}
