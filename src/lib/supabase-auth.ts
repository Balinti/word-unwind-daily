// Shared Supabase Auth Client (hardcoded for cross-app authentication)
import { createClient, SupabaseClient, User } from '@supabase/supabase-js';

// Hardcoded shared auth Supabase instance
const SHARED_SUPABASE_URL = 'https://api.srv936332.hstgr.cloud';
const SHARED_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlhdCI6MTcwOTc1NDY5MSwiZXhwIjoxODY3NDM0NjkxfQ.iM3aXSC8FKeU5HsfJSYyXNLKrZ1ICCqmKL7-DUFyNhE';

const APP_SLUG = 'word-unwind-daily';

let sharedAuthClient: SupabaseClient | null = null;

export function getSharedAuthClient(): SupabaseClient {
  if (!sharedAuthClient) {
    sharedAuthClient = createClient(SHARED_SUPABASE_URL, SHARED_SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return sharedAuthClient;
}

export async function signInWithGoogle(): Promise<void> {
  const client = getSharedAuthClient();
  const redirectUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/auth/callback`
    : process.env.NEXT_PUBLIC_APP_URL
      ? `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`
      : 'https://word-unwind-daily.vercel.app/auth/callback';

  await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: redirectUrl,
    },
  });
}

export async function signOut(): Promise<void> {
  const client = getSharedAuthClient();
  await client.auth.signOut();
}

export async function getCurrentUser(): Promise<User | null> {
  const client = getSharedAuthClient();
  const { data: { user } } = await client.auth.getUser();
  return user;
}

export async function trackUserLogin(user: User): Promise<void> {
  const client = getSharedAuthClient();

  try {
    // Check if user exists for this app
    const { data: existing } = await client
      .from('user_tracking')
      .select('login_cnt')
      .eq('user_id', user.id)
      .eq('app', APP_SLUG)
      .single();

    if (existing) {
      // Update existing record
      await client
        .from('user_tracking')
        .update({
          login_cnt: existing.login_cnt + 1,
          last_login_ts: new Date().toISOString(),
          email: user.email,
        })
        .eq('user_id', user.id)
        .eq('app', APP_SLUG);
    } else {
      // Insert new record
      await client
        .from('user_tracking')
        .insert({
          user_id: user.id,
          email: user.email,
          app: APP_SLUG,
          login_cnt: 1,
          last_login_ts: new Date().toISOString(),
        });
    }
  } catch (error) {
    // Non-blocking - don't fail if tracking fails
    console.warn('Failed to track user login:', error);
  }
}
