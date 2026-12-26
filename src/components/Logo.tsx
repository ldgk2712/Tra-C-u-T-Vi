/** Dấu hiệu: địa bàn 12 cung bao quanh Thiên Bàn. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3 3h26v26H3zM9.5 3v6.5H3M16 3v6.5M22.5 3v6.5H29M9.5 29v-6.5H3M16 29v-6.5M22.5 29v-6.5H29M3 16h6.5M29 16h-6.5M9.5 9.5h13v13h-13z" />
      <path d="M16 12.4 19.6 16 16 19.6 12.4 16z" fill="#b8402f" stroke="none" />
    </svg>
  );
}
