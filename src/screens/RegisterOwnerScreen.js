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
import ownerRequestService from '../services/ownerRequestService';

export default function RegisterOwnerScreen({ navigation }) {
  const [reason, setReason] = useState('');
  const [imageUri, setImageUri] = useState(null);
  const [imageInfo, setImageInfo] = useState(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    try {
      // Request permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need camera roll permissions to upload images.');
        return;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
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
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const removeImage = () => {
    setImageUri(null);
    setImageInfo(null);
  };

  const handleSubmit = async () => {
    // Validate inputs
    if (!reason.trim()) {
      Alert.alert('Validation Error', 'Vui lòng nhập lý do đăng ký.');
      return;
    }

    if (!imageUri) {
      Alert.alert('Validation Error', 'Vui lòng tải lên hình ảnh tài sản (CMND/CCCD hoặc giấy tờ liên quan).');
      return;
    }

    try {
      setLoading(true);

      // Prepare file info
      const fileName = imageInfo?.fileName || `owner_asset_${Date.now()}.jpg`;
      const fileType = imageInfo?.type || 'image/jpeg';

      // Submit request
      await ownerRequestService.submitOwnerRequest({
        reason: reason.trim(),
        imageUri,
        fileName,
        fileType,
      });

      // Success
      Alert.alert(
        'Success',
        'Đơn đăng ký Owner đã được gửi thành công! Vui lòng chờ Staff phê duyệt.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Error submitting owner request:', error);
      Alert.alert('Error', error.message || 'Không thể gửi đơn đăng ký. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🏠 Đăng ký trở thành Owner</Text>
        <Text style={styles.subtitle}>
          Vui lòng điền đầy đủ thông tin để gửi đơn đăng ký. Staff sẽ xét duyệt đơn của bạn trong thời gian sớm nhất.
        </Text>
      </View>

      <View style={styles.form}>
        {/* Reason Input */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            Vui lòng cho biết lý do bạn muốn trở thành Owner <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={styles.textArea}
            value={reason}
            onChangeText={setReason}
            placeholder="Tôi muốn đăng ký làm Owner để cho thuê phòng trọ/nhà trọ..."
            placeholderTextColor="#999"
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />
          <Text style={styles.helperText}>
            Vui lòng mô tả chi tiết lý do và mục đích đăng ký trở thành Owner
          </Text>
        </View>

        {/* Image Upload */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            Hình ảnh xác minh (CMND/CCCD hoặc giấy tờ liên quan) <Text style={styles.required}>*</Text>
          </Text>

          {!imageUri ? (
            <TouchableOpacity style={styles.uploadBox} onPress={pickImage}>
              <Ionicons name="cloud-upload-outline" size={48} color="#999" />
              <Text style={styles.uploadText}>Tải lên hình ảnh</Text>
              <Text style={styles.uploadSubtext}>hoặc chạm để chọn từ thư viện</Text>
              <Text style={styles.uploadHint}>PNG, JPG, GIF tối đa 5MB</Text>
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
                  {imageInfo?.fileName || 'Image selected'}
                </Text>
              </View>
            </View>
          )}

          <Text style={styles.helperText}>
            Vui lòng tải lên hình ảnh CMND/CCCD hoặc giấy tờ chứng minh quyền sở hữu tài sản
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
                <Text style={styles.submitButtonText}>Gửi đơn đăng ký</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.cancelButton]}
            onPress={() => navigation.goBack()}
            disabled={loading}
          >
            <Text style={styles.cancelButtonText}>Hủy</Text>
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
