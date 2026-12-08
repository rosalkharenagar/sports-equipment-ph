import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, Eye, Trophy, Zap, ArrowRight, Plus, Minus, Flame, ShieldCheck, Dumbbell } from 'lucide-react';
import { api, formatPeso, resolveImage } from '../../services/api';
import { useCart } from '../../context/CartContext';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Toast from '../../components/common/Toast';

const FEATURED_SPORTS_PILLARS = [
  {
    title: 'Ball & Court Sports',
    icon: Trophy,
    desc: 'Tournament-ready Pickleball paddles, Liga basketballs, Palaro volleyballs, and court nets.',
    gear: ['Pickleball Paddle', 'Basketball', 'Volleyball', 'Badminton'],
  },
  {
    title: 'Arnis & Combat',
    icon: ShieldCheck,
    desc: 'Authentic Philippine rattan Arnis sticks, Sepak Takraw balls, boxing gloves & protective gear.',
    gear: ['Arnis Sticks', 'Boxing Gloves', 'Headgear', 'Sepak Takraw'],
  },
  {
    title: 'Fitness & Training',
    icon: Dumbbell,
    desc: 'Home gym & athletic conditioning gear built for strength, agility, and endurance.',
    gear: ['Dumbbells', 'Kettlebells', 'Yoga Mats', 'Resistance Bands'],
  },
];

export default function CustomerShopPage({ catalogOnly = false }) {
  const { addItem } = useCart();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [sort, setSort] = useState('id_asc');
  const [quantities, setQuantities] = useState({});
  const [hoveredPillar, setHoveredPillar] = useState(null);
  const [detailProduct, setDetailProduct] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.categories || []));
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .get('/products', {
        params: {
          activeOnly: '1',
          search,
          categoryId: selectedCat || undefined,
          stockStatus: stockFilter || undefined,
          sort,
        },
      })
      .then((res) => setProducts(res.data.products || []))
      .finally(() => setLoading(false));
  }, [search, selectedCat, stockFilter, sort]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const getQty = (id) => quantities[id] || 1;
  const setQty = (id, val, max) => {
    const clean = Math.max(1, Math.min(max || 1, Number(val) || 1));
    setQuantities((prev) => ({ ...prev, [id]: clean }));
  };

  const handleAdd = (product) => {
    const qty = getQty(product.id);
    if (Number(product.quantity_on_hand) <= 0) {
      showToast('This item is currently out of stock.', 'error');
      return;
    }
    addItem(product, qty);
    showToast(`Added ${qty} × ${product.name} to cart.`);
  };

  const pickleballCat = categories.find((c) => c.name.toLowerCase().includes('pickleball'));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8 animate-fade-in">
      {!catalogOnly && (
        <>
          {/* Hero Banner */}
          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-maroon-700 via-maroon-600 to-maroon-900 text-white shadow-soft">
            <div
              className="absolute inset-0 bg-cover bg-right opacity-30 mix-blend-luminosity"
              style={{ backgroundImage: "url('/images/hero-sports.png')" }}
            />
            <div className="relative z-10 grid lg:grid-cols-12 gap-6 p-8 sm:p-12 items-center">
              <div className="lg:col-span-8 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-phgold-400 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-charcoal">
                    <Flame className="h-3.5 w-3.5" /> 50 Philippine Sports Gear
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-phgold-400/50 bg-white/10 px-3 py-1 text-xs font-bold text-phgold-400">
                    <Zap className="h-3.5 w-3.5" /> Pickleball Equipment Available
                  </span>
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-extrabold leading-tight tracking-tight">
                  <span className="text-white">Gear Up.</span>{' '}
                  <span className="text-phgold-400">Play Proud.</span>
                </h1>
                <p className="text-sm sm:text-base text-white/90 max-w-2xl leading-relaxed">
                  Shop Carbon Pickleball paddles, Liga basketballs, Palaro volleyballs, soccer & golf gear, authentic Arnis sticks, Sepak Takraw, boxing gloves, and fitness training equipment.
                </p>

                <div className="flex flex-wrap gap-3 pt-2">
                  {pickleballCat && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCat(String(pickleballCat.id));
                        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="btn-gold px-5 py-3 shadow"
                    >
                      Shop Pickleball & Rackets <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCat('');
                      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/20 transition"
                  >
                    Browse All 50 Products
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Interactive 3 Core Sports Pillars (Hover reveals related gear & highlight) */}
          <section className="grid gap-4 md:grid-cols-3">
            {FEATURED_SPORTS_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              const isHov = hoveredPillar === pillar.title;
              return (
                <div
                  key={pillar.title}
                  onMouseEnter={() => setHoveredPillar(pillar.title)}
                  onMouseLeave={() => setHoveredPillar(null)}
                  onClick={() => {
                    const match = categories.find((c) =>
                      pillar.title.includes('Ball')
                        ? c.name.includes('Basketball') || c.name.includes('Pickleball')
                        : pillar.title.includes('Arnis')
                        ? c.name.includes('Combat')
                        : c.name.includes('Fitness')
                    );
                    if (match) setSelectedCat(String(match.id));
                    document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`cursor-pointer rounded-2xl border p-5 transition-all duration-200 ${
                    isHov
                      ? '-translate-y-1 border-phgold-400 bg-maroon-700 text-white shadow-xl'
                      : 'border-cream-200 bg-white text-charcoal shadow-soft hover:border-phgold-400'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl transition ${
                        isHov ? 'bg-phgold-400 text-charcoal scale-110' : 'bg-maroon-50 text-maroon-700'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className={`text-[11px] font-bold uppercase ${isHov ? 'text-phgold-400' : 'text-maroon-600'}`}>
                      Explore →
                    </span>
                  </div>
                  <h3 className="font-display text-base font-extrabold">{pillar.title}</h3>
                  <p className={`mt-1 text-xs leading-relaxed ${isHov ? 'text-white/90' : 'text-neutral-500'}`}>
                    {pillar.desc}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {pillar.gear.map((g) => (
                      <span
                        key={g}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          isHov ? 'bg-white/15 text-phgold-400' : 'bg-cream-100 text-charcoal'
                        }`}
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        </>
      )}

      {/* Search & Filters */}
      <section id="catalog-section" className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-maroon-700">
              Sports Equipment Catalog{' '}
              <span className="ml-1 rounded-full bg-phgold-400 px-2.5 py-0.5 text-xs font-extrabold text-charcoal">
                {products.length} items
              </span>
            </h2>
            <p className="text-xs text-neutral-500">Hover any product for details & image zoom · Prices in Philippine Peso (₱)</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pickleball, ball, racket..."
                className="input-se pl-9 w-60"
              />
            </div>

            <select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)} className="input-se w-40">
              <option value="">All Stock</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
            </select>

            <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-se w-44">
              <option value="id_asc">Featured Sports</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCat('')}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all duration-200 ${
              selectedCat === ''
                ? 'bg-phgold-400 text-charcoal shadow-sm'
                : 'border border-cream-200 bg-white text-charcoal hover:border-maroon-600'
            }`}
          >
            All Sports ({categories.reduce((acc, c) => acc + Number(c.product_count || 0), 0)})
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCat(String(c.id))}
              title={c.description}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all duration-200 ${
                String(selectedCat) === String(c.id)
                  ? 'bg-maroon-700 text-white shadow-sm ring-2 ring-phgold-400/70'
                  : 'border border-cream-200 bg-white text-charcoal hover:border-maroon-600 hover:bg-maroon-50'
              }`}
            >
              {c.name} ({c.product_count})
            </button>
          ))}
        </div>

        {/* Loading Skeletons or Product Grid */}
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="card-se overflow-hidden animate-pulse">
                <div className="h-52 bg-cream-100" />
                <div className="p-4 space-y-3">
                  <div className="h-3 w-24 rounded bg-cream-200" />
                  <div className="h-4 w-3/4 rounded bg-cream-200" />
                  <div className="h-8 w-full rounded bg-cream-100" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => {
              const stock = Number(product.quantity_on_hand || 0);
              const outOfStock = stock <= 0;
              const currentQty = getQty(product.id);

              return (
                <div
                  key={product.id}
                  className="group card-se overflow-hidden flex flex-col hover:-translate-y-1.5 hover:border-phgold-400 hover:shadow-xl"
                >
                  <div
                    onClick={() => navigate(`/products/${product.id}`)}
                    className="relative h-52 cursor-pointer overflow-hidden bg-white flex items-center justify-center p-4 border-b border-cream-200"
                  >
                    <img
                      src={resolveImage(product.image_url)}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110"
                    />
                    <span className="absolute left-3 top-3 rounded-lg bg-maroon-700 px-2.5 py-0.5 text-[11px] font-bold text-phgold-400 shadow-sm">
                      {product.product_code}
                    </span>
                    <div className="absolute right-3 top-3">
                      <StatusBadge status={product.stock_status} />
                    </div>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-full bg-maroon-700/90 px-3 py-1.5 text-center text-[11px] font-semibold text-phgold-400 transition-transform duration-200 group-hover:translate-y-0">
                      Click to view full product details
                    </div>
                  </div>

                  <div className="flex-1 p-4 flex flex-col justify-between space-y-3">
                    <div className="space-y-1">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-maroon-600">
                        {product.category_name}
                      </p>
                      <h3
                        onClick={() => navigate(`/products/${product.id}`)}
                        className="cursor-pointer text-base font-extrabold text-charcoal leading-snug group-hover:text-maroon-700 transition"
                      >
                        {product.name}
                      </h3>
                      <p className="text-xs text-neutral-500 line-clamp-2 group-hover:text-neutral-700 transition">
                        {product.description}
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-cream-200">
                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="text-lg font-extrabold text-maroon-700">{formatPeso(product.price)}</span>
                          <span className="text-[11px] text-neutral-500"> / {product.unit}</span>
                        </div>
                        <span className="text-xs font-semibold text-neutral-600">
                          Stock: <strong>{stock}</strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center rounded-xl border border-cream-200 bg-cream-50">
                          <button
                            type="button"
                            disabled={outOfStock || currentQty <= 1}
                            onClick={() => setQty(product.id, currentQty - 1, stock)}
                            className="p-2 text-neutral-600 hover:text-maroon-700 disabled:opacity-40"
                            title="Decrease quantity"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-extrabold">{currentQty}</span>
                          <button
                            type="button"
                            disabled={outOfStock || currentQty >= stock}
                            onClick={() => setQty(product.id, currentQty + 1, stock)}
                            className="p-2 text-neutral-600 hover:text-maroon-700 disabled:opacity-40"
                            title="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => handleAdd(product)}
                          className="btn-maroon flex-1 py-2 px-3 text-xs"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          {outOfStock ? 'Sold Out' : 'Add to Cart'}
                        </button>

                        <button
                          type="button"
                          onClick={() => setDetailProduct(product)}
                          className="btn-outline p-2"
                          title="Quick View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!loading && products.length === 0 && (
          <div className="card-se p-10 text-center text-sm text-neutral-500">
            No sports equipment matched your search or filter.
          </div>
        )}
      </section>

      {/* Quick View Modal */}
      <Modal
        isOpen={Boolean(detailProduct)}
        onClose={() => setDetailProduct(null)}
        title={detailProduct?.name || 'Product Details'}
        maxWidth="max-w-xl"
      >
        {detailProduct && (
          <div className="space-y-4 animate-fade-in">
            <div className="h-64 rounded-2xl bg-white border border-cream-200 p-4 flex items-center justify-center overflow-hidden">
              <img
                src={resolveImage(detailProduct.image_url)}
                alt={detailProduct.name}
                className="h-full object-contain transition-transform duration-300 hover:scale-105"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-maroon-600">
                {detailProduct.category_name} · {detailProduct.product_code}
              </span>
              <StatusBadge status={detailProduct.stock_status} />
            </div>
            <p className="text-sm text-neutral-700 leading-relaxed">{detailProduct.description}</p>
            <div className="flex items-center justify-between rounded-xl bg-cream-50 border border-cream-200 p-4">
              <div>
                <p className="text-xs text-neutral-500">Unit Price</p>
                <p className="text-2xl font-extrabold text-maroon-700">
                  {formatPeso(detailProduct.price)} <span className="text-xs font-normal text-neutral-600">/ {detailProduct.unit}</span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-neutral-500">Stock Available</p>
                <p className="text-lg font-bold text-charcoal">
                  {detailProduct.quantity_on_hand} {detailProduct.unit}(s)
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => navigate(`/products/${detailProduct.id}`)} className="btn-outline">
                Full Page Details
              </button>
              <button
                type="button"
                disabled={Number(detailProduct.quantity_on_hand) <= 0}
                onClick={() => {
                  handleAdd(detailProduct);
                  setDetailProduct(null);
                  navigate('/cart');
                }}
                className="btn-maroon"
              >
                <ShoppingCart className="h-4 w-4" /> Add & Go to Cart
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
