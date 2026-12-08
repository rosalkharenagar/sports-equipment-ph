import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, X, Send, Sparkles, ShoppingCart, ExternalLink, Database } from 'lucide-react';
import { api, formatPeso, getErrorMessage, resolveImage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

export default function AiAssistantWidget() {
  const { user } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  const isStaffOrAdmin = ['admin', 'manager', 'staff'].includes(user?.role);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: isStaffOrAdmin
        ? 'Hello! Ask me for live low-stock alerts, 30-day sales summaries, or top-selling products from the SPORTS EQUIPMENT database.'
        : 'Welcome to SPORTS EQUIPMENT! Tell me your sport or budget (e.g., "Pickleball", "Basketball", "Arnis", "Under ₱1000") and I will recommend in-stock gear from our live catalog.',
      products: [],
      related: [],
    },
  ]);

  const quickPrompts = isStaffOrAdmin
    ? ['Low-stock alerts', 'Sales & order summary', 'Best-selling products']
    : ['Pickleball gear', 'Basketball gear', 'Arnis & Combat', 'Under ₱1000'];

  const sendQuery = async (text) => {
    const clean = text.trim();
    if (!clean || loading) return;
    setInput('');
    setMessages((prev) => [...prev, { sender: 'user', text: clean }]);
    setLoading(true);
    try {
      const { data } = await api.post('/ai_assistant', { message: clean });
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: data.reply,
          source: data.source,
          products: data.products || [],
          related: data.related || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { sender: 'bot', text: getErrorMessage(err), products: [], related: [] },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-50">
      {open && (
        <div className="mb-3 flex h-[500px] w-[350px] sm:w-[390px] flex-col overflow-hidden rounded-2xl border border-cream-200 bg-white shadow-2xl animate-fade-in">
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-maroon-700 to-maroon-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-phgold-400 text-charcoal">
                <Bot className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-extrabold leading-tight">Smart Sports Assistant</p>
                <p className="flex items-center gap-1 text-[10px] text-phgold-400 font-semibold">
                  <Database className="h-3 w-3" /> Connected to Live Store DB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-white/80 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Quick Chips */}
          <div className="flex flex-wrap gap-1.5 border-b border-cream-200 bg-cream-50 px-3 py-2">
            {quickPrompts.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendQuery(q)}
                className="rounded-full border border-maroon-200 bg-white px-2.5 py-1 text-[11px] font-bold text-maroon-700 transition hover:bg-phgold-400 hover:text-charcoal hover:border-phgold-400"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-cream-50/40">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                    m.sender === 'user'
                      ? 'bg-maroon-700 text-white'
                      : 'border border-cream-200 bg-white text-charcoal'
                  }`}
                >
                  {m.text}
                </div>

                {m.products?.length > 0 && (
                  <div className="mt-2 w-full space-y-2">
                    {m.products.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center gap-2.5 rounded-xl border border-cream-200 bg-white p-2 shadow-sm hover:border-phgold-400 transition"
                      >
                        <img
                          src={resolveImage(p.image_url)}
                          alt={p.name}
                          className="h-12 w-12 rounded-lg bg-cream-50 object-contain p-1 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="truncate text-xs font-bold text-charcoal">{p.name}</p>
                          <p className="text-[11px] font-extrabold text-maroon-700">
                            {formatPeso(p.price)} · <span className="text-neutral-500 font-medium">Stock: {p.quantity_on_hand}</span>
                          </p>
                        </div>
                        {!isStaffOrAdmin ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                addItem(p, 1);
                              }}
                              className="rounded-lg bg-maroon-700 p-1.5 text-white hover:bg-maroon-600"
                              title="Add to Cart"
                            >
                              <ShoppingCart className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpen(false);
                                navigate(`/products/${p.id}`);
                              }}
                              className="rounded-lg border border-cream-200 p-1.5 text-charcoal hover:bg-cream-100"
                              title="View Details"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              navigate(user?.role === 'admin' ? '/admin/inventory' : '/staff-manager/inventory');
                            }}
                            className="rounded-lg border border-cream-200 px-2 py-1 text-[10px] font-bold text-maroon-700 hover:bg-cream-100"
                          >
                            Inventory
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {m.related?.length > 0 && !isStaffOrAdmin && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    <span className="text-[10px] font-bold text-neutral-500 self-center mr-1">Related:</span>
                    {m.related.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          navigate(`/products/${r.id}`);
                        }}
                        className="rounded-full bg-cream-100 px-2 py-0.5 text-[10px] font-semibold text-maroon-700 hover:bg-phgold-400 hover:text-charcoal"
                      >
                        {r.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-cream-200 bg-white px-3 py-2 text-xs text-neutral-500">
                <Sparkles className="h-3.5 w-3.5 animate-spin text-maroon-600" /> Checking live store data...
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery(input);
            }}
            className="flex items-center gap-2 border-t border-cream-200 bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isStaffOrAdmin ? 'Ask about stock, sales, orders...' : 'Ask about sports gear or price...'}
              className="input-se py-2 text-xs"
            />
            <button type="submit" disabled={loading} className="btn-maroon p-2.5 shrink-0">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="group flex items-center gap-2.5 rounded-full bg-maroon-700 px-4 py-3 text-white shadow-xl border-2 border-phgold-400 transition duration-200 hover:-translate-y-0.5 hover:bg-maroon-600"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-phgold-400 text-charcoal">
          <Sparkles className="h-4 w-4" />
        </span>
        <span className="text-xs font-extrabold tracking-wide">
          {open ? 'Close Assistant' : 'Sports AI Assistant'}
        </span>
      </button>
    </div>
  );
}
