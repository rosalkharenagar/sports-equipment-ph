import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;
  const isErr = toast.type === 'error';

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm">
      <div
        className={`flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lg ${
          isErr
            ? 'border-rose-200 bg-rose-50 text-rose-900'
            : 'border-emerald-200 bg-emerald-50 text-emerald-900'
        }`}
      >
        {isErr ? <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
        <p className="text-sm font-medium">{toast.message}</p>
        <button type="button" onClick={onDismiss} className="ml-2 text-neutral-500 hover:text-neutral-800">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
