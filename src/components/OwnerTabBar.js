import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Screens
import OwnerDashboardScreen from '../screens/OwnerDashboardScreen';
import MyBoardingHousesScreen from '../screens/MyBoardingHousesScreen';
import MyPostsScreen from '../screens/MyPostsScreen';
import ChatListScreen from '../screens/ChatListScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';
import CreateBoardingHouseScreen from '../screens/CreateBoardingHouseScreen';
import EditBoardingHouseScreen from '../screens/EditBoardingHouseScreen';
import BoardingHouseDetailScreen from '../screens/BoardingHouseDetailScreen';
import ManageRoomsScreen from '../screens/ManageRoomsScreen';
import CreatePostScreen from '../screens/CreatePostScreen';
import EditPostScreen from '../screens/EditPostScreen';
import RentalPostDetailScreen from '../screens/RentalPostDetailScreen';
import ChatDetailScreen from '../screens/ChatDetailScreen';
import ContractsScreen from '../screens/ContractsScreen';
import FaceRegistrationScreen from '../screens/FaceRegistrationScreen';

const OwnerTab = createBottomTabNavigator();
const DashboardStack = createNativeStackNavigator();
const PropertiesStack = createNativeStackNavigator();
const PostsStack = createNativeStackNavigator();
const ChatStack = createNativeStackNavigator();
const SettingsStack = createNativeStackNavigator();

// Dashboard Stack Navigator
function DashboardStackScreen() {
  return (
    <DashboardStack.Navigator 
      screenOptions={{ 
        headerShown: true,
        contentStyle: { backgroundColor: '#fff' }
      }}
    >
      <DashboardStack.Screen 
        name="DashboardScreen" 
        component={OwnerDashboardScreen}
        options={{ title: 'Tổng quan' }}
      />
      <DashboardStack.Screen 
        name="Contracts" 
        component={ContractsScreen}
        options={{ title: 'Contracts' }}
      />
    </DashboardStack.Navigator>
  );
}

// Properties Stack Navigator
function PropertiesStackScreen() {
  return (
    <PropertiesStack.Navigator 
      screenOptions={{ 
        headerShown: true,
        contentStyle: { backgroundColor: '#fff' }
      }}
    >
      <PropertiesStack.Screen 
        name="MyBoardingHousesScreen" 
        component={MyBoardingHousesScreen}
        options={{ title: 'Nhà trọ' }}
      />
      <PropertiesStack.Screen 
        name="CreateBoardingHouse" 
        component={CreateBoardingHouseScreen}
        options={{ title: 'Create New House' }}
      />
      <PropertiesStack.Screen 
        name="EditBoardingHouse" 
        component={EditBoardingHouseScreen}
        options={{ title: 'Edit House' }}
      />
      <PropertiesStack.Screen 
        name="BoardingHouseDetail" 
        component={BoardingHouseDetailScreen}
        options={{ title: 'House Details' }}
      />
      <PropertiesStack.Screen 
        name="ManageRooms" 
        component={ManageRoomsScreen}
        options={{ title: 'Manage Rooms' }}
      />
    </PropertiesStack.Navigator>
  );
}

// Posts Stack Navigator
function PostsStackScreen() {
  return (
    <PostsStack.Navigator 
      screenOptions={{ 
        headerShown: true,
        contentStyle: { backgroundColor: '#fff' }
      }}
    >
      <PostsStack.Screen 
        name="MyPostsScreen" 
        component={MyPostsScreen}
        options={{ title: 'Bài đăng' }}
      />
      <PostsStack.Screen 
        name="CreatePost" 
        component={CreatePostScreen}
        options={{ title: 'Create Post' }}
      />
      <PostsStack.Screen 
        name="EditPost" 
        component={EditPostScreen}
        options={{ title: 'Edit Post' }}
      />
      <PostsStack.Screen 
        name="RentalPostDetail" 
        component={RentalPostDetailScreen}
        options={{ title: 'Chi tiết bài đăng' }}
      />
    </PostsStack.Navigator>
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
    </SettingsStack.Navigator>
  );
}

/**
 * Bottom Tab Navigator for Owner role
 * Reusable component that can be used across the app
 */
export default function OwnerTabBar() {
  const insets = useSafeAreaInsets();
  
  return (
    <OwnerTab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'DashboardTab') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'PropertiesTab') {
            iconName = focused ? 'business' : 'business-outline';
          } else if (route.name === 'PostsTab') {
            iconName = focused ? 'document-text' : 'document-text-outline';
          } else if (route.name === 'ChatTab') {
            iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
          } else if (route.name === 'SettingsTab') {
            iconName = focused ? 'settings' : 'settings-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#f59e0b',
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
      <OwnerTab.Screen 
        name="DashboardTab" 
        component={DashboardStackScreen}
        options={{ title: 'Dashboard' }}
      />
      <OwnerTab.Screen 
        name="PropertiesTab" 
        component={PropertiesStackScreen}
        options={{ title: 'Houses' }}
      />
      <OwnerTab.Screen 
        name="PostsTab" 
        component={PostsStackScreen}
        options={{ title: 'Posts' }}
      />
      <OwnerTab.Screen 
        name="ChatTab" 
        component={ChatStackScreen}
        options={{ title: 'Chat' }}
      />
      <OwnerTab.Screen 
        name="SettingsTab" 
        component={SettingsStackScreen}
        options={{ title: 'Settings' }}
      />
    </OwnerTab.Navigator>
  );
}
