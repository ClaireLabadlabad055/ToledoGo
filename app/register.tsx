import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  SafeAreaView, 
  KeyboardAvoidingView, 
  Platform, 
  StyleSheet, 
  StatusBar,
  Alert,
  Image,
  ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../styles/globalStyles';
import { indexStyles } from '../styles/indexStyles';

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth(); // Unified Supabase registration logic
  const [role, setRole] = useState<'customer' | 'merchant'>('customer');
  const [loading, setLoading] = useState(false);
  
  // Core States
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  
  // Merchant specific entries
  const [businessName, setBusinessName] = useState('');
  const [delicacyType, setDelicacyType] = useState('');
  const [barangay, setBarangay] = useState('');
  const [pickupLandmark, setPickupLandmark] = useState('');
  const [landmarkDetails, setLandmarkDetails] = useState('');
  const [verificationDoc, setVerificationDoc] = useState<string | null>(null);

  const pickDocument = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Permission Required", "ToGo needs access to your gallery to upload verification documents.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });
    if (!result.canceled) {
      setVerificationDoc(result.assets[0].uri);
    }
  };

  const handleRegister = async () => {
    if (!fullName || !email || !phone || !password) {
      Alert.alert("Missing Info", "Please fill in all core registration fields.");
      return;
    }

    if (role === 'merchant') {
      if (!businessName || !barangay || !pickupLandmark) {
        Alert.alert("Missing Kitchen Info", "Please provide your kitchen name, barangay, and public meeting landmark.");
        return;
      }
      if (!verificationDoc) {
        Alert.alert("Document Required", "Please upload a copy of your Barangay Clearance or Valid ID.");
        return;
      }
    }

    setLoading(true);
    try {
      const signUpResult = await register(email.trim(), password, fullName, role);
      const hasSession = !!signUpResult?.session;
      const landingRoute = role === 'merchant' ? '/vendor/home' : '/customer/home';

      if (!hasSession) {
        Alert.alert(
          'Registration Received',
          'Thank you! A confirmation email has been sent to your address. Please verify your account before logging in.',
          [{ text: 'Go to Login', onPress: () => router.replace('/login') }]
        );
        return;
      }

      if (role === 'merchant') {
        Alert.alert(
          'Application Received',
          'Your home business registration and documentation have been submitted for validation. Review takes up to 24 hours.',
          [{ text: 'Understood', onPress: () => router.replace(landingRoute) }]
        );
      } else {
        Alert.alert(
          'Welcome to ToGo!',
          'Account securely created. Remember, a 3-strike policy on missed pick-ups applies to safeguard home cooks.',
          [{ text: 'Get Started', onPress: () => router.replace(landingRoute) }]
        );
      }
    } catch (err: any) {
      Alert.alert('Registration Error', err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.mainContainer}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9F9FB" />
      
      <TouchableOpacity 
        onPress={() => router.back()} 
        style={styles.floatingBackBtn}
        activeOpacity={0.6}
      >
        <Ionicons name="arrow-back" size={26} color="#1A202C" />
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
            <View style={{ height: 80 }} />

            <View style={styles.headerSection}>
              <Text style={styles.titleText}>
                {role === 'merchant' ? "Register Home Kitchen" : "Create Account"}
              </Text>
              <Text style={styles.subtitleText}>
                {role === 'merchant' 
                  ? "Onboard your kitchen with secure neighborhood landmarks." 
                  : "Verify your identity to safely order local native delicacies."}
              </Text>
            </View>

            <Text style={styles.fieldLabel}>Register as:</Text>
            <View style={styles.roleContainer}>
              <TouchableOpacity 
                style={[styles.roleBtn, role === 'customer' && styles.activeRole]}
                onPress={() => setRole('customer')}
                activeOpacity={0.8}
              >
                <Ionicons name="person" size={18} color={role === 'customer' ? '#FFF' : '#4A5568'} />
                <Text style={[styles.roleText, role === 'customer' && { color: '#FFF' }]}>Customer</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.roleBtn, role === 'merchant' && styles.activeRole]}
                onPress={() => setRole('merchant')}
                activeOpacity={0.8}
              >
                <Ionicons name="restaurant" size={18} color={role === 'merchant' ? '#FFF' : '#4A5568'} />
                <Text style={[styles.roleText, role === 'merchant' && { color: '#FFF' }]}>Merchant</Text>
              </TouchableOpacity>
            </View>

            {/* Form Fields */}
            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>{role === 'merchant' ? "Owner's Full Name" : "Your Full Name"}</Text>
              <TextInput 
                style={styles.cleanInput} 
                placeholder="e.g. Claire" 
                placeholderTextColor="#A0AEC0"
                value={fullName}
                onChangeText={setFullName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>Email Address</Text>
              <TextInput 
                style={styles.cleanInput} 
                placeholder="claire@example.com" 
                placeholderTextColor="#A0AEC0"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>Mobile Number (11-digits)</Text>
              <TextInput 
                style={styles.cleanInput} 
                placeholder="e.g. 09123456789" 
                placeholderTextColor="#A0AEC0"
                keyboardType="phone-pad"
                maxLength={11}
                value={phone}
                onChangeText={setPhone}
              />
            </View>

            {role === 'merchant' && (
              <>
                <View style={styles.sectionDivider}>
                  <Text style={styles.sectionDividerText}>Home Business Profile</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.fieldLabel}>Home Business / Kitchen Name</Text>
                  <TextInput 
                    style={styles.cleanInput} 
                    placeholder="e.g. Claire's Homemade Pintos" 
                    placeholderTextColor="#A0AEC0"
                    value={businessName}
                    onChangeText={setBusinessName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.fieldLabel}>Specialized Delicacy Type</Text>
                  <TextInput 
                    style={styles.cleanInput} 
                    placeholder="e.g. Native Delicacies, Kakanin, Pastries" 
                    placeholderTextColor="#A0AEC0"
                    value={delicacyType}
                    onChangeText={setDelicacyType}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.fieldLabel}>Barangay (Within Toledo City)</Text>
                  <TextInput 
                    style={styles.cleanInput} 
                    placeholder="e.g. Poblacion, Ibo, Matabao" 
                    placeholderTextColor="#A0AEC0"
                    value={barangay}
                    onChangeText={setBarangay}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.fieldLabel}>Default Public Pick-Up Landmark (Security Buffer)</Text>
                  <TextInput 
                    style={styles.cleanInput} 
                    placeholder="e.g. Poblacion Barangay Hall Plaza" 
                    placeholderTextColor="#A0AEC0"
                    value={pickupLandmark}
                    onChangeText={setPickupLandmark}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.fieldLabel}>Specific Meet-up Details</Text>
                  <TextInput 
                    style={styles.cleanInput} 
                    placeholder="e.g. Waiting right beside the multi-purpose court gates" 
                    placeholderTextColor="#A0AEC0"
                    value={landmarkDetails}
                    onChangeText={setLandmarkDetails}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.fieldLabel}>Proof of Residency (Barangay Clearance / ID)</Text>
                  <Text style={styles.inputContextText}>
                    Required to verify physical presence within Toledo City to unlock market access.
                  </Text>
                  
                  <TouchableOpacity 
                    style={[styles.uploadBox, verificationDoc ? styles.uploadBoxActive : null]} 
                    onPress={pickDocument}
                    activeOpacity={0.7}
                  >
                    {verificationDoc ? (
                      <View style={styles.previewContainer}>
                        <Image source={{ uri: verificationDoc }} style={styles.imagePreview} />
                        <Text style={styles.uploadBoxTextSuccess}>Document Attached Successfully</Text>
                      </View>
                    ) : (
                      <>
                        <Ionicons name="cloud-upload-outline" size={28} color={COLORS.primary || '#3182CE'} />
                        <Text style={styles.uploadBoxText}>Upload Clearance or Government ID</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>Account Password</Text>
              <TextInput 
                style={styles.cleanInput} 
                placeholder="Minimum 8 characters" 
                placeholderTextColor="#A0AEC0"
                secureTextEntry 
                value={password}
                onChangeText={setPassword}
              />
            </View>

            <TouchableOpacity 
              style={[indexStyles.getStartedBtn, styles.submitBtnOverride, { opacity: loading ? 0.7 : 1 }]} 
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={indexStyles.btnText}>REGISTER SECURELY</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push('/login')}>
              <Text style={styles.footerLinkText}>
                Already have an account? <Text style={styles.footerLinkHighlight}>Sign In</Text>
              </Text>
            </TouchableOpacity>

          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: '#F9F9FB' },
  floatingBackBtn: { position: 'absolute', top: Platform.OS === 'ios' ? 55 : 40, left: 16, zIndex: 9999, elevation: 99, padding: 12, backgroundColor: '#FFFFFF', borderRadius: 50, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 4 },
  scrollContainer: { paddingHorizontal: 24, paddingTop: 20 },
  headerSection: { marginBottom: 24 },
  titleText: { fontSize: 28, fontWeight: '800', color: '#1A202C', letterSpacing: -0.5 },
  subtitleText: { fontSize: 14, color: '#718096', marginTop: 6, lineHeight: 20 },
  fieldLabel: { fontSize: 14, fontWeight: '600', color: '#2D3748', marginBottom: 6 },
  inputGroup: { marginBottom: 16 },
  cleanInput: { backgroundColor: '#FFFFFF', padding: 16, borderRadius: 14, color: '#1A202C', fontSize: 15, borderWidth: 1, borderColor: '#E2E8F0' },
  roleContainer: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  roleBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', gap: 8 },
  activeRole: { backgroundColor: COLORS.primary || '#3182CE', borderColor: COLORS.primary || '#3182CE' },
  roleText: { color: '#4A5568', fontWeight: '700', fontSize: 14 },
  sectionDivider: { marginTop: 16, marginBottom: 16, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', paddingBottom: 6 },
  sectionDividerText: { color: COLORS.primary || '#3182CE', fontWeight: '700', fontSize: 15, letterSpacing: 0.3 },
  inputContextText: { color: '#718096', fontSize: 12, marginBottom: 10, lineHeight: 16 },
  uploadBox: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#CBD5E0', borderRadius: 14, paddingVertical: 24, alignItems: 'center', justifyContent: 'center', gap: 8 },
  uploadBoxActive: { borderColor: '#38A169', backgroundColor: '#F0FDF4', borderStyle: 'solid' },
  uploadBoxText: { color: '#718096', fontSize: 13, fontWeight: '500' },
  uploadBoxTextSuccess: { color: '#38A169', fontSize: 13, fontWeight: '600', marginTop: 6 },
  previewContainer: { alignItems: 'center', justifyContent: 'center' },
  imagePreview: { width: 120, height: 80, borderRadius: 8, resizeMode: 'cover', borderWidth: 1, borderColor: '#E2E8F0' },
  submitBtnOverride: { marginTop: 20, shadowColor: COLORS.primary || '#3182CE', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 4 },
  footerLinkText: { color: '#4A5568', textAlign: 'center', marginTop: 20, marginBottom: 40, fontSize: 14 },
  footerLinkHighlight: { fontWeight: '700', color: COLORS.primary || '#3182CE' }
});