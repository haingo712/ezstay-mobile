import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Image,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import authService from '../services/authService';
import profileService from '../services/profileService';
import ProvinceWardPicker from '../components/ProvinceWardPicker';

export default function ProfileScreen({ navigation }) {
  const { user, updateUser } = useAuth();
  const { t } = useLanguage();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(null); // 'dateOfBirth' or 'citizenIdIssuedDate'
  const [formData, setFormData] = useState({
    fullName: '',
    dateOfBirth: '',
    phoneNumber: '',
    email: '',
    gender: '', // 1=Male, 2=Female, 3=Other
    bio: '',
    provinceId: '',
    provinceName: '',
    wardId: '',
    wardName: '',
    address: '',
    temporaryResidence: '',
    citizenIdNumber: '',
    citizenIdIssuedDate: '',
    citizenIdIssuedPlace: '',
    notes: '',
    avatarUrl: '',
    frontImageUrl: '',
    backImageUrl: '',
  });

  console.log('ProfileScreen render - isEditing:', isEditing);

  // Fetch profile data on mount
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        console.log('🔄 Fetching profile data...');
        setLoading(true);
        
        // First, fetch account info to get email, phone, fullName, gender (SAME AS WEBSITE)
        let accountInfo = null;
        const userId = user?.userId || user?.id || user?.sub;
        
        if (userId) {
          console.log('👤 Fetching account info for userId:', userId);
          const accountResponse = await authService.getAccountInfo(userId);
          console.log('📥 Account response:', accountResponse);
          
          if (accountResponse.success) {
            accountInfo = accountResponse.data;
            console.log('✅ Account info loaded:', {
              fullName: accountInfo.FullName || accountInfo.fullName,
              email: accountInfo.Email || accountInfo.email,
              phone: accountInfo.Phone || accountInfo.phone,
              gender: accountInfo.Gender || accountInfo.gender,
            });
          } else {
            console.error('❌ Failed to load account info:', accountResponse.message);
          }
        } else {
          console.warn('⚠️ No userId found in user object:', user);
        }
        
        // Then try to load profile
        const profileData = await profileService.getProfile();
        
        if (profileData) {
          console.log('✅ Profile loaded from backend');
          
          // Merge: Account info (from API) + Profile data + User context
          const mergedData = {
            // Priority: Profile data > Account info > User context
            fullName: profileData.fullName || accountInfo?.FullName || accountInfo?.fullName || user?.fullName || '',
            phoneNumber: profileData.phone || accountInfo?.Phone || accountInfo?.phone || user?.phone || user?.phoneNumber || '',
            email: profileData.email || accountInfo?.Email || accountInfo?.email || user?.email || '',
            
            // From profile API or Account info - these are editable
            dateOfBirth: profileData.dateOfBirth || accountInfo?.DateOfBirth || accountInfo?.dateOfBirth || '',
            gender: profileData.gender !== undefined ? String(profileData.gender) : (accountInfo?.Gender || accountInfo?.gender || ''),
            bio: profileData.bio || '',
            provinceId: profileData.provinceId || '',
            provinceName: profileData.provinceName || '',
            wardId: profileData.wardId || '',
            wardName: profileData.wardName || '',
            address: profileData.address || '',
            temporaryResidence: profileData.temporaryResidence || '',
            citizenIdNumber: profileData.citizenIdNumber || '',
            citizenIdIssuedDate: profileData.citizenIdIssuedDate || '',
            citizenIdIssuedPlace: profileData.citizenIdIssuedPlace || '',
            notes: profileData.notes || '',
            avatarUrl: profileData.avatarUrl || profileData.avatar || '',
            frontImageUrl: profileData.frontImageUrl || '',
            backImageUrl: profileData.backImageUrl || '',
          };
          
          setFormData(mergedData);
          
          // Update context with merged data
          await updateUser({ ...user, ...profileData });
        } else {
          console.log('⚠️ No profile found - showing account info from Account API');
          // Profile not found (404) - Show account info that we already fetched
          const initialData = {
            fullName: accountInfo?.FullName || accountInfo?.fullName || user?.fullName || '',
            phoneNumber: accountInfo?.Phone || accountInfo?.phone || user?.phone || user?.phoneNumber || '',
            email: accountInfo?.Email || accountInfo?.email || user?.email || '',
            gender: accountInfo?.Gender !== undefined ? String(accountInfo?.Gender) : (accountInfo?.gender !== undefined ? String(accountInfo?.gender) : ''),
            dateOfBirth: accountInfo?.DateOfBirth || accountInfo?.dateOfBirth || user?.dateOfBirth || '',
            bio: '',
            provinceId: '',
            provinceName: '',
            wardId: '',
            wardName: '',
            address: '',
            temporaryResidence: '',
            citizenIdNumber: '',
            citizenIdIssuedDate: '',
            citizenIdIssuedPlace: '',
            notes: '',
            avatarUrl: accountInfo?.Avatar || accountInfo?.avatar || user?.avatarUrl || '',
            frontImageUrl: '',
            backImageUrl: '',
          };
          
          console.log('📋 Initial profile data from Account API:', initialData);
          setFormData(initialData);
          
          // Update context with account info
          if (accountInfo) {
            await updateUser({ 
              ...user, 
              fullName: accountInfo.FullName || accountInfo.fullName,
              email: accountInfo.Email || accountInfo.email,
              phone: accountInfo.Phone || accountInfo.phone,
              gender: accountInfo.Gender || accountInfo.gender,
            });
          }
        }
      } catch (error) {
        console.error('❌ Error fetching profile:', error);
        
        // 404 is NOT an error - it means profile hasn't been created yet
        if (error.response?.status === 404 || !error.response) {
          console.log('📝 Profile not created yet (404), using account info from Account API');
          // Use account info that we already fetched above
          if (accountInfo) {
            const initialData = {
              fullName: accountInfo.FullName || accountInfo.fullName || user?.fullName || '',
              phoneNumber: accountInfo.Phone || accountInfo.phone || user?.phone || user?.phoneNumber || '',
              email: accountInfo.Email || accountInfo.email || user?.email || '',
              gender: accountInfo.Gender !== undefined ? String(accountInfo.Gender) : (accountInfo.gender !== undefined ? String(accountInfo.gender) : ''),
              dateOfBirth: accountInfo.DateOfBirth || accountInfo.dateOfBirth || user?.dateOfBirth || '',
              bio: '',
              provinceId: '',
              provinceName: '',
              wardId: '',
              wardName: '',
              address: '',
              temporaryResidence: '',
              citizenIdNumber: '',
              citizenIdIssuedDate: '',
              citizenIdIssuedPlace: '',
              notes: '',
              avatarUrl: accountInfo.Avatar || accountInfo.avatar || user?.avatarUrl || '',
              frontImageUrl: '',
              backImageUrl: '',
            };
            
            console.log('📋 Account info from Account API (404 handler):', initialData);
            setFormData(initialData);
            
            // Update context with account info
            await updateUser({ 
              ...user, 
              fullName: accountInfo.FullName || accountInfo.fullName,
              email: accountInfo.Email || accountInfo.email,
              phone: accountInfo.Phone || accountInfo.phone,
              gender: accountInfo.Gender || accountInfo.gender,
            });
          } else {
            // No account info available, use fallback
            console.warn('⚠️ No account info available, using user context');
            setFormData({
              fullName: user?.fullName || '',
              phoneNumber: user?.phone || user?.phoneNumber || '',
              email: user?.email || '',
              dateOfBirth: '',
              gender: '',
              bio: '',
              provinceId: '',
              provinceName: '',
              wardId: '',
              wardName: '',
              address: '',
              temporaryResidence: '',
              citizenIdNumber: '',
              citizenIdIssuedDate: '',
              citizenIdIssuedPlace: '',
              notes: '',
              avatarUrl: '',
              frontImageUrl: '',
              backImageUrl: '',
            });
          }
        } else {
          // Only show error for non-404 errors
          console.error('❌ Unexpected error (not 404):', error.response?.status, error.message);
          Alert.alert(t('common.error'), t('profile.loadError'));
        }
      } finally {
        setLoading(false);
      }
    };
    
    // Only fetch if user exists
    if (user) {
      fetchProfile();
    }
  }, []); // Only run once on mount

  // REMOVED: This useEffect was conflicting with fetchProfile above
  // The fetchProfile already sets formData correctly from Account API + Profile API
  // No need to reload from user context which may have stale data

  const pickImage = async (imageType) => {
    try {
      // Request permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('profile.permissionDenied'), t('profile.permissionMessage'));
        return;
      }

      // Pick image
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images', // Use string instead of enum
        allowsEditing: false, // Disable editing to avoid crop screen
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        console.log(`${imageType} selected:`, imageUri);
        
        // Update formData based on image type
        setFormData((prevData) => ({
          ...prevData,
          [`${imageType}Url`]: imageUri,
        }));

        // TODO: Upload image to server
        // const uploadedUrl = await uploadImage(imageUri);
        // setFormData((prevData) => ({ ...prevData, [`${imageType}Url`]: uploadedUrl }));
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert(t('common.error'), t('profile.imageFailed'));
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      
      // Validate required fields for profile creation
      if (!formData.provinceId || !formData.wardId) {
        Alert.alert(t('profile.requiredFields'), t('profile.selectProvinceWard'));
        setLoading(false);
        return;
      }
      
      console.log('Checking if profile exists...');
      let existingProfile;
      try {
        existingProfile = await profileService.getProfile();
      } catch (error) {
        // If 401, might be token expired - show message to re-login
        if (error.response?.status === 401) {
          Alert.alert(
            'Session Expired',
            'Your session has expired. Please log out and log in again.',
            [
              {
                text: 'Log Out',
                onPress: async () => {
                  await logout();
                  navigation.reset({
                    index: 0,
                    routes: [{ name: 'Login' }],
                  });
                },
              },
              { text: 'Cancel', style: 'cancel' },
            ]
          );
          setLoading(false);
          return;
        }
        throw error;
      }
      
      // Helper: Convert date to ISO format (yyyy-MM-dd) for backend
      const formatDateForBackend = (dateString) => {
        if (!dateString) return null;
        
        try {
          // If already in ISO format, return as is
          if (/^\d{4}-\d{2}-\d{2}/.test(dateString)) {
            return dateString.split('T')[0]; // Remove time part if exists
          }
          
          // Try to parse various formats
          const date = new Date(dateString);
          if (isNaN(date.getTime())) {
            console.warn('⚠️ Invalid date:', dateString);
            return null;
          }
          
          // Format to yyyy-MM-dd
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        } catch (error) {
          console.error('❌ Date format error:', error);
          return null;
        }
      };
      
      // Build profile data matching backend DTO
      const profileData = {
        fullName: formData.fullName, // UpdateUserDTO has FullName
        gender: formData.gender, // GenderEnum (optional)
        bio: formData.bio,
        dateOfBirth: formatDateForBackend(formData.dateOfBirth),
        detailAddress: formData.address, // Backend uses DetailAddress
        provinceId: formData.provinceId,
        wardId: formData.wardId,
        temporaryResidence: formData.temporaryResidence,
        citizenIdNumber: formData.citizenIdNumber,
        citizenIdIssuedDate: formatDateForBackend(formData.citizenIdIssuedDate),
        citizenIdIssuedPlace: formData.citizenIdIssuedPlace,
        // Image URIs - service will check if file:// and add to FormData
        avatarUri: formData.avatarUrl,
        frontImageUri: formData.frontImageUrl,
        backImageUri: formData.backImageUrl,
      };
      
      console.log('📤 Sending profile data:', profileData);
      console.log('📋 Non-empty fields:', Object.entries(profileData).filter(([k,v]) => v).map(([k]) => k));
      
      let result;
      
      if (!existingProfile) {
        // Create new profile
        console.log('Creating new profile...');
        result = await profileService.createProfile(profileData);
      } else {
        // Update existing profile
        console.log('Updating existing profile...');
        result = await profileService.updateProfile(profileData);
      }
      
      if (result.success) {
        // Fetch updated profile and update context
        const updatedProfile = await profileService.getProfile();
        if (updatedProfile) {
          await updateUser(updatedProfile);
        }
        
        Alert.alert(t('common.success'), existingProfile ? t('profile.updateSuccess') : t('profile.createSuccess'));
        setIsEditing(false);
      } else {
        Alert.alert(t('common.error'), result.message || t('profile.updateFailed'));
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert(t('common.error'), error.response?.data?.message || t('profile.updateFailed'));
    } finally {
      setLoading(false);
    }
  };

  const renderEditField = (icon, label, field, keyboardType = 'default', editable = true, multiline = false) => (
    <View style={styles.fieldContainer}>
      <View style={styles.fieldLabel}>
        <Ionicons name={icon} size={20} color="#6b7280" />
        <Text style={styles.labelText}>{label}</Text>
      </View>
      {isEditing && editable ? (
        <TextInput
          style={[styles.input, multiline && styles.multilineInput]}
          value={formData[field]}
          onChangeText={(value) => setFormData({ ...formData, [field]: value })}
          keyboardType={keyboardType}
          placeholder={`${t('profile.enterPlaceholder')} ${label.toLowerCase()}`}
          placeholderTextColor="#9ca3af"
          multiline={multiline}
          numberOfLines={multiline ? 3 : 1}
        />
      ) : (
        <Text style={styles.valueText}>{formData[field] || t('profile.notUpdated')}</Text>
      )}
    </View>
  );

  const renderDateField = (icon, label, field) => {
    const formatDisplayDate = (dateString) => {
      if (!dateString) return 'Not updated';
      try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return 'Not updated';
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      } catch {
        return 'Not updated';
      }
    };

    return (
      <View style={styles.fieldContainer}>
        <View style={styles.fieldLabel}>
          <Ionicons name={icon} size={20} color="#6b7280" />
          <Text style={styles.labelText}>{label}</Text>
        </View>
        {isEditing ? (
          <TouchableOpacity
            style={styles.datePickerButton}
            onPress={() => setShowDatePicker(field)}
          >
            <Text style={[styles.datePickerText, !formData[field] && styles.placeholderText]}>
              {formatDisplayDate(formData[field])}
            </Text>
            <Ionicons name="calendar-outline" size={20} color="#3b82f6" />
          </TouchableOpacity>
        ) : (
          <Text style={styles.valueText}>{formatDisplayDate(formData[field])}</Text>
        )}
        
        {showDatePicker === field && (
          <DateTimePicker
            value={formData[field] ? new Date(formData[field]) : new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(event, selectedDate) => {
              setShowDatePicker(null);
              if (selectedDate) {
                // Format to ISO string (yyyy-MM-dd)
                const year = selectedDate.getFullYear();
                const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
                const day = String(selectedDate.getDate()).padStart(2, '0');
                const isoDate = `${year}-${month}-${day}`;
                setFormData({ ...formData, [field]: isoDate });
              }
            }}
            maximumDate={new Date()} // Can't select future dates
          />
        )}
      </View>
    );
  };

  return (
    <ScrollView style={styles.container}>
      {/* Profile Header */}
      <View style={styles.header}>
        <View style={styles.avatarSection}>
          <TouchableOpacity 
            style={styles.avatar}
            onPress={() => isEditing && pickImage('avatar')}
            disabled={!isEditing}
          >
            {formData.avatarUrl ? (
              <Image source={{ uri: formData.avatarUrl }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>
                {user?.fullName?.charAt(0).toUpperCase() || 'U'}
              </Text>
            )}
            {isEditing && (
              <View style={styles.cameraIconOverlay}>
                <Ionicons name="camera" size={20} color="#fff" />
              </View>
            )}
          </TouchableOpacity>
          {isEditing && (
            <TouchableOpacity 
              style={styles.changePhotoButton}
              onPress={() => pickImage('avatar')}
            >
              <Ionicons name="camera" size={20} color="#3b82f6" />
              <Text style={styles.changePhotoText}>{t('profile.changePhoto')}</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.userName}>{user?.fullName || t('profile.user')}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>
            {user?.role === 'Owner' ? '👑 Owner' : '👤 Tenant'}
          </Text>
        </View>
      </View>

      {/* Basic Info */}
      <View style={styles.infoSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t('profile.basicInfo')}</Text>
          {!isEditing && (
            <TouchableOpacity 
              style={styles.editButton}
              onPress={() => setIsEditing(true)}
            >
              <Ionicons name="create-outline" size={20} color="#3b82f6" />
              <Text style={styles.editButtonText}>{t('profile.edit')}</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.fieldsContainer}>
          {renderEditField('person-outline', t('profile.fullName'), 'fullName', 'default', false)}
          {renderDateField('calendar-outline', t('profile.dateOfBirth'), 'dateOfBirth')}
          {renderEditField('call-outline', t('profile.phone'), 'phoneNumber', 'phone-pad', false)}
          {renderEditField('mail-outline', t('profile.email'), 'email', 'email-address', false)}
          
          {/* Gender Picker */}
          <View style={styles.fieldContainer}>
            <View style={styles.fieldLabel}>
              <Ionicons name="male-female-outline" size={20} color="#6b7280" />
              <Text style={styles.labelText}>{t('profile.gender')}</Text>
            </View>
            {isEditing ? (
              <View style={styles.genderPickerContainer}>
                <TouchableOpacity
                  style={[styles.genderButton, formData.gender === '1' && styles.genderButtonSelected]}
                  onPress={() => setFormData({ ...formData, gender: '1' })}
                >
                  <Ionicons name="male" size={20} color={formData.gender === '1' ? '#3b82f6' : '#9ca3af'} />
                  <Text style={[styles.genderButtonText, formData.gender === '1' && styles.genderButtonTextSelected]}>{t('profile.male')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.genderButton, formData.gender === '2' && styles.genderButtonSelected]}
                  onPress={() => setFormData({ ...formData, gender: '2' })}
                >
                  <Ionicons name="female" size={20} color={formData.gender === '2' ? '#3b82f6' : '#9ca3af'} />
                  <Text style={[styles.genderButtonText, formData.gender === '2' && styles.genderButtonTextSelected]}>{t('profile.female')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.genderButton, formData.gender === '3' && styles.genderButtonSelected]}
                  onPress={() => setFormData({ ...formData, gender: '3' })}
                >
                  <Ionicons name="male-female" size={20} color={formData.gender === '3' ? '#3b82f6' : '#9ca3af'} />
                  <Text style={[styles.genderButtonText, formData.gender === '3' && styles.genderButtonTextSelected]}>{t('profile.other')}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={styles.valueText}>
                {formData.gender === '1' ? t('profile.male') : formData.gender === '2' ? t('profile.female') : formData.gender === '3' ? t('profile.other') : t('profile.notUpdated')}
              </Text>
            )}
          </View>
          
          {renderEditField('document-text-outline', t('profile.bio'), 'bio', 'default', true, true)}
        </View>
      </View>

      {/* Address Info */}
      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>{t('profile.addressInfo')}</Text>
        <View style={styles.fieldsContainer}>
          <ProvinceWardPicker
            selectedProvinceId={formData.provinceId}
            selectedProvinceName={formData.provinceName}
            selectedWardId={formData.wardId}
            selectedWardName={formData.wardName}
            onProvinceSelect={(id, name) => {
              console.log('ProfileScreen - Province selected:', id, name);
              setFormData((prevData) => ({ 
                ...prevData, 
                provinceId: id, 
                provinceName: name,
                wardId: '', // Reset ward when province changes
                wardName: '',
              }));
            }}
            onWardSelect={(id, name) => {
              console.log('ProfileScreen - Ward selected:', id, name);
              setFormData((prevData) => ({ ...prevData, wardId: id, wardName: name }));
            }}
            editable={isEditing}
          />
          {renderEditField('navigate-outline', t('profile.address'), 'address', 'default', true, true)}
          {renderEditField('map-outline', t('profile.temporaryResidence'), 'temporaryResidence', 'default', true, true)}
        </View>
      </View>

      {/* Citizen ID Info */}
      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>{t('profile.citizenIdInfo')}</Text>
        <View style={styles.fieldsContainer}>
          {renderEditField('card-outline', t('profile.citizenId'), 'citizenIdNumber', 'number-pad')}
          {renderDateField('calendar-outline', t('profile.citizenIdIssuedDate'), 'citizenIdIssuedDate')}
          {renderEditField('location-outline', t('profile.citizenIdIssuedPlace'), 'citizenIdIssuedPlace')}
          {renderEditField('document-text-outline', t('profile.notes'), 'notes', 'default', true, true)}
          
          {/* Citizen ID Images */}
          <View style={styles.imageUploadSection}>
            <Text style={styles.imageUploadTitle}>{t('profile.citizenIdImages')}</Text>
            <View style={styles.imageUploadContainer}>
              {/* Front Image */}
              <View style={styles.imageUploadBox}>
                <Text style={styles.imageLabel}>{t('profile.citizenIdFront')}</Text>
                <TouchableOpacity
                  style={styles.imagePickerButton}
                  onPress={() => pickImage('frontImage')}
                  disabled={!isEditing}
                >
                  {formData.frontImageUrl ? (
                    <Image source={{ uri: formData.frontImageUrl }} style={styles.idImage} />
                  ) : (
                    <View style={styles.imagePlaceholder}>
                      <Ionicons name="card-outline" size={40} color="#9ca3af" />
                      <Text style={styles.imagePlaceholderText}>
                        {isEditing ? t('profile.tapToUpload') : t('profile.noImage')}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              {/* Back Image */}
              <View style={styles.imageUploadBox}>
                <Text style={styles.imageLabel}>{t('profile.citizenIdBack')}</Text>
                <TouchableOpacity
                  style={styles.imagePickerButton}
                  onPress={() => pickImage('backImage')}
                  disabled={!isEditing}
                >
                  {formData.backImageUrl ? (
                    <Image source={{ uri: formData.backImageUrl }} style={styles.idImage} />
                  ) : (
                    <View style={styles.imagePlaceholder}>
                      <Ionicons name="card-outline" size={40} color="#9ca3af" />
                      <Text style={styles.imagePlaceholderText}>
                        {isEditing ? t('profile.tapToUpload') : t('profile.noImage')}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </View>

      {isEditing && (
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.cancelButton]}
            onPress={() => {
              setIsEditing(false);
              // Reset form data
              if (user) {
                setFormData({
                  fullName: user.fullName || '',
                  dateOfBirth: user.dateOfBirth || '',
                  phoneNumber: user.phoneNumber || user.phone || '',
                  email: user.email || '',
                  gender: user.gender !== undefined ? String(user.gender) : '',
                  bio: user.bio || '',
                  provinceId: user.provinceId || '',
                  provinceName: user.provinceName || '',
                  wardId: user.wardId || '',
                  wardName: user.wardName || '',
                  address: user.address || '',
                  temporaryResidence: user.temporaryResidence || '',
                  citizenIdNumber: user.citizenIdNumber || '',
                  citizenIdIssuedDate: user.citizenIdIssuedDate || '',
                  citizenIdIssuedPlace: user.citizenIdIssuedPlace || '',
                  notes: user.notes || '',
                  avatarUrl: user.avatarUrl || '',
                  frontImageUrl: user.frontImageUrl || '',
                  backImageUrl: user.backImageUrl || '',
                });
              }
            }}
          >
            <Text style={styles.cancelButtonText}>{t('profile.cancel')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.saveButton]}
            onPress={handleSave}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark" size={20} color="#fff" />
                <Text style={styles.saveButtonText}>{t('common.save')}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Account Info */}
      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>{t('settings.accountInfo')}</Text>
        <View style={styles.fieldsContainer}>
          <View style={styles.fieldContainer}>
            <View style={styles.fieldLabel}>
              <Ionicons name="calendar-outline" size={20} color="#6b7280" />
              <Text style={styles.labelText}>Account Created</Text>
            </View>
            <Text style={styles.valueText}>
              {user?.createAt ? new Date(user.createAt).toLocaleDateString('en-US') : 'N/A'}
            </Text>
          </View>

          <View style={styles.fieldContainer}>
            <View style={styles.fieldLabel}>
              <Ionicons name="shield-checkmark-outline" size={20} color="#6b7280" />
              <Text style={styles.labelText}>Verification Status</Text>
            </View>
            <View style={styles.verifiedBadge}>
              <Ionicons 
                name={user?.isVerified ? "checkmark-circle" : "alert-circle-outline"} 
                size={16} 
                color={user?.isVerified ? "#10b981" : "#f59e0b"} 
              />
              <Text style={[
                styles.verifiedText,
                { color: user?.isVerified ? "#10b981" : "#f59e0b" }
              ]}>
                {user?.isVerified ? 'Verified' : 'Not Verified'}
              </Text>
            </View>
          </View>
        </View>
      </View>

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
    backgroundColor: '#fff',
    alignItems: 'center',
    paddingVertical: 32,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  cameraIconOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#3b82f6',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  avatarText: {
    fontSize: 40,
    color: '#fff',
    fontWeight: 'bold',
  },
  changePhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  changePhotoText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '500',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  roleBadge: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  roleText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '500',
  },
  infoSection: {
    backgroundColor: '#fff',
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editButtonText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '500',
  },
  fieldsContainer: {
    gap: 20,
  },
  fieldContainer: {
    gap: 8,
  },
  fieldLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  labelText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  valueText: {
    fontSize: 16,
    color: '#111827',
    paddingLeft: 28,
  },
  input: {
    fontSize: 16,
    color: '#111827',
    paddingLeft: 28,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  multilineInput: {
    minHeight: 80,
    textAlignVertical: 'top',
    paddingTop: 8,
  },
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 28,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  datePickerText: {
    fontSize: 16,
    color: '#111827',
  },
  placeholderText: {
    color: '#9ca3af',
  },
  actionButtons: {
    flexDirection: 'row',
    marginTop: 24,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 10,
    gap: 6,
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
  },
  cancelButtonText: {
    color: '#6b7280',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#3b82f6',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 28,
  },
  verifiedText: {
    fontSize: 14,
    fontWeight: '500',
  },
  imageUploadSection: {
    marginTop: 8,
  },
  imageUploadTitle: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
    marginBottom: 12,
  },
  imageUploadContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  imageUploadBox: {
    flex: 1,
  },
  imageLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 8,
  },
  imagePickerButton: {
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
  },
  idImage: {
    width: '100%',
    height: 120,
    resizeMode: 'cover',
  },
  imagePlaceholder: {
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
  },
  imagePlaceholderText: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 8,
  },
  genderPickerContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingLeft: 28,
  },
  genderButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
  },
  genderButtonSelected: {
    backgroundColor: '#eff6ff',
    borderColor: '#3b82f6',
  },
  genderButtonText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  genderButtonTextSelected: {
    color: '#3b82f6',
    fontWeight: '600',
  },
});
