import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  SafeAreaView,
  Dimensions,
  Platform
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, SHADOWS } from '../../styles/globalStyles';
import { supabase } from '../../lib/supabase';

const { width } = Dimensions.get('window');

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState({ sales: '₱0', vendors: 0, orders: 0, users: 0 });
  const [recentVendors, setRecentVendors] = useState([]);

  useEffect(() => {
    const loadAdminData = async () => {
      try {
        const [{ count: userCount }, { count: vendorCount }, { count: orderCount }, { data: orderRows }, { data: vendorRows }] = await Promise.all([
          supabase.from('profiles').select('*', { count: 'exact', head: true }),
          supabase.from('vendors').select('*', { count: 'exact', head: true }),
          supabase.from('orders').select('*', { count: 'exact', head: true }),
          supabase.from('orders').select('total_amount'),
          supabase.from('vendors').select('store_name, location, created_at').order('created_at', { ascending: false }).limit(3)
        ]);

        const salesTotal = (orderRows || []).reduce((sum, row) => sum + Number(row.total_amount || 0), 0);
        setStats({
          sales: `₱${salesTotal.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          vendors: vendorCount || 0,
          orders: orderCount || 0,
          users: userCount || 0,
        });

        setRecentVendors((vendorRows || []).map((vendor) => ({
          id: vendor.store_name,
          name: vendor.store_name || 'Unnamed Vendor',
          status: 'Active',
          sales: '₱0',
          rating: 5.0,
          location: vendor.location || 'Toledo City'
        })));
      } catch (error) {
        console.error('Admin dashboard sync error:', error?.message || error);
      }
    };

    loadAdminData();
  }, []);

  const handleLogout = () => {
    router.replace('/login');
  };

  const platformStats = [
    { id: '1', label: 'Total Sales', value: stats.sales, icon: 'currency-php', color: '#4F46E5' },
    { id: '2', label: 'Active Vendors', value: stats.vendors.toString(), icon: 'storefront-outline', color: '#059669' },
    { id: '3', label: 'Total Orders', value: stats.orders.toString(), icon: 'shopping-outline', color: '#D97706' },
    { id: '4', label: 'New Users', value: stats.users.toString(), icon: 'account-plus-outline', color: '#7C3AED' },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />

      <View style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.adminTag}>System Administrator</Text>
              <Text style={styles.welcomeText}>Platform Overview</Text>
            </View>
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Feather name="log-out" size={20} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.statsGrid}>
          {platformStats.map((stat) => (
            <View key={stat.id} style={[styles.statCard, SHADOWS?.small]}>
              <View style={[styles.iconCircle, { backgroundColor: stat.color + '15' }]}>
                <MaterialCommunityIcons name={stat.icon} size={22} color={stat.color} />
              </View>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>System Control</Text>
        <View style={styles.actionRow}>
          <TouchableOpacity style={[styles.actionCard, SHADOWS?.small]} onPress={() => router.push('/admin/vendor')}>
            <View style={[styles.actionIcon, { backgroundColor: '#EEF2FF' }]}>
              <Feather name="users" size={24} color="#4F46E5" />
            </View>
            <Text style={styles.actionText}>Manage Vendors</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.actionCard, SHADOWS?.small]} onPress={() => router.push('/admin/approvals')}>
            <View style={[styles.actionIcon, { backgroundColor: '#FFF7ED' }]}>
              <Feather name="check-square" size={24} color="#D97706" />
            </View>
            <Text style={styles.actionText}>Approvals</Text>
            <View style={styles.badge}><Text style={styles.badgeText}>2</Text></View>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Top Performing Vendors</Text>
          <TouchableOpacity><Text style={styles.viewAll}>View All</Text></TouchableOpacity>
        </View>

        {recentVendors.map((vendor) => (
          <TouchableOpacity key={vendor.id} style={styles.vendorItem} onPress={() => router.push({ pathname: '/admin/vendor-details', params: { id: vendor.id, name: vendor.name } })}>
            <View style={styles.vendorInfo}>
              <View style={styles.vendorAvatar}>
                <Text style={styles.avatarText}>{vendor.name.charAt(0)}</Text>
              </View>
              <View>
                <Text style={styles.vendorNameText}>{vendor.name}</Text>
                <View style={styles.statusRow}>
                  <View style={[styles.statusDot, { backgroundColor: '#10B981' }]} />
                  <Text style={styles.statusText}>{vendor.location}</Text>
                </View>
              </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.vendorSales}>{vendor.sales}</Text>
              <Text style={styles.vendorRating}>⭐ {vendor.rating}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    backgroundColor: '#FFF',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 25,
    paddingVertical: 20,
  },
  adminTag: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 2
  },
  welcomeText: { fontSize: 24, fontWeight: '900', color: '#1E293B' },
  logoutBtn: { padding: 12, backgroundColor: '#FFF1F1', borderRadius: 14 },
  scrollContent: { padding: 20, paddingTop: 10 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 25 },
  statCard: {
    backgroundColor: '#FFF',
    width: (width - 55) / 2,
    padding: 20,
    borderRadius: 24,
    marginBottom: 15,
  },
  iconCircle: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  statValue: { fontSize: 20, fontWeight: '900', color: '#1E293B' },
  statLabel: { fontSize: 12, color: '#64748B', fontWeight: '700', marginTop: 2 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', marginBottom: 15 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, marginBottom: 15 },
  viewAll: { color: COLORS.primary, fontWeight: '800', fontSize: 13 },
  actionRow: { flexDirection: 'row', gap: 15, marginBottom: 35 },
  actionCard: { flex: 1, backgroundColor: '#FFF', padding: 22, borderRadius: 28, alignItems: 'center' },
  actionIcon: { width: 60, height: 60, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  actionText: { fontSize: 13, fontWeight: '900', color: '#334155' },
  badge: { position: 'absolute', top: 18, right: 18, backgroundColor: '#EF4444', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 10 },
  badgeText: { color: '#FFF', fontSize: 10, fontWeight: '900' },
  vendorItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 18,
    borderRadius: 22,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9'
  },
  vendorInfo: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  vendorAvatar: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 20, fontWeight: '900', color: COLORS.primary },
  vendorNameText: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  vendorSales: { fontSize: 16, fontWeight: '900', color: '#1E293B' },
  vendorRating: { fontSize: 12, color: '#64748B', marginTop: 3 }
});