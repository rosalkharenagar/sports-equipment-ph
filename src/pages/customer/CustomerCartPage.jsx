import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatPeso, resolveImage } from '../../services/api';

export default function CustomerCartPage() {
  const { items, subtotal, updateQuantity, removeItem } = useCart();
  const { settings } = useAuth();
  const navigate = useNavigate();

  const deliveryFee = items.length ? Number(settings.default_delivery_fee || 100) : 0;
  const grandTotal = subtotal + deliveryFee;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-maroon-900">Your Shopping Cart</h1>
          <p className="text-sm text-neutral-500">Review your Philippine sports equipment items before checkout.</p>
        </div>
        <Link to="/products" className="btn-outline">
          Continue Shopping
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="card-se p-12 text-center space-y-4">
          <ShoppingBag className="mx-auto h-12 w-12 text-maroon-300" />
          <h2 className="text-xl font-bold text-neutral-900">Your cart is empty</h2>
          <p className="text-sm text-neutral-500">Browse our Philippine sports gear catalog and add items to get started.</p>
          <Link to="/products" className="btn-maroon inline-flex">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-3">
            {items.map((item) => (
              <div key={item.productId} className="card-se p-4 flex flex-col sm:flex-row items-center gap-4">
                <img
                  src={resolveImage(item.imageUrl)}
                  alt={item.name}
                  className="h-20 w-20 rounded-xl bg-cream-50 object-contain p-1.5 border border-cream-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-maroon-700">{item.productCode} · {item.category}</p>
                  <h3 className="font-bold text-neutral-900 truncate">{item.name}</h3>
                  <p className="text-sm text-neutral-600">{formatPeso(item.price)} / {item.unit}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                    className="rounded-lg border border-cream-200 p-1.5 hover:bg-cream-100"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                    className="rounded-lg border border-cream-200 p-1.5 hover:bg-cream-100"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="text-right min-w-[105px]">
                  <p className="text-sm font-extrabold text-maroon-800">{formatPeso(item.price * item.quantity)}</p>
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="card-se p-6 h-fit space-y-4">
            <h2 className="text-xl font-extrabold text-maroon-900">Order Summary</h2>
            <div className="space-y-2 text-sm border-b border-cream-200 pb-4">
              <div className="flex justify-between">
                <span className="text-neutral-600">Subtotal</span>
                <span className="font-bold">{formatPeso(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Estimated Delivery Fee</span>
                <span className="font-bold">{formatPeso(deliveryFee)}</span>
              </div>
            </div>
            <div className="flex justify-between items-baseline">
              <span className="text-base font-bold text-neutral-900">Grand Total</span>
              <span className="text-2xl font-extrabold text-maroon-800">{formatPeso(grandTotal)}</span>
            </div>
            <button type="button" onClick={() => navigate('/checkout')} className="btn-maroon w-full py-3">
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
