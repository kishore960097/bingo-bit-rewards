import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

// Safely parse env variables
const rawUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const rawKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const SUPABASE_URL = rawUrl.trim();
export const SUPABASE_ANON_KEY = rawKey.trim();

// Create the real client using environment variables
export const supabase = createClient(
    SUPABASE_URL || 'https://placeholder.supabase.co',
    SUPABASE_ANON_KEY || 'placeholder-key',
    {
        auth: {
            storage: AsyncStorage,
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: Platform.OS === 'web',
        },
    }
);

// Helper to check if Supabase is actually connected with real values
export const isSupabaseConfigured =
    SUPABASE_URL.includes('supabase.co') &&
    !SUPABASE_URL.includes('placeholder') &&
    SUPABASE_ANON_KEY.length > 50 && // Real keys are long
    !SUPABASE_ANON_KEY.includes('REAL_ANON_KEY') &&
    !SUPABASE_ANON_KEY.includes('placeholder') &&
    SUPABASE_ANON_KEY !== 'YOUR_REAL_ANON_KEY_HERE';


// Use the returned subscription to allow cleanup — prevents listener leaks on native.
// Guard on web: AppState behaves differently there; skip the explicit refresh toggle.
if (Platform.OS !== 'web') {
    const appStateSubscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
            supabase.auth.startAutoRefresh();
        } else {
            supabase.auth.stopAutoRefresh();
        }
    });
    // Note: module-level subscriptions cannot be cleaned up per se, but this pattern
    // uses the correct API (subscription object) vs the deprecated addEventListener
    // which returned void in older React Native versions.
    void appStateSubscription; // suppress unused warning
}
