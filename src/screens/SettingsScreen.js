import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import authService from '../services/authService';

export default function SettingsScreen({ navigation }) {
  const { user, logout, updateUser } = useAuth();
  const [darkMode, setDarkMode] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Debug: Log user data
  React.useEffect(() => {
    console.log('🔍 [SettingsScreen] User data:', JSON.stringify(user, null, 2));
    console.log('🔍 [SettingsScreen] User fullName:', user?.fullName);
    console.log('🔍 [SettingsScreen] User email:', user?.email);
    console.log('🔍 [SettingsScreen] User phone:', user?.phone);
  }, [user]);

  // Refresh user data from backend on mount
  React.useEffect(() => {
    refreshUserData();
  }, []);

  const refreshUserData = async () => {
    try {
      setRefreshing(true);
      const freshUserInfo = await authService.getUserInfo();
      
      if (freshUserInfo) {
        console.log('🔄 [SettingsScreen] Refreshed user info:', freshUserInfo);
        await updateUser(freshUserInfo);
      }
    } catch (error) {
      console.error('❌ [SettingsScreen] Error refreshing user:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: logout,
        },
      ]
    );
  };

  const renderSettingItem = (icon, title, subtitle, onPress, rightComponent) => (
    <TouchableOpacity
      style={styles.settingItem}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={styles.settingLeft}>
        <View style={styles.iconContainer}>
          <Ionicons name={icon} size={24} color="#3b82f6" />
        </View>
        <View style={styles.settingTextContainer}>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {rightComponent || (onPress && <Ionicons name="chevron-forward" size={20} color="#9ca3af" />)}
    </TouchableOpacity>
  );

  const renderToggleItem = (icon, title, subtitle, value, onValueChange) => (
    renderSettingItem(
      icon,
      title,
      subtitle,
      null,
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
        thumbColor={value ? '#3b82f6' : '#f3f4f6'}
      />
    )
  );

  return (
    <ScrollView style={styles.container}>
      {/* User Info Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user?.fullName || user?.FullName)?.charAt(0).toUpperCase() || 'U'}
          </Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>
            {user?.fullName || user?.FullName || 'User'}
          </Text>
          <Text style={styles.userEmail}>
            {user?.email || user?.Email || 'user@example.com'}
          </Text>
        </View>
        <TouchableOpacity 
          style={styles.editProfileButton}
          onPress={() => navigation.navigate('Profile')}
        >
          <Ionicons name="create-outline" size={20} color="#3b82f6" />
        </TouchableOpacity>
      </View>

      {/* Account Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        {renderSettingItem(
          'person-outline',
          'Personal Information',
          'View and edit your profile',
          () => navigation.navigate('Profile')
        )}
        
        {/* Register as Owner - Only for User role */}
        {(user?.role === 1 || user?.Role === 1 || user?.role === 'User') && (
          <View style={styles.registerOwnerContainer}>
            {renderSettingItem(
              'business-outline',
              'Register as Owner',
              'Become a property owner and start earning',
              () => navigation.navigate('RegisterOwner')
            )}
          </View>
        )}
        
        {/* Yêu cầu thuê trọ - Only for User role (tenants) */}
        {(user?.role === 1 || user?.Role === 1 || user?.role === 'User') && (
          renderSettingItem(
            'document-text-outline',
            'Yêu cầu thuê trọ',
            'Xem danh sách yêu cầu thuê trọ của bạn',
            () => navigation.navigate('ContractsTab', { 
              screen: 'MyRentalRequests' 
            })
          )
        )}
        
        {renderSettingItem(
          'lock-closed-outline',
          'Change Password',
          'Update your password',
          () => navigation.navigate('ChangePassword')
        )}
        {renderSettingItem(
          'scan-outline',
          'Face Login',
          'Register or manage face authentication',
          () => navigation.navigate('FaceRegistration')
        )}
      </View>

      {/* Preferences Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferences</Text>
        {renderToggleItem(
          'moon-outline',
          'Dark Mode',
          'Enable dark theme',
          darkMode,
          setDarkMode
        )}
        {renderToggleItem(
          'notifications-outline',
          'Notifications',
          'Receive app notifications',
          notifications,
          setNotifications
        )}
        {renderSettingItem(
          'language-outline',
          'Language',
          'English',
          () => Alert.alert('Notice', 'Feature under development')
        )}
      </View>

      {/* Support Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Support</Text>
        {renderSettingItem(
          'chatbubble-ellipses-outline',
          'Contact Support',
          'Send feedback or report issues',
          () => Alert.alert('Notice', 'Feature under development')
        )}
      </View>

      {/* Logout Button */}
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={handleLogout}
      >
        <Ionicons name="log-out-outline" size={24} color="#ef4444" />
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 28,
    color: '#fff',
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
    marginLeft: 16,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#6b7280',
  },
  editProfileButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    backgroundColor: '#fff',
    marginTop: 12,
    paddingVertical: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingTextContainer: {
    marginLeft: 16,
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 13,
    color: '#6b7280',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    marginTop: 12,
    marginHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: '#fee2e2',
  },
  logoutText: {
    fontSize: 16,
    color: '#ef4444',
    fontWeight: '600',
  },
  registerOwnerContainer: {
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    marginHorizontal: 12,
    marginVertical: 4,
    overflow: 'hidden',
  },
});
