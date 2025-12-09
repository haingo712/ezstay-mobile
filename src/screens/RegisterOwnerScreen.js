import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLanguage } from '../contexts/LanguageContext';
import ownerRequestService from '../services/ownerRequestService';

export default function RegisterOwnerScreen({ navigation }) {
  const { t } = useLanguage();
  const [reason, setReason] = useState('');
  const [imageUri, setImageUri] = useState(null);
  const [imageInfo, setImageInfo] = useState(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    try {
      // Request permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(t('ownerRegister.permissionDenied'), t('ownerRegister.permissionMessage'));
        return;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setImageUri(asset.uri);
        setImageInfo(asset);
        console.log('📷 Image selected:', asset.uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert(t('common.error'), t('ownerRegister.imageFailed'));
    }
  };

  const removeImage = () => {
    setImageUri(null);
    setImageInfo(null);
  };

  const handleSubmit = async () => {
    // Validate inputs
    if (!reason.trim()) {
      Alert.alert(t('ownerRegister.validationError'), t('ownerRegister.enterReason'));
      return;
    }

    if (!imageUri) {
      Alert.alert(t('ownerRegister.validationError'), t('ownerRegister.uploadRequired'));
      return;
    }

    try {
      setLoading(true);

      // Prepare file info - extract extension from URI
      const uriParts = imageUri.split('.');
      const fileExtension = uriParts[uriParts.length - 1].toLowerCase();
      
      // Generate proper filename and MIME type
      const fileName = imageInfo?.fileName || `owner_asset_${Date.now()}.${fileExtension}`;
      
      // Map extension to MIME type
      const mimeTypes = {
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'gif': 'image/gif',
        'webp': 'image/webp',
      };
      const fileType = mimeTypes[fileExtension] || 'image/jpeg';

      console.log('📤 Submitting with:', { fileName, fileType, imageUri });

      // Submit request
      await ownerRequestService.submitOwnerRequest({
        reason: reason.trim(),
        imageUri,
        fileName,
        fileType,
      });

      // Success
      Alert.alert(
        t('common.success'),
        t('ownerRegister.submitSuccess'),
        [
          {
            text: t('common.ok'),
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Error submitting owner request:', error);
      Alert.alert(t('common.error'), error.message || t('ownerRegister.submitFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🏠 {t('ownerRegister.title')}</Text>
        <Text style={styles.subtitle}>
          {t('ownerRegister.subtitle')}
        </Text>
      </View>

      <View style={styles.form}>
        {/* Reason Input */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            {t('ownerRegister.reasonLabel')} <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={styles.textArea}
            value={reason}
            onChangeText={setReason}
            placeholder={t('ownerRegister.reasonPlaceholder')}
            placeholderTextColor="#999"
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />
          <Text style={styles.helperText}>
            {t('ownerRegister.reasonHelper')}
          </Text>
        </View>

        {/* Image Upload */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            {t('ownerRegister.verificationImage')} <Text style={styles.required}>*</Text>
          </Text>

          {!imageUri ? (
            <TouchableOpacity style={styles.uploadBox} onPress={pickImage}>
              <Ionicons name="cloud-upload-outline" size={48} color="#999" />
              <Text style={styles.uploadText}>{t('ownerRegister.uploadImage')}</Text>
              <Text style={styles.uploadSubtext}>{t('ownerRegister.uploadSubtext')}</Text>
              <Text style={styles.uploadHint}>{t('ownerRegister.uploadHint')}</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.imagePreviewContainer}>
              <Image source={{ uri: imageUri }} style={styles.imagePreview} />
              <TouchableOpacity style={styles.removeButton} onPress={removeImage}>
                <Ionicons name="close-circle" size={24} color="#FF3B30" />
              </TouchableOpacity>
              <View style={styles.imageInfo}>
                <Ionicons name="checkmark-circle" size={16} color="#34C759" />
                <Text style={styles.imageInfoText} numberOfLines={1}>
                  {imageInfo?.fileName || t('ownerRegister.imageSelected')}
                </Text>
              </View>
            </View>
          )}

          <Text style={styles.helperText}>
            {t('ownerRegister.documentHelper')}
          </Text>
        </View>

        {/* Submit Buttons */}
        <View style={styles.buttonGroup}>
          <TouchableOpacity
            style={[styles.button, styles.submitButton]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <>
                <Text style={styles.submitButtonText}>{t('ownerRegister.submitBtn')}</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.cancelButton]}
            onPress={() => navigation.goBack()}
            disabled={loading}
          >
            <Text style={styles.cancelButtonText}>{t('ownerRegister.cancelBtn')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    backgroundColor: '#FFF',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  required: {
    color: '#FF3B30',
  },
  textArea: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#333',
    minHeight: 120,
  },
  helperText: {
    fontSize: 12,
    color: '#999',
    marginTop: 6,
  },
  uploadBox: {
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#DDD',
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
    marginTop: 12,
  },
  uploadSubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  uploadHint: {
    fontSize: 12,
    color: '#999',
    marginTop: 8,
  },
  imagePreviewContainer: {
    position: 'relative',
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: 250,
    resizeMode: 'contain',
  },
  removeButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#FFF',
    borderRadius: 12,
  },
  imageInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F0F9FF',
  },
  imageInfoText: {
    fontSize: 14,
    color: '#34C759',
    marginLeft: 6,
    flex: 1,
  },
  buttonGroup: {
    marginTop: 16,
  },
  button: {
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  submitButton: {
    backgroundColor: '#007AFF',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  cancelButton: {
    backgroundColor: '#E5E5E5',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
});
