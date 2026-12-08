const TONE_MAP = {
  'In Stock': 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Completed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Paid: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Confirmed: 'bg-sky-100 text-sky-800 border-sky-200',
  'Out for Delivery': 'bg-indigo-100 text-indigo-800 border-indigo-200',
  'Ready for Pickup': 'bg-teal-100 text-teal-800 border-teal-200',
  'Low Stock': 'bg-amber-100 text-amber-800 border-amber-200',
  Pending: 'bg-amber-100 text-amber-800 border-amber-200',
  Preparing: 'bg-amber-100 text-amber-800 border-amber-200',
  'Partially Paid': 'bg-amber-100 text-amber-800 border-amber-200',
  Unpaid: 'bg-orange-100 text-orange-800 border-orange-200',
  'Out of Stock': 'bg-rose-100 text-rose-800 border-rose-200',
  Cancelled: 'bg-rose-100 text-rose-800 border-rose-200',
  Inactive: 'bg-rose-100 text-rose-800 border-rose-200',
  Refunded: 'bg-neutral-200 text-neutral-700 border-neutral-300',
};

export default function StatusBadge({ status }) {
  const cls = TONE_MAP[status] || 'bg-neutral-100 text-neutral-700 border-neutral-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {status}
    </span>
  );
}
