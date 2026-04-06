import { ToastAndroid, Platform, Alert } from 'react-native';

function showWebToast(message: string, type: string) {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById('bb-toast');
  if (existing) existing.remove();
  const el = document.createElement('div');
  el.id = 'bb-toast';
  const bg = type === 'success' ? '#22C55E' : type === 'error' ? '#EF4444' : '#F59E0B';
  el.style.cssText = `
    position: fixed; bottom: 80px; left: 50%; transform: translateX(-50%);
    background: ${bg}; color: #fff; padding: 12px 24px; border-radius: 22px;
    font-weight: 900; font-size: 14px; letter-spacing: 0.5px;
    z-index: 99999; pointer-events: none;
    box-shadow: 0 8px 24px rgba(0,0,0,0.18);
    animation: bbFadeIn 0.22s ease;
  `;
  if (!document.getElementById('bb-toast-style')) {
    const style = document.createElement('style');
    style.id = 'bb-toast-style';
    style.innerHTML = '@keyframes bbFadeIn { from { opacity:0; transform: translateX(-50%) translateY(10px); } to { opacity:1; transform: translateX(-50%) translateY(0); } }';
    document.head.appendChild(style);
  }
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el?.remove(), 2400);
}

export const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else if (Platform.OS === 'web') {
    showWebToast(message, type);
  } else {
    Alert.alert(type.toUpperCase(), message);
  }
};
