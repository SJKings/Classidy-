export function LogoMark({ size = 34, inverted = false }: { size?: number; inverted?: boolean }) {
  const bg = inverted ? "#FFFFFF" : "#2563EB";
  const fg = inverted ? "#2563EB" : "#FFFFFF";
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill={bg} />
      <path d="M21.5 11.2A7.5 7.5 0 1 0 21.5 20.8" fill="none" stroke={fg} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M16 12v4.2l2.6 1.6" fill="none" stroke={fg} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="23.5" cy="16" r="2" fill="#FBBF24" />
    </svg>
  );
}

export function PlayIcon({ color = "#FFFFFF", size = 24 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 3.5v17a.8.8 0 0 0 1.2.7l14.6-8.5a.8.8 0 0 0 0-1.4L6.2 2.8A.8.8 0 0 0 5 3.5z" fill={color} />
    </svg>
  );
}
