import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { ActivityIndicator, View } from 'react-native';
import { isOwnerRole } from '../utils/roleHelper';

// Tab Bars (now as components)
import UserTabBar from '../components/UserTabBar';
import OwnerTabBar from '../components/OwnerTabBar';

// Auth Screens
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import OTPVerificationScreen from '../screens/OTPVerificationScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  // Determine which tab navigator to use based on user role
  console.log('🔍 [AppNavigator] User object:', user);
  console.log('🔍 [AppNavigator] User role:', user?.role);
  console.log('🔍 [AppNavigator] Role type:', typeof user?.role);
  
  // Use helper function for consistent role checking
  const isOwner = isOwnerRole(user?.role);
  
  console.log('🔍 [AppNavigator] isOwner:', isOwner);
  console.log('🔍 [AppNavigator] Will use:', isOwner ? 'OwnerTabBar' : 'UserTabBar');
  
  const MainTabs = isOwner ? OwnerTabBar : UserTabBar;

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {isAuthenticated ? (
          // Authenticated Stack - Now just shows the TabNavigator
          // All nested screens are handled within each tab's stack
          <Stack.Screen 
            name="Main" 
            component={MainTabs}
            options={{ headerShown: false }}
          />
        ) : (
          // Auth Stack
          <>
            <Stack.Screen 
              name="Login" 
              component={LoginScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen 
              name="Register" 
              component={RegisterScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen 
              name="ForgotPassword" 
              component={ForgotPasswordScreen}
              options={{ 
                title: 'Forgot Password',
                headerShown: true,
              }}
            />
            <Stack.Screen 
              name="OTPVerification" 
              component={OTPVerificationScreen}
              options={{ 
                headerShown: true,
                title: 'Email Verification',
                headerBackTitle: 'Back',
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
