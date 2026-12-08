import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, Plus, Minus, ShieldCheck } from 'lucide-react';
import { api, formatPeso, resolveImage } from '../../services/api';
import { useCart } from '../../context/CartContext';
import StatusBadge from '../../components/common/StatusBadge';
import Toast from '../../components/common/Toast';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [qty, setQty] = useState(1);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    setProduct(null);
    setQty(1);
    api.get(`/products?id=${id}`).then((res) => {
      const p = res.data.product;
      setProduct(p);
      if (p?.category_id) {
        api
          .get('/products', { params: { activeOnly: '1', categoryId: p.category_id } })
          .then((r) => setRelated((r.data.products || []).filter((x) => x.id !== p.id).slice(0, 4)));
      }
    });
  }, [id]);

  if (!product) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="card-se p-10 animate-pulse grid gap-8 md:grid-cols-2">
          <div className="h-80 rounded-2xl bg-cream-100" />
          <div className="space-y-4">
            <div className="h-5 w-40 rounded bg-cream-200" />
            <div className="h-8 w-3/4 rounded bg-cream-200" />
            <div className="h-20 w-full rounded bg-cream-100" />
          </div>
        </div>
      </div>
    );
  }

  const stock = Number(product.quantity_on_hand || 0);

  const handleAdd = () => {
    if (stock <= 0) return;
    addItem(product, qty);
    setToast({ message: `Added ${qty} × ${product.name} to cart.`, type: 'success' });
    setTimeout(() => setToast(null), 2500);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-10 animate-fade-in">
      <Link to="/products" className="btn-outline inline-flex">
        <ArrowLeft className="h-4 w-4" /> Back to Products
      </Link>

      <div className="card-se p-6 sm:p-10 grid gap-8 md:grid-cols-2 items-center">
        <div className="group h-80 sm:h-96 rounded-2xl bg-white border border-cream-200 p-6 flex items-center justify-center overflow-hidden">
          <img
            src={resolveImage(product.image_url)}
            alt={product.name}
            className="h-full object-contain transition-transform duration-300 group-hover:scale-110"
          />
        </div>

        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-phgold-400/25 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-maroon-700">
              {product.category_name} · {product.product_code}
            </span>
            <StatusBadge status={product.stock_status} />
          </div>

          <h1 className="font-display text-3xl font-extrabold text-charcoal">{product.name}</h1>
          <p className="text-sm text-neutral-600 leading-relaxed">{product.description}</p>

          <div className="rounded-2xl bg-cream-50 border border-cream-200 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-500">Price</p>
              <p className="text-3xl font-extrabold text-maroon-700">
                {formatPeso(product.price)} <span className="text-sm font-normal text-neutral-500">/ {product.unit}</span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-neutral-500">Available Stock</p>
              <p className="text-lg font-bold">{stock} {product.unit}(s)</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center rounded-xl border border-cream-200 bg-white">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-3 hover:text-maroon-700">
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-extrabold">{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(Math.max(1, stock), q + 1))} className="p-3 hover:text-maroon-700">
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button type="button" disabled={stock <= 0} onClick={handleAdd} className="btn-maroon flex-1 py-3">
              <ShoppingCart className="h-4 w-4" /> Add to Cart
            </button>
            <button
              type="button"
              disabled={stock <= 0}
              onClick={() => {
                handleAdd();
                navigate('/cart');
              }}
              className="btn-gold py-3"
            >
              Buy Now
            </button>
          </div>

          <p className="flex items-center gap-2 text-xs text-neutral-500 pt-2">
            <ShieldCheck className="h-4 w-4 text-maroon-600" /> Authentic Philippine Sports Equipment · GCash, Maya & COD Supported
          </p>
        </div>
      </div>

      {/* Related Sports Equipment */}
      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-extrabold text-maroon-700">Related Sports Equipment</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => navigate(`/products/${r.id}`)}
                className="group card-se p-4 text-left hover:-translate-y-1 hover:border-phgold-400 hover:shadow-lg"
              >
                <div className="h-36 bg-white rounded-xl flex items-center justify-center p-2 mb-3 overflow-hidden">
                  <img
                    src={resolveImage(r.image_url)}
                    alt={r.name}
                    className="h-full object-contain transition-transform duration-300 group-hover:scale-110"
                  />
                </div>
                <p className="text-[11px] font-bold text-maroon-600">{r.product_code}</p>
                <h3 className="text-sm font-bold text-charcoal truncate group-hover:text-maroon-700">{r.name}</h3>
                <p className="text-sm font-extrabold text-maroon-700 mt-1">{formatPeso(r.price)}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
