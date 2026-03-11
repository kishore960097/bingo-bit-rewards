import { Platform } from 'react-native';

// Set EXPO_PUBLIC_API_URL in .env to your machine's IP (for Expo Go mobile)
// e.g. EXPO_PUBLIC_API_URL=http://10.40.27.20:4000/api
// For web development this defaults to localhost automatically.
export const API_BASE_URL: string =
    process.env.EXPO_PUBLIC_API_URL ||
    (Platform.OS === 'web'
        ? 'http://localhost:4000/api'
        : 'http://10.157.208.72:4000/api'); // Correct LAN IP for Expo Go
