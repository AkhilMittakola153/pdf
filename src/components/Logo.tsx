// PDF Suite logo: a page with a shield and tick, because files stay private on your device.
export default function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <path d="M14 0H44L56 12V58Q56 64 50 64H14Q8 64 8 58V6Q8 0 14 0Z" fill="#2563EB" />
      <path d="M44 0V8Q44 12 48 12H56Z" fill="#BFDBFE" />
      <path d="M32 22L44 27V38Q44 48 32 53Q20 48 20 38V27Z" fill="#FFFFFF" />
      <path d="M26 38L31 43L39 33" fill="none" stroke="#2563EB" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
