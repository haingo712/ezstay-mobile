import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Modal,
  TextInput,
  ScrollView,
  Image,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import roomService from '../services/roomService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function ManageRoomsScreen({ route, navigation }) {
  const { houseId, houseName } = route.params;
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    area: '',
    images: [], // Changed to support multiple images (REQUIRED by backend)
  });
  
  // Image carousel modal
  const [imageCarouselVisible, setImageCarouselVisible] = useState(false);
  const [carouselImages, setCarouselImages] = useState([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const carouselScrollRef = useRef(null);

  useFocusEffect(
    useCallback(() => {
      loadRooms();
    }, [houseId])
  );

  const loadRooms = async () => {
    try {
      setLoading(true);
      const data = await roomService.getRoomsByHouse(houseId);
      setRooms(data);
    } catch (error) {
      console.error('Error loading rooms:', error);
      Alert.alert('Error', 'Unable to load rooms');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadRooms();
    setRefreshing(false);
  };

  const openAddModal = () => {
    setEditingRoom(null);
    setFormData({
      name: '',
      price: '',
      area: '',
      images: [], // Empty array for new room (REQUIRED by backend)
    });
    setModalVisible(true);
  };

  const openEditModal = (room) => {
    setEditingRoom(room);
    // Convert existing images to array format
    const existingImages = room.images 
      ? (Array.isArray(room.images) ? room.images.map(img => ({ uri: img })) : [{ uri: room.images }])
      : [];
    
    setFormData({
      name: room.roomName || room.roomNumber || '',
      price: room.price?.toString() || '',
      area: room.area?.toString() || '',
      images: existingImages, // Keep existing images
    });
    setModalVisible(true);
  };

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant photo library permission');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.8,
        allowsMultipleSelection: true, // Enable multiple selection
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const newImages = result.assets.map(asset => {
          const uriParts = asset.uri.split('/');
          const fileName = uriParts[uriParts.length - 1];
          
          return { 
            uri: asset.uri,
            type: 'image/jpeg',
            name: fileName || `room_image_${Date.now()}.jpg`,
            isNew: true, // Mark as new image to upload
          };
        });
        
        setFormData(prev => ({ 
          ...prev, 
          images: [...prev.images, ...newImages] // Append new images
        }));
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const removeImage = (index) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleSaveRoom = async () => {
    // Validation
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Please enter room name');
      return;
    }
    if (!formData.price || isNaN(parseFloat(formData.price)) || parseFloat(formData.price) <= 0) {
      Alert.alert('Error', 'Please enter valid price');
      return;
    }
    if (!formData.area || isNaN(parseFloat(formData.area)) || parseFloat(formData.area) <= 0) {
      Alert.alert('Error', 'Please enter valid area');
      return;
    }
    
    // Validate images - REQUIRED by backend
    if (!formData.images || formData.images.length === 0) {
      Alert.alert('Error', 'Please select at least one image');
      return;
    }

    try {
      const roomData = {
        roomNumber: formData.name.trim(),
        price: parseFloat(formData.price),
        area: parseFloat(formData.area),
        images: formData.images, // Pass images array (REQUIRED)
        roomStatus: editingRoom?.roomStatus || 0, // Preserve status or default to Available
      };

      if (editingRoom) {
        // Check if user added new images
        const hasNewImages = formData.images.some(img => img.isNew || !img.uri.startsWith('http'));
        
        if (!hasNewImages) {
          Alert.alert(
            'Warning', 
            'Backend requires new images when updating room. Please add at least one new image, or use the status update button to change only the status.',
            [{ text: 'OK' }]
          );
          return;
        }
        
        await roomService.update(editingRoom.id, roomData);
        Alert.alert('Success', 'Room updated successfully');
      } else {
        await roomService.create(houseId, roomData);
        Alert.alert('Success', 'Room created successfully');
      }

      setModalVisible(false);
      loadRooms();
    } catch (error) {
      console.error('Error saving room:', error);
      Alert.alert('Error', error.message || (editingRoom ? 'Unable to update room' : 'Unable to create room'));
    }
  };

  const handleDeleteRoom = (room) => {
    Alert.alert(
      'Confirm Delete',
      `Are you sure you want to delete "${room.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await roomService.delete(room.id);
              Alert.alert('Success', 'Room deleted successfully');
              loadRooms();
            } catch (error) {
              Alert.alert('Error', 'Unable to delete room');
            }
          },
        },
      ]
    );
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const openImageCarousel = (images, startIndex = 0) => {
    setCarouselImages(images || []);
    setSelectedImageIndex(startIndex);
    setImageCarouselVisible(true);
  };

  const renderRoomCard = ({ item }) => {
    // Get first image for preview
    const firstImage = item.images && item.images.length > 0 
      ? (typeof item.images[0] === 'string' ? item.images[0] : item.images[0])
      : null;

    return (
      <View style={styles.roomCard}>
        {/* Room Image Gallery Preview */}
        {firstImage && (
          <TouchableOpacity 
            style={styles.roomImageContainer}
            onPress={() => openImageCarousel(item.images, 0)}
            activeOpacity={0.8}
          >
            <Image 
              source={{ uri: firstImage }} 
              style={styles.roomImage}
              resizeMode="cover"
            />
            {item.images && item.images.length > 1 && (
              <View style={styles.imageCountBadge}>
                <Ionicons name="images" size={14} color="#FFF" />
                <Text style={styles.imageCountText}>{item.images.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        )}

        <View style={styles.roomHeader}>
          <View style={styles.roomInfo}>
            <Text style={styles.roomName}>{item.roomName || item.roomNumber}</Text>
            <View style={[
              styles.statusBadge,
              { 
                backgroundColor: item.isAvailable 
                  ? '#34C759' 
                  : (item.roomStatus === 'Occupied' || item.roomStatus === 1) 
                    ? '#FF3B30' 
                    : '#FF9500' 
              }
            ]}>
              <Text style={styles.statusText}>
                {item.isAvailable 
                  ? 'Available' 
                  : (item.roomStatus === 'Occupied' || item.roomStatus === 1)
                    ? 'Occupied'
                    : 'Maintenance'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.roomDetails}>
          <View style={styles.detailRow}>
            <Ionicons name="cash-outline" size={16} color="#34C759" />
            <Text style={styles.price}>{formatPrice(item.price)}/month</Text>
          </View>

          <View style={styles.detailRow}>
            <Ionicons name="resize-outline" size={16} color="#666" />
            <Text style={styles.detailText}>{item.area}m²</Text>
          </View>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.editButton]}
            onPress={() => openEditModal(item)}
          >
            <Ionicons name="create-outline" size={20} color="#007AFF" />
            <Text style={styles.editButtonText}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => handleDeleteRoom(item)}
          >
            <Ionicons name="trash-outline" size={20} color="#FF3B30" />
            <Text style={styles.deleteButtonText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#34C759" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{houseName}</Text>
        <Text style={styles.headerSubtitle}>{rooms.length} rooms</Text>
      </View>

      <FlatList
        data={rooms}
        renderItem={renderRoomCard}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="bed-outline" size={80} color="#CCC" />
            <Text style={styles.emptyText}>No rooms yet</Text>
            <TouchableOpacity style={styles.createButton} onPress={openAddModal}>
              <Ionicons name="add-circle" size={20} color="#FFF" />
              <Text style={styles.createButtonText}>Add First Room</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {rooms.length > 0 && (
        <TouchableOpacity style={styles.fab} onPress={openAddModal}>
          <Ionicons name="add" size={28} color="#FFF" />
        </TouchableOpacity>
      )}

      {/* Add/Edit Room Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingRoom ? 'Edit Room' : 'Add New Room'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={28} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>
                  Room Images <Text style={styles.required}>*</Text>
                </Text>
                
                {/* Image Gallery */}
                {formData.images.length > 0 && (
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    style={styles.imageGallery}
                  >
                    {formData.images.map((image, index) => (
                      <View key={index} style={styles.imageItem}>
                        <Image 
                          source={{ uri: image.uri }} 
                          style={styles.galleryImage}
                        />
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

                {/* Add Image Button */}
                <TouchableOpacity
                  style={styles.addImageButton}
                  onPress={pickImage}
                >
                  <Ionicons name="add-circle-outline" size={32} color="#34C759" />
                  <Text style={styles.addImageText}>
                    {formData.images.length > 0 ? 'Add More Images' : 'Add Images'}
                  </Text>
                  <Text style={styles.addImageHint}>
                    {formData.images.length}/10 images
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>
                  Room Name <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  value={formData.name}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
                  placeholder="e.g., Room 101"
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>
                  Monthly Rent (VND) <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  value={formData.price}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, price: text }))}
                  placeholder="e.g., 2000000"
                  placeholderTextColor="#999"
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>
                  Area (m²) <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  value={formData.area}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, area: text }))}
                  placeholder="e.g., 25"
                  placeholderTextColor="#999"
                  keyboardType="numeric"
                />
              </View>

              {/* Description field removed - not supported by backend */}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveRoom}
              >
                <Ionicons name="checkmark-circle" size={20} color="#FFF" />
                <Text style={styles.saveButtonText}>
                  {editingRoom ? 'Save' : 'Add Room'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Image Carousel Modal */}
      <Modal
        visible={imageCarouselVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setImageCarouselVisible(false)}
      >
        <View style={styles.carouselModalContainer}>
          {/* Close Button */}
          <TouchableOpacity
            style={styles.carouselCloseButton}
            onPress={() => setImageCarouselVisible(false)}
          >
            <Ionicons name="close-circle" size={36} color="#FFF" />
          </TouchableOpacity>

          {/* Image Counter */}
          <View style={styles.imageCounter}>
            <Text style={styles.imageCounterText}>
              {selectedImageIndex + 1} / {carouselImages.length}
            </Text>
          </View>

          {/* Main Large Image */}
          <View style={styles.largeImageContainer}>
            <ScrollView
              ref={carouselScrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(event) => {
                const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
                setSelectedImageIndex(index);
              }}
              scrollEventThrottle={16}
            >
              {carouselImages.map((image, index) => (
                <View key={index} style={[styles.largeImageWrapper, { width: SCREEN_WIDTH }]}>
                  <Image
                    source={{ uri: image }}
                    style={styles.largeImage}
                    resizeMode="contain"
                  />
                </View>
              ))}
            </ScrollView>
          </View>

          {/* Thumbnail Strip */}
          <View style={styles.thumbnailContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbnailScroll}
            >
              {carouselImages.map((image, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => {
                    setSelectedImageIndex(index);
                    carouselScrollRef.current?.scrollTo({
                      x: index * SCREEN_WIDTH,
                      animated: true,
                    });
                  }}
                  style={[
                    styles.thumbnailWrapper,
                    selectedImageIndex === index && styles.thumbnailSelected
                  ]}
                >
                  <Image
                    source={{ uri: image }}
                    style={styles.thumbnail}
                    resizeMode="cover"
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>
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
  header: {
    backgroundColor: '#FFF',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  listContent: {
    padding: 15,
  },
  roomCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  roomImageContainer: {
    width: '100%',
    height: 180,
    position: 'relative',
  },
  roomImage: {
    width: '100%',
    height: '100%',
  },
  imageCountBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 4,
  },
  imageCountText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  roomHeader: {
    padding: 15,
    paddingBottom: 12,
  },
  roomInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  roomName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '600',
  },
  roomDetails: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  price: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#34C759',
  },
  detailText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
  },
  description: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
    lineHeight: 18,
  },
  actionButtons: {
    flexDirection: 'row',
    marginTop: 0,
    paddingTop: 12,
    paddingHorizontal: 15,
    paddingBottom: 15,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 4,
  },
  editButton: {
    flex: 1,
    backgroundColor: '#E3F2FD',
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  deleteButton: {
    flex: 1,
    backgroundColor: '#FFEBEE',
  },
  deleteButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF3B30',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  emptyText: {
    marginTop: 20,
    fontSize: 16,
    color: '#999',
    marginBottom: 30,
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
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#34C759',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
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
    maxHeight: '90%',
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  modalBody: {
    padding: 20,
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
  imageGallery: {
    marginBottom: 15,
  },
  imageItem: {
    marginRight: 10,
    position: 'relative',
  },
  galleryImage: {
    width: 120,
    height: 120,
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#FFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  addImageButton: {
    borderWidth: 2,
    borderColor: '#DDD',
    borderStyle: 'dashed',
    borderRadius: 8,
    paddingVertical: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9F9F9',
  },
  addImageText: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: '600',
    color: '#34C759',
  },
  addImageHint: {
    marginTop: 4,
    fontSize: 12,
    color: '#999',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 15,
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
  saveButton: {
    flex: 2,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#34C759',
    gap: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  // Image Carousel Modal Styles
  carouselModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
  },
  carouselCloseButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
  },
  imageCounter: {
    position: 'absolute',
    top: 50,
    left: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    zIndex: 10,
  },
  imageCounterText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  largeImageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 100,
    marginBottom: 120,
  },
  largeImageWrapper: {
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  largeImage: {
    width: SCREEN_WIDTH - 40,
    height: '100%',
  },
  thumbnailContainer: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    height: 100,
  },
  thumbnailScroll: {
    paddingHorizontal: 10,
    gap: 8,
  },
  thumbnailWrapper: {
    width: 80,
    height: 80,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbnailSelected: {
    borderColor: '#34C759',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  viewGalleryOverlay: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
  },
  viewGalleryText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
