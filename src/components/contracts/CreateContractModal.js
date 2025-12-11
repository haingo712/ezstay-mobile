import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import Toast from '../Toast';

/**
 * CreateContractModal - 3-step wizard to create new contract
 * Step 1: Contract Information (room, dates, deposit, occupants)
 * Step 2: Identity Profiles (signer + other tenants)
 * Step 3: Utility Readings (electricity, water)
 */
export default function CreateContractModal({
  visible,
  onClose,
  rooms = [],
  onSubmit,
}) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Toast state
  const [toast, setToast] = useState({ visible: false, message: '', type: 'info' });

  const showToast = (message, type = 'error') => {
    setToast({ visible: true, message, type });
  };

  const hideToast = () => {
    setToast({ visible: false, message: '', type: 'info' });
  };

  // Step 1: Contract Info
  const [selectedRoom, setSelectedRoom] = useState('');
  const [checkinDate, setCheckinDate] = useState(new Date());
  const [checkoutDate, setCheckoutDate] = useState(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)); // 1 year later
  const [depositAmount, setDepositAmount] = useState('');
  const [numberOfOccupants, setNumberOfOccupants] = useState('1');
  const [notes, setNotes] = useState('');
  const [showCheckinPicker, setShowCheckinPicker] = useState(false);
  const [showCheckoutPicker, setShowCheckoutPicker] = useState(false);

  // Step 2: Identity Profiles (Full profile like website)
  const [signerFullName, setSignerFullName] = useState('');
  const [signerIdNumber, setSignerIdNumber] = useState('');
  const [signerIdIssuedDate, setSignerIdIssuedDate] = useState(new Date());
  const [signerIdIssuedPlace, setSignerIdIssuedPlace] = useState('');
  const [signerDateOfBirth, setSignerDateOfBirth] = useState(new Date(2000, 0, 1));
  const [signerPhone, setSignerPhone] = useState('');
  const [signerEmail, setSignerEmail] = useState('');
  const [signerAddress, setSignerAddress] = useState('');
  const [signerTemporaryResidence, setSignerTemporaryResidence] = useState('');
  const [signerProvinceId, setSignerProvinceId] = useState('');
  const [signerWardId, setSignerWardId] = useState('');
  const [signerFrontImageUrl, setSignerFrontImageUrl] = useState('');
  const [signerBackImageUrl, setSignerBackImageUrl] = useState('');
  const [showSignerDobPicker, setShowSignerDobPicker] = useState(false);
  const [showSignerIdDatePicker, setShowSignerIdDatePicker] = useState(false);
  const [searchingCccd, setSearchingCccd] = useState(false);
  const [otherTenants, setOtherTenants] = useState([]);

  // Step 3: Utility Readings
  const [electricityReading, setElectricityReading] = useState('');
  const [waterReading, setWaterReading] = useState('');
  const [readingDate, setReadingDate] = useState(new Date());
  const [showReadingDatePicker, setShowReadingDatePicker] = useState(false);

  const resetForm = () => {
    setStep(1);
    setSelectedRoom('');
    setCheckinDate(new Date());
    setCheckoutDate(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000));
    setDepositAmount('');
    setNumberOfOccupants('1');
    setNotes('');
    // Reset full profile fields
    setSignerFullName('');
    setSignerIdNumber('');
    setSignerIdIssuedDate(new Date());
    setSignerIdIssuedPlace('');
    setSignerDateOfBirth(new Date(2000, 0, 1));
    setSignerPhone('');
    setSignerEmail('');
    setSignerAddress('');
    setSignerTemporaryResidence('');
    setSignerProvinceId('');
    setSignerWardId('');
    setSignerFrontImageUrl('');
    setSignerBackImageUrl('');
    setOtherTenants([]);
    setElectricityReading('');
    setWaterReading('');
    setReadingDate(new Date());
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleNext = () => {
    // Validate current step
    if (step === 1) {
      if (!selectedRoom) {
        showToast('Vui lòng chọn phòng', 'warning');
        return;
      }
      if (depositAmount === '' || depositAmount === null || depositAmount === undefined) {
        showToast('Vui lòng nhập tiền đặt cọc', 'warning');
        return;
      }
      const depositValue = parseFloat(depositAmount);
      if (isNaN(depositValue) || depositValue < 0) {
        showToast('Tiền đặt cọc phải từ 0 trở lên', 'warning');
        return;
      }
      if (checkoutDate <= checkinDate) {
        showToast('Ngày trả phòng phải sau ngày nhận phòng', 'warning');
        return;
      }
    } else if (step === 2) {
      if (!signerFullName.trim()) {
        showToast('Vui lòng nhập họ tên người ký', 'warning');
        return;
      }
      if (!signerIdNumber.trim()) {
        showToast('Vui lòng nhập số CCCD/CMND', 'warning');
        return;
      }
      if (!signerIdIssuedPlace.trim()) {
        showToast('Vui lòng nhập nơi cấp CCCD', 'warning');
        return;
      }
      if (!signerPhone.trim()) {
        showToast('Vui lòng nhập số điện thoại', 'warning');
        return;
      }
      if (!signerAddress.trim()) {
        showToast('Vui lòng nhập địa chỉ', 'warning');
        return;
      }
      if (!signerTemporaryResidence.trim()) {
        showToast('Vui lòng nhập địa chỉ tạm trú', 'warning');
        return;
      }
      if (!signerFrontImageUrl.trim()) {
        showToast('Vui lòng nhập URL ảnh mặt trước CCCD', 'warning');
        return;
      }
      if (!signerBackImageUrl.trim()) {
        showToast('Vui lòng nhập URL ảnh mặt sau CCCD', 'warning');
        return;
      }
    }

    setStep(step + 1);
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);

      // Build contract data with full profile (matching website format)
      const contractData = {
        roomId: selectedRoom,
        checkinDate: checkinDate.toISOString(),
        checkoutDate: checkoutDate.toISOString(),
        depositAmount: parseFloat(depositAmount),
        numberOfOccupants: parseInt(numberOfOccupants),
        notes: notes.trim() || null,
        
        // Full profiles array (first one is signer/representative)
        profilesInContract: [
          {
            userId: null, // Will be set by backend if found
            fullName: signerFullName.trim(),
            dateOfBirth: signerDateOfBirth.toISOString(),
            phoneNumber: signerPhone.trim(),
            email: signerEmail.trim() || null,
            provinceId: signerProvinceId || '01', // Default if not selected
            wardId: signerWardId || '00001', // Default if not selected
            address: signerAddress.trim(),
            temporaryResidence: signerTemporaryResidence.trim(),
            citizenIdNumber: signerIdNumber.trim(),
            citizenIdIssuedDate: signerIdIssuedDate.toISOString(),
            citizenIdIssuedPlace: signerIdIssuedPlace.trim(),
            notes: null,
            avatarUrl: null,
            frontImageUrl: signerFrontImageUrl.trim(),
            backImageUrl: signerBackImageUrl.trim(),
          },
          // Add other tenants with full profile data
          ...otherTenants.map(tenant => ({
            userId: null,
            fullName: tenant.fullName || '',
            dateOfBirth: tenant.dateOfBirth ? new Date(tenant.dateOfBirth).toISOString() : new Date(2000, 0, 1).toISOString(),
            phoneNumber: tenant.phoneNumber || '',
            email: tenant.email || null,
            provinceId: tenant.provinceId || '01',
            wardId: tenant.wardId || '00001',
            address: tenant.address || '',
            temporaryResidence: tenant.temporaryResidence || tenant.address || '',
            citizenIdNumber: tenant.identificationNumber || '',
            citizenIdIssuedDate: tenant.citizenIdIssuedDate ? new Date(tenant.citizenIdIssuedDate).toISOString() : new Date().toISOString(),
            citizenIdIssuedPlace: tenant.citizenIdIssuedPlace || '',
            notes: null,
            avatarUrl: null,
            frontImageUrl: tenant.frontImageUrl || '',
            backImageUrl: tenant.backImageUrl || '',
          }))
        ],
        
        // Utility readings
        electricityReading: {
          price: null,
          note: null,
          currentIndex: electricityReading ? parseFloat(electricityReading) : 0,
        },
        waterReading: {
          price: null,
          note: null,
          currentIndex: waterReading ? parseFloat(waterReading) : 0,
        },
      };

      await onSubmit(contractData);
      showToast('Tạo hợp đồng thành công!', 'success');
      // Delay close to show success toast
      setTimeout(() => {
        handleClose();
      }, 1500);
    } catch (error) {
      console.error('Error creating contract:', error);
      showToast(error.message || 'Không thể tạo hợp đồng. Vui lòng thử lại!', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Search CCCD to auto-fill profile data
  const handleSearchCccd = async () => {
    if (!signerIdNumber.trim()) {
      showToast('Vui lòng nhập số CCCD để tìm kiếm', 'warning');
      return;
    }

    try {
      setSearchingCccd(true);
      // TODO: Implement API call to search profile by CCCD
      // For now, show message that feature is coming
      // const API_BASE_URL = 'your-api-url';
      // const response = await fetch(`${API_BASE_URL}/api/IdentityProfile/search?citizenId=${signerIdNumber.trim()}`);
      // if (response.ok) {
      //   const profile = await response.json();
      //   setSignerFullName(profile.fullName || '');
      //   setSignerDateOfBirth(profile.dateOfBirth ? new Date(profile.dateOfBirth) : new Date(2000, 0, 1));
      //   setSignerPhone(profile.phoneNumber || '');
      //   setSignerEmail(profile.email || '');
      //   setSignerIdIssuedDate(profile.citizenIdIssuedDate ? new Date(profile.citizenIdIssuedDate) : new Date());
      //   setSignerIdIssuedPlace(profile.citizenIdIssuedPlace || '');
      //   setSignerAddress(profile.address || '');
      //   setSignerTemporaryResidence(profile.temporaryResidence || '');
      //   setSignerFrontImageUrl(profile.frontImageUrl || '');
      //   setSignerBackImageUrl(profile.backImageUrl || '');
      //   showToast('Đã tìm thấy thông tin!', 'success');
      // } else {
      //   showToast('Không tìm thấy thông tin với số CCCD này', 'info');
      // }
      
      // Simulate search delay
      await new Promise(resolve => setTimeout(resolve, 500));
      showToast('Tính năng tìm kiếm CCCD đang được phát triển', 'info');
    } catch (error) {
      console.error('Error searching CCCD:', error);
      showToast('Lỗi khi tìm kiếm, vui lòng thử lại', 'error');
    } finally {
      setSearchingCccd(false);
    }
  };

  const addTenant = () => {
    setOtherTenants([
      ...otherTenants,
      { 
        fullName: '', 
        identificationNumber: '', 
        citizenIdIssuedDate: null,
        citizenIdIssuedPlace: '',
        dateOfBirth: null,
        phoneNumber: '', 
        email: '',
        address: '',
        temporaryResidence: '',
        provinceId: '',
        wardId: '',
        frontImageUrl: '',
        backImageUrl: '',
      },
    ]);
  };

  const removeTenant = (index) => {
    setOtherTenants(otherTenants.filter((_, i) => i !== index));
  };

  const updateTenant = (index, field, value) => {
    const updated = [...otherTenants];
    updated[index][field] = value;
    setOtherTenants(updated);
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('vi-VN');
  };

  const selectedRoomData = rooms.find(r => (r.id || r.Id) === selectedRoom);
  const roomPrice = selectedRoomData?.price || selectedRoomData?.Price || 0;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        {/* Toast notification */}
        <Toast
          visible={toast.visible}
          message={toast.message}
          type={toast.type}
          onHide={hideToast}
          duration={3000}
        />

        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Tạo hợp đồng - Bước {step}/3</Text>
            <TouchableOpacity onPress={handleClose}>
              <Ionicons name="close" size={28} color="#333" />
            </TouchableOpacity>
          </View>

          {/* Progress */}
          <View style={styles.progressContainer}>
            <View style={[styles.progressStep, step >= 1 && styles.progressStepActive]}>
              <Text style={[styles.progressText, step >= 1 && styles.progressTextActive]}>1</Text>
            </View>
            <View style={[styles.progressLine, step >= 2 && styles.progressLineActive]} />
            <View style={[styles.progressStep, step >= 2 && styles.progressStepActive]}>
              <Text style={[styles.progressText, step >= 2 && styles.progressTextActive]}>2</Text>
            </View>
            <View style={[styles.progressLine, step >= 3 && styles.progressLineActive]} />
            <View style={[styles.progressStep, step >= 3 && styles.progressStepActive]}>
              <Text style={[styles.progressText, step >= 3 && styles.progressTextActive]}>3</Text>
            </View>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Step 1: Contract Information */}
            {step === 1 && (
              <View>
                <Text style={styles.stepTitle}>Thông tin hợp đồng</Text>

                {/* Room Selection */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Phòng <Text style={styles.required}>*</Text></Text>
                  <View style={styles.pickerContainer}>
                    <Picker
                      selectedValue={selectedRoom}
                      onValueChange={setSelectedRoom}
                      style={styles.picker}
                    >
                      <Picker.Item label="Chọn phòng" value="" />
                      {rooms
                        .filter(room => room.isAvailable) // Only show available rooms
                        .map((room) => (
                          <Picker.Item
                            key={room.id || room.Id}
                            label={`${room.roomName || room.RoomName || room.name || room.Name || 'Phòng'} - ${new Intl.NumberFormat('vi-VN').format(room.price || room.Price || 0)} VNĐ`}
                            value={room.id || room.Id}
                          />
                        ))}
                    </Picker>
                  </View>
                </View>

                {/* Checkin Date */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Ngày nhận phòng <Text style={styles.required}>*</Text></Text>
                  <TouchableOpacity
                    style={styles.dateButton}
                    onPress={() => setShowCheckinPicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={20} color="#666" />
                    <Text style={styles.dateText}>{formatDate(checkinDate)}</Text>
                  </TouchableOpacity>
                  {showCheckinPicker && (
                    <DateTimePicker
                      value={checkinDate}
                      mode="date"
                      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                      onChange={(event, date) => {
                        setShowCheckinPicker(Platform.OS === 'ios');
                        if (date) setCheckinDate(date);
                      }}
                    />
                  )}
                </View>

                {/* Checkout Date */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Ngày trả phòng <Text style={styles.required}>*</Text></Text>
                  <TouchableOpacity
                    style={styles.dateButton}
                    onPress={() => setShowCheckoutPicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={20} color="#666" />
                    <Text style={styles.dateText}>{formatDate(checkoutDate)}</Text>
                  </TouchableOpacity>
                  {showCheckoutPicker && (
                    <DateTimePicker
                      value={checkoutDate}
                      mode="date"
                      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                      onChange={(event, date) => {
                        setShowCheckoutPicker(Platform.OS === 'ios');
                        if (date) setCheckoutDate(date);
                      }}
                    />
                  )}
                </View>

                {/* Room Price (Display only) */}
                {selectedRoom && (
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Tiền thuê hàng tháng:</Text>
                    <Text style={styles.priceDisplay}>
                      {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(roomPrice)}
                    </Text>
                  </View>
                )}

                {/* Deposit Amount */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Tiền đặt cọc <Text style={styles.required}>*</Text></Text>
                  <TextInput
                    style={styles.input}
                    value={depositAmount}
                    onChangeText={setDepositAmount}
                    placeholder="Nhập số tiền đặt cọc (có thể là 0)"
                    keyboardType="numeric"
                  />
                  <Text style={styles.helperText}>💡 Nhập 0 nếu không yêu cầu đặt cọc</Text>
                </View>

                {/* Number of Occupants */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Số người ở <Text style={styles.required}>*</Text></Text>
                  <TextInput
                    style={styles.input}
                    value={numberOfOccupants}
                    onChangeText={setNumberOfOccupants}
                    placeholder="Nhập số người ở"
                    keyboardType="numeric"
                  />
                </View>

                {/* Notes */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Ghi chú (Tùy chọn)</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="Nhập ghi chú thêm"
                    multiline
                    numberOfLines={4}
                  />
                </View>
              </View>
            )}

            {/* Step 2: Identity Profiles - Full fields like website */}
            {step === 2 && (
              <View>
                <Text style={styles.stepTitle}>Thông tin người thuê</Text>

                <Text style={styles.subsectionTitle}>Người ký hợp đồng (Đại diện)</Text>

                {/* Search by CCCD */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Số CCCD/CMND <Text style={styles.required}>*</Text></Text>
                  <View style={styles.searchRow}>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      value={signerIdNumber}
                      onChangeText={setSignerIdNumber}
                      placeholder="Nhập số CCCD/CMND"
                      keyboardType="number-pad"
                    />
                    <TouchableOpacity 
                      style={styles.searchButton}
                      onPress={handleSearchCccd}
                      disabled={searchingCccd}
                    >
                      {searchingCccd ? (
                        <ActivityIndicator size="small" color="#FFF" />
                      ) : (
                        <Ionicons name="search" size={20} color="#FFF" />
                      )}
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.helperText}>💡 Nhấn tìm kiếm để tự động điền thông tin (nếu đã có trong hệ thống)</Text>
                </View>

                {/* Full Name */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Họ và tên <Text style={styles.required}>*</Text></Text>
                  <TextInput
                    style={styles.input}
                    value={signerFullName}
                    onChangeText={setSignerFullName}
                    placeholder="Nhập họ và tên"
                  />
                </View>

                {/* Date of Birth */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Ngày sinh <Text style={styles.required}>*</Text></Text>
                  <TouchableOpacity
                    style={styles.dateButton}
                    onPress={() => setShowSignerDobPicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={20} color="#666" />
                    <Text style={styles.dateText}>{formatDate(signerDateOfBirth)}</Text>
                  </TouchableOpacity>
                  {showSignerDobPicker && (
                    <DateTimePicker
                      value={signerDateOfBirth}
                      mode="date"
                      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                      maximumDate={new Date()}
                      onChange={(event, date) => {
                        setShowSignerDobPicker(Platform.OS === 'ios');
                        if (date) setSignerDateOfBirth(date);
                      }}
                    />
                  )}
                </View>

                {/* Phone */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Số điện thoại <Text style={styles.required}>*</Text></Text>
                  <TextInput
                    style={styles.input}
                    value={signerPhone}
                    onChangeText={setSignerPhone}
                    placeholder="Nhập số điện thoại"
                    keyboardType="phone-pad"
                  />
                </View>

                {/* Email */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Email</Text>
                  <TextInput
                    style={styles.input}
                    value={signerEmail}
                    onChangeText={setSignerEmail}
                    placeholder="Nhập email (tùy chọn)"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                {/* ID Issued Date */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Ngày cấp CCCD <Text style={styles.required}>*</Text></Text>
                  <TouchableOpacity
                    style={styles.dateButton}
                    onPress={() => setShowSignerIdDatePicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={20} color="#666" />
                    <Text style={styles.dateText}>{formatDate(signerIdIssuedDate)}</Text>
                  </TouchableOpacity>
                  {showSignerIdDatePicker && (
                    <DateTimePicker
                      value={signerIdIssuedDate}
                      mode="date"
                      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                      maximumDate={new Date()}
                      onChange={(event, date) => {
                        setShowSignerIdDatePicker(Platform.OS === 'ios');
                        if (date) setSignerIdIssuedDate(date);
                      }}
                    />
                  )}
                </View>

                {/* ID Issued Place */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Nơi cấp CCCD <Text style={styles.required}>*</Text></Text>
                  <TextInput
                    style={styles.input}
                    value={signerIdIssuedPlace}
                    onChangeText={setSignerIdIssuedPlace}
                    placeholder="VD: Cục Cảnh sát QLHC về TTXH"
                  />
                </View>

                {/* Address */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Địa chỉ thường trú <Text style={styles.required}>*</Text></Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={signerAddress}
                    onChangeText={setSignerAddress}
                    placeholder="Nhập địa chỉ thường trú"
                    multiline
                    numberOfLines={2}
                  />
                </View>

                {/* Temporary Residence */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Địa chỉ tạm trú <Text style={styles.required}>*</Text></Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={signerTemporaryResidence}
                    onChangeText={setSignerTemporaryResidence}
                    placeholder="Nhập địa chỉ tạm trú (nơi ở hiện tại)"
                    multiline
                    numberOfLines={2}
                  />
                </View>

                {/* Front Image URL */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>URL ảnh mặt trước CCCD <Text style={styles.required}>*</Text></Text>
                  <TextInput
                    style={styles.input}
                    value={signerFrontImageUrl}
                    onChangeText={setSignerFrontImageUrl}
                    placeholder="https://..."
                    autoCapitalize="none"
                  />
                </View>

                {/* Back Image URL */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>URL ảnh mặt sau CCCD <Text style={styles.required}>*</Text></Text>
                  <TextInput
                    style={styles.input}
                    value={signerBackImageUrl}
                    onChangeText={setSignerBackImageUrl}
                    placeholder="https://..."
                    autoCapitalize="none"
                  />
                </View>

                {/* Other Tenants */}
                <Text style={styles.subsectionTitle}>Người ở cùng (Tùy chọn)</Text>

                {otherTenants.map((tenant, index) => (
                  <View key={index} style={styles.tenantCard}>
                    <View style={styles.tenantHeader}>
                      <Text style={styles.tenantTitle}>Người thuê {index + 2}</Text>
                      <TouchableOpacity onPress={() => removeTenant(index)}>
                        <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                      </TouchableOpacity>
                    </View>

                    <TextInput
                      style={styles.input}
                      value={tenant.fullName}
                      onChangeText={(value) => updateTenant(index, 'fullName', value)}
                      placeholder="Họ và tên"
                    />

                    <TextInput
                      style={[styles.input, styles.inputSpacing]}
                      value={tenant.identificationNumber}
                      onChangeText={(value) => updateTenant(index, 'identificationNumber', value)}
                      placeholder="Số CCCD/CMND"
                    />

                    <TextInput
                      style={[styles.input, styles.inputSpacing]}
                      value={tenant.phoneNumber}
                      onChangeText={(value) => updateTenant(index, 'phoneNumber', value)}
                      placeholder="Số điện thoại"
                      keyboardType="phone-pad"
                    />

                    <TextInput
                      style={[styles.input, styles.inputSpacing]}
                      value={tenant.address}
                      onChangeText={(value) => updateTenant(index, 'address', value)}
                      placeholder="Địa chỉ"
                    />
                  </View>
                ))}

                <TouchableOpacity style={styles.addButton} onPress={addTenant}>
                  <Ionicons name="add-circle-outline" size={20} color="#007AFF" />
                  <Text style={styles.addButtonText}>Thêm người thuê</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Step 3: Utility Readings */}
            {step === 3 && (
              <View>
                <Text style={styles.stepTitle}>Chỉ số điện nước ban đầu</Text>

                {/* Reading Date */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Ngày ghi nhận</Text>
                  <TouchableOpacity
                    style={styles.dateButton}
                    onPress={() => setShowReadingDatePicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={20} color="#666" />
                    <Text style={styles.dateText}>{formatDate(readingDate)}</Text>
                  </TouchableOpacity>
                  {showReadingDatePicker && (
                    <DateTimePicker
                      value={readingDate}
                      mode="date"
                      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                      onChange={(event, date) => {
                        setShowReadingDatePicker(Platform.OS === 'ios');
                        if (date) setReadingDate(date);
                      }}
                    />
                  )}
                </View>

                {/* Electricity Reading */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Chỉ số điện (kWh)</Text>
                  <View style={styles.utilityInput}>
                    <Ionicons name="flash" size={24} color="#FFB800" />
                    <TextInput
                      style={styles.input}
                      value={electricityReading}
                      onChangeText={setElectricityReading}
                      placeholder="Nhập chỉ số điện ban đầu"
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                {/* Water Reading */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Chỉ số nước (m³)</Text>
                  <View style={styles.utilityInput}>
                    <Ionicons name="water" size={24} color="#007AFF" />
                    <TextInput
                      style={styles.input}
                      value={waterReading}
                      onChangeText={setWaterReading}
                      placeholder="Nhập chỉ số nước ban đầu"
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <Text style={styles.note}>
                  💡 Chỉ số điện nước là tùy chọn nhưng nên nhập để tính tiền chính xác.
                </Text>
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            {step > 1 && (
              <TouchableOpacity style={styles.backButton} onPress={handleBack}>
                <Ionicons name="arrow-back" size={20} color="#666" />
                <Text style={styles.backButtonText}>Quay lại</Text>
              </TouchableOpacity>
            )}

            {step < 3 ? (
              <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
                <Text style={styles.nextButtonText}>Tiếp theo</Text>
                <Ionicons name="arrow-forward" size={20} color="#FFF" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.submitButton, loading && styles.disabledButton]}
                onPress={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={20} color="#FFF" />
                    <Text style={styles.submitButtonText}>Tạo hợp đồng</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFF',
    marginTop: 50,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 40,
  },
  progressStep: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E5E5E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressStepActive: {
    backgroundColor: '#007AFF',
  },
  progressText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#999',
  },
  progressTextActive: {
    color: '#FFF',
  },
  progressLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#E5E5E5',
    marginHorizontal: 10,
  },
  progressLineActive: {
    backgroundColor: '#007AFF',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
  },
  subsectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 20,
    marginBottom: 15,
  },
  inputGroup: {
    marginBottom: 20,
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
  input: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    color: '#333',
    backgroundColor: '#FFF',
  },
  inputSpacing: {
    marginTop: 10,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    backgroundColor: '#FFF',
  },
  picker: {
    height: 50,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#FFF',
  },
  dateText: {
    marginLeft: 10,
    fontSize: 15,
    color: '#333',
  },
  priceDisplay: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#34C759',
    marginTop: 5,
  },
  tenantCard: {
    backgroundColor: '#F9F9F9',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  tenantHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  tenantTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#007AFF',
    borderRadius: 8,
    borderStyle: 'dashed',
  },
  addButtonText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  utilityInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  note: {
    fontSize: 13,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 10,
    padding: 12,
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#EEE',
    gap: 10,
  },
  backButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderRadius: 10,
    backgroundColor: '#F5F5F5',
    gap: 8,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  nextButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderRadius: 10,
    backgroundColor: '#007AFF',
    gap: 8,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  submitButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderRadius: 10,
    backgroundColor: '#34C759',
    gap: 8,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  disabledButton: {
    opacity: 0.6,
  },
  helperText: {
    fontSize: 12,
    color: '#999',
    marginTop: 5,
    fontStyle: 'italic',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchButton: {
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 48,
  },
});
