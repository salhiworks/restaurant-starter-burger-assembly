/** The house mark: a burger drawn as its parts, pulled apart. Crown, three layers, heel. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M5 11.5C5 6.3 9.9 3 16 3s11 3.3 11 8.5z" fill="currentColor" />
      <rect x="4" y="14" width="24" height="2.6" rx="1.3" fill="currentColor" />
      <rect x="3" y="18.6" width="26" height="3.4" rx="1.7" fill="currentColor" />
      <path d="M5 24h22v1.5c0 2-1.6 3.5-3.5 3.5h-15C6.6 29 5 27.5 5 25.5z" fill="currentColor" />
    </svg>
  );
}
