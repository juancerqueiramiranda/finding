export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <circle
          cx="27"
          cy="27"
          r="14"
          fill="#ffd23f"
          stroke="currentColor"
          strokeWidth="5"
        />
        <path
          d="M37.5 37.5 51 51"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>
      <span className="font-display text-2xl font-bold tracking-tight">
        Finding
      </span>
    </span>
  );
}
