import React, { useRef } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  StatusBar, 
  SafeAreaView,
  Dimensions
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';

const { width, height } = Dimensions.get('window');

export default function WelcomeScreen() {
  const router = useRouter();
  const animationRef = useRef<LottieView>(null);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4EBE1" />
      
      {/* 1. TOP HERO CANVAS: Soft warm background */}
      <LinearGradient
        colors={['#EADCCF', '#F4EBE1']}
        style={styles.topBackground}
      />

      {/* 2. CUSTOM LOTTIE ANIMATION CONTAINER (with perfectly centered background circle) */}
      <View style={styles.imageContainer}>
        {/* Centered background circle */}
        <View style={styles.topAmbientGlow} />
        
        <LottieView
          ref={animationRef}
          source={{ uri: 'https://lottie.host/2204f3fa-2f0c-47b6-9fbf-464ff15770a5/sEIXyWcdWz.lottie' }} 
          style={styles.lottieAnimation}
          autoPlay
          loop
          speed={1.0}
        />
      </View>

      {/* 3. BALANCED WHITE CARD CONTENT SHEET */}
      <View style={styles.bottomSheetCard}>
        {/* Decorative Wave/Curve Effect */}
        <View style={styles.waveCurveEffect} />

        <SafeAreaView style={styles.contentSafeArea}>
          
          {/* TEXT CONTENT */}
          <View style={styles.textWrapper}>
            <Text style={styles.mainHeading}>
              <Text style={styles.highlightText}>ToledoGo</Text>
            </Text>
            <Text style={styles.subHeading}>
              Discover and safely order authentic local native delicacies made straight from home kitchens in Toledo City.
            </Text>
          </View>

          {/* BUTTON ACTIONS */}
          <View style={styles.actionContainer}>
            <TouchableOpacity 
              style={styles.getStartedBtn}
              onPress={() => router.push('/register')}
              activeOpacity={0.85}
            >
              <Text style={styles.btnText}>GET STARTED</Text>
              <View style={styles.iconCircle}>
                <Ionicons name="arrow-forward" size={16} color="#A05C2C" />
              </View>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.loginSecondaryBtn}
              onPress={() => router.push('/login')}
              activeOpacity={0.7}
            >
              <Text style={styles.loginSecondaryText}>
                Already have an account? <Text style={styles.signInLink}>Sign In</Text>
              </Text>
            </TouchableOpacity>
          </View>

        </SafeAreaView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#FAFAFC' 
  },
  topBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: height * 0.6,
  },
  imageContainer: {
    position: 'absolute',
    top: height * 0.05,
    left: 0,
    right: 0,
    height: height * 0.48,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  topAmbientGlow: {
    position: 'absolute',
    width: width * 0.75,
    height: width * 0.75,
    borderRadius: (width * 0.75) / 2,
    backgroundColor: 'rgba(218, 197, 180, 0.45)',
    zIndex: -1,
  },
  lottieAnimation: {
    width: width * 0.8,
    height: width * 0.8,
    alignSelf: 'center',
  },
  bottomSheetCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: height * 0.45,
    backgroundColor: '#FAFAFC',
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    zIndex: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.04,
    shadowRadius: 20,
    elevation: 10,
  },
  waveCurveEffect: {
    position: 'absolute',
    top: -15,
    left: '10%',
    right: '10%',
    height: 30,
    backgroundColor: 'transparent',
    borderBottomWidth: 15,
    borderBottomColor: '#FAFAFC',
    borderRadius: 50,
  },
  contentSafeArea: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: 24,
    paddingBottom: 16,
  },
  textWrapper: {
    paddingHorizontal: 28,
    alignItems: 'center',
  },
  mainHeading: {
    fontSize: 52,
    fontWeight: '800',
    color: '#1A202C',
    lineHeight: 58, // Adjusted to match the larger 52px font size nicely
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  highlightText: {
    color: '#A05C2C',
  },
  subHeading: {
    fontSize: 14,
    color: '#718096',
    marginTop: 10,
    lineHeight: 20,
    fontWeight: '500',
    textAlign: 'center',
    paddingHorizontal: 6,
  },
  actionContainer: {
    alignItems: 'center', // 🌟 Centers the inner interactive components horizontally
    paddingHorizontal: 24,
    marginBottom: 10,
    gap: 2,
  },
  getStartedBtn: {
    backgroundColor: '#A05C2C',
    flexDirection: 'row',
    width: width * 0.8, // 🌟 Sets a deliberate width boundary so it remains centered nicely
    paddingVertical: 14,
    paddingLeft: 28,
    paddingRight: 14,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#A05C2C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginSecondaryBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%', // Ensures full touch-surface reliability
  },
  loginSecondaryText: {
    color: '#718096',
    fontSize: 14,
    fontWeight: '600',
  },
  signInLink: { 
    fontWeight: '800', 
    color: '#A05C2C',
  }
});