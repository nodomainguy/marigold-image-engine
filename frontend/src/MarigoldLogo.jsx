export function MarigoldLogo({ size = 32, pulse = false, className = "" }) {
  return (
    <img
      src="/marigold.svg"
      alt="Marigold"
      width={size}
      height={size}
      draggable={false}
      style={{ width: size, height: size }}
      className={`select-none shrink-0 object-contain transition-transform duration-300 ${
        pulse ? "marigold-pulse" : ""
      } ${className}`}
    />
  );
}

export function BotanicalFlourish({ logoSize = 46, className = "" }) {
  return (
    <div
      className={`flex items-center justify-center gap-3.5 sm:gap-5 select-none ${className}`}
      aria-hidden="true"
    >
      <svg
        width="108"
        height="18"
        viewBox="0 0 108 18"
        fill="none"
        className="w-16 sm:w-28 h-auto text-accent/55"
      >
        <path
          d="M2 9H78"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.65"
        />
        <path
          d="M78 9C83 9 86 3.5 92 3.5C95.5 3.5 98 5.5 100.5 9"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <path
          d="M78 9C83 9 86 14.5 92 14.5C95.5 14.5 98 12.5 100.5 9"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <path
          d="M52 9C56 6.2 61 4.8 66 5.4"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeLinecap="round"
          opacity="0.65"
        />
        <path
          d="M52 9C56 11.8 61 13.2 66 12.6"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeLinecap="round"
          opacity="0.65"
        />
        <circle cx="104.5" cy="9" r="1.7" fill="currentColor" opacity="0.8" />
        <circle cx="34" cy="9" r="1.15" fill="currentColor" opacity="0.55" />
      </svg>

      <div className="relative flex items-center justify-center">
        <span
          className="absolute inset-0 -m-2 rounded-full blur-xl opacity-45 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle, rgba(242,140,24,0.45) 0%, transparent 72%)",
          }}
        />
        <MarigoldLogo size={logoSize} className="relative drop-shadow-sm" />
      </div>

      <svg
        width="108"
        height="18"
        viewBox="0 0 108 18"
        fill="none"
        className="w-16 sm:w-28 h-auto text-accent/55 scale-x-[-1]"
      >
        <path
          d="M2 9H78"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.65"
        />
        <path
          d="M78 9C83 9 86 3.5 92 3.5C95.5 3.5 98 5.5 100.5 9"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <path
          d="M78 9C83 9 86 14.5 92 14.5C95.5 14.5 98 12.5 100.5 9"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <path
          d="M52 9C56 6.2 61 4.8 66 5.4"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeLinecap="round"
          opacity="0.65"
        />
        <path
          d="M52 9C56 11.8 61 13.2 66 12.6"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeLinecap="round"
          opacity="0.65"
        />
        <circle cx="104.5" cy="9" r="1.7" fill="currentColor" opacity="0.8" />
        <circle cx="34" cy="9" r="1.15" fill="currentColor" opacity="0.55" />
      </svg>
    </div>
  );
}

export default MarigoldLogo;
