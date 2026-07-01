import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import * as ImagePicker from 'expo-image-picker';

const VendorContext = createContext();
const COVER_IMAGE_STORAGE_KEY = 'vendor-cover-image';

const resolveCoverImageUrl = async (value) => {
  if (!value || typeof value !== 'string') return null;
  if (value.startsWith('http://') || value.startsWith('https://')) return value;

  try {
    const { data: signedData, error: signedError } = await supabase.storage
      .from('store-images')
      .createSignedUrl(value, 60 * 60 * 24 * 7);

    if (!signedError && signedData?.signedUrl) return signedData.signedUrl;
  } catch (error) {
    console.error('Signed cover image lookup failed:', error);
  }

  try {
    const { data: publicData } = supabase.storage.from('store-images').getPublicUrl(value);
    return publicData?.publicUrl || null;
  } catch (error) {
    console.error('Public cover image lookup failed:', error);
    return null;
  }
};

export const VendorProvider = ({ children }) => {
  const [vendorProfile, setVendorProfile] = useState({
    id: null,
    name: 'Loading Shop...',
    description: '',
    location: '',
    coverImage: null,
    rating: '5.0',
    distance: '0.0 km',
    delivery_time: '15 mins',
  });
  const [loading, setLoading] = useState(true);

  const loadVendorProfile = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setVendorProfile((prev) => ({ ...prev, name: 'Loading Shop...' }));
        return;
      }

      const storageKey = `${COVER_IMAGE_STORAGE_KEY}:${user.id}`;
      const locallyStoredCover = await AsyncStorage.getItem(storageKey);

      const { data: vendorData, error } = await supabase
        .from('vendors')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (vendorData) {
        const storedCoverImage = vendorData.cover_image || vendorData.coverImage || vendorData.image_url || vendorData.image || locallyStoredCover || null;
        const resolvedCoverImage = storedCoverImage ? await resolveCoverImageUrl(storedCoverImage) : null;

        if (resolvedCoverImage) {
          await AsyncStorage.setItem(storageKey, resolvedCoverImage);
        }

        setVendorProfile((prev) => ({
          ...prev,
          id: vendorData.id,
          name: vendorData.store_name || prev.name,
          description: vendorData.description || '',
          location: vendorData.location || '',
          coverImage: resolvedCoverImage || storedCoverImage || null,
        }));
      } else if (locallyStoredCover) {
        setVendorProfile((prev) => ({ ...prev, coverImage: locallyStoredCover }));
      }
    } catch (error) {
      console.error('Error loading vendor profile:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const initializeVendorProfile = async () => {
      await loadVendorProfile();
      if (!isMounted) return;
    };

    initializeVendorProfile();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!isMounted) return;
      if (session?.user) {
        await loadVendorProfile();
      } else {
        setVendorProfile((prev) => ({ ...prev, name: 'Loading Shop...', description: '', location: '', coverImage: null }));
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const updateProfile = async (newData) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No user found');

      const dbPayload = {
        ...(newData.name !== undefined ? { store_name: newData.name } : {}),
        ...(newData.description !== undefined ? { description: newData.description } : {}),
        ...(newData.location !== undefined ? { location: newData.location } : {}),
        ...(newData.coverImage !== undefined ? { cover_image: newData.coverImage } : {}),
      };

      const { error } = await supabase
        .from('vendors')
        .upsert({ user_id: user.id, ...dbPayload }, { onConflict: 'user_id' });

      if (error) throw error;

      setVendorProfile((prev) => ({ ...prev, ...newData }));
      return true;
    } catch (error) {
      console.error('Failed updating profile:', error);
      return false;
    }
  };

  const uploadStoreImage = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No user found');

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });

      if (!result.canceled) {
        const imageAsset = result.assets?.[0];
        if (!imageAsset?.uri) throw new Error('Image data could not be read.');

        const response = await fetch(imageAsset.uri);
        const fileBlob = await response.blob();
        const filePath = `${user.id}/cover-${Date.now()}.jpg`;

        const { error: uploadError } = await supabase.storage
          .from('store-images')
          .upload(filePath, fileBlob, {
            contentType: 'image/jpeg',
            upsert: true,
          });

        if (uploadError) throw uploadError;

        let imageUrl = null;
        const { data: publicData } = supabase.storage.from('store-images').getPublicUrl(filePath);
        if (publicData?.publicUrl) {
          imageUrl = `${publicData.publicUrl}?t=${new Date().getTime()}`;
        } else {
          const { data: signedData, error: signedError } = await supabase.storage
            .from('store-images')
            .createSignedUrl(filePath, 60 * 60 * 24 * 7);

          if (signedError) throw signedError;
          imageUrl = signedData?.signedUrl || null;
        }

        if (!imageUrl) throw new Error('Unable to generate a displayable image URL.');

        const storageKey = `${COVER_IMAGE_STORAGE_KEY}:${user.id}`;
        await AsyncStorage.setItem(storageKey, imageUrl);
        await updateProfile({ coverImage: imageUrl });
        setVendorProfile((prev) => ({ ...prev, coverImage: imageUrl }));
        return imageUrl;
      }
    } catch (error) {
      console.error('UPLOAD ERROR:', error);
      throw error;
    }
  };

  return (
    <VendorContext.Provider
      value={{
        vendorProfile,
        updateProfile,
        loading,
        refreshProfile: loadVendorProfile,
        uploadStoreImage,
      }}
    >
      {children}
    </VendorContext.Provider>
  );
};

export const useVendor = () => useContext(VendorContext);