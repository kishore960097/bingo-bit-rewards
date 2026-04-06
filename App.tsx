import 'react-native-gesture-handler';
import 'react-native-url-polyfill/auto';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar, Text, View } from 'react-native';
import RootNavigator from './src/navigation/RootNavigator';
import { AppProvider, useApp } from './src/context/AppContext';
import IntroController from './src/components/IntroController';
import ErrorBoundary from './src/components/ErrorBoundary';
import CenterToast from './src/components/CenterToast';
import { subscribeToast } from './src/utils/toast';

const errorUtils = (global as typeof globalThis & {
  ErrorUtils?: {
    getGlobalHandler?: () => ((error: unknown, isFatal?: boolean) => void) | undefined;
    setGlobalHandler?: (handler: (error: unknown, isFatal?: boolean) => void) => void;
  };
}).ErrorUtils;

function AppNavigation() {
  const { touchPresence } = useApp();
  const [toast, setToast] = React.useState<{ message: string; type: 'success' | 'error' | 'info'; visible: boolean }>({
    message: '',
    type: 'info',
    visible: false,
  });
  const navigationPresenceTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return subscribeToast(({ message, type }) => {
      setToast({ message, type, visible: true });
    });
  }, []);

  if (__DEV__) {
    console.log('Rendering RootNavigator');
  }

  React.useEffect(() => {
    return () => {
      if (navigationPresenceTimerRef.current) {
        clearTimeout(navigationPresenceTimerRef.current);
        navigationPresenceTimerRef.current = null;
      }
    };
  }, []);

  const handleNavigationStateChange = React.useCallback(() => {
    try {
      if (navigationPresenceTimerRef.current) {
        clearTimeout(navigationPresenceTimerRef.current);
      }
      navigationPresenceTimerRef.current = setTimeout(() => {
        try {
          void touchPresence?.('route-change');
        } catch (error) {
          console.log('Navigation touchPresence error:', error);
        }
      }, 2000);
    } catch (error) {
      console.log('Navigation touchPresence error:', error);
    }
  }, [touchPresence]);

  return (
    <>
      <NavigationContainer
        onReady={() => {
          console.log('Navigation Ready');
        }}
        onStateChange={handleNavigationStateChange}
      >
        <StatusBar barStyle="light-content" backgroundColor="#041321" />
        <RootNavigator />
      </NavigationContainer>
      <CenterToast
        message={toast.message}
        type={toast.type}
        visible={toast.visible}
        onHide={() => setToast((current) => ({ ...current, visible: false }))}
        duration={2000}
      />
    </>
  );
}

export default function App() {
  React.useEffect(() => {
    console.log('App started');

    const previousHandler = errorUtils?.getGlobalHandler?.();
    errorUtils?.setGlobalHandler?.((error, isFatal) => {
      console.log('GLOBAL ERROR:', error, 'fatal:', Boolean(isFatal));
      previousHandler?.(error, isFatal);
    });
  }, []);

  try {
    return (
      <SafeAreaProvider style={{ flex: 1, backgroundColor: '#0B1220', userSelect: 'none' } as any}>
        <ErrorBoundary>
          <AppProvider>
            <IntroController>
              <AppNavigation />
            </IntroController>
          </AppProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    );
  } catch (error) {
    console.log('Startup crash:', error);
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#041321' }}>
        <Text style={{ color: '#FFFFFF', fontSize: 16 }}>App Loading...</Text>
      </View>
    );
  }
}
