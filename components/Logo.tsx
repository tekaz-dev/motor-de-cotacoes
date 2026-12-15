export function Marca({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="16" fill="#0F1B2D" />
      <path d="M30 22 L60 12 L60 32 Z" fill="#F2A71B" opacity=".9" />
      <path d="M26 18h8l3 32H23z" fill="#FAF7F2" />
      <rect x="24" y="14" width="12" height="6" rx="2" fill="#F2A71B" />
      <rect x="19" y="49" width="22" height="5" rx="2" fill="#FAF7F2" />
      <path d="M25.2 30h9.6l.5 5h-10.6z" fill="#0F1B2D" />
    </svg>
  );
}
export function Logo({ claro = false, sub = true }: { claro?: boolean; sub?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Marca />
      <span className="leading-none">
        <span className={`block text-[19px] font-extrabold tracking-tight ${claro ? "text-papel" : "text-tinta"}`}>faro</span>
        {sub && <span className={`block text-[10px] font-semibold uppercase tracking-[.14em] ${claro ? "text-papel/60" : "text-tinta/55"}`}>proteção veicular</span>}
      </span>
    </span>
  );
}
