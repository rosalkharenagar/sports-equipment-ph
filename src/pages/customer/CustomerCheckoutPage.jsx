import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowLeft, Truck, Store } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { api, formatPeso, getErrorMessage, resolveImage } from '../../services/api';

export default function CustomerCheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { user, settings } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [contactNumber, setContactNumber] = useState(user?.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState(user?.delivery_address || '');
  const [fulfillmentType, setFulfillmentType] = useState('Delivery');
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  const deliveryFee = fulfillmentType === 'Delivery' ? Number(settings.default_delivery_fee || 100) : 0;
  const totalAmount = subtotal + deliveryFee;

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (submitting || items.length === 0) return;
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/orders', {
        fullName,
        contactNumber,
        deliveryAddress: fulfillmentType === 'Store Pickup' ? 'Store Pickup - Main Branch' : deliveryAddress,
        fulfillmentType,
        paymentMethod,
        notes,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      });
      clearCart();
      setPlacedOrder(data.order);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="card-se p-8 sm:p-10 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-maroon-700">Order Confirmed</p>
          <h1 className="text-3xl font-extrabold text-maroon-900">
            Thank you, {placedOrder.customer_name}!
          </h1>
          <p className="text-base font-bold text-maroon-700">
            Thank you for choosing SPORTS EQUIPMENT!
          </p>
          <div className="inline-block rounded-full bg-maroon-50 border border-maroon-200 px-4 py-1.5 text-sm font-bold text-maroon-800">
            Order ID: {placedOrder.order_code}
          </div>

          <div className="rounded-2xl bg-cream-50 border border-cream-200 p-5 text-left text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-neutral-500">Fulfillment</span>
              <span className="font-semibold">{placedOrder.fulfillment_type}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Payment Method</span>
              <span className="font-semibold">{placedOrder.payment_method} ({placedOrder.payment_status})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Total Amount</span>
              <span className="text-lg font-extrabold text-maroon-800">{formatPeso(placedOrder.total_amount)}</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to="/orders" className="btn-maroon">
              View My Orders
            </Link>
            <Link to="/products" className="btn-outline">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold text-maroon-900">Checkout</h1>
        <Link to="/cart" className="btn-outline">
          <ArrowLeft className="h-4 w-4" /> Back to Cart
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="card-se p-10 text-center space-y-3">
          <p className="text-neutral-600">Your cart is empty. Add sports gear before checking out.</p>
          <Link to="/products" className="btn-maroon inline-flex">Browse Products</Link>
        </div>
      ) : (
        <form onSubmit={handlePlaceOrder} className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="card-se p-6 space-y-4">
              <h2 className="text-xl font-bold text-maroon-900">1. Customer & Delivery Information</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-neutral-700">Full Name *</label>
                  <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-se" required />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-neutral-700">Contact Number *</label>
                  <input type="text" value={contactNumber} onChange={(e) => setContactNumber(e.target.value)} className="input-se" required />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase text-neutral-700">Order Option</label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key: 'Delivery', icon: Truck, sub: `Standard Delivery (${formatPeso(settings.default_delivery_fee || 100)})` },
                    { key: 'Store Pickup', icon: Store, sub: 'Free Store Pickup' },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setFulfillmentType(opt.key);
                          if (opt.key === 'Store Pickup' && paymentMethod === 'Cash on Delivery') {
                            setPaymentMethod('Cash on Pickup');
                          } else if (opt.key === 'Delivery' && paymentMethod === 'Cash on Pickup') {
                            setPaymentMethod('Cash on Delivery');
                          }
                        }}
                        className={`rounded-xl border p-3.5 text-left transition ${
                          fulfillmentType === opt.key ? 'border-maroon-700 bg-maroon-50 ring-2 ring-maroon-700/15' : 'border-cream-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold text-maroon-900">
                          <Icon className="h-4 w-4" /> {opt.key}
                        </div>
                        <p className="text-xs text-neutral-500 mt-0.5">{opt.sub}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {fulfillmentType === 'Delivery' && (
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-neutral-700">Delivery Address *</label>
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House No., Street, Barangay, City"
                    className="input-se"
                    required
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-neutral-700">Order Notes (Optional)</label>
                <textarea rows="2" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery landmark or league note..." className="input-se" />
              </div>
            </div>

            <div className="card-se p-6 space-y-3">
              <h2 className="text-xl font-bold text-maroon-900">2. Payment Method</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {(fulfillmentType === 'Delivery'
                  ? ['Cash on Delivery', 'GCash', 'Maya', 'Bank Transfer']
                  : ['Cash on Pickup', 'GCash', 'Maya', 'Bank Transfer']
                ).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`rounded-xl border p-3.5 text-left text-sm font-bold transition ${
                      paymentMethod === method ? 'border-maroon-700 bg-maroon-700 text-white' : 'border-cream-200 bg-white text-neutral-800 hover:bg-cream-50'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="card-se p-6 h-fit space-y-4">
            <h2 className="text-xl font-bold text-maroon-900">Order Summary</h2>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.productId} className="flex items-center gap-3 text-sm">
                  <img src={resolveImage(item.imageUrl)} alt={item.name} className="h-11 w-11 rounded-lg object-contain bg-cream-50 border border-cream-200 p-1" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-neutral-900 truncate">{item.name}</p>
                    <p className="text-xs text-neutral-500">{item.quantity} × {formatPeso(item.price)}</p>
                  </div>
                  <span className="font-bold text-neutral-900">{formatPeso(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-cream-200 pt-3 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-600">Subtotal</span>
                <span className="font-semibold">{formatPeso(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Delivery Fee</span>
                <span className="font-semibold">{formatPeso(deliveryFee)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-cream-200 text-base font-extrabold text-maroon-800">
                <span>Total Amount</span>
                <span>{formatPeso(totalAmount)}</span>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-800">
                {error}
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-maroon w-full py-3">
              {submitting ? 'Placing Order...' : 'Place Order'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
