export default function BrandLogo({ light = false, subtitle = 'PHILIPPINE SPORTS GEAR' }) {
  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${
          light ? 'bg-white text-maroon-700' : 'bg-maroon-700 text-white'
        }`}
      >
        <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none">
          <path
            d="M18 3L30 8V18C30 25.5 24.8 31.2 18 33C11.2 31.2 6 25.5 6 18V8L18 3Z"
            stroke="currentColor"
            strokeWidth="2.4"
            fill="currentColor"
            fillOpacity="0.12"
          />
          <circle cx="18" cy="17" r="5" fill="#FFC400" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M18 9V11M18 23V25M10 17H12M24 17H26M12.3 11.3L13.7 12.7M22.3 21.3L23.7 22.7M23.7 11.3L22.3 12.7M13.7 21.3L12.3 22.7"
            stroke="#FFC400"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div className="leading-tight">
        <span className={`block font-display text-sm font-extrabold tracking-wide ${light ? 'text-white' : 'text-maroon-700'}`}>
          SPORTS EQUIPMENT
        </span>
        <span
          className={`block text-[10px] font-bold uppercase tracking-widest ${
            light ? 'text-phgold-400' : 'text-maroon-600'
          }`}
        >
          {subtitle}
        </span>
      </div>
    </div>
  );
}
