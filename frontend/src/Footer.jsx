import { MarigoldLogo } from "./MarigoldLogo.jsx";

function Footer({ onNavigateSection }) {
  return (
    <footer className="w-full border-t border-border bg-background-subtle/60 theme-transition mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Brand */}
          <div className="space-y-2 max-w-md">
            <div className="flex items-center gap-2.5">
              <MarigoldLogo size={24} />
              <span className="font-serif text-[22px] leading-none text-text">
                Marigold
              </span>
            </div>
            <p className="text-xs sm:text-[13px] leading-relaxed text-text-muted">
              Calm, parallel JPEG, PNG, and WebP compression. Ephemeral RAM-only
              processing — never written to disk, purged immediately after
              compression or on exit.
            </p>
          </div>

          {/* Links */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] font-medium text-text-secondary">
            <button
              type="button"
              onClick={() => onNavigateSection("compress")}
              className="hover:text-accent transition-colors cursor-pointer"
            >
              Compress
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection("use-cases")}
              className="hover:text-accent transition-colors cursor-pointer"
            >
              Use Cases
            </button>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-text-muted">
          <span>© {new Date().getFullYear()} Marigold. All rights reserved.</span>
          <span className="font-mono text-[11px] tracking-tight">
            JPEG · PNG · WEBP &nbsp;·&nbsp; Volatile RAM Engine
          </span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
