import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type User = {
  id: string;
  name: string;
  phone: string;
  address: string;
};

export type CartItem = {
  product_id: string;
  name: string;
  price: number;
  image?: string;
  quantity: number;
};

type AppContextType = {
  user: User | null;
  setUser: (u: User | null) => Promise<void>;
  isAdmin: boolean;
  setIsAdmin: (v: boolean) => Promise<void>;
  cart: CartItem[];
  addToCart: (it: Omit<CartItem, 'quantity'>, qty?: number) => void;
  removeFromCart: (product_id: string) => void;
  updateQty: (product_id: string, qty: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
  loading: boolean;
};

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [isAdmin, setIsAdminState] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [u, a, c] = await Promise.all([
          AsyncStorage.getItem('user'),
          AsyncStorage.getItem('isAdmin'),
          AsyncStorage.getItem('cart'),
        ]);
        if (u) setUserState(JSON.parse(u));
        if (a === '1') setIsAdminState(true);
        if (c) setCart(JSON.parse(c));
      } catch {}
      setLoading(false);
    })();
  }, []);

  const setUser = async (u: User | null) => {
    setUserState(u);
    if (u) await AsyncStorage.setItem('user', JSON.stringify(u));
    else await AsyncStorage.removeItem('user');
  };

  const setIsAdmin = async (v: boolean) => {
    setIsAdminState(v);
    await AsyncStorage.setItem('isAdmin', v ? '1' : '0');
  };

  const persistCart = async (c: CartItem[]) => {
    setCart(c);
    await AsyncStorage.setItem('cart', JSON.stringify(c));
  };

  const addToCart: AppContextType['addToCart'] = (it, qty = 1) => {
    const existing = cart.find((x) => x.product_id === it.product_id);
    if (existing) {
      persistCart(
        cart.map((x) =>
          x.product_id === it.product_id ? { ...x, quantity: x.quantity + qty } : x
        )
      );
    } else {
      persistCart([...cart, { ...it, quantity: qty }]);
    }
  };

  const removeFromCart = (product_id: string) => {
    persistCart(cart.filter((x) => x.product_id !== product_id));
  };

  const updateQty = (product_id: string, qty: number) => {
    if (qty <= 0) return removeFromCart(product_id);
    persistCart(cart.map((x) => (x.product_id === product_id ? { ...x, quantity: qty } : x)));
  };

  const clearCart = () => persistCart([]);

  const cartTotal = cart.reduce((s, x) => s + x.price * x.quantity, 0);
  const cartCount = cart.reduce((s, x) => s + x.quantity, 0);

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        isAdmin,
        setIsAdmin,
        cart,
        addToCart,
        removeFromCart,
        updateQty,
        clearCart,
        cartTotal,
        cartCount,
        loading,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
