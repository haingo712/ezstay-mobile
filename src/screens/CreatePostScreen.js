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
  Image,
  Modal,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import rentalPostService from '../services/rentalPostService';
import boardingHouseService from '../services/boardingHouseService';
import roomService from '../services/roomService';
import imageService from '../services/imageService';

export default function CreatePostScreen({ route, navigation }) {
  const { houseId: preselectedHouseId, roomId: preselectedRoomId } = route.params || {};
  
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [houses, setHouses] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [images, setImages] = useState([]); // Store image URIs and metadata

  // Modal states
  const [showHouseModal, setShowHouseModal] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    contactPhone: '',
    boardingHouseId: preselectedHouseId || '',
    roomId: preselectedRoomId || '',
  });

  useEffect(() => {
    loadHouses();
    if (preselectedHouseId) {
      loadRooms(preselectedHouseId);
    }
  }, []);

  const loadHouses = async () => {
    try {
      setLoadingData(true);
      console.log('📡 Loading owner boarding houses...');
      const data = await boardingHouseService.getMyHouses();
      console.log('✅ Loaded houses:', data.length);
      setHouses(data);
    } catch (error) {
      console.error('❌ Error loading houses:', error);
      Alert.alert('Error', 'Unable to load your boarding houses. Please try again.');
    } finally {
      setLoadingData(false);
    }
  };

  const loadRooms = async (houseId) => {
    try {
      console.log('📡 Loading rooms for house:', houseId);
      const data = await roomService.getRoomsByHouse(houseId);
      console.log('✅ Loaded rooms:', data.length);
      
      // Filter only available rooms (roomStatus === 0)
      const availableRooms = data.filter(room => {
        console.log(`Room ${room.name}: status=${room.roomStatus}, isAvailable=${room.isAvailable}`);
        return room.isAvailable;
      });
      
      console.log('✅ Available rooms:', availableRooms.length);
      setRooms(availableRooms);
      
      if (availableRooms.length === 0) {
        console.warn('⚠️ No available rooms found');
      }
    } catch (error) {
      console.error('❌ Error loading rooms:', error);
      Alert.alert('Error', 'Unable to load rooms. Please try again.');
      setRooms([]);
    }
  };

  const handleHouseChange = (houseId) => {
    setFormData(prev => ({ ...prev, boardingHouseId: houseId, roomId: '' }));
    if (houseId) {
      loadRooms(houseId);
    } else {
      setRooms([]);
    }
  };

  const pickImages = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant photo library permissions');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets) {
      const currentCount = images.length;
      const availableSlots = 10 - currentCount;
      
      if (result.assets.length > availableSlots) {
        Alert.alert('Limit Reached', `You can only add ${availableSlots} more image(s). Maximum is 10 images.`);
        // Take only the allowed number
        const allowedAssets = result.assets.slice(0, availableSlots);
        setImages(prev => [...prev, ...allowedAssets]);
      } else {
        setImages(prev => [...prev, ...result.assets]);
      }
    }
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    // Validation
    if (!formData.title.trim()) {
      Alert.alert('Error', 'Please enter post title');
      return;
    }
    if (!formData.content.trim()) {
      Alert.alert('Error', 'Please enter post content');
      return;
    }
    if (!formData.contactPhone.trim()) {
      Alert.alert('Error', 'Please enter contact phone');
      return;
    }
    if (!formData.boardingHouseId) {
      Alert.alert('Error', 'Please select boarding house');
      return;
    }
    if (!formData.roomId) {
      Alert.alert('Error', 'Please select room');
      return;
    }

    // Phone validation
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(formData.contactPhone.trim())) {
      Alert.alert('Error', 'Please enter valid 10-digit phone number');
      return;
    }

    try {
      setLoading(true);

      const postData = {
        title: formData.title.trim(),
        content: formData.content.trim(),
        contactPhone: formData.contactPhone.trim(),
        roomId: formData.roomId,
        boardingHouseId: formData.boardingHouseId,
        images: images, // Send image assets directly
      };

      console.log('📝 Creating post with', images.length, 'images');
      await rentalPostService.createPost(postData);

      Alert.alert(
        'Success',
        'Rental post created successfully',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Error creating post:', error);
      Alert.alert('Error', error.message || 'Unable to create post');
    } finally {
      setLoading(false);
    }
  };

  if (loadingData) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#34C759" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  if (houses.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="home-outline" size={80} color="#CCC" />
        <Text style={styles.emptyText}>No boarding houses yet</Text>
        <Text style={styles.emptySubtext}>Create a boarding house first</Text>
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => navigation.navigate('CreateBoardingHouse')}
        >
          <Ionicons name="add-circle" size={20} color="#FFF" />
          <Text style={styles.createButtonText}>Create Boarding House</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Post Information</Text>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Title <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              value={formData.title}
              onChangeText={(text) => setFormData(prev => ({ ...prev, title: text }))}
              placeholder="e.g., Studio Room near University"
              placeholderTextColor="#999"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Description <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={formData.content}
              onChangeText={(text) => setFormData(prev => ({ ...prev, content: text }))}
              placeholder="Describe the room, amenities, location..."
              placeholderTextColor="#999"
              multiline
              numberOfLines={6}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Contact Phone <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              value={formData.contactPhone}
              onChangeText={(text) => setFormData(prev => ({ ...prev, contactPhone: text }))}
              placeholder="Enter 10-digit phone number"
              placeholderTextColor="#999"
              keyboardType="phone-pad"
              maxLength={10}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Room Selection</Text>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Boarding House <Text style={styles.required}>*</Text>
            </Text>
            <TouchableOpacity
              style={[styles.selectButton, preselectedHouseId && styles.selectButtonDisabled]}
              onPress={() => !preselectedHouseId && setShowHouseModal(true)}
              disabled={preselectedHouseId}
            >
              <Text style={[styles.selectButtonText, !formData.boardingHouseId && styles.placeholderText]}>
                {houses.find(h => h.id === formData.boardingHouseId)?.name || 'Select Boarding House'}
              </Text>
              <Ionicons name="chevron-down" size={20} color="#666" />
            </TouchableOpacity>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Room <Text style={styles.required}>*</Text>
            </Text>
            <TouchableOpacity
              style={[styles.selectButton, (rooms.length === 0 || preselectedRoomId) && styles.selectButtonDisabled]}
              onPress={() => rooms.length > 0 && !preselectedRoomId && setShowRoomModal(true)}
              disabled={rooms.length === 0 || preselectedRoomId}
            >
              <Text style={[styles.selectButtonText, !formData.roomId && styles.placeholderText]}>
                {rooms.find(r => r.id === formData.roomId)?.name || 'Select Room'}
              </Text>
              <Ionicons name="chevron-down" size={20} color="#666" />
            </TouchableOpacity>
            {formData.boardingHouseId && rooms.length === 0 && (
              <Text style={styles.helperText}>
                No available rooms. Add rooms to this boarding house first.
              </Text>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Images (Optional)</Text>
          
          <TouchableOpacity 
            style={styles.imagePickerButton} 
            onPress={pickImages}
            disabled={images.length >= 10}
          >
            <Ionicons name="images-outline" size={24} color="#34C759" />
            <Text style={styles.imagePickerText}>
              {images.length > 0 
                ? `${images.length}/10 images` 
                : 'Add Images'}
            </Text>
          </TouchableOpacity>

          {images.length > 0 && (
            <View style={styles.imageGrid}>
              {images.map((imageAsset, index) => (
                <View key={index} style={styles.imageContainer}>
                  <Image source={{ uri: imageAsset.uri }} style={styles.image} />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => removeImage(index)}
                  >
                    <Ionicons name="close-circle" size={24} color="#FF3B30" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={20} color="#007AFF" />
          <Text style={styles.infoText}>
            After creating the post, it will be active and visible to renters immediately.
          </Text>
        </View>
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
              <Text style={styles.submitButtonText}>Create Post</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* House Selection Modal */}
      <Modal
        visible={showHouseModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowHouseModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Boarding House</Text>
              <TouchableOpacity onPress={() => setShowHouseModal(false)}>
                <Ionicons name="close" size={28} color="#666" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={houses}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => {
                    handleHouseChange(item.id);
                    setShowHouseModal(false);
                  }}
                >
                  {/* House Image */}
                  {item.imageUrls && item.imageUrls.length > 0 ? (
                    <Image 
                      source={{ uri: item.imageUrls[0] }} 
                      style={styles.houseImage}
                    />
                  ) : (
                    <View style={styles.houseImagePlaceholder}>
                      <Ionicons name="home" size={24} color="#999" />
                    </View>
                  )}
                  
                  <View style={styles.houseInfo}>
                    <Text style={styles.modalItemText}>{item.name}</Text>
                    {item.address && (
                      <Text style={styles.houseAddress} numberOfLines={1}>
                        {item.address}
                      </Text>
                    )}
                  </View>
                  
                  {formData.boardingHouseId === item.id && (
                    <Ionicons name="checkmark" size={24} color="#34C759" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Room Selection Modal */}
      <Modal
        visible={showRoomModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowRoomModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Room</Text>
              <TouchableOpacity onPress={() => setShowRoomModal(false)}>
                <Ionicons name="close" size={28} color="#666" />
              </TouchableOpacity>
            </View>
            {rooms.length === 0 ? (
              <View style={styles.emptyModalContent}>
                <Ionicons name="bed-outline" size={60} color="#CCC" />
                <Text style={styles.emptyModalText}>No available rooms</Text>
                <Text style={styles.emptyModalSubtext}>
                  Add rooms to this boarding house first
                </Text>
              </View>
            ) : (
              <FlatList
                data={rooms}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.modalItem}
                    onPress={() => {
                      setFormData(prev => ({ ...prev, roomId: item.id }));
                      setShowRoomModal(false);
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalItemText}>{item.name || item.roomName}</Text>
                      <Text style={styles.modalItemSubtext}>
                        {item.area}m² • {new Intl.NumberFormat('vi-VN').format(item.price)}đ
                      </Text>
                    </View>
                    {formData.roomId === item.id && (
                      <Ionicons name="checkmark" size={24} color="#34C759" />
                    )}
                  </TouchableOpacity>
                )}
              />
            )}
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
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  emptyText: {
    marginTop: 20,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  emptySubtext: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
    marginBottom: 30,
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
    height: 120,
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
    maxHeight: '70%',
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
  houseImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  houseImagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  houseInfo: {
    flex: 1,
    marginRight: 8,
  },
  houseAddress: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  modalItemText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  modalItemSubtext: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
  },
  emptyModalContent: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyModalText: {
    marginTop: 15,
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  emptyModalSubtext: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  helperText: {
    marginTop: 5,
    fontSize: 12,
    color: '#FF9500',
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
    gap: 8,
  },
  imagePickerText: {
    fontSize: 15,
    color: '#34C759',
    fontWeight: '600',
  },
  uploadingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    gap: 10,
  },
  uploadingText: {
    fontSize: 13,
    color: '#666',
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 15,
    gap: 10,
  },
  imageContainer: {
    width: '31%',
    aspectRatio: 1,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  uploadedBadge: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    backgroundColor: '#FFF',
    borderRadius: 10,
    padding: 2,
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#FFF',
    borderRadius: 12,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#E3F2FD',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
  },
  infoText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 13,
    color: '#007AFF',
    lineHeight: 18,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#34C759',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
  },
  createButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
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
