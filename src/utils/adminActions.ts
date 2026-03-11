import { Alert } from 'react-native';

interface AdminActionOptions {
    action: () => Promise<any>;
    successMsg?: string;
    onSuccess?: (res: any) => void;
    onError?: (err: any) => void;
}

/**
 * Minimal replacement for the deleted loadingStore action wrapper.
 * This ensures the admin screens still build and show basic alerts.
 */
export async function runAdminAction({ action, successMsg, onSuccess, onError }: AdminActionOptions) {
    try {
        const result = await action();
        if (successMsg) {
            Alert.alert('Success', successMsg);
        }
        if (onSuccess) onSuccess(result);
    } catch (err: any) {
        const msg = err?.message || 'Action failed. Ensure backend is reachable.';
        Alert.alert('Error', msg);
        if (onError) onError(err);
    }
}
