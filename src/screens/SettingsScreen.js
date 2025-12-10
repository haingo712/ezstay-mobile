import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import authService from '../services/authService';

export default function SettingsScreen({ navigation }) {
  const { user, logout, updateUser } = useAuth();
  const { language, changeLanguage, t } = useLanguage();
  const [notifications, setNotifications] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Refresh user data every time screen comes into focus
  useFocusEffect(
    useCallback(() => {
      refreshUserData();
    }, [])
  );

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
      t('auth.logout'),
      t('auth.logoutConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('auth.logout'),
          style: 'destructive',
          onPress: logout,
        },
      ]
    );
  };
  
  const handleChangeLanguage = () => {
    Alert.alert(
      t('settings.language'),
      'Choose your preferred language',
      [
        {
          text: 'Tiếng Việt',
          onPress: () => changeLanguage('vi'),
        },
        {
          text: 'English',
          onPress: () => changeLanguage('en'),
        },
        { text: t('common.cancel'), style: 'cancel' },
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

  if (refreshing && !user) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Loading user info...</Text>
      </View>
    );
  }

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
        <Text style={styles.sectionTitle}>{t('settings.account')}</Text>
        {renderSettingItem(
          'person-outline',
          t('settings.personalInfo'),
          t('settings.personalInfoDesc'),
          () => navigation.navigate('Profile')
        )}
        
        {/* Register as Owner - Only for User role */}
        {(user?.role === 1 || user?.Role === 1 || user?.role === 'User') && (
          <View style={styles.registerOwnerContainer}>
            {renderSettingItem(
              'business-outline',
              t('settings.registerOwner'),
              t('settings.registerOwnerDesc'),
              () => navigation.navigate('RegisterOwner')
            )}
          </View>
        )}
        
        {/* Rental Requests - Only for User role (tenants) */}
        {(user?.role === 1 || user?.Role === 1 || user?.role === 'User') && (
          renderSettingItem(
            'document-text-outline',
            t('settings.rentalRequests'),
            t('settings.rentalRequestsDesc'),
            () => navigation.navigate('ContractsTab', { 
              screen: 'MyRentalRequests' 
            })
          )
        )}
        
        {renderSettingItem(
          'lock-closed-outline',
          t('settings.changePassword'),
          t('settings.changePasswordDesc'),
          () => navigation.navigate('ChangePassword')
        )}
        {renderSettingItem(
          'scan-outline',
          t('settings.faceLogin'),
          t('settings.faceLoginDesc'),
          () => navigation.navigate('FaceRegistration')
        )}
        
        {/* Payment History - Only for User role */}
        {(user?.role === 1 || user?.Role === 1 || user?.role === 'User') && (
          renderSettingItem(
            'card-outline',
            t('settings.paymentHistory'),
            t('settings.paymentHistoryDesc'),
            () => navigation.navigate('PaymentHistory')
          )
        )}
        
        {/* Favorites - Only for User role */}
        {(user?.role === 1 || user?.Role === 1 || user?.role === 'User') && (
          renderSettingItem(
            'heart-outline',
            t('favorites.title'),
            language === 'vi' ? 'Xem danh sách bài đăng yêu thích' : 'View your favorite posts',
            () => navigation.navigate('Favorites')
          )
        )}
      </View>

      {/* Preferences Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('settings.preferences')}</Text>
        {renderToggleItem(
          'notifications-outline',
          t('settings.notifications'),
          t('settings.notificationsDesc'),
          notifications,
          setNotifications
        )}
        {renderSettingItem(
          'language-outline',
          t('settings.language'),
          language === 'vi' ? 'Tiếng Việt' : 'English',
          handleChangeLanguage
        )}
      </View>

      {/* Support Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('settings.support')}</Text>
        {renderSettingItem(
          'chatbubble-ellipses-outline',
          t('settings.contactSupport'),
          t('settings.contactSupportDesc'),
          () => navigation.navigate('Support')
        )}
      </View>

      {/* Logout Button */}
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={handleLogout}
      >
        <Ionicons name="log-out-outline" size={24} color="#ef4444" />
        <Text style={styles.logoutText}>{t('auth.logout')}</Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },
});
