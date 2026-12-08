import { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem('se_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('se_cart', JSON.stringify(items));
  }, [items]);

  const addItem = (product, qty = 1) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id);
      const maxStock = Number(product.quantity_on_hand || 0);
      if (maxStock <= 0) return prev;
      if (idx >= 0) {
        const nextQty = Math.min(maxStock, prev[idx].quantity + qty);
        return prev.map((item, i) => (i === idx ? { ...item, quantity: nextQty, maxStock } : item));
      }
      return [
        ...prev,
        {
          productId: product.id,
          productCode: product.product_code,
          name: product.name,
          category: product.category_name,
          unit: product.unit,
          price: Number(product.price),
          imageUrl: product.image_url,
          maxStock,
          quantity: Math.min(maxStock, Math.max(1, qty)),
        },
      ];
    });
  };

  const updateQuantity = (productId, qty) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.productId === productId
            ? { ...item, quantity: Math.min(item.maxStock, Math.max(1, Number(qty) || 1)) }
            : item
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const removeItem = (productId) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const clearCart = () => setItems([]);

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, itemCount, subtotal, addItem, updateQuantity, removeItem, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
