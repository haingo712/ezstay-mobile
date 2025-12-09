import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../contexts/LanguageContext';

export default function ChangePasswordScreen({ navigation }) {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleChangePassword = async () => {
    // Validation
    if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
      Alert.alert(t('common.error'), t('changePassword.fillAllFields'));
      return;
    }

    if (formData.newPassword.length < 6) {
      Alert.alert(t('common.error'), t('changePassword.passwordTooShort'));
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      Alert.alert(t('common.error'), t('changePassword.passwordsNotMatch'));
      return;
    }

    try {
      setLoading(true);
      
      // TODO: Call change password API
      // await authService.changePassword(formData);
      
      Alert.alert(
        t('common.success'),
        t('changePassword.success'),
        [
          {
            text: t('common.ok'),
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Error changing password:', error);
      Alert.alert(t('common.error'), error.message || t('changePassword.failed'));
    } finally {
      setLoading(false);
    }
  };

  const renderPasswordField = (label, field, show, toggleShow) => (
    <View style={styles.fieldContainer}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.passwordInputContainer}>
        <TextInput
          style={styles.passwordInput}
          value={formData[field]}
          onChangeText={(value) => setFormData({ ...formData, [field]: value })}
          secureTextEntry={!show}
          placeholder={field === 'currentPassword' ? t('changePassword.enterCurrentPassword') : field === 'newPassword' ? t('changePassword.enterNewPassword') : t('changePassword.confirmNewPassword')}
          placeholderTextColor="#9ca3af"
        />
        <TouchableOpacity
          style={styles.eyeIcon}
          onPress={toggleShow}
        >
          <Ionicons
            name={show ? 'eye-outline' : 'eye-off-outline'}
            size={22}
            color="#6b7280"
          />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="lock-closed" size={60} color="#3b82f6" />
        <Text style={styles.title}>{t('changePassword.title')}</Text>
        <Text style={styles.subtitle}>
          {t('changePassword.subtitle')}
        </Text>
      </View>

      <View style={styles.form}>
        {renderPasswordField(
          t('changePassword.currentPassword'),
          'currentPassword',
          showCurrentPassword,
          () => setShowCurrentPassword(!showCurrentPassword)
        )}

        {renderPasswordField(
          t('changePassword.newPassword'),
          'newPassword',
          showNewPassword,
          () => setShowNewPassword(!showNewPassword)
        )}

        {renderPasswordField(
          t('changePassword.confirmPassword'),
          'confirmPassword',
          showConfirmPassword,
          () => setShowConfirmPassword(!showConfirmPassword)
        )}

        <View style={styles.passwordHint}>
          <Ionicons name="information-circle-outline" size={16} color="#6b7280" />
          <Text style={styles.hintText}>
            {t('changePassword.passwordTooShort')}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleChangePassword}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={20} color="#fff" />
              <Text style={styles.submitButtonText}>{t('changePassword.changeBtn')}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    backgroundColor: '#fff',
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  form: {
    backgroundColor: '#fff',
    marginTop: 12,
    padding: 20,
  },
  fieldContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  passwordInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    backgroundColor: '#f9fafb',
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#111827',
  },
  eyeIcon: {
    paddingHorizontal: 12,
  },
  passwordHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f3f4f6',
    padding: 12,
    borderRadius: 8,
    marginBottom: 24,
  },
  hintText: {
    fontSize: 13,
    color: '#6b7280',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3b82f6',
    paddingVertical: 16,
    borderRadius: 10,
    gap: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
