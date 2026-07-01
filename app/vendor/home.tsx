import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, StatusBar, Alert, Platform, LayoutAnimation, UIManager } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, SHADOWS } from '../../styles/globalStyles'; 
import { supabase } from '../../lib/supabase';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Order {
  id: string;
  customerName: string;
  status: string;
  total: number;
  items: any[];
  vendorName: string;
}

const CollapsibleOrderCard = ({ order, onStatusChange }: { order: Order, onStatusChange: (id: string, status: string) => void }) => {
  const [expanded, setExpanded] = useState(false);
  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  return (
    <View style={styles.orderCard}>
      <View style={styles.orderCardHeader}>
        <View>
          <Text style={styles.orderID}>ORD-{order.id.substring(0, 5).toUpperCase()}</Text>
          <Text style={styles.customerSub}>{order.customerName || 'Guest'}</Text>
        </View>
        <View style={[styles.statusPill, { backgroundColor: order.status === 'Preparing' ? '#FEF3C7' : '#DCFCE7' }]}>
          <Text style={[styles.statusPillText, { color: order.status === 'Preparing' ? '#B45309' : '#15803D' }]}>{order.status}</Text>
        </View>
      </View>
      <TouchableOpacity onPress={toggleExpand} activeOpacity={0.9}>
        <View style={styles.itemSummary}>
          <Text style={styles.summaryText}>{order.items?.[0]?.name || 'Item'}</Text>
        </View>
      </TouchableOpacity>
      <View style={styles.orderFooter}>
        <Text style={styles.orderTotalText}>₱{order.total}</Text>
        <TouchableOpacity style={styles.actionBtn} onPress={() => onStatusChange(order.id, order.status)}>
          <Text style={styles.actionBtnText}>{order.status === 'Preparing' ? 'Ready' : 'Complete'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default function VendorDashboard() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [businessName, setBusinessName] = useState("Loading...");
  const [ownerName, setOwnerName] = useState("User");

  useEffect(() => {
    const fetchData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const authUser = session?.user;
      if (!authUser) {
        const { data: userData } = await supabase.auth.getUser();
        if (!userData?.user) return;
      }

      const userId = authUser?.id || (await supabase.auth.getUser()).data?.user?.id;
      if (!userId) return;

      const [{ data: vendorRow }, { data: merchantRow }, { data: profileRow }] = await Promise.all([
        supabase.from('vendors').select('owner_name, store_name, description').eq('user_id', userId).maybeSingle(),
        supabase.from('merchants').select('business_name').eq('id', userId).maybeSingle(),
        supabase.from('profiles').select('name').eq('id', userId).maybeSingle()
      ]);

      const storeName = vendorRow?.store_name || merchantRow?.business_name || profileRow?.name || 'Kitchen';
      const ownerDisplayName = vendorRow?.owner_name || profileRow?.name || 'Vendor';
      setOwnerName(ownerDisplayName);
      setBusinessName(storeName);

      const { data: orderData } = await supabase
        .from('orders')
        .select('*')
        .eq('vendor_name', storeName)
        .order('created_at', { ascending: false });

      if (orderData) {
        setOrders(orderData.map((order) => ({
          id: order.id,
          customerName: order.customer_name || 'Guest',
          status: order.status || 'Preparing',
          total: Number(order.total_amount) || 0,
          items: Array.isArray(order.items) ? order.items : [],
          vendorName: order.vendor_name || storeName,
        })));
      }
    };

    fetchData();
  }, []);

  const handleStatusTransition = async (orderId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'Preparing' ? 'Ready' : 'Completed';
    const { error } = await supabase.from('orders').update({ status: nextStatus }).eq('id', orderId);
    if (!error) {
       // Refresh list locally
       setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: nextStatus } : o));
    }
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure?", [
      { text: "Cancel" }, 
      { text: "Logout", style: "destructive", onPress: async () => { 
        await supabase.auth.signOut();
        router.replace('/login'); 
      }}
    ]);
  };

  const activeOrders = useMemo(() => orders.filter(o => o.status !== 'Completed'), [orders]);
  const completedOrders = useMemo(() => orders.filter(o => o.status === 'Completed'), [orders]);
  const totalSales = useMemo(() => completedOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0), [completedOrders]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.welcomeText}>Hello, {ownerName}</Text>
            <Text style={styles.storeName}>{businessName}</Text>
          </View>
          <TouchableOpacity style={styles.logoutIconBtn} onPress={handleLogout}>
            <Feather name="log-out" size={20} color="#FFF" />
          </TouchableOpacity>
        </View>
      </View>
      
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.statsGrid}>
          <View style={[styles.mainStat, SHADOWS?.medium]}>
            <View style={styles.statIconCircle}><Feather name="trending-up" size={20} color={COLORS.primary} /></View>
            <Text style={styles.mainStatValue}>₱{totalSales.toLocaleString()}</Text>
            <Text style={styles.mainStatLabel}>Gross Revenue</Text>
          </View>
          <View style={styles.sideStats}>
            <View style={[styles.smallStat, { backgroundColor: COLORS.secondary }]}><Text style={styles.smallStatNum}>{activeOrders.length}</Text><Text style={styles.smallStatLabel}>Active</Text></View>
            <View style={[styles.smallStat, { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#EEE' }]}><Text style={[styles.smallStatNum, { color: COLORS.secondary }]}>{completedOrders.length}</Text><Text style={[styles.smallStatLabel, { color: '#888' }]}>Done</Text></View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Management Tools</Text>
        <View style={styles.toolGrid}>
          <TouchableOpacity style={styles.toolItem} onPress={() => router.push('/vendor/inventory')}><View style={[styles.toolIcon, { backgroundColor: '#EFEFFD' }]}><MaterialCommunityIcons name="layers-outline" size={24} color="#5C5CFF" /></View><Text style={styles.toolText}>Inventory</Text></TouchableOpacity>
          <TouchableOpacity style={styles.toolItem} onPress={() => router.push('/vendor/scanner')}><View style={[styles.toolIcon, { backgroundColor: '#FFF5F0' }]}><MaterialCommunityIcons name="qrcode-scan" size={24} color={COLORS.primary} /></View><Text style={styles.toolText}>Scanner</Text></TouchableOpacity>
          <TouchableOpacity style={styles.toolItem} onPress={() => router.push('/vendor/reports')}><View style={[styles.toolIcon, { backgroundColor: '#F0FDF4' }]}><Feather name="bar-chart-2" size={24} color="#22C55E" /></View><Text style={styles.toolText}>Reports</Text></TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Live Queue</Text>
        {activeOrders.map((order) => (
          <CollapsibleOrderCard key={order.id} order={order} onStatusChange={handleStatusTransition} />
        ))}
      </ScrollView>
    </View>
  );
}

// ... styles unchanged as requested

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBFCFE' },
  header: { backgroundColor: COLORS.secondary, paddingTop: 60, paddingBottom: 35, paddingHorizontal: 25, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  welcomeText: { color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: '600' },
  storeName: { color: '#FFF', fontSize: 28, fontWeight: '900', marginTop: 4 },
  logoutIconBtn: { padding: 10, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.1)' },
  content: { padding: 20 },
  statsGrid: { flexDirection: 'row', gap: 15, marginBottom: 30 },
  mainStat: { flex: 1.5, backgroundColor: '#FFF', padding: 20, borderRadius: 28, justifyContent: 'center' },
  statIconCircle: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#FFF5F0', justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  mainStatValue: { fontSize: 24, fontWeight: '900', color: COLORS.secondary },
  mainStatLabel: { fontSize: 12, color: '#888', fontWeight: '600', marginTop: 2 },
  sideStats: { flex: 1, gap: 10 },
  smallStat: { flex: 1, padding: 15, borderRadius: 20, justifyContent: 'center' },
  smallStatNum: { fontSize: 18, fontWeight: '900', color: '#FFF' },
  smallStatLabel: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', marginTop: 2, color: 'rgba(255,255,255,0.8)' },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: COLORS.secondary, marginBottom: 15 },
  toolGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 35 },
  toolItem: { alignItems: 'center', width: '30%' },
  toolIcon: { width: 60, height: 60, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  toolText: { fontSize: 12, fontWeight: '700', color: '#666' },
  orderCard: { backgroundColor: '#FFF', borderRadius: 28, padding: 20, marginBottom: 15, borderWidth: 1, borderColor: '#F0F0F0' },
  orderCardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  orderID: { fontSize: 15, fontWeight: '900', color: COLORS.secondary },
  customerSub: { fontSize: 13, color: '#888' },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusPillText: { fontSize: 10, fontWeight: '800' },
  itemSummary: { backgroundColor: '#FAFAFA', borderRadius: 15, padding: 12, marginBottom: 15 },
  summaryText: { fontSize: 14, color: COLORS.secondary, fontWeight: '600' },
  orderFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderTotalText: { fontSize: 20, fontWeight: '900', color: COLORS.secondary },
  actionBtn: { backgroundColor: COLORS.primary, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 15 },
  actionBtnText: { color: '#FFF', fontWeight: '800' }
});