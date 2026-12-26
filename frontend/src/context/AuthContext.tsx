import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, isHostedDemo, isSupabaseConfigured } from '../services/supabaseClient';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  token: string | null;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  isLoading: boolean;
  isConfigured: boolean;
  /** True when a PASSWORD_RECOVERY session is active. */
  isPasswordRecovery: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ error?: string; message?: string }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error?: string; message?: string }>;
  /** Set a new password using the active recovery session. Never trusts client-supplied user ID. */
  updatePassword: (newPassword: string) => Promise<{ error?: string; message?: string }>;
  /** Initiates Google OAuth sign-in via Supabase redirect flow. */
  signInWithGoogle: () => Promise<{ error?: string }>;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(false);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    return localStorage.getItem('fc_demo_mode') === 'true';
  });

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  // Session restore & OAuth lifecycle management
  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    const hasOAuthParams =
      window.location.search.includes('code=') ||
      window.location.hash.includes('access_token=');

    // 1. Inspect URL hash and query string for OAuth redirect errors or cancellation
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const errorMsg =
        searchParams.get('error_description') ||
        hashParams.get('error_description') ||
        searchParams.get('error') ||
        hashParams.get('error');

      if (errorMsg) {
        let friendlyMsg = decodeURIComponent(errorMsg.replace(/\+/g, ' '));
        if (friendlyMsg.toLowerCase().includes('access_denied') || friendlyMsg.toLowerCase().includes('cancelled')) {
          friendlyMsg = 'Google sign-in was cancelled or declined.';
        }
        setAuthError(friendlyMsg);
        // Clean URL params so error does not persist across refreshes
        window.history.replaceState({}, document.title, window.location.pathname);
        setIsLoading(false);
        return;
      }
    } catch (e) {
      console.warn('Could not parse auth URL parameters:', e);
    }

    let isMounted = true;

    // 2. Proactively restore existing session or complete PKCE code exchange
    supabase.auth
      .getSession()
      .then(({ data: { session: initialSession }, error }) => {
        if (!isMounted) return;
        if (error) {
          console.error('Session retrieval error:', error.message);
          setAuthError(error.message);
        }
        if (initialSession) {
          setSession(initialSession);
          setUser(initialSession.user ?? null);
          setToken(initialSession.access_token ?? null);
          setIsDemoMode(false);
          localStorage.removeItem('fc_demo_mode');
          if (
            window.location.search.includes('code=') ||
            window.location.hash.includes('access_token=')
          ) {
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        }
      })
      .catch((err) => {
        console.error('Failed to get session:', err);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    // 3. Single authoritative real-time auth state subscription
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, currentSession) => {
      if (!isMounted) return;

      if (currentSession) {
        setSession(currentSession);
        setUser(currentSession.user ?? null);
        setToken(currentSession.access_token ?? null);
        setIsDemoMode(false);
        localStorage.removeItem('fc_demo_mode');
        setAuthError(null);
        setIsLoading(false);

        if (
          window.location.search.includes('code=') ||
          window.location.hash.includes('access_token=')
        ) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      } else {
        // If event is INITIAL_SESSION and we are awaiting OAuth exchange, don't drop loading state yet
        if (event === 'INITIAL_SESSION' && hasOAuthParams) {
          return;
        }

        setSession(null);
        setUser(null);
        setToken(null);
        setIsLoading(false);

        if (event === 'SIGNED_OUT') {
          setIsPasswordRecovery(false);
          setIsDemoMode(false);
          localStorage.removeItem('fc_demo_mode');
        }
      }

      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      } else if (event === 'USER_UPDATED') {
        setIsPasswordRecovery(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase || !isSupabaseConfigured) {
      return {
        error:
          'Supabase is not configured yet. Please configure VITE_SUPABASE_ANON_KEY in frontend/.env to enable live authentication, or use Demo Mode.',
      };
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        if (error.message.toLowerCase().includes('invalid login credentials')) {
          return { error: 'Invalid email or password. Please try again.' };
        }
        if (error.message.toLowerCase().includes('email not confirmed')) {
          return {
            error:
              'Please confirm your email address before signing in. Check your inbox for a verification link.',
          };
        }
        return { error: error.message };
      }

      // onAuthStateChange SIGNED_IN event updates user/session/token
      setIsDemoMode(false);
      localStorage.removeItem('fc_demo_mode');
      return {};
    } catch (err: unknown) {
      if (err instanceof TypeError && err.message.toLowerCase().includes('fetch')) {
        return { error: 'Network error — please check your connection and try again.' };
      }
      const msg = err instanceof Error ? err.message : 'Sign in failed.';
      return { error: msg };
    }
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, fullName?: string) => {
      if (!supabase || !isSupabaseConfigured) {
        return {
          error:
            'Supabase is not configured yet. Please set VITE_SUPABASE_ANON_KEY in frontend/.env or explore with Demo Mode.',
        };
      }

      if (password.length < 6) {
        return { error: 'Password must be at least 6 characters.' };
      }

      try {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName?.trim() || '',
            },
          },
        });

        if (error) {
          if (error.message.toLowerCase().includes('already registered')) {
            return {
              error:
                'An account with this email already exists. Please sign in instead.',
            };
          }
          return { error: error.message };
        }

        if (data.session) {
          // Email confirmation disabled — immediately signed in.
          setIsDemoMode(false);
          localStorage.removeItem('fc_demo_mode');
          return { message: 'Account created and signed in successfully!' };
        }

        return {
          message:
            'Account registered! Check your email for a confirmation link before signing in.',
        };
      } catch (err: unknown) {
        if (err instanceof TypeError && err.message.toLowerCase().includes('fetch')) {
          return { error: 'Network error — please check your connection and try again.' };
        }
        const msg = err instanceof Error ? err.message : 'Registration failed.';
        return { error: msg };
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    if (supabase && isSupabaseConfigured) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.error('Sign out error:', err);
      }
    }
    setUser(null);
    setSession(null);
    setToken(null);
    setIsPasswordRecovery(false);
    setIsDemoMode(false);
    localStorage.removeItem('fc_demo_mode');
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (!supabase || !isSupabaseConfigured) {
      return {
        error:
          'Supabase is not configured yet. Please add VITE_SUPABASE_ANON_KEY in frontend/.env.',
      };
    }

    try {
      // redirectTo points to the app root. onAuthStateChange will fire
      // PASSWORD_RECOVERY so the UI shows the "set new password" form.
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin + '/',
      });

      if (error) {
        return { error: error.message };
      }

      return {
        message:
          'Password recovery email sent. Please check your inbox and click the link.',
      };
    } catch (err: unknown) {
      if (err instanceof TypeError && err.message.toLowerCase().includes('fetch')) {
        return { error: 'Network error — please check your connection and try again.' };
      }
      const msg = err instanceof Error ? err.message : 'Failed to send reset link.';
      return { error: msg };
    }
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    if (!supabase || !isSupabaseConfigured) {
      return { error: 'Supabase is not configured.' };
    }

    if (newPassword.length < 6) {
      return { error: 'New password must be at least 6 characters.' };
    }

    try {
      // updateUser() uses the in-memory recovery session token automatically.
      // We never accept a user-supplied ID.
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        return { error: error.message };
      }
      return { message: 'Password updated successfully! You are now signed in.' };
    } catch (err: unknown) {
      if (err instanceof TypeError && err.message.toLowerCase().includes('fetch')) {
        return { error: 'Network error — please check your connection and try again.' };
      }
      const msg = err instanceof Error ? err.message : 'Failed to update password.';
      return { error: msg };
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) {
      return {
        error:
          'Supabase is not configured. Please set VITE_SUPABASE_ANON_KEY in frontend/.env.',
      };
    }

    try {
      setAuthError(null);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: new URL(isHostedDemo ? '/' : '/dashboard', window.location.origin).href,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });

      if (error) {
        setAuthError(error.message);
        return { error: error.message };
      }

      return {};
    } catch (err: unknown) {
      if (err instanceof TypeError && err.message.toLowerCase().includes('fetch')) {
        const netMsg = 'Network error — please check your connection and try again.';
        setAuthError(netMsg);
        return { error: netMsg };
      }
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(msg);
      return { error: msg };
    }
  }, []);

  const enterDemoMode = useCallback(() => {
    setIsDemoMode(true);
    localStorage.setItem('fc_demo_mode', 'true');
  }, []);

  const exitDemoMode = useCallback(() => {
    setIsDemoMode(false);
    localStorage.removeItem('fc_demo_mode');
  }, []);

  const value: AuthContextType = {
    user,
    session,
    token,
    isAuthenticated: Boolean(user),
    isDemoMode,
    isLoading,
    isConfigured: isSupabaseConfigured,
    isPasswordRecovery,
    authError,
    clearAuthError,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    signInWithGoogle,
    enterDemoMode,
    exitDemoMode,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
export function HostedDemoAuth({ children }: { children: ReactNode }) {
  const auth = useAuth();
  return (
    <AuthContext.Provider value={{
      ...auth,
      user: null,
      session: null,
      token: null,
      isAuthenticated: false,
      isDemoMode: true,
      isConfigured: false,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
