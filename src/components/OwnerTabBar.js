import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../contexts/LanguageContext';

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
  const { t } = useLanguage();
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
        options={{ title: t('owner.dashboard') }}
      />
      <DashboardStack.Screen 
        name="Contracts" 
        component={ContractsScreen}
        options={{ title: t('owner.contracts') }}
      />
    </DashboardStack.Navigator>
  );
}

// Properties Stack Navigator
function PropertiesStackScreen() {
  const { t } = useLanguage();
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
        options={{ title: t('owner.houses') }}
      />
      <PropertiesStack.Screen 
        name="CreateBoardingHouse" 
        component={CreateBoardingHouseScreen}
        options={{ title: t('owner.createHouse') }}
      />
      <PropertiesStack.Screen 
        name="EditBoardingHouse" 
        component={EditBoardingHouseScreen}
        options={{ title: t('owner.editHouse') }}
      />
      <PropertiesStack.Screen 
        name="BoardingHouseDetail" 
        component={BoardingHouseDetailScreen}
        options={{ title: t('home.houseDetails') }}
      />
      <PropertiesStack.Screen 
        name="ManageRooms" 
        component={ManageRoomsScreen}
        options={{ title: t('owner.manageRooms') }}
      />
    </PropertiesStack.Navigator>
  );
}

// Posts Stack Navigator
function PostsStackScreen() {
  const { t } = useLanguage();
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
        options={{ title: t('owner.posts') }}
      />
      <PostsStack.Screen 
        name="CreatePost" 
        component={CreatePostScreen}
        options={{ title: t('owner.createPost') }}
      />
      <PostsStack.Screen 
        name="EditPost" 
        component={EditPostScreen}
        options={{ title: t('owner.editPost') }}
      />
      <PostsStack.Screen 
        name="RentalPostDetail" 
        component={RentalPostDetailScreen}
        options={{ title: t('home.postDetails') }}
      />
    </PostsStack.Navigator>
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

// Settings Stack Navigator
function SettingsStackScreen() {
  const { t } = useLanguage();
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
    </SettingsStack.Navigator>
  );
}

/**
 * Bottom Tab Navigator for Owner role
 * Reusable component that can be used across the app
 */
export default function OwnerTabBar() {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  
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
        options={{ title: t('owner.dashboard') }}
      />
      <OwnerTab.Screen 
        name="PropertiesTab" 
        component={PropertiesStackScreen}
        options={{ title: t('owner.houses') }}
      />
      <OwnerTab.Screen 
        name="PostsTab" 
        component={PostsStackScreen}
        options={{ title: t('owner.posts') }}
      />
      <OwnerTab.Screen 
        name="ChatTab" 
        component={ChatStackScreen}
        options={{ title: t('chat.title') }}
      />
      <OwnerTab.Screen 
        name="SettingsTab" 
        component={SettingsStackScreen}
        options={{ title: t('settings.title') }}
      />
    </OwnerTab.Navigator>
  );
}
