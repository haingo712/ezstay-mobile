import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  Dimensions,
  Image,
  Platform,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Device from 'expo-device';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import faceLoginService from '../services/faceLoginService';
import Toast from '../components/Toast';

const { width } = Dimensions.get('window');

/**
 * FaceRegistrationScreen - Screen for registering face data
 * Allows users to capture their face for face login feature
 */
export default function FaceRegistrationScreen({ navigation }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [facing, setFacing] = useState('front');
  const [capturedImage, setCapturedImage] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [registeredFaces, setRegisteredFaces] = useState([]);
  const [loadingFaces, setLoadingFaces] = useState(true);
  const [toast, setToast] = useState({ visible: false, message: '', type: 'info' });
  const [isEmulator, setIsEmulator] = useState(false);
  const cameraRef = useRef(null);

  const showToast = (message, type = 'error') => {
    setToast({ visible: true, message, type });
  };

  const hideToast = () => {
    setToast({ visible: false, message: '', type: 'info' });
  };

  // Detect if running on emulator
  useEffect(() => {
    const isDevice = Device.isDevice;
    setIsEmulator(!isDevice);
  }, []);

  // Load registered faces on mount
  useEffect(() => {
    loadRegisteredFaces();
  }, []);

  const loadRegisteredFaces = async () => {
    try {
      setLoadingFaces(true);
      const result = await faceLoginService.getMyFaces();
      console.log('📋 Registered faces:', result);
      
      if (result.success && result.faces) {
        setRegisteredFaces(result.faces);
      } else {
        setRegisteredFaces([]);
      }
    } catch (error) {
      console.error('Error loading faces:', error);
      setRegisteredFaces([]);
    } finally {
      setLoadingFaces(false);
    }
  };

  const handleCapture = async () => {
    if (!cameraRef.current || !cameraReady || isCapturing) {
      return;
    }

    try {
      setIsCapturing(true);

      console.log('📸 Capturing image...');
      
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: true,
        exif: false,
      });

      console.log('✅ Photo captured');

      if (!photo.base64) {
        throw new Error('Không thể chụp ảnh');
      }

      // Set captured image for preview
      setCapturedImage({
        uri: photo.uri,
        base64: `data:image/jpeg;base64,${photo.base64}`,
      });

    } catch (error) {
      console.error('❌ Capture error:', error);
      showToast(t('faceRegistration.captureFailed'), 'error');
    } finally {
      setIsCapturing(false);
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
  };

  const handleRegister = async () => {
    if (!capturedImage?.base64) {
      showToast(t('faceRegistration.captureFailed'), 'warning');
      return;
    }

    try {
      setIsUploading(true);
      console.log('📤 Registering face...');

      const result = await faceLoginService.registerFace(capturedImage.base64);
      console.log('📦 Register result:', result);

      if (result.success) {
        showToast(t('faceRegistration.uploadSuccess'), 'success');
        setCapturedImage(null);
        loadRegisteredFaces(); // Reload faces list
      } else {
        showToast(result.message || t('faceRegistration.uploadFailed'), 'error');
      }
    } catch (error) {
      console.error('❌ Register error:', error);
      
      let errorMessage = t('faceRegistration.uploadFailed');
      
      if (error.message?.includes('No face')) {
        errorMessage = t('faceRegistration.captureFailed');
      } else if (error.message?.includes('maximum')) {
        errorMessage = error.message;
      } else {
        errorMessage = error.message || t('faceRegistration.uploadFailed');
      }
      
      showToast(errorMessage, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteFace = async (faceId) => {
    Alert.alert(
      t('faceRegistration.deleteFace'),
      t('faceRegistration.deleteConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('faceRegistration.deleteFace'),
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await faceLoginService.deleteFace(faceId);
              if (result.success) {
                showToast(t('faceRegistration.deleteSuccess'), 'success');
                loadRegisteredFaces();
              } else {
                showToast(result.message || t('faceRegistration.deleteFailed'), 'error');
              }
            } catch (error) {
              console.error('Delete error:', error);
              showToast(t('faceRegistration.deleteFailed'), 'error');
            }
          },
        },
      ]
    );
  };

  const toggleCameraFacing = () => {
    setFacing(current => (current === 'front' ? 'back' : 'front'));
  };

  // Permission not granted
  if (!permission?.granted) {
    return (
      <View style={styles.container}>
        <View style={styles.permissionContainer}>
          <Ionicons name="camera-outline" size={60} color="#666" />
          <Text style={styles.permissionTitle}>{t('faceRegistration.cameraPermissionTitle')}</Text>
          <Text style={styles.permissionText}>
            {t('faceRegistration.cameraPermissionMessage')}
          </Text>
          <TouchableOpacity 
            style={styles.permissionButton}
            onPress={requestPermission}
          >
            <Text style={styles.permissionButtonText}>{t('faceRegistration.allowCamera')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Toast notification */}
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
        duration={3000}
      />

      {/* Header Info */}
      <View style={styles.headerInfo}>
        <Text style={styles.headerTitle}>{t('faceRegistration.registerTitle')}</Text>
        <Text style={styles.headerSubtitle}>
          {t('faceRegistration.registerDesc')}
        </Text>
      </View>

      {/* Camera or Preview */}
      <View style={styles.cameraSection}>
        {!capturedImage ? (
          // Camera View
          <View style={styles.cameraContainer}>
            <CameraView
              ref={cameraRef}
              style={[
                styles.camera,
                // Fix upside down camera on some Android devices
                Platform.OS === 'android' && facing === 'front' && styles.cameraFlip
              ]}
              facing={facing}
              onCameraReady={() => setCameraReady(true)}
            >
              {/* Face Guide */}
              <View style={styles.overlay}>
                <View style={styles.faceGuide}>
                  <View style={styles.faceGuideInner} />
                </View>
              </View>
            </CameraView>

            {/* Camera Controls */}
            <View style={styles.cameraControls}>
              <TouchableOpacity
                style={styles.flipButton}
                onPress={toggleCameraFacing}
              >
                <Ionicons name="camera-reverse" size={24} color="#FFF" />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.captureButton,
                  (!cameraReady || isCapturing) && styles.captureButtonDisabled
                ]}
                onPress={handleCapture}
                disabled={!cameraReady || isCapturing}
              >
                {isCapturing ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <View style={styles.captureButtonInner} />
                )}
              </TouchableOpacity>

              <View style={styles.flipButtonPlaceholder} />
            </View>
          </View>
        ) : (
          // Preview captured image
          <View style={styles.previewContainer}>
            <Image source={{ uri: capturedImage.uri }} style={styles.previewImage} />
            
            <View style={styles.previewActions}>
              <TouchableOpacity
                style={styles.retakeButton}
                onPress={handleRetake}
                disabled={isUploading}
              >
                <Ionicons name="refresh" size={20} color="#666" />
                <Text style={styles.retakeButtonText}>{t('faceRegistration.retakeButton')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.registerButton, isUploading && styles.registerButtonDisabled]}
                onPress={handleRegister}
                disabled={isUploading}
              >
                {isUploading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={20} color="#FFF" />
                    <Text style={styles.registerButtonText}>{t('faceRegistration.uploadButton')}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* Instructions */}
      <View style={styles.instructions}>
        <Text style={styles.instructionTitle}>{t('faceRegistration.instructions')}:</Text>
        <Text style={styles.instructionItem}>• {t('faceRegistration.step1')}</Text>
        <Text style={styles.instructionItem}>• {t('faceRegistration.step2')}</Text>
        <Text style={styles.instructionItem}>• {t('faceRegistration.step3')}</Text>
        <Text style={styles.instructionItem}>• {t('faceRegistration.step4')}</Text>
      </View>

      {/* Registered Faces List */}
      <View style={styles.facesSection}>
        <Text style={styles.sectionTitle}>{t('faceRegistration.registeredFaces')}</Text>
        
        {loadingFaces ? (
          <ActivityIndicator color="#3b82f6" style={{ marginVertical: 20 }} />
        ) : registeredFaces.length === 0 ? (
          <Text style={styles.noFacesText}>{t('faceRegistration.noFaces')}</Text>
        ) : (
          <View style={styles.facesList}>
            {registeredFaces.map((face, index) => (
              <View key={face.id || index} style={styles.faceItem}>
                <View style={styles.faceInfo}>
                  <Ionicons name="person-circle" size={40} color="#3b82f6" />
                  <View style={styles.faceDetails}>
                    <Text style={styles.faceLabel}>
                      {face.label || `${t('faceRegistration.title')} ${index + 1}`}
                    </Text>
                    <Text style={styles.faceDate}>
                      {face.createdAt ? new Date(face.createdAt).toLocaleDateString('vi-VN') : 'N/A'}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteFace(face.id)}
                >
                  <Ionicons name="trash-outline" size={20} color="#ef4444" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollContent: {
    paddingBottom: 30,
  },
  headerInfo: {
    padding: 20,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  cameraSection: {
    margin: 15,
  },
  cameraContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  camera: {
    height: width * 1.1,
  },
  // cameraFlip: {
  //   transform: [{ scaleY: -1 }],  // Flip vertically to fix upside down camera
  // },
  cameraEmulator: {
    transform: [{ rotate: '90deg' }],
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceGuide: {
    width: width * 0.6,
    height: width * 0.75,
    borderRadius: width * 0.3,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceGuideInner: {
    width: width * 0.55,
    height: width * 0.7,
    borderRadius: width * 0.275,
    borderWidth: 2,
    borderColor: 'rgba(59, 130, 246, 0.8)',
  },
  cameraControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 30,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  flipButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  flipButtonPlaceholder: {
    width: 44,
  },
  captureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#3b82f6',
  },
  captureButtonDisabled: {
    opacity: 0.5,
  },
  captureButtonInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#3b82f6',
  },
  previewContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  previewImage: {
    width: '100%',
    height: width * 1.1,
    resizeMode: 'cover',
  },
  previewActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
    backgroundColor: 'rgba(0,0,0,0.7)',
    gap: 15,
  },
  retakeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: '#FFF',
    borderRadius: 10,
    gap: 8,
  },
  retakeButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  registerButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: '#3b82f6',
    borderRadius: 10,
    gap: 8,
  },
  registerButtonDisabled: {
    backgroundColor: '#93c5fd',
  },
  registerButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  instructions: {
    margin: 15,
    padding: 15,
    backgroundColor: '#FFF',
    borderRadius: 12,
  },
  instructionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  instructionItem: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
    lineHeight: 22,
  },
  facesSection: {
    margin: 15,
    marginTop: 0,
    padding: 15,
    backgroundColor: '#FFF',
    borderRadius: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  noFacesText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingVertical: 20,
  },
  facesList: {
    gap: 10,
  },
  faceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
  },
  faceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  faceDetails: {
    gap: 2,
  },
  faceLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#333',
  },
  faceDate: {
    fontSize: 12,
    color: '#999',
  },
  deleteButton: {
    padding: 8,
  },
  // Permission styles
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  permissionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
  },
  permissionText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 22,
  },
  permissionButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 25,
  },
  permissionButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
