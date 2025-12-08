import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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

const UserTab = createBottomTabNavigator();
const HomeStack = createNativeStackNavigator();
const FavoritesStack = createNativeStackNavigator();
const ChatStack = createNativeStackNavigator();
const ContractsStack = createNativeStackNavigator();
const SettingsStack = createNativeStackNavigator();

// Home Stack Navigator
function HomeStackScreen() {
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
        options={{ title: 'Trang chủ' }}
      />
      <HomeStack.Screen 
        name="RentalPostDetail" 
        component={RentalPostDetailScreen}
        options={{ title: 'Post Details' }}
      />
      <HomeStack.Screen 
        name="BoardingHouseDetail" 
        component={BoardingHouseDetailScreen}
        options={{ title: 'House Details' }}
      />
      <HomeStack.Screen 
        name="ChatDetail" 
        component={ChatDetailScreen}
        options={{ title: 'Chat' }}
      />
      <HomeStack.Screen 
        name="SendRentalRequest" 
        component={SendRentalRequestScreen}
        options={{ title: 'Yêu cầu thuê trọ' }}
      />
    </HomeStack.Navigator>
  );
}

// Favorites Stack Navigator
function FavoritesStackScreen() {
  return (
    <FavoritesStack.Navigator 
      screenOptions={{ 
        headerShown: true,
        contentStyle: { backgroundColor: '#fff' }
      }}
    >
      <FavoritesStack.Screen 
        name="FavoritesScreen" 
        component={FavoritesScreen}
        options={{ title: 'Yêu thích' }}
      />
      <FavoritesStack.Screen 
        name="RentalPostDetail" 
        component={RentalPostDetailScreen}
        options={{ title: 'Post Details' }}
      />
      <FavoritesStack.Screen 
        name="ChatDetail" 
        component={ChatDetailScreen}
        options={{ title: 'Chat' }}
      />
      <FavoritesStack.Screen 
        name="SendRentalRequest" 
        component={SendRentalRequestScreen}
        options={{ title: 'Yêu cầu thuê trọ' }}
      />
    </FavoritesStack.Navigator>
  );
}

// Chat Stack Navigator
function ChatStackScreen() {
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
        options={{ title: 'Tin nhắn' }}
      />
      <ChatStack.Screen 
        name="ChatDetail" 
        component={ChatDetailScreen}
        options={{ title: 'Chat' }}
      />
    </ChatStack.Navigator>
  );
}

// Contracts Stack Navigator (for User role)
function ContractsStackScreen() {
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
        options={{ title: 'Hợp đồng' }}
      />
      <ContractsStack.Screen 
        name="MyRentalRequests" 
        component={MyRentalRequestsScreen}
        options={{ title: 'Yêu cầu thuê trọ' }}
      />
    </ContractsStack.Navigator>
  );
}

// Settings Stack Navigator
function SettingsStackScreen() {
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
        options={{ title: 'Cài đặt' }}
      />
      <SettingsStack.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{ title: 'Personal Information' }}
      />
      <SettingsStack.Screen 
        name="ChangePassword" 
        component={ChangePasswordScreen}
        options={{ title: 'Change Password' }}
      />
      <SettingsStack.Screen 
        name="FaceRegistration" 
        component={FaceRegistrationScreen}
        options={{ title: 'Face Login' }}
      />
      <SettingsStack.Screen 
        name="RegisterOwner" 
        component={RegisterOwnerScreen}
        options={{ title: 'Đăng ký Owner' }}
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
        options={{ title: 'Trang chủ' }}
      />
      <UserTab.Screen 
        name="FavoritesTab" 
        component={FavoritesStackScreen}
        options={{ title: 'Yêu thích' }}
      />
      <UserTab.Screen 
        name="ContractsTab" 
        component={ContractsStackScreen}
        options={{ title: 'Hợp đồng' }}
      />
      <UserTab.Screen 
        name="ChatTab" 
        component={ChatStackScreen}
        options={{ title: 'Chat' }}
      />
      <UserTab.Screen 
        name="SettingsTab" 
        component={SettingsStackScreen}
        options={{ title: 'Cài đặt' }}
      />
    </UserTab.Navigator>
  );
}
