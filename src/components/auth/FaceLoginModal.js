import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Dimensions,
  Platform,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Device from 'expo-device';
import { Ionicons } from '@expo/vector-icons';
import faceLoginService from '../../services/faceLoginService';
import Toast from '../Toast';
import { useLanguage } from '../../contexts/LanguageContext';

const { width, height } = Dimensions.get('window');

/**
 * FaceLoginModal - Modal for face recognition login
 * Uses device camera to capture face and authenticate with backend
 */
export default function FaceLoginModal({ visible, onClose, onLoginSuccess }) {
  const { t } = useLanguage();
  const [permission, requestPermission] = useCameraPermissions();
  const [isCapturing, setIsCapturing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [facing, setFacing] = useState('front');
  const [toast, setToast] = useState({ visible: false, message: '', type: 'info' });
  const [isEmulator, setIsEmulator] = useState(false);
  const cameraRef = useRef(null);

  // Detect if running on emulator
  useEffect(() => {
    const checkEmulator = async () => {
      const isDevice = Device.isDevice;
      setIsEmulator(!isDevice);
    };
    checkEmulator();
  }, []);

  const showToast = (message, type = 'error') => {
    setToast({ visible: true, message, type });
  };

  const hideToast = () => {
    setToast({ visible: false, message: '', type: 'info' });
  };

  // Request camera permission when modal opens
  useEffect(() => {
    if (visible && !permission?.granted) {
      requestPermission();
    }
  }, [visible]);

  const handleCapture = async () => {
    if (!cameraRef.current || !cameraReady || isCapturing) {
      return;
    }

    try {
      setIsCapturing(true);
      setIsProcessing(true);

      console.log('📸 Capturing image...');
      
      // Capture photo
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: true,
        exif: false,
      });

      console.log('✅ Photo captured, size:', photo.base64?.length);

      if (!photo.base64) {
        throw new Error('Không thể chụp ảnh');
      }

      // Add data URL prefix
      const imageBase64 = `data:image/jpeg;base64,${photo.base64}`;

      // Call backend face login
      console.log('🔍 Sending to face login API...');
      const result = await faceLoginService.loginWithFace(imageBase64);

      console.log('📦 Face login result:', result);

      if (result.success && result.token) {
        showToast(t('faceLogin.success'), 'success');
        
        // Delay to show success toast
        setTimeout(() => {
          onLoginSuccess(result);
          onClose();
        }, 1000);
      } else {
        showToast(result.message || t('faceLogin.failed'), 'error');
      }
    } catch (error) {
      console.error('❌ Face login error:', error);
      
      let errorMessage = t('faceLogin.loginFailed');
      
      if (error.message?.includes('No face')) {
        errorMessage = t('faceLogin.noFaceDetected');
      } else if (error.message?.includes('not registered')) {
        errorMessage = t('faceLogin.faceNotRegistered');
      } else if (error.message?.includes('network') || error.message?.includes('Network')) {
        errorMessage = t('faceLogin.networkError');
      } else {
        errorMessage += error.message || t('faceLogin.tryAgain');
      }
      
      showToast(errorMessage, 'error');
    } finally {
      setIsCapturing(false);
      setIsProcessing(false);
    }
  };

  const toggleCameraFacing = () => {
    setFacing(current => (current === 'front' ? 'back' : 'front'));
  };

  // Camera permission not granted
  if (!permission?.granted) {
    return (
      <Modal
        visible={visible}
        animationType="slide"
        transparent={true}
        onRequestClose={onClose}
      >
        <View style={styles.container}>
          <View style={styles.permissionContainer}>
            <Ionicons name="camera-outline" size={60} color="#666" />
            <Text style={styles.permissionTitle}>{t('faceLogin.permissionTitle')}</Text>
            <Text style={styles.permissionText}>
              {t('faceLogin.permissionMessage')}
            </Text>
            <TouchableOpacity 
              style={styles.permissionButton}
              onPress={requestPermission}
            >
              <Text style={styles.permissionButtonText}>{t('faceLogin.grantPermission')}</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={onClose}
            >
              <Text style={styles.closeButtonText}>{t('faceLogin.close')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Toast notification */}
        <Toast
          visible={toast.visible}
          message={toast.message}
          type={toast.type}
          onHide={hideToast}
          duration={3000}
        />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerButton} onPress={onClose}>
            <Ionicons name="close" size={28} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('faceLogin.title')}</Text>
          <TouchableOpacity style={styles.headerButton} onPress={toggleCameraFacing}>
            <Ionicons name="camera-reverse" size={28} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Camera View */}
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
            {/* Face Guide Overlay */}
            <View style={styles.overlay}>
              <View style={styles.faceGuide}>
                <View style={styles.faceGuideInner} />
              </View>
            </View>
          </CameraView>
        </View>

        {/* Instructions */}
        <View style={styles.instructions}>
          <Text style={styles.instructionText}>
            {t('faceLogin.instruction')}
          </Text>
          <Text style={styles.instructionSubtext}>
            {t('faceLogin.subinstruction')}
          </Text>
        </View>

        {/* Capture Button */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[
              styles.captureButton,
              (!cameraReady || isCapturing) && styles.captureButtonDisabled
            ]}
            onPress={handleCapture}
            disabled={!cameraReady || isCapturing}
          >
            {isProcessing ? (
              <ActivityIndicator color="#FFF" size="large" />
            ) : (
              <View style={styles.captureButtonInner}>
                <Ionicons name="scan" size={40} color="#FFF" />
              </View>
            )}
          </TouchableOpacity>
          
          <Text style={styles.captureHint}>
            {isProcessing ? t('faceLogin.authenticating') : t('faceLogin.scanFace')}
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingTop: 50,
    paddingBottom: 15,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  headerButton: {
    padding: 8,
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '600',
  },
  cameraContainer: {
    flex: 1,
    overflow: 'hidden',
  },
  camera: {
    flex: 1,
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
    width: width * 0.7,
    height: width * 0.9,
    borderRadius: width * 0.35,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceGuideInner: {
    width: width * 0.65,
    height: width * 0.85,
    borderRadius: width * 0.325,
    borderWidth: 2,
    borderColor: 'rgba(59, 130, 246, 0.8)',
  },
  instructions: {
    paddingVertical: 20,
    paddingHorizontal: 30,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  instructionText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  instructionSubtext: {
    color: '#AAA',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 5,
  },
  footer: {
    paddingVertical: 30,
    paddingBottom: 50,
    alignItems: 'center',
    backgroundColor: '#000',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  captureButtonDisabled: {
    backgroundColor: '#666',
    shadowOpacity: 0,
  },
  captureButtonInner: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureHint: {
    color: '#AAA',
    fontSize: 14,
    marginTop: 15,
  },
  // Permission styles
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF',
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
  closeButton: {
    marginTop: 15,
    padding: 10,
  },
  closeButtonText: {
    color: '#666',
    fontSize: 14,
  },
});
