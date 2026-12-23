import { CheckCircle2, AlertCircle, Loader2, RotateCcw, X, Clock } from "lucide-react";
import { formatFileSize, getFormatLabel } from "./utils.js";

function BatchItemCard({ item, isSelected, onSelect, onRetry, onRemove }) {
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
      onClick={onSelect}
      className={`group relative flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-2xl border transition-all duration-200 cursor-pointer ${
        isSelected
          ? "border-accent bg-accent-soft/75 ring-1 ring-accent/35 shadow-xs"
          : "border-border bg-surface-solid/65 hover:border-border-strong hover:bg-surface-elevated"
      }`}
    >
      {/* Thumbnail + Details */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="relative w-11 h-11 rounded-xl overflow-hidden control-well shrink-0 border border-border/70">
          {item.previewUrl ? (
            <img
              src={item.previewUrl}
              alt={item.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center font-mono text-[10px] text-text-muted">
              IMG
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {formatLabel && (
              <span className="font-mono text-[9px] font-semibold px-1.5 py-0.5 rounded bg-accent-soft text-accent border border-accent-border shrink-0">
                {formatLabel}
              </span>
            )}
            <p className="text-xs sm:text-sm font-medium text-text truncate max-w-[140px] sm:max-w-[220px]">
              {item.name}
            </p>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-[11px] text-text-muted mt-0.5">
            <span>{formatFileSize(item.size)}</span>
            {item.dimensions && (
              <span>
                · {item.dimensions.width}×{item.dimensions.height}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Status & Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        {isQueued && (
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium px-2 py-0.5 rounded-full control-well text-text-muted">
            <Clock className="w-3 h-3" />
            Queued
          </span>
        )}

        {isProcessing && (
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent-soft text-accent">
            <Loader2 className="w-3 h-3 animate-spin" />
            Working
          </span>
        )}

        {isSuccess && (
          <div className="flex flex-col items-end font-mono">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-success">
              <CheckCircle2 className="w-3 h-3" />
              -{savedPct}%
            </span>
            <span className="text-[10px] text-text-muted">
              {formatFileSize(item.compressedSize)}
            </span>
          </div>
        )}

        {isError && (
          <div className="flex items-center gap-1">
            <span
              className="text-[11px] text-danger font-medium flex items-center gap-1"
              title={item.error}
            >
              <AlertCircle className="w-3 h-3" />
              Failed
            </span>
            {onRetry && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRetry(item.id);
                }}
                className="p-1 rounded-full hover:bg-accent-soft text-accent transition-colors cursor-pointer"
                title="Retry"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        {isQueued && onRemove && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemove(item.id);
            }}
            className="p-1 rounded-full text-text-muted hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer"
            title="Remove from batch"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export default BatchItemCard;
