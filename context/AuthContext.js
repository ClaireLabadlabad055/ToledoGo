import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUserProfile = async (userId) => {
    if (!userId) {
      setUserData(null);
      setLoading(false);
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;
      setUserData(data || null);
      return data || null;
    } catch (err) {
      console.error('Error fetching user profile rows:', err?.message || err);
      setUserData(null);
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initializeAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        await fetchUserProfile(currentUser.id);
      } else {
        setLoading(false);
      }
    };

    initializeAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setLoading(false);
        return;
      }

      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        await fetchUserProfile(currentUser.id);
      } else {
        setUserData(null);
        setLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const register = async (email, password, name, role, vendorInfo = {}) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { fullName: name } },
    });

    if (error) throw error;

    const user = data?.user ?? data?.session?.user;
    if (!user) {
      throw new Error('Registration succeeded but no user session was returned. Please verify your account and try again.');
    }

    const normalizedRole = typeof role === 'string' ? role.toLowerCase() : 'customer';
    const profilePayload = {
      id: user.id,
      name,
      email,
      role: normalizedRole,
      created_at: new Date().toISOString(),
    };

    const { error: profileError } = await supabase
      .from('profiles')
      .upsert([profilePayload], { onConflict: 'id' });

    if (profileError) throw profileError;

    let sessionUser = user;
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData?.session?.user) {
      sessionUser = sessionData.session.user;
    } else {
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (!signInError && signInData?.user) {
        sessionUser = signInData.user;
      }
    }

    if (normalizedRole === 'merchant') {
      const merchantPayload = {
        id: sessionUser.id,
        business_name: vendorInfo.businessName || name,
        delicacy_type: vendorInfo.delicacyType || null,
        barangay: vendorInfo.barangay || '',
        pickup_landmark: vendorInfo.pickupLandmark || '',
        landmark_details: vendorInfo.landmarkDetails || null,
      };

      const { error: merchantError } = await supabase
        .from('merchants')
        .upsert([merchantPayload], { onConflict: 'id' });

      if (merchantError) throw merchantError;

      const vendorPayload = {
        user_id: sessionUser.id,
        owner_name: name,
        store_name: vendorInfo.businessName || name,
        location: vendorInfo.barangay || '',
        description: vendorInfo.description || '',
        created_at: new Date().toISOString(),
      };

      const { error: vendorError } = await supabase
        .from('vendors')
        .upsert([vendorPayload], { onConflict: 'user_id' });

      if (vendorError) throw vendorError;
    }

    await fetchUserProfile(sessionUser.id);
    return { data, user: sessionUser, profile: profilePayload };
  };

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    const profile = await fetchUserProfile(data?.user?.id);
    return { ...data, profile };
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return (
    <AuthContext.Provider value={{ user, userData, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);