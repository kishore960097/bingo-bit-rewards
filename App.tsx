import 'react-native-url-polyfill/auto';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar, Platform } from 'react-native';
import RootNavigator from './src/navigation/RootNavigator';
import { AppProvider } from './src/context/AppContext';
import IntroController from './src/components/IntroController';
import ErrorBoundary from './src/components/ErrorBoundary';

if (Platform.OS === 'web') {
  const style = document.createElement('style');
  style.textContent = `
    .hide-scrollbar::-webkit-scrollbar {
      display: none;
    }
    .hide-scrollbar {
      -ms-overflow-style: none; /* IE and Edge */
      scrollbar-width: none; /* Firefox */
    }
  `;
  document.head.append(style);
}

export default function App() {
  return (
    <SafeAreaProvider style={{ flex: 1, backgroundColor: '#0B1220', userSelect: 'none' } as any}>
      <ErrorBoundary>
        <AppProvider>
          <IntroController>
            <NavigationContainer>
              <StatusBar barStyle="light-content" backgroundColor="#041321" />
              <RootNavigator />
            </NavigationContainer>
          </IntroController>
        </AppProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}