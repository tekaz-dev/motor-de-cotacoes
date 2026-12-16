/** Símbolo da Farolux: um farol na noite, e só a luz dele acesa. */
export function Marca({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0 overflow-visible">
      <defs>
        <linearGradient id="fx-feixe" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFD27A" stopOpacity=".95" />
          <stop offset="1" stopColor="#F7B538" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="fx-halo" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFE3A3" stopOpacity=".9" />
          <stop offset=".45" stopColor="#F7B538" stopOpacity=".35" />
          <stop offset="1" stopColor="#F7B538" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x=".5" y=".5" width="63" height="63" rx="16" fill="#0B1322" stroke="#1D2940" />
      {/* feixe de luz */}
      <path d="M33 20 L63 8 L63 34 Z" fill="url(#fx-feixe)" />
      <circle cx="30" cy="20" r="14" fill="url(#fx-halo)" />
      {/* torre apagada, em tons da noite */}
      <path d="M25.5 26h9l3.2 25H22.3z" fill="#2A3852" />
      <path d="M24.6 33h10.8l.7 5.5H23.9z" fill="#3A4B69" />
      <path d="M23.4 43h13.2l.6 4.5H22.8z" fill="#3A4B69" />
      <rect x="18" y="51" width="24" height="5" rx="2.5" fill="#2A3852" />
      {/* lanterna acesa */}
      <path d="M24 16.5a6 6 0 0112 0V26H24z" fill="#34445F" />
      <rect x="25.5" y="17" width="9" height="8" rx="2" fill="#FFD27A" />
      <rect x="27.5" y="18.5" width="5" height="5" rx="1.2" fill="#FFF4D6" />
    </svg>
  );
}

export function Logo({ sub = true, size = 34 }: { sub?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Marca size={size} />
      <span className="leading-none">
        <span className="block text-[19px] font-extrabold tracking-tight text-tinta">farolux</span>
        {sub && <span className="block text-[10px] font-semibold uppercase tracking-[.14em] text-tinta/50">proteção veicular</span>}
      </span>
    </span>
  );
}
