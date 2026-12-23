import { Moon, Sun } from "lucide-react";
import { MarigoldLogo } from "./MarigoldLogo.jsx";

function Navbar({
  onBrandClick,
  onNavigateSection,
  darkMode,
  onToggleTheme,
  phase,
  hasItems = false,
  onOpenStudio,
}) {
  return (
    <header className="sticky top-0 z-40 w-full glass-nav safe-top theme-transition shrink-0">
      <nav
        aria-label="Primary navigation"
        className="max-w-6xl mx-auto flex items-center justify-between gap-3 px-4 sm:px-6 h-16"
      >
        {/* Left: Marigold mark + wordmark */}
        <button
          type="button"
          onClick={onBrandClick}
          className="flex items-center gap-2.5 group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 rounded-xl pr-1.5"
        >
          <MarigoldLogo
            size={30}
            className="group-hover:rotate-6 transition-transform duration-500"
          />
          <span className="font-serif text-[26px] leading-none tracking-[-0.015em] text-text">
            Marigold
          </span>
        </button>

        {/* Center: Clean editorial navigation links */}
        <div className="hidden md:flex items-center gap-1 p-1 rounded-full control-well border border-border/70">
          <button
            type="button"
            onClick={() => onNavigateSection("compress")}
            className={`px-3.5 py-1.5 text-[13px] font-medium rounded-full transition-all duration-200 cursor-pointer ${
              phase === "landing"
                ? "text-text hover:bg-surface-elevated"
                : "text-text-secondary hover:text-text hover:bg-surface-elevated/70"
            }`}
          >
            Compress
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection("use-cases")}
            className="px-3.5 py-1.5 text-[13px] font-medium text-text-secondary hover:text-text hover:bg-surface-elevated/70 rounded-full transition-all duration-200 cursor-pointer"
          >
            Use Cases
          </button>
          {hasItems && phase === "landing" && onOpenStudio && (
            <button
              type="button"
              onClick={onOpenStudio}
              className="px-3.5 py-1.5 text-[13px] font-medium text-accent hover:bg-accent-soft rounded-full transition-all duration-200 cursor-pointer"
            >
              Studio
            </button>
          )}
        </div>

        {/* Right: Smooth Light / Dusk mode toggle pill */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            role="switch"
            aria-checked={darkMode}
            aria-label={darkMode ? "Switch to Light mode" : "Switch to Dusk mode"}
            title={darkMode ? "Switch to Light mode" : "Switch to Dusk mode"}
            className="relative inline-flex items-center gap-1 p-1 rounded-full border border-border bg-surface-solid/80 hover:border-border-strong transition-all duration-300 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            <span
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all duration-300 ${
                !darkMode
                  ? "bg-accent-soft text-accent shadow-xs"
                  : "text-text-muted hover:text-text-secondary"
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Light</span>
            </span>
            <span
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all duration-300 ${
                darkMode
                  ? "bg-accent-soft text-accent-bright shadow-xs"
                  : "text-text-muted hover:text-text-secondary"
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dusk</span>
            </span>
          </button>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
