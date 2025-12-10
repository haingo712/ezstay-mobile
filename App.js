import 'react-native-url-polyfill/auto';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { LogBox } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/contexts/AuthContext';
import { LanguageProvider } from './src/contexts/LanguageContext';
import AppNavigator from './src/navigation/AppNavigator';

// Disable yellow box warnings and red box errors in development
LogBox.ignoreAllLogs(true);

// Or ignore specific warnings:
// LogBox.ignoreLogs([
//   'Warning: ...',
//   'Non-serializable values were found',
//   '404',
//   'Request failed',
// ]);

export default function App() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <AuthProvider>
          <AppNavigator />
          <StatusBar style="dark" translucent={false} />
        </AuthProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
