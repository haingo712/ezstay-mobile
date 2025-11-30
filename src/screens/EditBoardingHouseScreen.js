import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  FlatList,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import boardingHouseService from '../services/boardingHouseService';
import imageService from '../services/imageService';
import { getProvinces, getWardsByProvinceId } from '../services/locationService';

export default function EditBoardingHouseScreen({ route, navigation }) {
  const { house } = route.params;
  const [loading, setLoading] = useState(false);
  const [loadingProvinces, setLoadingProvinces] = useState(true);
  
  // Modal states
  const [showProvinceModal, setShowProvinceModal] = useState(false);
  const [showWardModal, setShowWardModal] = useState(false);
  
  // Location data
  const [provinces, setProvinces] = useState([]);
  const [wards, setWards] = useState([]);

  // Image states
  const [images, setImages] = useState(house.imageUrls || house.images || []);

  // Form data
  const [formData, setFormData] = useState({
    name: house.houseName || house.name || '',
    street: house.location?.addressDetail || house.addressDetail || '',
    province: house.location?.provinceName || house.city || '',
    provinceCode: house.location?.provinceId?.toString() || '',
    ward: house.location?.communeName || house.district || '',
    wardCode: house.location?.communeId?.toString() || '',
    description: house.description || '',
  });

  useEffect(() => {
    loadProvinces();
    requestImagePermission();
  }, []);

  const requestImagePermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant photo library permission to upload images');
    }
  };

  const pickImages = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        quality: 0.8,
        aspect: [4, 3],
      });

      if (!result.canceled && result.assets) {
        const newImages = result.assets.map(asset => asset.uri);
        setImages(prev => [...prev, ...newImages]);
      }
    } catch (error) {
      console.error('Error picking images:', error);
      Alert.alert('Error', 'Failed to pick images');
    }
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const loadProvinces = async () => {
    try {
      setLoadingProvinces(true);
      const data = await getProvinces();
      console.log('✅ Loaded provinces from local file:', data.length);
      // CRITICAL: Keep code as STRING to preserve format
      setProvinces(data.map(p => ({ code: p.code, name: p.name })));
      
      // Load wards for existing location
      if (formData.province) {
        const province = data.find(p => p.name === formData.province);
        if (province) {
          await loadWards(province.code);
        }
      }
    } catch (error) {
      console.error('Error loading provinces:', error);
      Alert.alert('Error', 'Unable to load provinces');
    } finally {
      setLoadingProvinces(false);
    }
  };

  const loadWards = async (provinceCode) => {
    try {
      console.log('🔄 Loading wards for province code:', provinceCode);
      const data = await getWardsByProvinceId(provinceCode);
      
      console.log('✅ Total wards loaded from local file:', data.length);
      console.log('📋 First 3 wards:', data.slice(0, 3));
      
      // CRITICAL: Keep code as STRING to preserve leading zeros (e.g., "07168")
      // Don't use parseInt - it converts "07168" to 7168 and loses the leading zero
      setWards(data.map(w => ({ code: w.code, name: w.name })));
    } catch (error) {
      console.error('❌ Error loading wards:', error);
      Alert.alert('Error', 'Unable to load wards');
    }
  };

  const handleProvinceSelect = (province) => {
    setFormData(prev => ({ 
      ...prev, 
      province: province.name,
      // Keep as string to preserve format
      provinceCode: String(province.code),
      ward: '', // Reset ward when province changes
      wardCode: '' // Reset ward code when province changes
    }));
    loadWards(province.code);
    setShowProvinceModal(false);
  };

  const handleWardSelect = (ward) => {
    setFormData(prev => ({ 
      ...prev, 
      ward: ward.name,
      // Keep as string to preserve leading zeros
      wardCode: String(ward.code)
    }));
    setShowWardModal(false);
  };

  const handleSubmit = async () => {
    // Validation
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Please enter boarding house name');
      return;
    }
    if (!formData.street.trim()) {
      Alert.alert('Error', 'Please enter street address');
      return;
    }
    if (!formData.province) {
      Alert.alert('Error', 'Please select province');
      return;
    }
    if (!formData.ward) {
      Alert.alert('Error', 'Please select ward');
      return;
    }
    // ✅ Must have at least one image (existing or new)
    if (!images || images.length === 0) {
      Alert.alert('Error', 'Please add at least one image');
      return;
    }
    
    // ⚠️ CRITICAL: Backend limitation - requires at least one NEW image when updating
    // Otherwise all existing images will be deleted
    const hasNewImages = images.some(uri => uri.startsWith('file://') || uri.startsWith('content://'));
    if (!hasNewImages) {
      Alert.alert(
        'Backend Requirement',
        'Due to backend limitations, you must add at least ONE NEW image when updating.\n\nExisting images will be replaced. Do you want to continue?',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Add New Image', 
            onPress: () => {
              // Auto-open image picker
              pickImages();
            }
          }
        ]
      );
      return;
    }

    try {
      setLoading(true);
      
      const updatedHouse = {
        name: formData.name.trim(),
        address: formData.street.trim(),
        provinceId: formData.provinceCode,
        communeId: formData.wardCode,
        description: formData.description.trim() || '',
        images: images, // Pass all images (both existing URLs and new local URIs)
      };

      console.log('📝 [Screen] Updating house with data:', {
        name: updatedHouse.name,
        address: updatedHouse.address,
        provinceId: updatedHouse.provinceId,
        communeId: updatedHouse.communeId,
        description: updatedHouse.description,
        totalImages: images.length,
        newImages: images.filter(uri => uri.startsWith('file://') || uri.startsWith('content://')).length,
        existingImages: images.filter(uri => uri.startsWith('http')).length
      });

      await boardingHouseService.update(house.id, updatedHouse);
      
      Alert.alert(
        'Success',
        'Boarding house updated successfully',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Error updating boarding house:', error);
      Alert.alert('Error', error.message || 'Unable to update boarding house');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Confirm Delete',
      `Are you sure you want to delete "${house.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await boardingHouseService.deleteBoardingHouse(house.id);
              Alert.alert('Success', 'Boarding house deleted successfully', [
                {
                  text: 'OK',
                  onPress: () => navigation.navigate('Properties'),
                },
              ]);
            } catch (error) {
              console.error('Error deleting boarding house:', error);
              Alert.alert('Error', 'Unable to delete boarding house');
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  if (loadingProvinces) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#34C759" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Basic Information</Text>
          
          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Boarding House Name <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              value={formData.name}
              onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
              placeholder="Enter boarding house name"
              placeholderTextColor="#999"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={formData.description}
              onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
              placeholder="Enter description (optional)"
              placeholderTextColor="#999"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Images</Text>
          
          <TouchableOpacity
            style={styles.imagePickerButton}
            onPress={pickImages}
          >
            <Ionicons name="images-outline" size={24} color="#34C759" />
            <Text style={styles.imagePickerText}>
              {images.length > 0 ? `${images.length} Image(s) Selected` : 'Select Images'}
            </Text>
          </TouchableOpacity>

          {images.length > 0 && (
            <ScrollView horizontal style={styles.imagePreviewContainer}>
              {images.map((uri, index) => (
                <View key={index} style={styles.imagePreview}>
                  <Image source={{ uri }} style={styles.previewImage} />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => removeImage(index)}
                  >
                    <Ionicons name="close-circle" size={24} color="#FF3B30" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Location</Text>
          
          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Street Address <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              value={formData.street}
              onChangeText={(text) => setFormData(prev => ({ ...prev, street: text }))}
              placeholder="Enter street address"
              placeholderTextColor="#999"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Province/City <Text style={styles.required}>*</Text>
            </Text>
            <TouchableOpacity
              style={styles.selectButton}
              onPress={() => setShowProvinceModal(true)}
            >
              <Text style={[styles.selectButtonText, !formData.province && styles.placeholderText]}>
                {formData.province || 'Select Province/City'}
              </Text>
              <Ionicons name="chevron-down" size={20} color="#666" />
            </TouchableOpacity>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Ward/Commune <Text style={styles.required}>*</Text>
            </Text>
            <TouchableOpacity
              style={[styles.selectButton, wards.length === 0 && styles.selectButtonDisabled]}
              onPress={() => wards.length > 0 && setShowWardModal(true)}
              disabled={wards.length === 0}
            >
              <Text style={[styles.selectButtonText, !formData.ward && styles.placeholderText]}>
                {formData.ward || (formData.province ? 'Select Ward/Commune' : 'Select province first')}
              </Text>
              {wards.length > 0 && (
                <Ionicons name="chevron-down" size={20} color="#666" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={styles.deleteButton}
          onPress={handleDelete}
          disabled={loading}
        >
          <Ionicons name="trash-outline" size={20} color="#FF3B30" />
          <Text style={styles.deleteButtonText}>Delete Boarding House</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
          disabled={loading}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={20} color="#FFF" />
              <Text style={styles.submitButtonText}>Save Changes</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Province Modal */}
      <Modal
        visible={showProvinceModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowProvinceModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Province/City</Text>
              <TouchableOpacity onPress={() => setShowProvinceModal(false)}>
                <Ionicons name="close" size={28} color="#666" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={provinces}
              keyExtractor={(item) => item.code.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => handleProvinceSelect(item)}
                >
                  <Text style={styles.modalItemText}>{item.name}</Text>
                  {formData.province === item.name && (
                    <Ionicons name="checkmark" size={24} color="#34C759" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Ward Modal */}
      <Modal
        visible={showWardModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowWardModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Ward/Commune</Text>
              <TouchableOpacity onPress={() => setShowWardModal(false)}>
                <Ionicons name="close" size={28} color="#666" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={wards}
              keyExtractor={(item) => item.code.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => handleWardSelect(item)}
                >
                  <Text style={styles.modalItemText}>{item.name}</Text>
                  {formData.ward === item.name && (
                    <Ionicons name="checkmark" size={24} color="#34C759" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 15,
    paddingBottom: 100,
  },
  section: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  formGroup: {
    marginBottom: 15,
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
  textArea: {
    height: 100,
    paddingTop: 12,
  },
  selectButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#FFF',
  },
  selectButtonDisabled: {
    backgroundColor: '#F5F5F5',
    opacity: 0.6,
  },
  selectButtonText: {
    fontSize: 15,
    color: '#333',
  },
  placeholderText: {
    color: '#999',
  },
  imagePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#34C759',
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 15,
    backgroundColor: '#F0FFF4',
  },
  imagePickerText: {
    fontSize: 15,
    color: '#34C759',
    fontWeight: '600',
    marginLeft: 8,
  },
  uploadingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    padding: 10,
    backgroundColor: '#F0FFF4',
    borderRadius: 8,
  },
  uploadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#34C759',
  },
  imagePreviewContainer: {
    marginTop: 15,
  },
  imagePreview: {
    width: 120,
    height: 120,
    marginRight: 10,
    borderRadius: 8,
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  uploadedBadge: {
    position: 'absolute',
    top: 5,
    left: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
    padding: 2,
  },
  removeImageButton: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    backgroundColor: '#FFF',
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalItemText: {
    fontSize: 16,
    color: '#333',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFEBEE',
    padding: 15,
    borderRadius: 12,
    marginTop: 10,
    gap: 8,
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF3B30',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 15,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DDD',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  submitButton: {
    flex: 2,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#34C759',
    gap: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#A0D5A8',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
});
