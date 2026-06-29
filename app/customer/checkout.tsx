import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView, Alert, StatusBar } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { COLORS } from '../../styles/globalStyles';
import { useCart } from '../../context/CartContext';

interface CartItem {
  id: string | number;
  db_row_id?: number;
  name: string;
  price: string | number;
  qty?: number;
  quantity?: number;
  vendorName?: string;
  vendor_name?: string;
}

const MEETUP_POINTS = [
  { id: 'hub', name: 'Toledo Fresh Hub (Main)', description: 'S. Osmeña St, Poblacion, Toledo City', note: 'Open: 8:00 AM - 6:00 PM' },
  { id: 'gaisano', name: 'Gaisano Grand Toledo Mall', description: 'National Highway, Toledo City (Front Entrance)', note: 'Available: 10:00 AM - 7:00 PM' },
  { id: 'terminal', name: 'Toledo City Central Terminal', description: 'Poblacion, Toledo City (Near Waiting Lounge)', note: 'Available: 6:00 AM - 8:00 PM' },
  { id: 'shrine', name: 'St. John of Sahagun Parish Shrine', description: 'Rafols St, Toledo City', note: 'Available: 8:00 AM - 5:00 PM' },
];

export default function Checkout() {
  const router = useRouter();
  const { cartItems, placeOrder } = useCart(); 
  
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [selectedPoint, setSelectedPoint] = useState(MEETUP_POINTS[0]); 
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ✅ FIX: Explicitly cast the array as string[] to clear the map assignability diagnostic
  const vendorsInCart: string[] = Array.from(
    new Set((cartItems || []).map((item: CartItem) => item.vendorName || item.vendor_name || 'Independent Vendor'))
  );

  const subtotal = (cartItems || []).reduce(
    (sum: number, item: CartItem) => {
      const currentQty = Number(item.quantity || item.qty) || 1;
      const currentPrice = Number(item.price) || 0;
      return sum + (currentPrice * currentQty);
    }, 0
  );
  
  const deliveryFee = 0; 
  const total = subtotal + deliveryFee;

  const handlePlaceOrder = async () => {
    if (!cartItems || cartItems.length === 0) {
      Alert.alert("Empty Cart", "Your cart is empty!");
      return;
    }

    setIsSubmitting(true);

    try {
      const meetupLocationString = `Meetup: ${selectedPoint.name}`;
      const result = await placeOrder(meetupLocationString); 
      
      if (result && result.checkoutId) {
        router.replace({
          pathname: '/customer/OrderSuccess',
          params: { checkoutId: result.checkoutId } 
        });
      } else {
        Alert.alert("Error", "Could not process order. Please try again.");
      }
    } catch (error) {
      console.error("Order Error:", error);
      Alert.alert("Error", "Something went wrong during checkout.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={COLORS.secondary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* Meet-up Point Selector */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Meet-up Point</Text>
          
          <TouchableOpacity 
            style={styles.dropdownTrigger}
            onPress={() => setIsDropdownOpen(!isDropdownOpen)}
            activeOpacity={0.8}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.selectedPointName}>{selectedPoint.name}</Text>
              <Text style={styles.selectedPointDesc} numberOfLines={1}>{selectedPoint.description}</Text>
            </View>
            <Feather name={isDropdownOpen ? "chevron-up" : "chevron-down"} size={20} color={COLORS.secondary} />
          </TouchableOpacity>

          {isDropdownOpen && (
            <View style={styles.dropdownMenu}>
              {MEETUP_POINTS.map((point) => {
                const isSelected = point.id === selectedPoint.id;
                return (
                  <TouchableOpacity
                    key={point.id}
                    style={[styles.dropdownItem, isSelected && styles.dropdownItemActive]}
                    onPress={() => {
                      setSelectedPoint(point);
                      setIsDropdownOpen(false);
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemPointName, isSelected && { color: COLORS.primary }]}>
                        {point.name}
                      </Text>
                      <Text style={styles.itemPointDesc}>{point.description}</Text>
                      <Text style={styles.itemPointNote}>{point.note}</Text>
                    </View>
                    {isSelected && <Feather name="check" size={18} color={COLORS.primary} />}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Selected Location Details */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Feather name="map-pin" size={18} color={COLORS.primary} />
            <Text style={[styles.sectionTitle, { marginLeft: 8, marginBottom: 0 }]}>Selected Location Details</Text>
          </View>

          <View style={styles.addressCard}>
            <View style={styles.pickupInfo}>
              <Text style={styles.addressName}>{selectedPoint.name}</Text>
              <Text style={styles.addressText}>{selectedPoint.description}</Text>
              <Text style={styles.pickupNote}>
                <Feather name="clock" size={12} /> {selectedPoint.note}
              </Text>
            </View>
          </View>
        </View>

        {/* Payment Method */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Method</Text>
          <TouchableOpacity 
            style={[styles.payOption, paymentMethod === 'COD' && styles.payOptionActive]}
            onPress={() => setPaymentMethod('COD')}
          >
            <Feather name="dollar-sign" size={20} color={paymentMethod === 'COD' ? COLORS.primary : '#AAA'} />
            <Text style={styles.payText}>Pay upon Meet-up</Text>
            {paymentMethod === 'COD' && <Feather name="check-circle" size={18} color={COLORS.primary} />}
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.payOption, paymentMethod === 'GCash' && styles.payOptionActive]}
            onPress={() => setPaymentMethod('GCash')}
          >
            <Feather name="credit-card" size={20} color={paymentMethod === 'GCash' ? COLORS.primary : '#AAA'} />
            <Text style={styles.payText}>GCash / E-Wallet</Text>
            {paymentMethod === 'GCash' && <Feather name="check-circle" size={18} color={COLORS.primary} />}
          </TouchableOpacity>

          {paymentMethod === 'GCash' && (
            <View style={styles.qrContainer}>
              <Text style={styles.qrText}>Scan to Pay via GCash</Text>
              <View style={styles.qrWhiteBox}>
                <QRCode value="https://gcash.app/payment/toledo-fresh-hub" size={120} />
              </View>
              <Text style={styles.vendorName}>Vendor: Toledo Fresh Hub</Text>
              <Text style={styles.accountNumber}>0912 345 6789</Text>
            </View>
          )}
        </View>

        {/* Multi-Vendor Order Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Review Items</Text>
          {vendorsInCart.map((vendor: string) => {
            const vendorItems = (cartItems || []).filter(
              (i: CartItem) => (i.vendorName || i.vendor_name || 'Independent Vendor') === vendor
            );
            
            return (
              <View key={vendor} style={{ marginBottom: 15, borderBottomWidth: 1, borderBottomColor: '#F0F0F0', paddingBottom: 10 }}>
                <Text style={{ fontWeight: '800', color: COLORS.primary, fontSize: 13, marginBottom: 5 }}>📦 From: {vendor}</Text>
                {vendorItems.map((item: CartItem) => {
                  const itemQty = item.quantity || item.qty || 1;
                  const itemPrice = Number(item.price) || 0;
                  return (
                    <View key={item.id} style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>{itemQty}x {item.name}</Text>
                      <Text style={styles.summaryValue}>₱{(itemPrice * itemQty).toFixed(2)}</Text>
                    </View>
                  );
                })}
              </View>
            );
          })}
          
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>₱{subtotal.toFixed(2)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Handling / Meet-up Fee</Text>
            <Text style={[styles.summaryValue, { color: '#4CAF50' }]}>FREE</Text>
          </View>
          <View style={[styles.summaryRow, styles.totalDivider]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>₱{total.toFixed(2)}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Footer Panel */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={[
            styles.placeOrderBtn, 
            ((!cartItems || cartItems.length === 0) || isSubmitting) && { opacity: 0.5 }
          ]} 
          onPress={handlePlaceOrder}
          disabled={!cartItems || cartItems.length === 0 || isSubmitting}
        >
          <Text style={styles.placeOrderText}>
            {isSubmitting ? "Processing..." : `Confirm Order • ₱${total.toFixed(2)}`}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 20, alignItems: 'center', backgroundColor: '#FFF' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: COLORS.secondary },
  scrollContent: { padding: 20, paddingBottom: 160 },
  section: { marginBottom: 25 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.secondary, marginBottom: 10 },
  dropdownTrigger: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFF', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0', elevation: 1 },
  selectedPointName: { fontSize: 15, fontWeight: '700', color: COLORS.secondary },
  selectedPointDesc: { fontSize: 12, color: '#718096', marginTop: 2 },
  dropdownMenu: { backgroundColor: '#FFF', borderRadius: 16, marginTop: 8, borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden', elevation: 3 },
  dropdownItem: { flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: '#F7FAFC' },
  dropdownItemActive: { backgroundColor: '#FFF9F9' },
  itemPointName: { fontSize: 14, fontWeight: '700', color: COLORS.secondary },
  itemPointDesc: { fontSize: 12, color: '#4A5568', marginTop: 1 },
  itemPointNote: { fontSize: 11, color: '#A0AEC0', fontStyle: 'italic', marginTop: 2 },
  addressCard: { backgroundColor: '#FFF', padding: 15, borderRadius: 15, elevation: 2 },
  addressName: { fontWeight: '800', fontSize: 15, color: COLORS.secondary },
  addressText: { color: '#777', fontSize: 13, lineHeight: 18 },
  pickupInfo: { gap: 4 },
  pickupNote: { fontSize: 11, color: '#666', fontStyle: 'italic', marginTop: 5 },
  payOption: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', padding: 15, borderRadius: 15, marginBottom: 10 },
  payOptionActive: { borderColor: COLORS.primary, borderWidth: 1, backgroundColor: '#FFF9F9' },
  payText: { flex: 1, marginLeft: 15, fontWeight: '600', color: COLORS.secondary },
  qrContainer: { backgroundColor: '#FFF', padding: 20, borderRadius: 20, marginTop: 15, alignItems: 'center', borderWidth: 1, borderColor: '#E0E0E0', borderStyle: 'dashed' },
  qrWhiteBox: { padding: 10, backgroundColor: 'white', borderRadius: 10, elevation: 3 },
  qrText: { fontSize: 13, color: '#666', marginBottom: 15, textAlign: 'center' },
  vendorName: { marginTop: 15, fontWeight: '700', color: COLORS.secondary },
  accountNumber: { fontSize: 16, fontWeight: '800', color: COLORS.primary, marginTop: 5 },
  summaryCard: { backgroundColor: '#FFF', padding: 20, borderRadius: 20, elevation: 2 },
  summaryTitle: { fontSize: 16, fontWeight: '800', color: COLORS.secondary, marginBottom: 15 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryLabel: { color: '#777' },
  summaryValue: { fontWeight: '600', color: COLORS.secondary },
  totalDivider: { marginTop: 10, borderTopWidth: 1, borderTopColor: '#EEE', paddingTop: 10 },
  totalLabel: { fontSize: 18, fontWeight: '800', color: COLORS.secondary },
  totalValue: { fontSize: 18, fontWeight: '800', color: COLORS.primary },
  footer: { padding: 20, paddingBottom: 80, backgroundColor: '#FFF', borderTopLeftRadius: 30, borderTopRightRadius: 30, position: 'absolute', bottom: 0, left: 0, right: 0, elevation: 20 },
  placeOrderBtn: { backgroundColor: COLORS.secondary, padding: 20, borderRadius: 20, alignItems: 'center' },
  placeOrderText: { color: '#FFF', fontWeight: '800', fontSize: 16 },
});