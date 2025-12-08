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
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import rentalRequestService from '../services/rentalRequestService';

export default function SendRentalRequestScreen({ route, navigation }) {
  const { postId, post } = route.params || {};
  
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    checkinDate: new Date(),
    checkoutDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // +30 days
    citizenIdNumbers: [''], // Array of CCCD, start with one empty field
  });
  
  const [showCheckinPicker, setShowCheckinPicker] = useState(false);
  const [showCheckoutPicker, setShowCheckoutPicker] = useState(false);

  const formatDate = (date) => {
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  const handleCheckinChange = (event, selectedDate) => {
    setShowCheckinPicker(Platform.OS === 'ios');
    if (selectedDate) {
      setFormData({ ...formData, checkinDate: selectedDate });
      
      // Auto-adjust checkout if it's before checkin
      if (selectedDate >= formData.checkoutDate) {
        const newCheckout = new Date(selectedDate);
        newCheckout.setDate(newCheckout.getDate() + 30);
        setFormData({ 
          ...formData, 
          checkinDate: selectedDate,
          checkoutDate: newCheckout
        });
      }
    }
  };

  const handleCheckoutChange = (event, selectedDate) => {
    setShowCheckoutPicker(Platform.OS === 'ios');
    if (selectedDate) {
      setFormData({ ...formData, checkoutDate: selectedDate });
    }
  };

  const handleAddCCCD = () => {
    setFormData(prev => ({
      ...prev,
      citizenIdNumbers: [...prev.citizenIdNumbers, '']
    }));
  };

  const handleRemoveCCCD = (index) => {
    if (formData.citizenIdNumbers.length <= 1) {
      Alert.alert('Lỗi', 'Phải có ít nhất 1 số CCCD');
      return;
    }
    setFormData(prev => ({
      ...prev,
      citizenIdNumbers: prev.citizenIdNumbers.filter((_, i) => i !== index)
    }));
  };

  const handleChangeCCCD = (index, value) => {
    setFormData(prev => {
      const newCitizenIdNumbers = [...prev.citizenIdNumbers];
      newCitizenIdNumbers[index] = value;
      return {
        ...prev,
        citizenIdNumbers: newCitizenIdNumbers
      };
    });
  };

  const handleSubmit = async () => {
    // Validation
    const validCCCDs = formData.citizenIdNumbers.filter(cccd => cccd.trim());
    
    if (validCCCDs.length === 0) {
      Alert.alert('Lỗi', 'Vui lòng nhập ít nhất 1 số CCCD');
      return;
    }

    if (formData.checkinDate >= formData.checkoutDate) {
      Alert.alert('Lỗi', 'Ngày trả phòng phải sau ngày nhận phòng');
      return;
    }

    // Check minimum 1 month rental period
    const diffTime = formData.checkoutDate - formData.checkinDate;
    const diffDays = diffTime / (1000 * 60 * 60 * 24);
    if (diffDays < 30) {
      Alert.alert('Lỗi', 'Thời gian thuê tối thiểu là 1 tháng (30 ngày)');
      return;
    }

    try {
      setLoading(true);
      
      // Get ownerId and roomId from post
      const ownerId = post?.authorId || post?.AuthorId;
      const roomId = post?.roomId || post?.RoomId;
      
      if (!ownerId || !roomId) {
        Alert.alert('Lỗi', 'Thiếu thông tin phòng hoặc chủ nhà');
        return;
      }

      console.log('📝 Submitting rental request:', {
        ownerId,
        roomId,
        postId,
        validCCCDs
      });

      // Backend expects: CheckinDate, CheckoutDate, NumberOfOccupants, CitizenIdNumber (array)
      const requestData = {
        CheckinDate: formData.checkinDate.toISOString(),
        CheckoutDate: formData.checkoutDate.toISOString(),
        NumberOfOccupants: validCCCDs.length,
        CitizenIdNumber: validCCCDs
      };

      await rentalRequestService.createRentalRequest(ownerId, roomId, requestData);
      
      Alert.alert(
        'Thành công',
        'Yêu cầu thuê trọ đã được gửi. Chủ nhà sẽ xem xét và liên hệ với bạn sớm.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack()
          }
        ]
      );
    } catch (error) {
      console.error('❌ Error sending rental request:', error);
      Alert.alert('Lỗi', error.message || 'Không thể gửi yêu cầu. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        {/* Post Info */}
        <View style={styles.postInfo}>
          <Text style={styles.postTitle}>{post?.title || 'Phòng trọ'}</Text>
          <Text style={styles.postAddress}>{post?.address || 'Địa chỉ không xác định'}</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          {/* Check-in Date */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Ngày nhận phòng <Text style={styles.required}>*</Text>
            </Text>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setShowCheckinPicker(true)}
            >
              <Ionicons name="calendar" size={20} color="#007AFF" />
              <Text style={styles.dateText}>{formatDate(formData.checkinDate)}</Text>
            </TouchableOpacity>
            {showCheckinPicker && (
              <DateTimePicker
                value={formData.checkinDate}
                mode="date"
                display="default"
                onChange={handleCheckinChange}
                minimumDate={new Date()}
              />
            )}
          </View>

          {/* Check-out Date */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Ngày trả phòng <Text style={styles.required}>*</Text>
            </Text>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setShowCheckoutPicker(true)}
            >
              <Ionicons name="calendar" size={20} color="#007AFF" />
              <Text style={styles.dateText}>{formatDate(formData.checkoutDate)}</Text>
            </TouchableOpacity>
            {showCheckoutPicker && (
              <DateTimePicker
                value={formData.checkoutDate}
                mode="date"
                display="default"
                onChange={handleCheckoutChange}
                minimumDate={formData.checkinDate}
              />
            )}
          </View>

          {/* Citizen ID Numbers (CCCD) */}
          <View style={styles.formGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>
                Số CCCD/CMND <Text style={styles.required}>*</Text>
              </Text>
              <Text style={styles.helperText}>
                (Số người ở: {formData.citizenIdNumbers.filter(c => c.trim()).length})
              </Text>
            </View>
            
            {formData.citizenIdNumbers.map((cccd, index) => (
              <View key={index} style={styles.cccdRow}>
                <TextInput
                  style={[styles.input, styles.cccdInput]}
                  value={cccd}
                  onChangeText={(text) => handleChangeCCCD(index, text)}
                  placeholder={`CCCD người thứ ${index + 1}`}
                  keyboardType="numeric"
                  maxLength={12}
                />
                {formData.citizenIdNumbers.length > 1 && (
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => handleRemoveCCCD(index)}
                  >
                    <Ionicons name="close-circle" size={24} color="#FF3B30" />
                  </TouchableOpacity>
                )}
              </View>
            ))}
            
            <TouchableOpacity
              style={styles.addButton}
              onPress={handleAddCCCD}
            >
              <Ionicons name="add-circle" size={20} color="#007AFF" />
              <Text style={styles.addButtonText}>Thêm người ở</Text>
            </TouchableOpacity>
          </View>

          {/* Info Box */}
          <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={20} color="#007AFF" />
            <Text style={styles.infoText}>
              Yêu cầu của bạn sẽ được gửi đến chủ nhà. Họ sẽ xem xét và liên hệ với bạn qua email hoặc số điện thoại đã đăng ký. Số người ở được tính tự động theo số lượng CCCD.
            </Text>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <>
                <Ionicons name="paper-plane" size={20} color="#FFF" />
                <Text style={styles.submitButtonText}>Gửi yêu cầu</Text>
              </>
            )}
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
  content: {
    padding: 20,
  },
  postInfo: {
    backgroundColor: '#FFF',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  postTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  postAddress: {
    fontSize: 14,
    color: '#666',
  },
  form: {
    backgroundColor: '#FFF',
    padding: 20,
    borderRadius: 10,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  helperText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  required: {
    color: '#FF3B30',
  },
  cccdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  cccdInput: {
    flex: 1,
    marginBottom: 0,
  },
  removeButton: {
    marginLeft: 10,
    padding: 5,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: '#EBF5FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#007AFF',
    borderStyle: 'dashed',
    marginTop: 5,
  },
  addButtonText: {
    marginLeft: 8,
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '600',
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  dateText: {
    marginLeft: 10,
    fontSize: 16,
    color: '#333',
  },
  input: {
    padding: 15,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    fontSize: 16,
    color: '#333',
  },
  textArea: {
    height: 100,
    paddingTop: 15,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#EBF5FF',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  infoText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: '#007AFF',
    lineHeight: 20,
  },
  submitButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 10,
    gap: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
