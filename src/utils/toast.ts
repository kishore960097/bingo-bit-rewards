import { Alert, ToastAndroid, Platform } from 'react-native';

export const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    if (Platform.OS === 'android') {
        ToastAndroid.show(message, ToastAndroid.SHORT);
    } else if (Platform.OS === 'web') {
        // Alert.alert is a no-op on web — use window.alert as a cross-platform fallback
        if (typeof window !== 'undefined') {
            window.alert(`${type.toUpperCase()}: ${message}`);
        }
    } else {
        Alert.alert(type.toUpperCase(), message);
    }
};
