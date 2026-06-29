import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const supabaseUrl = 'https://onqmteeecrdmymcwxfav.supabase.co';
// Your valid public anon key inserted directly into the initialization configuration
const supabaseKey = 'sb_publishable_1vRaMr9VmAxE8ECndjwoQQ_GUrrKBP_'; 

// Safe storage adapter preventing Server-Side Rendering (SSR) crashes in Expo
const customStorageAdapter = {
  getItem: async (key) => {
    if (Platform.OS === 'web' && typeof window === 'undefined') return null;
    return await AsyncStorage.getItem(key);
  },
  setItem: async (key, value) => {
    if (Platform.OS === 'web' && typeof window === 'undefined') return;
    await AsyncStorage.setItem(key, value);
  },
  removeItem: async (key) => {
    if (Platform.OS === 'web' && typeof window === 'undefined') return;
    await AsyncStorage.removeItem(key);
  },
};

// Initializing the client instance for Supabase v2
export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    storage: customStorageAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false, // Essential for preventing deep-link tracking bugs on mobile devices
  },
});