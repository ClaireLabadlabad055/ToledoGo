import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { supabase } from '../../lib/supabase';
import { COLORS } from '../../styles/globalStyles';

export default function VendorProfileEdit() {
  const [vendorData, setVendorData] = useState({ name: '', location: '', landmark: '', description: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadVendor = async () => {
      try {
        setLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data, error } = await supabase
          .from('vendors')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          setVendorData({
            name: data.store_name || '',
            location: data.location || '',
            landmark: '',
            description: data.description || '',
          });
        }
      } catch (error) {
        console.error('Failed loading vendor profile:', error);
        Alert.alert('Error', 'Could not load your store information.');
      } finally {
        setLoading(false);
      }
    };

    loadVendor();
  }, []);

  const handleUpdate = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Please sign in again to save your profile.');

      const payload = {
        user_id: user.id,
        store_name: vendorData.name.trim() || null,
        location: vendorData.location.trim() || null,
        description: [vendorData.description, vendorData.landmark].filter(Boolean).join(' • ') || null,
      };

      const { error } = await supabase.from('vendors').upsert([payload], { onConflict: 'user_id' });
      if (error) throw error;

      Alert.alert('Saved', 'Store details were updated successfully.');
    } catch (error) {
      console.error('Failed updating vendor profile:', error);
      Alert.alert('Error', 'Unable to save your changes right now.');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>Edit Store Details</Text>
      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} />
      ) : (
        <View>
          <TextInput
            style={styles.input}
            placeholder="Store Name"
            value={vendorData.name}
            onChangeText={(t) => setVendorData({ ...vendorData, name: t })}
          />
          <TextInput
            style={styles.input}
            placeholder="Address"
            value={vendorData.location}
            onChangeText={(t) => setVendorData({ ...vendorData, location: t })}
          />
          <TextInput
            style={styles.input}
            placeholder="Meet-up/Landmark"
            value={vendorData.landmark}
            onChangeText={(t) => setVendorData({ ...vendorData, landmark: t })}
          />
          <TextInput
            style={styles.input}
            placeholder="Store Description"
            value={vendorData.description}
            onChangeText={(t) => setVendorData({ ...vendorData, description: t })}
          />
          <TouchableOpacity style={styles.saveBtn} onPress={handleUpdate}>
            <Text style={styles.saveBtnText}>Save Changes</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#FBFBFB' },
  header: { fontSize: 22, fontWeight: '800', marginBottom: 20, color: '#333' },
  input: { backgroundColor: '#FFF', padding: 15, borderRadius: 12, marginBottom: 15, borderWidth: 1, borderColor: '#EEE' },
  saveBtn: { backgroundColor: COLORS.primary, padding: 18, borderRadius: 15, alignItems: 'center' },
  saveBtnText: { color: '#FFF', fontWeight: 'bold' },
});