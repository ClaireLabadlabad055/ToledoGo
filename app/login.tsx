import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  StatusBar, 
  SafeAreaView, 
  KeyboardAvoidingView, 
  Platform,
  Alert,
  ScrollView,
  ActivityIndicator,
  Dimensions
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

const { width } = Dimensions.get('window');

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth(); 
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please enter both email and password.");
      return;
    }

    const lowerEmail = email.toLowerCase().trim();
    setLoading(true);

    try {
      const signInResult = await login(lowerEmail, password);
      const userId = signInResult?.user?.id ?? signInResult?.session?.user?.id;

      if (!userId) {
        throw new Error('Unable to determine authenticated user. Please make sure you have verified your email and try again.');
      }

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();

      if (profileError && profileError.code !== 'PGRST116') {
        throw profileError;
      }

      const role = profileData?.role?.toLowerCase?.() ?? 'customer';
      if (role === 'admin') {
        router.replace('/admin/home');
      } else if (role === 'merchant' || role === 'vendor') {
        router.replace('/vendor/home');
      } else {
        router.replace('/customer/home');
      }
    } catch (error: any) {
      Alert.alert('Login Failed', error.message || 'Invalid credentials provided.');
    } finally {
      setLoading(false);
    }
  };

  // Quick setup helper for your staging tests
  const triggerQuickMock = (type: 'admin' | 'merchant') => {
    if (type === 'admin') {
      setEmail('admin@toledogo.com');
      setPassword('admin123');
    } else {
      setEmail('merchant@toledogo.com');
      setPassword('merchant123');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9F9FB" />
      
      <TouchableOpacity 
        onPress={() => router.back()} 
        style={styles.floatingBackBtn}
        activeOpacity={0.6}
      >
        <Ionicons name="arrow-back" size={24} color="#1A202C" />
      </TouchableOpacity>

      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
          style={{ flex: 1 }}
        >
          <ScrollView 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContainer}
          >
            <View style={{ height: 110 }} />
              
            <View style={styles.header}>
              <Text style={styles.title}>Welcome Back</Text>
              <Text style={styles.subtitle}>Login to access your dashboard and explore Toledo.</Text>
              <View style={styles.brandLine} />
            </View>

            <View style={styles.form}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address</Text>
                <TextInput 
                  style={styles.cleanInput} 
                  placeholder="e.g. claire@gmail.com" 
                  placeholderTextColor="#A0AEC0"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <TextInput 
                  style={styles.cleanInput} 
                  placeholder="••••••••" 
                  placeholderTextColor="#A0AEC0"
                  secureTextEntry 
                  value={password}
                  onChangeText={setPassword}
                />
              </View>

              <TouchableOpacity 
                style={styles.forgotBtn}
                onPress={() => router.push('/forgot-password')}
              >
                <Text style={styles.forgotText}>Forgot Password?</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.submitBtn, { opacity: loading ? 0.7 : 1 }]} 
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitBtnText}>LOG IN</Text>
                )}
              </TouchableOpacity>

              {/* --- MOCK ACCOUNTS STAGING AREA --- */}
              <View style={styles.mockSection}>
                <Text style={styles.mockTitle}>Development Mock Accounts</Text>
                <View style={styles.mockGrid}>
                  <TouchableOpacity 
                    style={[styles.mockCard, { borderColor: '#E2E8F0' }]}
                    onPress={() => triggerQuickMock('admin')}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="shield-checkmark" size={18} color="#A05C2C" />
                    <Text style={styles.mockBtnText}>Admin Setup</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={[styles.mockCard, { borderColor: '#E2E8F0' }]}
                    onPress={() => triggerQuickMock('merchant')}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="storefront" size={18} color="#A05C2C" />
                    <Text style={styles.mockBtnText}>Merchant Setup</Text>
                  </TouchableOpacity>
                </View>
              </View>

            </View>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => router.push('/register')}>
                <Text style={styles.link}>Register Here</Text>
              </TouchableOpacity>
            </View>

          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F9FB' },
  floatingBackBtn: { position: 'absolute', top: Platform.OS === 'ios' ? 55 : 40, left: 16, zIndex: 9999, elevation: 99, padding: 12, backgroundColor: '#FFFFFF', borderRadius: 50, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 4 },
  scrollContainer: { paddingHorizontal: 24, paddingBottom: 30 },
  header: { marginBottom: 24, alignItems: 'flex-start' },
  title: { color: '#1A202C', fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: '#718096', fontSize: 14, marginTop: 6, lineHeight: 20 },
  brandLine: { width: 45, height: 3.5, backgroundColor: '#A05C2C', borderRadius: 2, marginTop: 12, alignSelf: 'flex-start' },
  form: { width: '100%' },
  inputGroup: { marginBottom: 14 },
  label: { color: '#2D3748', fontSize: 14, fontWeight: '700', marginBottom: 6, marginLeft: 2 },
  cleanInput: { backgroundColor: '#FFFFFF', padding: 15, borderRadius: 16, color: '#1A202C', fontSize: 15, borderWidth: 1, borderColor: '#E2E8F0' },
  forgotBtn: { alignSelf: 'flex-end', marginTop: 4 },
  forgotText: { color: '#A05C2C', fontWeight: '700', fontSize: 14 },
  submitBtn: { backgroundColor: '#A05C2C', paddingVertical: 16, borderRadius: 20, alignItems: 'center', marginTop: 24, shadowColor: '#A05C2C', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 4 },
  submitBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
  
  /* Mock Section UI */
  mockSection: { marginTop: 32, backgroundColor: '#FFFFFF', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#EDF2F7' },
  mockTitle: { fontSize: 13, fontWeight: '700', color: '#718096', marginBottom: 12, textAlign: 'center', letterSpacing: 0.3 },
  mockGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  mockCard: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 12, borderWidth: 1, backgroundColor: '#FAFAFC' },
  mockBtnText: { color: '#2D3748', fontSize: 13, fontWeight: '700' },

  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  footerText: { color: '#4A5568', fontSize: 14 },
  link: { color: '#A05C2C', fontWeight: '700', fontSize: 14 }
});