import React, { createContext, useState, useContext, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const VendorContext = createContext();

export const VendorProvider = ({ children }) => {
  const [vendorProfile, setVendorProfile] = useState({
    id: null,
    name: "Loading Shop...",
    description: "",
    location: "",
    coverImage: null,
    rating: "5.0",
    distance: "0.0 km",
    delivery_time: "15 mins"
  });
  const [loading, setLoading] = useState(true);

  // Function to load profile safely without .single()
  const loadVendorProfile = async () => {
    try {
      setLoading(true);

      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;

      if (user) {
        // Query as an array to avoid coercion errors if record is missing or duplicate
        const { data, error } = await supabase
          .from('vendors')
          .select('*')
          .eq('user_id', user.id);

        if (error) throw error;

        // Use the first record if it exists
        if (data && data.length > 0) {
          const v = data[0];
          setVendorProfile({
            id: v.id,
            name: v.name || "Unnamed Shop",
            description: v.description || "",
            location: v.location || "Toledo City, Cebu",
            coverImage: v.cover_image || null,
            rating: v.rating?.toString() || "5.0",
            distance: v.distance || "0.0 km",
            delivery_time: v.delivery_time || "15 mins"
          });
        } else {
          console.log("No vendor profile found for this user.");
        }
      }
    } catch (error) {
      console.error("Error loading vendor profile:", error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVendorProfile();
  }, []);

  const updateProfile = async (newData) => {
    try {
      if (!vendorProfile.id) {
        throw new Error("No active vendor ID found to update.");
      }

      const dbPayload = {
        name: newData.name,
        description: newData.description,
        location: newData.location,
        cover_image: newData.coverImage,
      };

      const { error } = await supabase
        .from('vendors')
        .update(dbPayload)
        .eq('id', vendorProfile.id);

      if (error) throw error;

      setVendorProfile((prev) => ({ ...prev, ...newData }));
      return true;
    } catch (error) {
      console.error("Failed updating profile:", error.message);
      return false;
    }
  };

  return (
    <VendorContext.Provider value={{ vendorProfile, updateProfile, loading, refreshProfile: loadVendorProfile }}>
      {children}
    </VendorContext.Provider>
  );
};

export const useVendor = () => useContext(VendorContext);