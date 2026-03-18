import 'react-native-gesture-handler';
import 'react-native-url-polyfill/auto';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'react-native';
import RootNavigator from './src/navigation/RootNavigator';
import { AppProvider } from './src/context/AppContext';
import IntroController from './src/components/IntroController';
import ErrorBoundary from './src/components/ErrorBoundary';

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