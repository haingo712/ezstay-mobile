import React, { useRef, useState, forwardRef, useImperativeHandle } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SignatureCanvas from 'react-native-signature-canvas';

const { width } = Dimensions.get('window');

const SignaturePad = forwardRef(({ onSave, onClear, onBegin, onEnd }, ref) => {
  const signatureRef = useRef(null);
  const [hasSignature, setHasSignature] = useState(false);

  useImperativeHandle(ref, () => ({
    clearSignature: handleClear,
  }));

  const handleSignature = (signature) => {
    console.log('📝 Signature captured');
    setHasSignature(true);
    if (onSave) {
      onSave(signature);
    }
  };

  const handleClear = () => {
    console.log(' Clearing signature');
    signatureRef.current?.clearSignature();
    setHasSignature(false);
    if (onClear) {
      onClear();
    }
  };

  const handleBegin = () => {
    console.log('✍️ Started drawing');
    if (onBegin) {
      onBegin();
    }
  };

  const handleEnd = () => {
    console.log('✍️ Stopped drawing');
    signatureRef.current?.readSignature();
    if (onEnd) {
      onEnd();
    }
  };

  const style = `.m-signature-pad {
    box-shadow: none;
    border: none;
  }
  .m-signature-pad--body {
    border: none;
  }
  .m-signature-pad--footer {
    display: none;
    margin: 0px;
  }
  body, html {
    width: 100%;
    height: 100%;
    touch-action: none;
  }
  canvas {
    touch-action: none;
  }`;

  return (
    <View style={styles.container}>
      <View style={styles.signatureContainer}>
        <SignatureCanvas
          ref={signatureRef}
          onOK={handleSignature}
          onBegin={handleBegin}
          onEnd={handleEnd}
          descriptionText=""
          clearText="Clear"
          confirmText="Save"
          webStyle={style}
          autoClear={false}
          imageType="image/png"
          style={styles.signature}
        />
      </View>

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={styles.clearButton}
          onPress={handleClear}
        >
          <Ionicons name="trash-outline" size={20} color="#FF3B30" />
          <Text style={styles.clearButtonText}>Xóa</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.saveButton}
          onPress={() => signatureRef.current?.readSignature()}
        >
          <Ionicons name="checkmark-circle" size={20} color="#FFF" />
          <Text style={styles.saveButtonText}>Lưu</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.hint}>Ký tên bằng ngón tay trong khung ở trên</Text>
    </View>
  );
});

export default SignaturePad;

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  signatureContainer: {
    width: '100%',
    height: 250,
    borderWidth: 2,
    borderColor: '#DDD',
    borderRadius: 8,
    borderStyle: 'dashed',
    backgroundColor: '#FFF',
    overflow: 'hidden',
  },
  signature: {
    width: '100%',
    height: '100%',
  },
  actionButtons: {
    flexDirection: 'row',
    marginTop: 15,
    gap: 10,
  },
  clearButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FF3B30',
    backgroundColor: '#FFF',
    gap: 6,
  },
  clearButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF3B30',
  },
  saveButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#34C759',
    gap: 6,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  hint: {
    marginTop: 10,
    textAlign: 'center',
    fontSize: 13,
    color: '#999',
  },
});
