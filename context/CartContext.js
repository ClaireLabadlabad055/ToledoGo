import React, { createContext, useState, useContext, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  const [userProfile, setUserProfile] = useState({
    name: 'Customer',
    email: '',
    phone: '',
    profileImage: null,
    address: '',
    landmark: ''
  });

  const fetchProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        setUserProfile((prev) => ({
          ...prev,
          name: data.name || prev.name,
          email: data.email || prev.email,
          phone: data.phone || prev.phone,
        }));
      }
    } catch (err) {
      console.error('Fetch profile error:', err?.message || err);
    }
  };

  useEffect(() => {
    fetchCart();
    fetchOrders();
    fetchProfile();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      fetchCart();
      fetchOrders();
      fetchProfile();
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchCart = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from('cart_items')
      .select('*')
      .eq('user_id', user.id);

    if (error) {
      console.error('Fetch Cart Error:', error.message);
      return;
    }

    const mappedItems = (data || []).map((item) => ({
      id: item.product_id,
      db_row_id: item.id,
      name: item.name,
      price: Number(item.price) || 0,
      quantity: item.quantity,
      vendorName: item.vendor_name || 'Independent Vendor'
    }));
    setCartItems(mappedItems);
  };

  const addToCart = async (product) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const targetVendor = product.vendorName || 'Independent Vendor';
    const existing = cartItems.find((item) => item.id === product.id && item.vendorName === targetVendor);

    if (existing) {
      await supabase.from('cart_items')
        .update({ quantity: existing.quantity + 1 })
        .eq('id', existing.db_row_id);
    } else {
      await supabase.from('cart_items')
        .insert({
          user_id: user.id,
          product_id: product.id,
          name: product.name,
          price: product.price,
          quantity: 1,
          vendor_name: targetVendor
        });
    }
    await fetchCart();
  };

  const updateQty = async (id, change) => {
    const targetItem = cartItems.find((item) => item.id === id);
    if (!targetItem) return;

    const newQty = targetItem.quantity + change;
    if (newQty <= 0) {
      await removeFromCart(id);
    } else {
      await supabase.from('cart_items').update({ quantity: newQty }).eq('id', targetItem.db_row_id);
      await fetchCart();
    }
  };

  const removeFromCart = async (id) => {
    const targetItem = cartItems.find((item) => item.id === id);
    if (!targetItem) return;

    await supabase.from('cart_items').delete().eq('id', targetItem.db_row_id);
    await fetchCart();
  };

  const clearCart = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from('cart_items').delete().eq('user_id', user.id);
      setCartItems([]);
    }
  };

  const fetchOrders = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) return;

    setOrders((data || []).map((order) => ({
      id: order.order_id,
      checkoutId: order.checkout_id,
      vendorName: order.vendor_name,
      items: order.items,
      total: order.total_amount,
      status: order.status,
      createdAt: order.created_at
    })));
  };

  const placeOrder = async (deliveryMethod = 'Delivery') => {
    if (cartItems.length === 0) return null;

    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    const checkoutId = `CH-${Date.now().toString().slice(-4)}`;

    const groupedByVendor = cartItems.reduce((acc, item) => {
      acc[item.vendorName] = [...(acc[item.vendorName] || []), item];
      return acc;
    }, {});

    const ordersToInsert = Object.keys(groupedByVendor).map((vName) => ({
      user_id: user.id,
      order_id: `TG-${vName.substring(0, 2).toUpperCase()}-${Math.floor(Math.random() * 9000)}`,
      checkout_id: checkoutId,
      vendor_name: vName,
      items: groupedByVendor[vName],
      total_amount: groupedByVendor[vName].reduce((s, i) => s + (i.price * i.quantity), 0),
      delivery_method: deliveryMethod,
      status: 'Preparing',
      customer_name: userProfile.name,
      shipping_address: userProfile.address || 'Toledo City, Cebu'
    }));

    const { error } = await supabase.from('orders').insert(ordersToInsert);

    if (!error) {
      await clearCart();
      await fetchOrders();
      setLoading(false);
      return { checkoutId };
    }

    setLoading(false);
    return null;
  };

  const updateProfile = async (newData) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const profilePayload = {
      name: newData.name,
      phone: newData.phone,
      email: newData.email || userProfile.email,
    };

    const { error } = await supabase
      .from('profiles')
      .update(profilePayload)
      .eq('id', user.id);

    if (error) throw error;

    setUserProfile((prev) => ({ ...prev, ...newData, ...profilePayload }));
    return true;
  };

  return (
    <CartContext.Provider value={{
      cartItems,
      orders,
      userProfile,
      setUserProfile,
      updateProfile,
      addToCart,
      removeFromCart,
      updateQty,
      clearCart,
      loading,
      placeOrder,
      updateOrderStatus: fetchOrders
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);