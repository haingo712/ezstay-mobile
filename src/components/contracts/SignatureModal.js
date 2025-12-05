import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SignaturePad from '../SignaturePad';
import Toast from '../Toast';

/**
 * SignatureModal Component
 * Two-step modal for contract signing:
 * Step 1: Draw signature and enter email
 * Step 2: Enter OTP code to verify
 */
export default function SignatureModal({
  visible,
  onClose,
  contract,
  userEmail = '', // Pre-filled email from user profile
  onSignatureComplete,
  onSendOtp,
  onVerifyOtp,
}) {
  const [step, setStep] = useState(1); // 1: Draw signature, 2: Enter OTP
  const [signature, setSignature] = useState(null);
  const [email, setEmail] = useState(userEmail);
  const [otpCode, setOtpCode] = useState('');
  const [otpId, setOtpId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ visible: false, message: '', type: 'info' });
  const [isDrawing, setIsDrawing] = useState(false); // Track if user is drawing
  const signatureRef = useRef();
  const scrollViewRef = useRef();

  // Update email when userEmail prop changes
  React.useEffect(() => {
    if (userEmail && !email) {
      setEmail(userEmail);
    }
  }, [userEmail]);

  const showToast = (message, type = 'error') => {
    setToast({ visible: true, message, type });
  };

  const hideToast = () => {
    setToast({ visible: false, message: '', type: 'info' });
  };

  const resetModal = () => {
    setStep(1);
    setSignature(null);
    setEmail(userEmail || '');
    setOtpCode('');
    setOtpId(null);
    setLoading(false);
    setToast({ visible: false, message: '', type: 'info' });
  };

  const handleClose = () => {
    resetModal();
    onClose();
  };

  const handleSignatureSave = (signatureBase64) => {
    setSignature(signatureBase64);
  };

  const handleSignatureClear = () => {
    setSignature(null);
    if (signatureRef.current) {
      signatureRef.current.clearSignature();
    }
  };

  const handleContinueToOtp = async () => {
    // Validate signature
    if (!signature) {
      showToast('Vui lòng ký tên trước', 'warning');
      return;
    }

    // Validate email
    if (!email.trim()) {
      showToast('Vui lòng nhập email', 'warning');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      showToast('Vui lòng nhập email hợp lệ', 'warning');
      return;
    }

    try {
      setLoading(true);
      const result = await onSendOtp(contract, email.trim());

      if (result && result.otpId) {
        setOtpId(result.otpId);
        setStep(2);
        showToast('Mã OTP đã được gửi đến email của bạn!', 'success');
      } else {
        showToast(result?.message || 'Không thể gửi OTP', 'error');
      }
    } catch (error) {
      console.error('Error sending OTP:', error);
      showToast(error.message || 'Gửi OTP thất bại. Vui lòng thử lại!', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSignature = async () => {
    // Validate OTP
    if (!otpCode.trim()) {
      showToast('Vui lòng nhập mã OTP', 'warning');
      return;
    }

    if (otpCode.length !== 6) {
      showToast('Mã OTP phải có 6 chữ số', 'warning');
      return;
    }

    if (!otpId) {
      showToast('Không tìm thấy thông tin OTP', 'error');
      return;
    }

    try {
      setLoading(true);
      await onVerifyOtp(contract, otpId, otpCode, signature);
      
      // Success - show toast then close modal
      showToast('Ký hợp đồng thành công!', 'success');
      
      // Delay close to show success toast
      setTimeout(() => {
        handleClose();
        if (onSignatureComplete) {
          onSignatureComplete();
        }
      }, 1500);
    } catch (error) {
      console.error('Error verifying OTP:', error);
      showToast(error.message || 'Mã OTP không đúng. Vui lòng thử lại!', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleBackToSignature = () => {
    setStep(1);
    setOtpCode('');
    setOtpId(null);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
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
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {step === 1 ? 'Ký hợp đồng' : 'Xác thực OTP'}
            </Text>
            <TouchableOpacity onPress={handleClose}>
              <Ionicons name="close" size={28} color="#333" />
            </TouchableOpacity>
          </View>

          {/* Progress indicator */}
          <View style={styles.progressContainer}>
            <View style={[styles.progressStep, styles.progressStepActive]}>
              <Text style={styles.progressTextActive}>1</Text>
            </View>
            <View style={[styles.progressLine, step >= 2 && styles.progressLineActive]} />
            <View style={[styles.progressStep, step >= 2 && styles.progressStepActive]}>
              <Text style={step >= 2 ? styles.progressTextActive : styles.progressText}>2</Text>
            </View>
          </View>

          <ScrollView 
            ref={scrollViewRef}
            style={styles.modalBody} 
            showsVerticalScrollIndicator={false}
            scrollEnabled={!isDrawing}
            nestedScrollEnabled={true}
          >
            {step === 1 ? (
              // Step 1: Draw Signature
              <>
                <Text style={styles.instructions}>
                  Vui lòng ký tên bên dưới và nhập email để nhận mã OTP xác thực.
                </Text>

                {/* Signature Pad */}
                <View style={styles.signatureContainer}>
                  <SignaturePad
                    ref={signatureRef}
                    onSave={handleSignatureSave}
                    onClear={handleSignatureClear}
                    onBegin={() => setIsDrawing(true)}
                    onEnd={() => setIsDrawing(false)}
                  />
                </View>

                {signature && (
                  <View style={styles.signatureStatus}>
                    <Ionicons name="checkmark-circle" size={20} color="#34C759" />
                    <Text style={styles.signatureStatusText}>Đã lưu chữ ký</Text>
                  </View>
                )}

                {/* Email Input */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Địa chỉ Email</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name="mail-outline" size={20} color="#666" />
                    <TextInput
                      style={styles.input}
                      placeholder="Nhập email của bạn"
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
                    />
                  </View>
                </View>
              </>
            ) : (
              // Step 2: Enter OTP
              <>
                <Text style={styles.instructions}>
                  Chúng tôi đã gửi mã OTP 6 chữ số đến <Text style={styles.emailHighlight}>{email}</Text>.
                  Vui lòng nhập mã để hoàn tất việc ký.
                </Text>

                {/* OTP Input */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Mã OTP</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name="lock-closed-outline" size={20} color="#666" />
                    <TextInput
                      style={styles.input}
                      placeholder="Nhập mã OTP 6 chữ số"
                      value={otpCode}
                      onChangeText={setOtpCode}
                      keyboardType="number-pad"
                      maxLength={6}
                    />
                  </View>
                </View>

                {/* Back to signature */}
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={handleBackToSignature}
                >
                  <Ionicons name="arrow-back" size={16} color="#007AFF" />
                  <Text style={styles.backButtonText}>Thay đổi chữ ký hoặc email</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>

          {/* Footer */}
          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={handleClose}
            >
              <Text style={styles.cancelButtonText}>Hủy</Text>
            </TouchableOpacity>

            {step === 1 ? (
              <TouchableOpacity
                style={[styles.button, styles.continueButton, loading && styles.disabledButton]}
                onPress={handleContinueToOtp}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <>
                    <Text style={styles.continueButtonText}>Tiếp tục</Text>
                    <Ionicons name="arrow-forward" size={20} color="#FFF" />
                  </>
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.button, styles.confirmButton, loading && styles.disabledButton]}
                onPress={handleConfirmSignature}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={20} color="#FFF" />
                    <Text style={styles.confirmButtonText}>Xác nhận</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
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
    borderBottomColor: '#EEE',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    paddingHorizontal: 40,
  },
  progressStep: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E5E5E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressStepActive: {
    backgroundColor: '#007AFF',
  },
  progressText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#999',
  },
  progressTextActive: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
  },
  progressLine: {
    width: 60,
    height: 2,
    backgroundColor: '#E5E5E5',
    marginHorizontal: 8,
  },
  progressLineActive: {
    backgroundColor: '#007AFF',
  },
  modalBody: {
    padding: 20,
  },
  instructions: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    lineHeight: 20,
  },
  emailHighlight: {
    fontWeight: 'bold',
    color: '#007AFF',
  },
  signatureContainer: {
    marginBottom: 20,
  },
  signatureStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    padding: 10,
    backgroundColor: '#F0F9FF',
    borderRadius: 8,
  },
  signatureStatusText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#34C759',
    fontWeight: '500',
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
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F9F9F9',
  },
  input: {
    flex: 1,
    height: 45,
    marginLeft: 10,
    fontSize: 16,
    color: '#333',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  backButtonText: {
    marginLeft: 5,
    fontSize: 14,
    color: '#007AFF',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#EEE',
    gap: 10,
  },
  button: {
    flex: 1,
    height: 50,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  cancelButton: {
    backgroundColor: '#F5F5F5',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  continueButton: {
    backgroundColor: '#007AFF',
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  confirmButton: {
    backgroundColor: '#34C759',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  disabledButton: {
    opacity: 0.6,
  },
});
