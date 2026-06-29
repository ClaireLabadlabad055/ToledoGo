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
  ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../lib/supabase'; 

export default function ForgotPasswordScreen() {
  const router = useRouter();
  
  // Form States
  const [email, setEmail] = useState('');
  const [token, setToken] = useState(''); // Stores the 6-digit email code
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  // UI Screen States: 'EMAIL' -> 'VERIFY' -> 'RESET'
  const [step, setStep] = useState<'EMAIL' | 'VERIFY' | 'RESET'>('EMAIL'); 

  // STEP 1: Request 6-Digit Password Reset Code
  const handleSendResetEmail = async () => {
    if (!email.trim()) {
      Alert.alert("Error", "Please enter your email address.");
      return;
    }

    const cleanEmail = email.toLowerCase().trim();
    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
      if (error) throw error;

      Alert.alert("Code Sent", "Please check your email inbox for a 6-digit verification code.");
      setStep('VERIFY'); // Move to token verification step
    } catch (error: any) {
      Alert.alert("Request Failed", error.message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: Verify the Code to Establish an Authenticated Session Natively
  const handleVerifyCode = async () => {
    if (!token.trim() || token.length < 6) {
      Alert.alert("Error", "Please enter the valid 6-digit token sent to your email.");
      return;
    }

    setLoading(true);

    try {
      // Natively verifies the code without needing any deep linking strings!
      const { error } = await supabase.auth.verifyOtp({
        email: email.toLowerCase().trim(),
        token: token.trim(),
        type: 'recovery',
      });

      if (error) throw error;

      // Token is valid! A session is now securely active in the app background.
      setStep('RESET'); 
    } catch (error: any) {
      Alert.alert("Verification Failed", error.message || "Invalid or expired token code.");
    } finally {
      setLoading(false);
    }
  };

  // STEP 3: Securely Change Password Natively
  const handleUpdatePassword = async () => {
    if (!newPassword.trim() || newPassword.length < 6) {
      Alert.alert("Error", "Your new password must be at least 6 characters long.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      // Log out to flush local storage token states cleanly
      await supabase.auth.signOut();

      Alert.alert("Success!", "Your password has been updated. Redirecting to login.", [
        { text: "OK", onPress: () => router.replace('/login') }
      ]);
    } catch (error: any) {
      Alert.alert("Failed", error.message || "Session expired. Please request a new code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9F9FB" />
      
      <TouchableOpacity 
        onPress={() => {
          if (step === 'RESET') setStep('VERIFY');
          else if (step === 'VERIFY') setStep('EMAIL');
          else router.back();
        }} 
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
            <View style={{ height: 170 }} />
              
            <View style={styles.header}>
              <Text style={styles.title}>
                {step === 'EMAIL' && "Forgot Password"}
                {step === 'VERIFY' && "Verify Code"}
                {step === 'RESET' && "Reset Credentials"}
              </Text>
              <Text style={styles.subtitle}>
                {step === 'EMAIL' && "Enter your registered email address and we'll send a 6-digit recovery code."}
                {step === 'VERIFY' && `Enter the secure verification code sent to ${email}.`}
                {step === 'RESET' && "Enter your secure new password details below to update your account."}
              </Text>
              <View style={styles.brandLine} />
            </View>

            <View style={styles.form}>
              {/* STAGE 1: ENTER EMAIL */}
              {step === 'EMAIL' && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Email Address</Text>
                    <TextInput 
                      style={styles.cleanInput} 
                      placeholder="e.g. user@gmail.com" 
                      placeholderTextColor="#A0AEC0"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      value={email}
                      onChangeText={setEmail}
                    />
                  </View>

                  <TouchableOpacity 
                    style={[styles.submitBtn, { opacity: loading ? 0.7 : 1 }]} 
                    onPress={handleSendResetEmail}
                    disabled={loading}
                    activeOpacity={0.8}
                  >
                    {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitBtnText}>SEND CODE</Text>}
                  </TouchableOpacity>
                </>
              )}

              {/* STAGE 2: ENTER OTP TOKEN */}
              {step === 'VERIFY' && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>6-Digit Secure Code</Text>
                    <TextInput 
                      style={styles.cleanInput} 
                      placeholder="123456" 
                      placeholderTextColor="#A0AEC0"
                      keyboardType="number-pad"
                      maxLength={6}
                      autoCapitalize="none"
                      value={token}
                      onChangeText={setToken}
                    />
                  </View>

                  <TouchableOpacity 
                    style={[styles.submitBtn, { opacity: loading ? 0.7 : 1 }]} 
                    onPress={handleVerifyCode}
                    disabled={loading}
                    activeOpacity={0.8}
                  >
                    {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitBtnText}>VERIFY CODE</Text>}
                  </TouchableOpacity>
                </>
              )}

              {/* STAGE 3: ENTER NEW PASSWORD */}
              {step === 'RESET' && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>New Password</Text>
                    <TextInput 
                      style={styles.cleanInput} 
                      placeholder="••••••••" 
                      placeholderTextColor="#A0AEC0"
                      secureTextEntry 
                      autoCapitalize="none"
                      value={newPassword}
                      onChangeText={setNewPassword}
                    />
                  </View>

                  <TouchableOpacity 
                    style={[styles.submitBtn, { opacity: loading ? 0.7 : 1 }]} 
                    onPress={handleUpdatePassword}
                    disabled={loading}
                    activeOpacity={0.8}
                  >
                    {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitBtnText}>UPDATE PASSWORD</Text>}
                  </TouchableOpacity>
                </>
              )}
            </View>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Remember your password? </Text>
              <TouchableOpacity onPress={() => router.replace('/login')}>
                <Text style={styles.link}>Login Here</Text>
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
  submitBtn: { backgroundColor: '#A05C2C', paddingVertical: 16, borderRadius: 20, alignItems: 'center', marginTop: 24, shadowColor: '#A05C2C', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 4 },
  submitBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  footerText: { color: '#4A5568', fontSize: 14 },
  link: { color: '#A05C2C', fontWeight: '700', fontSize: 14 }
});