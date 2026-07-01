import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, TextInput, SafeAreaView, StatusBar, StyleSheet, Dimensions, Modal, ActivityIndicator } from 'react-native';
import { Feather, Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { COLORS } from '../../styles/globalStyles';
import { useCart } from '../../context/CartContext'; 
import { useProducts } from '../../context/ProductContext'; 

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.45;

const CATEGORIES = ['All Vendors', 'Snacks', 'Sweets', 'Beverages', 'Meals'];

// ✅ FIX: Added explicit index signature to prevent key element lookup failures (Line 220 error)
const CAT_ICONS: { [key: string]: any } = {
  'All Vendors': 'grid-outline',
  'Snacks': 'fast-food-outline',
  'Sweets': 'ice-cream-outline',
  'Beverages': 'beer-outline',
  'Meals': 'restaurant-outline'
};

// ✅ FIX: Typed structural binding elements explicitly (Line 24 error)
interface VendorCardProps {
  item: any;
  onOpen: () => void;
}

const VendorCard = ({ item, onOpen }: VendorCardProps) => {
  const displayImage = typeof item.image === 'string' && item.image ? { uri: item.image } : require('../../assets/images/cst.jpg');

  return (
    <TouchableOpacity style={styles.vendorCardVertical} onPress={onOpen}>
      <Image source={displayImage} style={styles.vendorLargeImage} />
      <View style={styles.ratingBadgeFloating}>
        <Ionicons name="star" size={14} color="#FFD700" />
        <Text style={styles.ratingBadgeText}>{item.rating || '5.0'}</Text>
      </View>
      <View style={styles.vendorInfoContent}>
        <View style={styles.vendorTitleRow}>
          <Text style={styles.vendorNameLarge} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.vendorPriceRange}>₱₱</Text>
        </View>
        <Text style={styles.vendorCategorySubtitle}>{item.category || 'Local Delicacies'}</Text>
        <View style={styles.vendorMetaRow}>
          <View style={styles.metaItem}>
            <Feather name="clock" size={14} color={COLORS.primary} />
            <Text style={styles.metaText}>20-30 min</Text>
          </View>
          <View style={styles.metaItem}>
            <Feather name="map-pin" size={14} color="#777" />
            <Text style={styles.metaText}>{item.distance || 'Toledo City'}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ✅ FIX: Typed structural binding elements explicitly (Line 57 error)
interface ProductCardProps {
  item: any;
  onPress: (product: any) => void;
}

const ProductCard = ({ item, onPress }: ProductCardProps) => {
  const { addToCart } = useCart();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handleAdd = () => {
    scale.value = withTiming(1.1, { duration: 150 }, () => {
      scale.value = withTiming(1, { duration: 150 });
    });
    addToCart({ 
      id: item.id,
      name: item.name,
      price: item.price,
      vendorName: item.vendorName || item.vendor_name || 'Independent Vendor'
    });
  };

  const renderImg = () => {
    if (typeof item.img === 'string') return { uri: item.img };
    if (typeof item.image === 'string') return { uri: item.image };
    if (typeof item.img === 'number') return item.img;
    return require('../../assets/images/octo.png');
  };

  return (
    <Animated.View style={[styles.popularCard, animatedStyle]}>
      <TouchableOpacity onPress={() => onPress(item)}>
        <Image source={renderImg()} style={styles.popularItemImg} />
      </TouchableOpacity>
      <View style={styles.popularCardContent}>
        <TouchableOpacity onPress={() => onPress(item)}>
          <Text style={styles.popularItemName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.popularItemDesc} numberOfLines={1}>{item.desc || item.description || "A local favorite!"}</Text>
        </TouchableOpacity>
        <View style={styles.priceRow}>
          <Text style={styles.popularItemPrice}>₱{Number(item.price).toFixed(2)}</Text>
          <TouchableOpacity onPress={handleAdd} style={styles.addToCartSmallBtn}>
            <Ionicons name="add" size={18} color="#FFF" />
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
};

export default function UserDashboard() {
  const { userProfile, addToCart } = useCart();
  const { products, loading } = useProducts(); 
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('All Vendors');
  const [searchQuery, setSearchQuery] = useState('');
  
  // ✅ FIX: Declared precise generic signature context instead of implicit never rules (Lines 290-301 fix)
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null); 

  // ✅ FIX: Explicit array signature parameter annotations applied to eliminate implicit 'any' bindings
  const VENDORS = useMemo(() => {
    if (!products || products.length === 0) return [];
    
    const uniqueVendorsMap = new Map();
    
    products.forEach((product: any) => {
      const vendorName = product.vendorName || product.vendor_name || 'Independent Vendor';
      const vendorKey = product.vendorId ? String(product.vendorId) : vendorName;
      if (!uniqueVendorsMap.has(vendorKey)) {
        uniqueVendorsMap.set(vendorKey, {
          id: product.vendorId ? String(product.vendorId) : `v-${vendorName.replace(/\s+/g, '-').toLowerCase()}`,
          name: vendorName,
          category: product.category || 'Local Vendor',
          categoryType: product.category || 'Snacks',
          rating: '5.0',
          distance: '0.5km',
          image: product.image || product.img || null
        });
      }
    });

    return Array.from(uniqueVendorsMap.values());
  }, [products]);

  const filteredVendors = useMemo(() => {
    return VENDORS.filter((vendor: any) => {
      const matchesTab = activeTab === 'All Vendors' || vendor.categoryType === activeTab;
      const matchesSearch = vendor.name?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesTab && matchesSearch;
    });
  }, [VENDORS, activeTab, searchQuery]);

  const filteredProducts = useMemo(() => {
    return (products || []).filter((item: any) => {
      const itemCategory = item.category || item.itemTag || '';
      const matchesTab = activeTab === 'All Vendors' || itemCategory.toLowerCase() === activeTab.toLowerCase();
      const matchesSearch = item.name?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesTab && matchesSearch;
    });
  }, [products, activeTab, searchQuery]);

  const firstName = userProfile?.name ? userProfile.name.split(' ')[0] : 'Claire';

  const resolveModalImg = (item: any) => {
    if (!item) return require('../../assets/images/octo.png');
    const imageSource = item.image || item.img;
    if (typeof imageSource === 'string') return { uri: imageSource };
    if (typeof imageSource === 'number') return imageSource;
    return require('../../assets/images/octo.png');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* --- HEADER --- */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity><Ionicons name="menu-outline" size={28} color={COLORS.secondary} /></TouchableOpacity>
          <View style={styles.locationContainer}>
            <MaterialIcons name="location-pin" size={14} color={COLORS.secondary} />
            <Text style={styles.locationText} numberOfLines={1}>{userProfile?.address || 'Toledo City, Cebu'}</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/customer/profile')}>
             <View style={styles.profilePlaceholder}><Text style={styles.profileInitial}>{firstName[0]}</Text></View>
          </TouchableOpacity>
        </View>
        <Text style={styles.welcomeText}>Hi {firstName}, <Text style={styles.orderLabelText}>Don&apos;t Wait, Order Your Food!</Text></Text>
      </View>

      {/* --- REFRESH MONITOR LOADER --- */}
      {loading ? (
        <View style={styles.centeredLoader}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading delicious options...</Text>
        </View>
      ) : (
        <ScrollView 
          showsVerticalScrollIndicator={false} 
          contentContainerStyle={[styles.mainScroll, { paddingBottom: 120 }]}
        >
          
          {/* --- SEARCH BAR --- */}
          <View style={styles.searchBar}>
            <Feather name="search" size={20} color="#AAA" />
            <TextInput 
              placeholder="Search delicacies..." 
              style={styles.searchInput} 
              value={searchQuery} 
              onChangeText={setSearchQuery} 
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color="#CCC" />
              </TouchableOpacity>
            )}
          </View>

          {/* --- CATEGORIES --- */}
          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Categories</Text></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesList}>
            {CATEGORIES.map(cat => (
              <TouchableOpacity key={cat} onPress={() => setActiveTab(cat)} style={styles.categoryCard}>
                <View style={[styles.categoryIconBg, activeTab === cat && styles.categoryIconBgActive]}>
                  <Ionicons name={CAT_ICONS[cat]} size={24} color={activeTab === cat ? "#FFF" : COLORS.secondary} />
                </View>
                <Text style={[styles.categoryName, activeTab === cat && styles.categoryNameActive]}>{cat.split(' ')[0]}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* --- POPULAR ITEMS --- */}
          {filteredProducts.length > 0 && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  {activeTab === 'All Vendors' ? '🔥 Popular Items' : `Delicious ${activeTab}`}
                </Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.popularScroll}>
                {filteredProducts.map((item: any) => (
                  <ProductCard key={item.id} item={item} onPress={setSelectedProduct} />
                ))}
              </ScrollView>
            </>
          )}

          {/* --- NEARBY VENDORS --- */}
          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Nearby Vendors</Text></View>
          {filteredVendors.length > 0 ? (
            filteredVendors.map((vendor: any) => (
              <VendorCard 
                key={vendor.id} 
                item={vendor} 
                onOpen={() => router.push({ 
                  pathname: '/customer/VendorDetails', 
                  params: { 
                    id: vendor.id,
                    name: vendor.name,
                    category: vendor.category,
                    image: typeof vendor.image === 'string' ? vendor.image : ''
                  } 
                })} 
              />
            ))
          ) : (
            <View style={styles.emptyContainer}>
               <Text style={styles.emptyText}>No vendors found</Text>
            </View>
          )}
        </ScrollView>
      )}

      {/* --- PRODUCT DETAILS MODAL CONTAINER --- */}
      <Modal visible={!!selectedProduct} animationType="fade" transparent={false}>
        <SafeAreaView style={styles.cleanModalContainer}>
          {selectedProduct && (
            <View style={{ flex: 1 }}>
              <View style={styles.modalHeaderMinimal}>
                <TouchableOpacity onPress={() => setSelectedProduct(null)}>
                  <Ionicons name="chevron-back" size={28} color={COLORS.secondary} />
                </TouchableOpacity>
                <Text style={styles.modalHeaderTitle}>Product Details</Text>
                <TouchableOpacity><Feather name="heart" size={22} color={COLORS.primary} /></TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
                <Image 
                  source={resolveModalImg(selectedProduct)} 
                  style={styles.modalImageLarge} 
                  resizeMode="cover"
                />
                <View style={styles.modalDetailsContent}>
                  <View style={styles.modalPriceRow}>
                    <Text style={styles.modalNameLarge} numberOfLines={2}>{selectedProduct.name}</Text>
                    <Text style={styles.modalPriceLarge}>₱{Number(selectedProduct.price).toFixed(2)}</Text>
                  </View>
                  <Text style={styles.modalVendorName}>{selectedProduct.vendorName || selectedProduct.vendor_name || "Independent Vendor"}</Text>
                  
                  <View style={styles.modalBadgeRow}>
                    {selectedProduct.itemTag && <View style={styles.tagBadge}><Text style={styles.tagText}>{selectedProduct.itemTag}</Text></View>}
                    <View style={styles.sectionBadge}><Text style={styles.sectionText}>{selectedProduct.category || 'Local Treat'}</Text></View>
                  </View>

                  <Text style={styles.modalLabel}>Description</Text>
                  <Text style={styles.modalDescriptionText}>{selectedProduct.desc || selectedProduct.description || "A delicious treat made with fresh ingredients."}</Text>
                  
                  <TouchableOpacity 
                    style={styles.modalMainBtn} 
                    onPress={() => {
                      addToCart({
                        id: selectedProduct.id,
                        name: selectedProduct.name,
                        price: selectedProduct.price,
                        vendorName: selectedProduct.vendorName || selectedProduct.vendor_name || 'Independent Vendor'
                      });
                      setSelectedProduct(null);
                    }}
                  >
                    <Text style={styles.modalMainBtnText}>Add to Cart • ₱{Number(selectedProduct.price).toFixed(2)}</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { paddingHorizontal: 20, paddingTop: 25 },
  headerTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  locationContainer: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '60%' },
  locationText: { color: COLORS.secondary, fontSize: 13, fontWeight: '700' },
  profilePlaceholder: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.secondary, justifyContent: 'center', alignItems: 'center' },
  profileInitial: { color: '#FFF', fontWeight: 'bold' },
  welcomeText: { fontSize: 18, color: COLORS.secondary, fontWeight: '800', marginTop: 15 },
  orderLabelText: { color: '#666', fontWeight: '400' },
  mainScroll: { paddingHorizontal: 20, paddingTop: 10, flexGrow: 1 },
  centeredLoader: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  loadingText: { color: '#666', fontSize: 14 },
  searchBar: { flexDirection: 'row', backgroundColor: '#F8F9FA', borderRadius: 15, paddingHorizontal: 15, height: 50, alignItems: 'center', marginVertical: 15, zIndex: 10 },
  searchInput: { flex: 1, marginLeft: 10 },
  sectionHeader: { marginTop: 20, marginBottom: 10 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: COLORS.secondary },
  categoriesList: { marginBottom: 10 },
  categoryCard: { alignItems: 'center', marginRight: 15 },
  categoryIconBg: { width: 55, height: 55, borderRadius: 15, backgroundColor: '#FBFBFB', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#F0F0F0' },
  categoryIconBgActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  categoryName: { fontSize: 11, marginTop: 5 },
  categoryNameActive: { color: COLORS.primary, fontWeight: '700' },
  popularScroll: { marginHorizontal: -5 },
  popularCard: { width: CARD_WIDTH, backgroundColor: '#FFF', borderRadius: 20, marginHorizontal: 5, elevation: 3, marginBottom: 10 },
  popularItemImg: { width: '100%', height: 110, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  popularCardContent: { padding: 10 },
  popularItemName: { fontSize: 14, fontWeight: '800' },
  popularItemDesc: { fontSize: 10, color: '#AAA' },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 5 },
  popularItemPrice: { fontSize: 15, fontWeight: '900', color: COLORS.primary },
  addToCartSmallBtn: { backgroundColor: COLORS.secondary, width: 28, height: 28, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  vendorCardVertical: { backgroundColor: '#FFF', borderRadius: 20, marginBottom: 20, elevation: 3, overflow: 'hidden' },
  vendorLargeImage: { width: '100%', height: 140 },
  ratingBadgeFloating: { position: 'absolute', top: 10, right: 10, backgroundColor: '#FFF', padding: 5, borderRadius: 10, flexDirection: 'row', alignItems: 'center' },
  ratingBadgeText: { fontSize: 12, fontWeight: '800', marginLeft: 3 },
  vendorInfoContent: { padding: 15 },
  vendorTitleRow: { flexDirection: 'row', justifyContent: 'space-between' },
  vendorNameLarge: { fontSize: 18, fontWeight: '800', flex: 1, marginRight: 10 },
  vendorPriceRange: { color: '#AAA' },
  vendorCategorySubtitle: { color: COLORS.primary, fontSize: 12, fontWeight: '600' },
  vendorMetaRow: { flexDirection: 'row', gap: 15, marginTop: 10 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 12, color: '#666' },
  emptyContainer: { padding: 20, alignItems: 'center' },
  emptyText: { color: '#AAA' },

  cleanModalContainer: { flex: 1, backgroundColor: '#FFF' },
  modalHeaderMinimal: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20 },
  modalHeaderTitle: { fontSize: 16, fontWeight: '700', color: COLORS.secondary },
  modalImageLarge: { width: width, height: 300, backgroundColor: '#FFF' },
  modalDetailsContent: { padding: 25 },
  modalPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  modalNameLarge: { fontSize: 24, fontWeight: '900', color: COLORS.secondary, flex: 1 },
  modalPriceLarge: { fontSize: 22, fontWeight: '900', color: COLORS.primary },
  modalVendorName: { fontSize: 14, color: COLORS.primary, fontWeight: '700', marginTop: 5 },
  modalBadgeRow: { flexDirection: 'row', gap: 10, marginTop: 15 },
  tagBadge: { backgroundColor: '#F0F0F0', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  tagText: { fontSize: 11, fontWeight: '700', color: '#666' },
  sectionBadge: { backgroundColor: '#FFF5F0', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  sectionText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  modalLabel: { fontSize: 16, fontWeight: '800', color: COLORS.secondary, marginTop: 30 },
  modalDescriptionText: { fontSize: 15, color: '#666', marginTop: 10, lineHeight: 24 },
  modalMainBtn: { backgroundColor: COLORS.secondary, padding: 20, borderRadius: 20, alignItems: 'center', marginTop: 40, marginBottom: 20 },
  modalMainBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' }
});