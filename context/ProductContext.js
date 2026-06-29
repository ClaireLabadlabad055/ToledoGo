import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase'; // Adjust this import path to your Supabase client initialization

const ProductContext = createContext();

export const ProductProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // ✅ 1. Fetch All Available Products from Supabase on Initialization
  const fetchProducts = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false }); // Newest items first

      if (error) throw error;

      // Map database snake_case structure back to your frontend camelCase parameters smoothly
      const formattedProducts = (data || []).map(p => ({
        id: p.id.toString(),
        name: p.name,
        price: parseFloat(p.price).toFixed(2),
        desc: p.description || p.desc,
        category: p.category || (p.order_type === 'Special Package' ? 'Special Packages' : 'Single Orders'),
        orderType: p.order_type || (p.category === 'Special Packages' ? 'Special Package' : 'Single Order'),
        img: p.image_url || p.img || null, 
        stock: p.stock ?? 0,
        vendorId: p.vendor_id,
        vendorName: p.vendor_name
      }));

      setProducts(formattedProducts);
    } catch (error) {
      console.error("Error fetching products from database:", error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // ✅ 2. Function to Insert a New Product into Supabase
  const addProduct = async (newProduct) => {
    try {
      // Map the local object design into your database schema structure
      const dbPayload = {
        name: newProduct.name,
        price: parseFloat(newProduct.price),
        description: newProduct.desc,
        order_type: newProduct.category === 'Special Packages' ? 'Special Package' : 'Single Order',
        category: newProduct.category,
        image_url: typeof newProduct.img === 'string' ? newProduct.img : null,
        stock: parseInt(newProduct.stock, 10) || 0,
        vendor_name: newProduct.vendorName,
        vendor_id: newProduct.vendorId
      };

      const { data, error } = await supabase
        .from('products')
        .insert([dbPayload])
        .select()
        .single();

      if (error) throw error;

      // Re-fetch or instantly prepend back into local state array
      if (data) {
        const formattedNewProduct = {
          id: data.id.toString(),
          name: data.name,
          price: parseFloat(data.price).toFixed(2),
          desc: data.description,
          category: data.category,
          orderType: data.order_type,
          img: data.image_url,
          stock: data.stock,
          vendorId: data.vendor_id,
          vendorName: data.vendor_name
        };
        setProducts((prevProducts) => [formattedNewProduct, ...prevProducts]);
      }
      return true;
    } catch (error) {
      console.error("Failed adding product row to database:", error.message);
      throw error;
    }
  };

  // ✅ 3. Function to Modify an Existing Product Row
  const updateProduct = async (id, updatedFields) => {
    try {
      // Translate the incoming frontend fields to match your Supabase columns
      const dbPayload = {};
      if (updatedFields.name !== undefined) dbPayload.name = updatedFields.name;
      if (updatedFields.price !== undefined) dbPayload.price = parseFloat(updatedFields.price);
      if (updatedFields.desc !== undefined) dbPayload.description = updatedFields.desc;
      if (updatedFields.stock !== undefined) dbPayload.stock = parseInt(updatedFields.stock, 10);
      if (updatedFields.img !== undefined) dbPayload.image_url = updatedFields.img;
      if (updatedFields.category !== undefined) {
        dbPayload.category = updatedFields.category;
        dbPayload.order_type = updatedFields.category === 'Special Packages' ? 'Special Package' : 'Single Order';
      }

      const { error } = await supabase
        .from('products')
        .update(dbPayload)
        .eq('id', id);

      if (error) throw error;

      // Update the local react context state architecture
      setProducts((prevProducts) =>
        prevProducts.map((p) => (p.id === id ? { ...p, ...updatedFields } : p))
      );
      return true;
    } catch (error) {
      console.error("Failed updating product profile database values:", error.message);
      throw error;
    }
  };

  // ✅ 4. Function to Delete a Row from the Database Table
  const deleteProduct = async (id) => {
    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);

      if (error) throw error;

      // Remove the item from local React state if deletion is confirmed by the server
      setProducts((prevProducts) => prevProducts.filter((p) => p.id !== id));
      return true;
    } catch (error) {
      console.error("Failed destroying product record from database:", error.message);
      throw error;
    }
  };

  return (
    <ProductContext.Provider value={{ products, addProduct, updateProduct, deleteProduct, loading, refreshProducts: fetchProducts }}>
      {children}
    </ProductContext.Provider>
  );
};

export const useProducts = () => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error("useProducts must be used within a ProductProvider");
  }
  return context;
};