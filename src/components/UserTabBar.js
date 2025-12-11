import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../contexts/LanguageContext';

// Screens
import HomeScreen from '../screens/HomeScreen';
import FavoritesScreen from '../screens/FavoritesScreen';
import ChatListScreen from '../screens/ChatListScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';
import RentalPostDetailScreen from '../screens/RentalPostDetailScreen';
import ChatDetailScreen from '../screens/ChatDetailScreen';
import BoardingHouseDetailScreen from '../screens/BoardingHouseDetailScreen';
import UserContractsScreen from '../screens/UserContractsScreen';
import FaceRegistrationScreen from '../screens/FaceRegistrationScreen';
import SendRentalRequestScreen from '../screens/SendRentalRequestScreen';
import MyRentalRequestsScreen from '../screens/MyRentalRequestsScreen';
import RegisterOwnerScreen from '../screens/RegisterOwnerScreen';
import SupportScreen from '../screens/SupportScreen';
import PaymentHistoryScreen from '../screens/PaymentHistoryScreen';
import PaymentScreen from '../screens/PaymentScreen';

const UserTab = createBottomTabNavigator();
const HomeStack = createNativeStackNavigator();
const FavoritesStack = createNativeStackNavigator();
const ChatStack = createNativeStackNavigator();
const ContractsStack = createNativeStackNavigator();
const SettingsStack = createNativeStackNavigator();

// Home Stack Navigator
function HomeStackScreen() {
  const { t } = useLanguage();
  return (
    <HomeStack.Navigator 
      screenOptions={{ 
        headerShown: true,
        contentStyle: { backgroundColor: '#fff' }
      }}
    >
      <HomeStack.Screen 
        name="HomeScreen" 
        component={HomeScreen}
        options={{ title: t('home.title') }}
      />
      <HomeStack.Screen 
        name="RentalPostDetail" 
        component={RentalPostDetailScreen}
        options={{ title: t('home.postDetails') }}
      />
      <HomeStack.Screen 
        name="BoardingHouseDetail" 
        component={BoardingHouseDetailScreen}
        options={{ title: t('home.houseDetails') }}
      />
      <HomeStack.Screen 
        name="ChatDetail" 
        component={ChatDetailScreen}
        options={{ 
          title: t('chat.title'),
          tabBarStyle: { display: 'none' }
        }}
      />
      <HomeStack.Screen 
        name="SendRentalRequest" 
        component={SendRentalRequestScreen}
        options={{ title: t('home.sendRentalRequest') }}
      />
    </HomeStack.Navigator>
  );
}

// Favorites Stack Navigator
function FavoritesStackScreen() {
  const { t } = useLanguage();
  return (
    <FavoritesStack.Navigator 
      screenOptions={{ 
        headerShown: true,
        contentStyle: { backgroundColor: '#fff' }
      }}
    >
      <FavoritesStack.Screen 
        name="FavoritesMain" 
        component={FavoritesScreen}
        options={{ title: t('favorites.title') }}
      />
      <FavoritesStack.Screen 
        name="RentalPostDetail" 
        component={RentalPostDetailScreen}
        options={{ title: t('home.postDetails') }}
      />
      <FavoritesStack.Screen 
        name="BoardingHouseDetail" 
        component={BoardingHouseDetailScreen}
        options={{ title: t('home.houseDetails') }}
      />
      <FavoritesStack.Screen 
        name="ChatDetail" 
        component={ChatDetailScreen}
        options={{ 
          title: t('chat.title'),
          tabBarStyle: { display: 'none' }
        }}
      />
    </FavoritesStack.Navigator>
  );
}

// Chat Stack Navigator
function ChatStackScreen() {
  const { t } = useLanguage();
  return (
    <ChatStack.Navigator 
      screenOptions={{ 
        headerShown: true,
        contentStyle: { backgroundColor: '#fff' }
      }}
    >
      <ChatStack.Screen 
        name="ChatListScreen" 
        component={ChatListScreen}
        options={{ title: t('chat.title') }}
      />
      <ChatStack.Screen 
        name="ChatDetail" 
        component={ChatDetailScreen}
        options={{ 
          title: t('chat.title'),
          tabBarStyle: { display: 'none' }
        }}
      />
    </ChatStack.Navigator>
  );
}

// Contracts Stack Navigator
function ContractsStackScreen() {
  const { t } = useLanguage();
  return (
    <ContractsStack.Navigator 
      screenOptions={{ 
        headerShown: true,
        contentStyle: { backgroundColor: '#fff' }
      }}
    >
      <ContractsStack.Screen 
        name="UserContractsScreen" 
        component={UserContractsScreen}
        options={{ title: t('contracts.title') }}
      />
      <ContractsStack.Screen 
        name="MyRentalRequests" 
        component={MyRentalRequestsScreen}
        options={{ title: t('home.sendRentalRequest') }}
      />
    </ContractsStack.Navigator>
  );
}

// Settings Stack Navigator
function SettingsStackScreen() {
  const { t, language } = useLanguage();
  return (
    <SettingsStack.Navigator 
      screenOptions={{ 
        headerShown: true,
        contentStyle: { backgroundColor: '#fff' }
      }}
    >
      <SettingsStack.Screen 
        name="SettingsScreen" 
        component={SettingsScreen}
        options={{ title: t('settings.title') }}
      />
      <SettingsStack.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{ title: t('settings.personalInfo') }}
      />
      <SettingsStack.Screen 
        name="ChangePassword" 
        component={ChangePasswordScreen}
        options={{ title: t('settings.changePassword') }}
      />
      <SettingsStack.Screen 
        name="FaceRegistration" 
        component={FaceRegistrationScreen}
        options={{ title: t('settings.faceLogin') }}
      />
      <SettingsStack.Screen 
        name="RegisterOwner" 
        component={RegisterOwnerScreen}
        options={{ title: t('settings.registerOwner') }}
      />
      <SettingsStack.Screen 
        name="Support" 
        component={SupportScreen}
        options={{ title: t('settings.support') }}
      />
      <SettingsStack.Screen 
        name="PaymentHistory" 
        component={PaymentHistoryScreen}
        options={{ title: t('settings.paymentHistory') }}
      />
      <SettingsStack.Screen 
        name="Favorites" 
        component={FavoritesScreen}
        options={{ title: t('favorites.title') }}
      />
      <SettingsStack.Screen 
        name="RentalPostDetail" 
        component={RentalPostDetailScreen}
        options={{ title: t('home.postDetails') }}
      />
    </SettingsStack.Navigator>
  );
}

/**
 * Bottom Tab Navigator for User role
 * Reusable component that can be used across the app
 */
export default function UserTabBar() {
  const insets = useSafeAreaInsets();
  const { t, language } = useLanguage();
  
  return (
    <UserTab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'HomeTab') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'FavoritesTab') {
            iconName = focused ? 'heart' : 'heart-outline';
          } else if (route.name === 'ContractsTab') {
            iconName = focused ? 'document-text' : 'document-text-outline';
          } else if (route.name === 'ChatTab') {
            iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
          } else if (route.name === 'SettingsTab') {
            iconName = focused ? 'settings' : 'settings-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#3b82f6',
        tabBarInactiveTintColor: '#9ca3af',
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#f3f4f6',
          paddingBottom: Math.max(insets.bottom, 10),
          paddingTop: 8,
          height: 60 + Math.max(insets.bottom, 10),
        },
      })}
    >
      <UserTab.Screen 
        name="HomeTab" 
        component={HomeStackScreen}
        options={{ title: t('home.title') }}
      />
      <UserTab.Screen 
        name="FavoritesTab" 
        component={FavoritesStackScreen}
        options={{ title: t('favorites.title') }}
      />
      <UserTab.Screen 
        name="ContractsTab" 
        component={ContractsStackScreen}
        options={{ title: t('contracts.title') }}
      />
      <UserTab.Screen 
        name="ChatTab" 
        component={ChatStackScreen}
        options={{ title: t('chat.title') }}
      />
      <UserTab.Screen 
        name="SettingsTab" 
        component={SettingsStackScreen}
        options={{ title: t('settings.title') }}
      />
    </UserTab.Navigator>
  );
}
