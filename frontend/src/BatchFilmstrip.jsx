import { useMemo } from "react";
import { CheckCircle2, AlertCircle, Loader2, RotateCcw, X, Clock, Layers } from "lucide-react";
import { formatFileSize, getFormatLabel } from "./utils.js";

export default function BatchFilmstrip({
  items = [],
  selectedId,
  onSelect,
  onRemove,
  onRetry,
  compressing = false,
}) {
  const totalBytes = useMemo(
    () => items.reduce((acc, i) => acc + (i.size || 0), 0),
    [items]
  );

  if (!items || items.length === 0) return null;

  return (
    <div className="glass-card rounded-2xl p-3 shrink-0 space-y-2">
      {/* Filmstrip Header */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2 min-w-0">
          <Layers className="w-4 h-4 text-accent shrink-0" />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-text">
            Batch Queue ({items.length})
          </span>
          <span className="hidden sm:inline text-[11px] text-text-muted truncate">
            Select an item to inspect in the canvas
          </span>
        </div>
        <div className="shrink-0 font-mono text-[11px] text-text-muted">
          Total: {formatFileSize(totalBytes)}
        </div>
      </div>

      {/* Horizontal Scrolling Filmstrip Track */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1 pt-0.5 no-scrollbar scroll-smooth">
        {items.map((item, idx) => {
          const isSelected = item.id === selectedId;
          const formatLabel = getFormatLabel(item.file);

          const isSuccess = item.status === "SUCCESS";
          const isProcessing = item.status === "PROCESSING";
          const isError = item.status === "ERROR";
          const isQueued = item.status === "QUEUED";

          const savedPct =
            isSuccess && item.size > 0
              ? Math.round(((item.size - item.compressedSize) / item.size) * 100)
              : 0;

          return (
            <div
              key={item.id}
              onClick={() => onSelect && onSelect(item.id)}
              className={`group relative flex items-center gap-2.5 p-2 rounded-xl border shrink-0 transition-all duration-200 cursor-pointer w-[212px] select-none ${
                isSelected
                  ? "border-accent bg-accent-soft/75 ring-1 ring-accent/40 shadow-xs"
                  : "border-border bg-surface-solid/60 hover:border-border-strong hover:bg-surface-elevated opacity-85 hover:opacity-100"
              }`}
            >
              {/* Thumbnail */}
              <div className="relative w-12 h-12 rounded-lg overflow-hidden control-well shrink-0 border border-border/70">
                {item.previewUrl ? (
                  <img
                    src={item.previewUrl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[10px] text-text-muted font-mono">
                    IMG
                  </div>
                )}
                <span className="absolute bottom-0.5 left-0.5 font-mono text-[9px] font-semibold px-1 rounded bg-black/65 text-white leading-tight">
                  #{idx + 1}
                </span>
              </div>

              {/* Card Meta & Status */}
              <div className="min-w-0 flex-1 pr-4">
                <div className="flex items-center gap-1">
                  {formatLabel && (
                    <span className="font-mono text-[9px] font-semibold px-1 rounded bg-accent-soft text-accent border border-accent-border shrink-0 leading-tight">
                      {formatLabel}
                    </span>
                  )}
                  <p className="text-xs font-medium truncate text-text" title={item.name}>
                    {item.name}
                  </p>
                </div>

                <div className="flex items-center gap-1 font-mono text-[10px] text-text-muted mt-0.5">
                  <span>{formatFileSize(item.size)}</span>
                  {item.dimensions && (
                    <span className="truncate">
                      · {item.dimensions.width}×{item.dimensions.height}
                    </span>
                  )}
                </div>

                <div className="mt-1">
                  {isQueued && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-text-muted">
                      <Clock className="w-2.5 h-2.5" />
                      Queued
                    </span>
                  )}

                  {isProcessing && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-accent">
                      <Loader2 className="w-2.5 h-2.5 animate-spin" />
                      Compressing…
                    </span>
                  )}

                  {isSuccess && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-success">
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      -{savedPct}% saved
                    </span>
                  )}

                  {isError && (
                    <div className="inline-flex items-center gap-1 text-[10px] text-danger font-medium">
                      <AlertCircle className="w-2.5 h-2.5" />
                      <span>Failed</span>
                      {onRetry && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRetry(item.id);
                          }}
                          className="p-0.5 hover:bg-danger-soft rounded cursor-pointer"
                          title="Retry"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {!compressing && onRemove && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(item.id);
                  }}
                  className="absolute top-1.5 right-1.5 p-1 rounded-full text-text-muted hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                  title="Remove from batch"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
