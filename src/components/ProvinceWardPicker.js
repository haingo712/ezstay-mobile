import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getProvinces, getWardsByProvinceId } from '../services/locationService';

/**
 * Province and Ward Picker Component
 * Allows cascading selection: Province -> Ward
 */
export default function ProvinceWardPicker({
  selectedProvinceId,
  selectedProvinceName,
  selectedWardId,
  selectedWardName,
  onProvinceSelect,
  onWardSelect,
  editable = true,
}) {
  const [provinces, setProvinces] = useState([]);
  const [wards, setWards] = useState([]);
  const [showProvinceModal, setShowProvinceModal] = useState(false);
  const [showWardModal, setShowWardModal] = useState(false);
  const [provinceSearch, setProvinceSearch] = useState('');
  const [wardSearch, setWardSearch] = useState('');
  const [loading, setLoading] = useState(false);

  console.log('ProvinceWardPicker render:', { 
    editable, 
    selectedProvinceId, 
    selectedProvinceName,
    provincesCount: provinces.length 
  });

  // Load provinces from service
  useEffect(() => {
    loadProvinces();
  }, []);

  // Load wards when province changes
  useEffect(() => {
    if (selectedProvinceId) {
      loadWards(selectedProvinceId);
    } else {
      setWards([]);
    }
  }, [selectedProvinceId]);

  const loadProvinces = async () => {
    try {
      setLoading(true);
      const data = await getProvinces();
      console.log('Loaded provinces:', data.length);
      setProvinces(data);
    } catch (error) {
      console.error('Error loading provinces:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadWards = async (provinceId) => {
    try {
      setLoading(true);
      const data = await getWardsByProvinceId(provinceId);
      console.log(`Loaded wards for province ${provinceId}:`, data.length);
      setWards(data);
    } catch (error) {
      console.error('Error loading wards:', error);
      setWards([]);
    } finally {
      setLoading(false);
    }
  };

  const handleProvinceSelect = (province) => {
    console.log('Province selected:', province);
    console.log('Calling onProvinceSelect with:', province.code.toString(), province.name);
    onProvinceSelect(province.code.toString(), province.name);
    // Reset ward selection when province changes
    onWardSelect('', '');
    setShowProvinceModal(false);
    setProvinceSearch('');
  };

  const handleWardSelect = (ward) => {
    console.log('Ward selected:', ward);
    console.log('Calling onWardSelect with:', ward.code.toString(), ward.name);
    onWardSelect(ward.code.toString(), ward.name);
    setShowWardModal(false);
    setWardSearch('');
  };

  const filteredProvinces = provinces.filter(p =>
    p.name.toLowerCase().includes(provinceSearch.toLowerCase())
  );

  const filteredWards = wards.filter(w =>
    w.name.toLowerCase().includes(wardSearch.toLowerCase())
  );

  const renderPickerModal = (
    visible,
    onClose,
    items,
    onItemSelect,
    searchValue,
    onSearchChange,
    title
  ) => (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color="#9ca3af" />
            <TextInput
              style={styles.searchInput}
              value={searchValue}
              onChangeText={onSearchChange}
              placeholder={`Search ${title.toLowerCase()}...`}
              placeholderTextColor="#9ca3af"
            />
          </View>

          {loading ? (
            <ActivityIndicator size="large" color="#3b82f6" style={{ marginTop: 20 }} />
          ) : (
            <FlatList
              data={items}
              keyExtractor={(item) => item.code.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.listItem}
                  onPress={() => onItemSelect(item)}
                >
                  <Text style={styles.listItemText}>{item.name}</Text>
                  <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No results found</Text>
              }
            />
          )}
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      {/* Province Picker */}
      <View style={styles.pickerContainer}>
        <View style={styles.fieldLabel}>
          <Ionicons name="location-outline" size={20} color="#6b7280" />
          <Text style={styles.labelText}>Province/City</Text>
        </View>
        <TouchableOpacity
          style={[styles.picker, !editable && styles.pickerDisabled]}
          onPress={() => {
            console.log('Province picker clicked, editable:', editable);
            if (editable) {
              console.log('Opening province modal');
              setShowProvinceModal(true);
            }
          }}
          disabled={!editable}
        >
          <Text style={[styles.pickerText, !selectedProvinceName && styles.placeholderText]}>
            {selectedProvinceName || 'Select province/city'}
          </Text>
          {editable && <Ionicons name="chevron-down" size={20} color="#9ca3af" />}
        </TouchableOpacity>
      </View>

      {/* Ward Picker */}
      <View style={styles.pickerContainer}>
        <View style={styles.fieldLabel}>
          <Ionicons name="home-outline" size={20} color="#6b7280" />
          <Text style={styles.labelText}>District/Ward</Text>
        </View>
        <TouchableOpacity
          style={[
            styles.picker,
            (!editable || !selectedProvinceId) && styles.pickerDisabled
          ]}
          onPress={() => editable && selectedProvinceId && setShowWardModal(true)}
          disabled={!editable || !selectedProvinceId}
        >
          <Text style={[styles.pickerText, !selectedWardName && styles.placeholderText]}>
            {selectedWardName || (selectedProvinceId ? 'Select district/ward' : 'Select province first')}
          </Text>
          {editable && selectedProvinceId && (
            <Ionicons name="chevron-down" size={20} color="#9ca3af" />
          )}
        </TouchableOpacity>
      </View>

      {/* Province Modal */}
      {renderPickerModal(
        showProvinceModal,
        () => setShowProvinceModal(false),
        filteredProvinces,
        handleProvinceSelect,
        provinceSearch,
        setProvinceSearch,
        'Province/City'
      )}

      {/* Ward Modal */}
      {renderPickerModal(
        showWardModal,
        () => setShowWardModal(false),
        filteredWards,
        handleWardSelect,
        wardSearch,
        setWardSearch,
        'District/Ward'
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 20,
  },
  pickerContainer: {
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
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    backgroundColor: '#f9fafb',
  },
  pickerDisabled: {
    backgroundColor: '#f3f4f6',
    opacity: 0.6,
  },
  pickerText: {
    fontSize: 16,
    color: '#111827',
    flex: 1,
  },
  placeholderText: {
    color: '#9ca3af',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#f3f4f6',
    borderRadius: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  listItemText: {
    fontSize: 16,
    color: '#111827',
    flex: 1,
  },
  separator: {
    height: 1,
    backgroundColor: '#f3f4f6',
  },
  emptyText: {
    textAlign: 'center',
    color: '#9ca3af',
    marginTop: 20,
    fontSize: 14,
  },
});
