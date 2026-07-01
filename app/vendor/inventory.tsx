import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet,
  Dimensions,
  SectionList,
  Modal,
  StatusBar,
  TextInput,
  Alert,
} from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, Stack } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../../lib/supabase';
import { COLORS } from '../../styles/globalStyles';
import { useProducts } from '../../context/ProductContext';
import { useVendor } from '../../context/VendorContext';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 50) / 2;

interface Product {
  id: string;
  name: string;
  orderType: string;
  price: number | string;
  stock: number;
  desc: string;
  category: string;
  vendorId: string;
  img?: string | any;
}

const VendorProductCard = ({ item, onDelete, onEdit }: { item: Product; onDelete: (id: string) => void; onEdit: (item: Product) => void }) => {
  const renderImg = () => {
    if (typeof item.img === 'number') return item.img;
    if (typeof item.img === 'string') return { uri: item.img };
    return require('../../assets/images/octo.png');
  };

  return (
    <View style={styles.popularCard}>
      <View style={styles.imageContainer}>
        <Image source={renderImg()} style={styles.popularItemImg} />
        <TouchableOpacity style={styles.deleteBadge} onPress={() => onDelete(item.id)}>
          <Feather name="trash-2" size={12} color="#FFF" />
        </TouchableOpacity>
        <View style={[styles.stockTag, { backgroundColor: item.stock === 0 ? '#FF4D4D' : COLORS.secondary }]}>
          <Text style={styles.stockTagText}>{item.stock === 0 ? 'OUT' : `QTY: ${item.stock}`}</Text>
        </View>
      </View>
      <View style={styles.popularCardContent}>
        {item.orderType === 'Special Package' && (
          <View style={styles.promoBadgeInline}><Text style={styles.promoBadgeText}>PROMO</Text></View>
        )}
        <Text style={styles.popularItemName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.popularItemDesc} numberOfLines={1}>{item.desc || "Toledo's finest."}</Text>
        <View style={styles.priceRow}>
          <Text style={styles.popularItemPrice}>₱{item.price}</Text>
          <TouchableOpacity style={styles.editIconSmall} onPress={() => onEdit(item)}>
            <Feather name="edit-3" size={14} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default function VendorInventory() {
  const router = useRouter();
  const { products, addProduct, updateProduct, deleteProduct } = useProducts();
  const { vendorProfile, updateProfile, uploadStoreImage } = useVendor();

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [tempName, setTempName] = useState('');
  const [tempDesc, setTempDesc] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [selectedProductImageUri, setSelectedProductImageUri] = useState<string | null>(null);
  const [productImagePreview, setProductImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [productForm, setProductForm] = useState({
    name: '',
    desc: '',
    price: '',
    stock: '',
    orderType: 'Single Order',
    category: '',
  });

  useEffect(() => {
    setTempName(vendorProfile.name || '');
    setTempDesc(vendorProfile.description || '');
  }, [vendorProfile.name, vendorProfile.description]);

  const vendorProducts = useMemo(() => {
    return products.filter((p: any) => String(p.vendorId) === String(vendorProfile.id));
  }, [products, vendorProfile.id]);

  const groupedProducts = useMemo(() => {
    return [
      { title: 'Special Packages', icon: 'gift-outline', data: vendorProducts.filter((p: any) => p.orderType === 'Special Package') },
      { title: 'Single Orders', icon: 'food-variant', data: vendorProducts.filter((p: any) => p.orderType !== 'Special Package') },
    ].filter((section) => section.data.length > 0);
  }, [vendorProducts]);

  const resetProductForm = () => {
    setProductForm({ name: '', desc: '', price: '', stock: '', orderType: 'Single Order', category: '' });
    setEditingProduct(null);
    setSelectedProductImageUri(null);
    setProductImagePreview(null);
  };

  const openAddProduct = () => {
    resetProductForm();
    setModalVisible(true);
  };

  const openEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      desc: product.desc || '',
      price: String(product.price),
      stock: String(product.stock || 0),
      orderType: product.orderType || 'Single Order',
      category: product.category || '',
    });
    setSelectedProductImageUri(null);
    setProductImagePreview(typeof product.img === 'string' ? product.img : null);
    setModalVisible(true);
  };

  const handlePickProductImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission needed', 'Please allow access to your photos to add a product image.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 4],
        quality: 0.8,
      });

      if (!result.canceled) {
        const asset = result.assets?.[0];
        if (asset?.uri) {
          setSelectedProductImageUri(asset.uri);
          setProductImagePreview(asset.uri);
        }
      }
    } catch (error) {
      Alert.alert('Image Error', 'Could not select the product photo.');
    }
  };

  const uploadProductImage = async (uri: string) => {
    const response = await fetch(uri);
    const fileBlob = await response.blob();
    const filePath = `${vendorProfile.id || 'vendor'}/product-${Date.now()}.jpg`;

    const { error: uploadError } = await supabase.storage.from('store-images').upload(filePath, fileBlob, {
      contentType: 'image/jpeg',
      upsert: true,
    });

    if (uploadError) throw uploadError;

    const { data: publicData } = supabase.storage.from('store-images').getPublicUrl(filePath);
    if (publicData?.publicUrl) {
      return `${publicData.publicUrl}?t=${Date.now()}`;
    }

    return null;
  };

  const handleSaveProduct = async () => {
    if (!productForm.name.trim()) {
      Alert.alert('Missing name', 'Please enter the product name.');
      return;
    }

    let imageUrl = editingProduct?.img || null;

    if (selectedProductImageUri) {
      try {
        setUploadingImage(true);
        imageUrl = await uploadProductImage(selectedProductImageUri);
      } catch (error) {
        setUploadingImage(false);
        Alert.alert('Upload failed', 'The product image could not be uploaded.');
        return;
      }
    }

    const payload = {
      name: productForm.name.trim(),
      desc: productForm.desc.trim(),
      price: productForm.price.trim(),
      stock: productForm.stock.trim(),
      orderType: productForm.orderType,
      category: productForm.category.trim(),
      vendorId: vendorProfile.id,
      vendorName: vendorProfile.name,
      img: imageUrl,
    };

    const success = editingProduct ? await updateProduct(editingProduct.id, payload) : await addProduct(payload);
    setUploadingImage(false);

    if (success) {
      Alert.alert(editingProduct ? 'Product updated' : 'Product added', 'Your changes are now live.');
      setModalVisible(false);
      resetProductForm();
    } else {
      Alert.alert('Update failed', 'Please try again.');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    Alert.alert('Delete product', 'Remove this product from your shop?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const success = await deleteProduct(productId);
          if (success) {
            Alert.alert('Deleted', 'The product was removed.');
          } else {
            Alert.alert('Delete failed', 'Please try again.');
          }
        },
      },
    ]);
  };

  const handleSaveProfile = async () => {
    const success = await updateProfile({ name: tempName.trim(), description: tempDesc.trim() });
    if (success) {
      setIsEditingProfile(false);
      Alert.alert('Saved', 'Your shop information has been updated.');
    } else {
      Alert.alert('Update failed', 'Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <SectionList
        sections={groupedProducts}
        keyExtractor={(item: any) => item.id}
        ListHeaderComponent={() => (
          <View>
            <View style={styles.headerImageWrapper}>
              {vendorProfile.coverImage ? (
                <Image source={{ uri: vendorProfile.coverImage }} style={styles.headerImage} />
              ) : (
                <View style={[styles.headerImage, styles.placeholderCover]}>
                  <Feather name="image" size={40} color="#CBD5E1" />
                  <Text style={styles.placeholderText}>Add your cover photo</Text>
                </View>
              )}
              <View style={styles.imageOverlay} />
              <TouchableOpacity onPress={() => router.replace('/login')} style={styles.backBtn}><Ionicons name="arrow-back" size={22} color={COLORS.secondary} /></TouchableOpacity>
              <TouchableOpacity style={styles.cameraOverlay} onPress={async () => {
                try {
                  const uploadedUrl = await uploadStoreImage();
                  if (uploadedUrl) {
                    Alert.alert('Success', 'Profile photo updated.');
                  }
                } catch (e) {
                  Alert.alert('Error', 'Update failed.');
                }
              }}><Feather name="camera" size={18} color="#FFF" /></TouchableOpacity>
            </View>
            <View style={styles.infoBox}>
              <View style={styles.titleRow}>
                {isEditingProfile ? <TextInput style={styles.inputName} value={tempName} onChangeText={setTempName} autoFocus /> : <Text style={styles.vendorName}>{vendorProfile.name}</Text>}
                <TouchableOpacity style={[styles.editCircle, isEditingProfile && { backgroundColor: COLORS.primary }]}
                  onPress={() => (isEditingProfile ? handleSaveProfile() : setIsEditingProfile(true))}>
                  <Feather name={isEditingProfile ? 'check' : 'edit-2'} size={16} color={isEditingProfile ? '#FFF' : COLORS.primary} />
                </TouchableOpacity>
              </View>
              {!isEditingProfile && <Text style={styles.description}>{vendorProfile.description}</Text>}
              {isEditingProfile && <TextInput style={styles.inputDesc} value={tempDesc} onChangeText={setTempDesc} multiline />}
              <TouchableOpacity style={styles.addMainBtn} onPress={openAddProduct}>
                <Feather name="plus" size={18} color="#FFF" /><Text style={styles.addMainBtnText}>Add New Product</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        renderSectionHeader={({ section: { title, icon } }) => (
          <View style={styles.sectionHeader}>
            <View style={styles.sectionLabelRow}>
              <MaterialCommunityIcons name={icon as any} size={20} color={COLORS.primary} />
              <Text style={styles.sectionTitle}>{title}</Text>
            </View>
            <View style={styles.accentLine} />
          </View>
        )}
        renderItem={({ section, index }) => {
          if (index % 2 !== 0) return null;
          return (
            <View style={styles.gridRow}>
              <VendorProductCard item={section.data[index]} onDelete={handleDeleteProduct} onEdit={openEditProduct} />
              {section.data[index + 1] && <VendorProductCard item={section.data[index + 1]} onDelete={handleDeleteProduct} onEdit={openEditProduct} />}
            </View>
          );
        }}
      />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingProduct ? 'Edit Product' : 'Add Product'}</Text>
              <TouchableOpacity onPress={() => { setModalVisible(false); resetProductForm(); }}>
                <Feather name="x" size={20} color={COLORS.secondary} />
              </TouchableOpacity>
            </View>
            <TextInput style={styles.modalInput} placeholder="Product name" value={productForm.name} onChangeText={(text) => setProductForm((prev) => ({ ...prev, name: text }))} />
            <TextInput style={styles.modalInput} placeholder="Description" value={productForm.desc} onChangeText={(text) => setProductForm((prev) => ({ ...prev, desc: text }))} multiline />
            <TextInput style={styles.modalInput} placeholder="Price" keyboardType="decimal-pad" value={productForm.price} onChangeText={(text) => setProductForm((prev) => ({ ...prev, price: text }))} />
            <TextInput style={styles.modalInput} placeholder="Stock" keyboardType="number-pad" value={productForm.stock} onChangeText={(text) => setProductForm((prev) => ({ ...prev, stock: text }))} />
            <TextInput style={styles.modalInput} placeholder="Category" value={productForm.category} onChangeText={(text) => setProductForm((prev) => ({ ...prev, category: text }))} />
            <TouchableOpacity style={styles.imagePickerBtn} onPress={handlePickProductImage} disabled={uploadingImage}>
              <Feather name="image" size={16} color={COLORS.primary} />
              <Text style={styles.imagePickerText}>{productImagePreview ? 'Change Product Photo' : 'Add Product Photo'}</Text>
            </TouchableOpacity>
            {productImagePreview ? (
              <Image source={{ uri: productImagePreview }} style={styles.productImagePreview} />
            ) : null}
            <View style={styles.toggleRow}>
              <TouchableOpacity style={[styles.toggleChip, productForm.orderType === 'Single Order' && styles.toggleChipActive]} onPress={() => setProductForm((prev) => ({ ...prev, orderType: 'Single Order' }))}>
                <Text style={[styles.toggleChipText, productForm.orderType === 'Single Order' && styles.toggleChipTextActive]}>Single Order</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.toggleChip, productForm.orderType === 'Special Package' && styles.toggleChipActive]} onPress={() => setProductForm((prev) => ({ ...prev, orderType: 'Special Package' }))}>
                <Text style={[styles.toggleChipText, productForm.orderType === 'Special Package' && styles.toggleChipTextActive]}>Special Package</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.saveProductBtn} onPress={handleSaveProduct} disabled={uploadingImage}>
              <Text style={styles.saveProductBtnText}>{uploadingImage ? 'Uploading Photo...' : editingProduct ? 'Save Changes' : 'Add Product'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  headerImageWrapper: { height: 240, width: '100%' },
  headerImage: { width: '100%', height: '100%' },
  placeholderCover: { backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' },
  placeholderText: { color: '#64748B', fontSize: 14, marginTop: 8, fontWeight: '600' },
  imageOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.1)' },
  cameraOverlay: { position: 'absolute', bottom: 60, right: 25, backgroundColor: 'rgba(0,0,0,0.6)', padding: 12, borderRadius: 25 },
  backBtn: { position: 'absolute', top: 50, left: 20, backgroundColor: '#FFF', padding: 10, borderRadius: 15, elevation: 5 },
  infoBox: { paddingHorizontal: 25, paddingTop: 30, paddingBottom: 25, backgroundColor: '#FFF', borderTopLeftRadius: 40, borderTopRightRadius: 40, marginTop: -40, elevation: 10 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  vendorName: { fontSize: 26, fontWeight: '900', color: COLORS.secondary },
  inputName: { fontSize: 24, fontWeight: '900', color: COLORS.primary, borderBottomWidth: 1, borderBottomColor: '#EEE', flex: 1 },
  editCircle: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#F5F5F5', justifyContent: 'center', alignItems: 'center' },
  description: { fontSize: 13, color: '#666', marginTop: 10, lineHeight: 20 },
  inputDesc: { fontSize: 13, backgroundColor: '#F9F9F9', padding: 10, borderRadius: 10, marginTop: 10 },
  addMainBtn: { backgroundColor: COLORS.secondary, flexDirection: 'row', padding: 16, borderRadius: 20, justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 20 },
  addMainBtnText: { color: '#FFF', fontWeight: '900', fontSize: 15 },
  sectionHeader: { paddingHorizontal: 25, marginTop: 35, marginBottom: 15 },
  sectionLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: COLORS.secondary },
  accentLine: { width: 40, height: 4, backgroundColor: COLORS.primary, marginTop: 5, borderRadius: 2 },
  gridRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 20 },
  popularCard: { width: CARD_WIDTH, backgroundColor: '#FFF', borderRadius: 24, elevation: 6 },
  imageContainer: { width: '100%', height: 120 },
  popularItemImg: { width: '100%', height: '100%', borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  deleteBadge: { position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(255, 77, 77, 0.9)', padding: 8, borderRadius: 12 },
  stockTag: { position: 'absolute', bottom: 10, left: 10, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  stockTagText: { color: '#FFF', fontSize: 10, fontWeight: '900' },
  popularCardContent: { padding: 12 },
  promoBadgeInline: { alignSelf: 'flex-start', backgroundColor: '#FFF0F0', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginBottom: 8 },
  promoBadgeText: { color: COLORS.primary, fontSize: 10, fontWeight: '900' },
  popularItemName: { fontSize: 15, fontWeight: '800', color: COLORS.secondary },
  popularItemDesc: { fontSize: 10, color: '#AAA', marginTop: 3, marginBottom: 10 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  popularItemPrice: { fontSize: 17, fontWeight: '900', color: COLORS.primary },
  editIconSmall: { backgroundColor: '#F0F0F0', padding: 8, borderRadius: 10 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#FFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 28 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: COLORS.secondary },
  modalInput: { backgroundColor: '#F7F7F7', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 10, color: COLORS.secondary },
  imagePickerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#F5F5F5', paddingVertical: 12, borderRadius: 12, marginBottom: 10 },
  imagePickerText: { color: COLORS.primary, fontWeight: '700' },
  productImagePreview: { width: '100%', height: 140, borderRadius: 16, marginBottom: 12 },
  toggleRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  toggleChip: { flex: 1, paddingVertical: 10, borderRadius: 999, borderWidth: 1, borderColor: '#E5E7EB', alignItems: 'center' },
  toggleChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  toggleChipText: { color: '#64748B', fontWeight: '700' },
  toggleChipTextActive: { color: '#FFF' },
  saveProductBtn: { backgroundColor: COLORS.secondary, paddingVertical: 14, borderRadius: 16, alignItems: 'center' },
  saveProductBtnText: { color: '#FFF', fontWeight: '900' }
});