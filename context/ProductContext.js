import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const ProductContext = createContext();

const formatProduct = (p) => ({
  id: p.id?.toString(),
  name: p.name,
  price: Number(p.price || 0).toFixed(2),
  desc: p.description || p.desc,
  category: p.category,
  orderType: p.order_type,
  img: p.image_url || null,
  stock: p.stock ?? 0,
  vendorId: p.vendor_id,
  vendorName: p.vendor_name,
});

export const ProductProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedProducts = (data || []).map(formatProduct);
      setProducts(formattedProducts);
    } catch (error) {
      console.error('Error fetching products:', error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProducts(); }, []);

  const addProduct = async (newProduct) => {
    try {
      let imageUri = null;
      if (typeof newProduct.img === 'string') imageUri = newProduct.img;

      const dbPayload = {
        name: newProduct.name,
        price: parseFloat(newProduct.price),
        description: newProduct.desc,
        order_type: newProduct.orderType,
        category: newProduct.category,
        image_url: imageUri,
        stock: parseInt(newProduct.stock, 10) || 0,
        vendor_name: newProduct.vendorName,
        vendor_id: newProduct.vendorId,
      };

      const { data, error } = await supabase
        .from('products')
        .insert([dbPayload])
        .select()
        .single();

      if (error) throw error;

      setProducts((prev) => [formatProduct(data), ...prev]);
      return true;
    } catch (error) {
      console.error('SUPABASE INSERT ERROR:', error);
      return false;
    }
  };

  const updateProduct = async (productId, updates) => {
    try {
      const payload = {
        name: updates.name,
        price: parseFloat(updates.price),
        description: updates.desc,
        order_type: updates.orderType,
        category: updates.category,
        image_url: updates.img || null,
        stock: parseInt(updates.stock, 10) || 0,
        vendor_name: updates.vendorName,
        vendor_id: updates.vendorId,
      };

      const { data, error } = await supabase
        .from('products')
        .update(payload)
        .eq('id', productId)
        .select()
        .single();

      if (error) throw error;

      setProducts((prev) => prev.map((item) => (item.id === String(productId) ? formatProduct(data) : item)));
      return true;
    } catch (error) {
      console.error('SUPABASE UPDATE ERROR:', error);
      return false;
    }
  };

  const deleteProduct = async (productId) => {
    try {
      const { error } = await supabase.from('products').delete().eq('id', productId);
      if (error) throw error;
      setProducts((prev) => prev.filter((item) => String(item.id) !== String(productId)));
      return true;
    } catch (error) {
      console.error('SUPABASE DELETE ERROR:', error);
      return false;
    }
  };

  return (
    <ProductContext.Provider value={{ products, addProduct, updateProduct, deleteProduct, loading, refreshProducts: fetchProducts }}>
      {children}
    </ProductContext.Provider>
  );
};

export const useProducts = () => useContext(ProductContext);