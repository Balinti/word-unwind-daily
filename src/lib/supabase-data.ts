// App-specific Supabase Data Client (uses env vars)
import { createClient, SupabaseClient } from '@supabase/supabase-js';

let dataClient: SupabaseClient | null = null;
let isConfigured = false;

export function getDataClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    isConfigured = false;
    return null;
  }

  if (!dataClient) {
    dataClient = createClient(url, anonKey, {
      auth: {
        persistSession: false, // We use the shared auth client for sessions
      },
    });
    isConfigured = true;
  }

  return dataClient;
}

export function isDataClientConfigured(): boolean {
  if (dataClient) return isConfigured;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return !!(url && anonKey);
}

// User Progress
export interface UserProgress {
  user_id: string;
  sessions_completed: number;
  rituals_completed: Record<string, number>;
  last_played_ritual?: string;
  last_played_seed?: number;
  settings: UserSettings;
  created_at?: string;
  updated_at?: string;
}

export interface UserSettings {
  difficulty: 'easy' | 'medium' | 'hard';
  highContrast: boolean;
  audioIntensity: number;
  hapticsEnabled: boolean;
}

export const DEFAULT_SETTINGS: UserSettings = {
  difficulty: 'easy',
  highContrast: false,
  audioIntensity: 0.5,
  hapticsEnabled: true,
};

export async function syncUserProgress(
  userId: string,
  progress: Partial<UserProgress>
): Promise<void> {
  const client = getDataClient();
  if (!client) return;

  try {
    const { data: existing } = await client
      .from('user_progress')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (existing) {
      // Merge progress
      const merged = {
        ...existing,
        sessions_completed: Math.max(
          existing.sessions_completed || 0,
          progress.sessions_completed || 0
        ),
        rituals_completed: {
          ...(existing.rituals_completed || {}),
          ...(progress.rituals_completed || {}),
        },
        settings: {
          ...(existing.settings || DEFAULT_SETTINGS),
          ...(progress.settings || {}),
        },
        last_played_ritual: progress.last_played_ritual || existing.last_played_ritual,
        last_played_seed: progress.last_played_seed || existing.last_played_seed,
        updated_at: new Date().toISOString(),
      };

      await client
        .from('user_progress')
        .update(merged)
        .eq('user_id', userId);
    } else {
      await client
        .from('user_progress')
        .insert({
          user_id: userId,
          sessions_completed: progress.sessions_completed || 0,
          rituals_completed: progress.rituals_completed || {},
          settings: progress.settings || DEFAULT_SETTINGS,
          last_played_ritual: progress.last_played_ritual,
          last_played_seed: progress.last_played_seed,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
    }
  } catch (error) {
    console.warn('Failed to sync user progress:', error);
  }
}

export async function getUserProgress(userId: string): Promise<UserProgress | null> {
  const client = getDataClient();
  if (!client) return null;

  try {
    const { data } = await client
      .from('user_progress')
      .select('*')
      .eq('user_id', userId)
      .single();

    return data;
  } catch {
    return null;
  }
}

// Favorites
export async function syncFavorites(userId: string, ritualIds: string[]): Promise<void> {
  const client = getDataClient();
  if (!client) return;

  try {
    // Delete existing favorites
    await client
      .from('favorites')
      .delete()
      .eq('user_id', userId);

    // Insert new favorites
    if (ritualIds.length > 0) {
      await client
        .from('favorites')
        .insert(
          ritualIds.map(ritualId => ({
            user_id: userId,
            ritual_id: ritualId,
            created_at: new Date().toISOString(),
          }))
        );
    }
  } catch (error) {
    console.warn('Failed to sync favorites:', error);
  }
}

export async function getFavorites(userId: string): Promise<string[]> {
  const client = getDataClient();
  if (!client) return [];

  try {
    const { data } = await client
      .from('favorites')
      .select('ritual_id')
      .eq('user_id', userId);

    return data?.map(f => f.ritual_id) || [];
  } catch {
    return [];
  }
}

// Entitlements
export interface Entitlement {
  user_id: string;
  product_id: string;
  type: 'one_time' | 'subscription';
  status: 'active' | 'cancelled' | 'expired';
  expires_at?: string;
}

export async function getUserEntitlements(userId: string): Promise<Entitlement[]> {
  const client = getDataClient();
  if (!client) return [];

  try {
    const { data } = await client
      .from('entitlements')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active');

    return data || [];
  } catch {
    return [];
  }
}

export async function hasEntitlement(userId: string, productId: string): Promise<boolean> {
  const entitlements = await getUserEntitlements(userId);
  return entitlements.some(e => e.product_id === productId);
}
