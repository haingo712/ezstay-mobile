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
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import supportService from '../services/supportService';

export default function SupportScreen({ navigation }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    // Validation
    if (!subject.trim()) {
      Alert.alert(t('support.validationError'), t('support.enterSubject'));
      return;
    }

    if (!description.trim()) {
      Alert.alert(t('support.validationError'), t('support.enterDescription'));
      return;
    }

    if (!user?.email && !user?.Email) {
      Alert.alert(t('common.error'), t('support.noEmail'));
      return;
    }

    try {
      setLoading(true);

      await supportService.createSupportRequest({
        subject: subject.trim(),
        description: description.trim(),
        email: user?.email || user?.Email,
      });

      Alert.alert(
        t('common.success'),
        t('support.success'),
        [
          {
            text: t('common.ok'),
            onPress: () => {
              setSubject('');
              setDescription('');
              navigation.goBack();
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error submitting support request:', error);
      Alert.alert(t('common.error'), error.message || t('support.cannotSend'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Ionicons name="chatbubble-ellipses" size={64} color="#3b82f6" />
          <Text style={styles.headerTitle}>{t('support.title')}</Text>
          <Text style={styles.headerSubtitle}>
            {t('support.subtitle')}
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          {/* Email Display */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>{t('support.yourEmail')}</Text>
            <View style={styles.emailDisplay}>
              <Ionicons name="mail-outline" size={20} color="#6b7280" />
              <Text style={styles.emailText}>
                {user?.email || user?.Email || t('support.noEmailYet')}
              </Text>
            </View>
          </View>

          {/* Subject */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              {t('support.subject')} <Text style={styles.required}>{t('support.required')}</Text>
            </Text>
            <TextInput
              style={styles.input}
              value={subject}
              onChangeText={setSubject}
              placeholder={t('support.subjectPlaceholder')}
              placeholderTextColor="#9ca3af"
            />
          </View>

          {/* Description */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              {t('support.description')} <Text style={styles.required}>{t('support.required')}</Text>
            </Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder={t('support.descriptionPlaceholder')}
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={8}
              textAlignVertical="top"
            />
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="send-outline" size={20} color="#fff" />
                <Text style={styles.submitButtonText}>{t('support.submit')}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Contact Info */}
        <View style={styles.contactInfo}>
          <Text style={styles.contactTitle}>{t('support.otherContacts')}</Text>
          <View style={styles.contactItem}>
            <Ionicons name="call-outline" size={20} color="#3b82f6" />
            <Text style={styles.contactText}>{t('support.hotline')}</Text>
          </View>
          <View style={styles.contactItem}>
            <Ionicons name="mail-outline" size={20} color="#3b82f6" />
            <Text style={styles.contactText}>{t('support.supportEmail')}</Text>
          </View>
          <View style={styles.contactItem}>
            <Ionicons name="time-outline" size={20} color="#3b82f6" />
            <Text style={styles.contactText}>{t('support.workingHours')}</Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 16,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 20,
  },
  form: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  required: {
    color: '#ef4444',
  },
  emailDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 8,
    gap: 12,
  },
  emailText: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#111827',
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
  },
  submitButton: {
    backgroundColor: '#3b82f6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  contactInfo: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  contactTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  contactText: {
    fontSize: 14,
    color: '#6b7280',
  },
});
