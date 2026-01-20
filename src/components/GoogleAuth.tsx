'use client';

import { useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { getSharedAuthClient, signInWithGoogle, signOut, trackUserLogin } from '@/lib/supabase-auth';
import { useGameStore } from '@/stores/gameStore';

export function GoogleAuth() {
  const [user, setLocalUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const setUser = useGameStore((state) => state.setUser);

  useEffect(() => {
    const client = getSharedAuthClient();

    // Get initial session
    client.auth.getSession().then(({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setLocalUser(currentUser);
      setUser(currentUser);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = client.auth.onAuthStateChange(
      async (event, session) => {
        const currentUser = session?.user ?? null;
        setLocalUser(currentUser);
        setUser(currentUser);

        // Track login on SIGNED_IN event
        if (event === 'SIGNED_IN' && currentUser) {
          await trackUserLogin(currentUser);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [setUser]);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error('Sign in error:', error);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      setLocalUser(null);
      setUser(null);
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  if (loading) {
    return (
      <div className="h-10 w-24 bg-calm-200 dark:bg-night-700 rounded-lg animate-pulse" />
    );
  }

  if (user) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-sm text-night-600 dark:text-calm-300 hidden sm:inline truncate max-w-[150px]">
          {user.email}
        </span>
        <button
          onClick={handleSignOut}
          className="px-4 py-2 text-sm font-medium text-night-700 dark:text-calm-200
                     bg-calm-100 dark:bg-night-700 rounded-lg
                     hover:bg-calm-200 dark:hover:bg-night-600
                     transition-colors duration-200"
        >
          Sign Out
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleSignIn}
      className="flex items-center gap-2 px-4 py-2 text-sm font-medium
                 bg-white dark:bg-night-700 text-night-800 dark:text-calm-100
                 border border-calm-200 dark:border-night-600 rounded-lg
                 hover:bg-calm-50 dark:hover:bg-night-600
                 transition-colors duration-200 shadow-sm"
    >
      <svg className="w-5 h-5" viewBox="0 0 24 24">
        <path
          fill="currentColor"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="currentColor"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="currentColor"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="currentColor"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
      Sign in with Google
    </button>
  );
}
