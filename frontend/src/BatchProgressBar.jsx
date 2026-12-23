import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { formatFileSize } from "./utils.js";

function BatchProgressBar({ progress, onCancelAll, isProcessing }) {
  if (!progress || progress.total < 1) return null;

  const {
    total,
    completed,
    failed,
    processing,
    progressPct,
    originalBytes,
    compressedBytes,
  } = progress;

  const isDone = completed + failed === total && total > 0;
  const reductionPct =
    originalBytes > 0 && compressedBytes > 0
      ? Math.round(((originalBytes - compressedBytes) / originalBytes) * 100)
      : 0;

  return (
    <div className="w-full rounded-2xl border border-accent-border bg-accent-soft/45 p-3.5 sm:p-4 space-y-2.5">
      {/* Header Info */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isProcessing && (
            <Loader2 className="w-4 h-4 text-accent animate-spin shrink-0" />
          )}
          {isDone && (
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
          )}
          <h3 className="font-medium text-xs sm:text-sm text-text">
            Processing {completed} of {total}
          </h3>
          <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-surface-solid/80 text-accent border border-accent-border">
            {progressPct}%
          </span>
        </div>

        {isProcessing && onCancelAll && (
          <button
            type="button"
            onClick={onCancelAll}
            className="text-xs font-medium text-danger hover:opacity-80 flex items-center gap-1 cursor-pointer transition-opacity"
          >
            <XCircle className="w-3.5 h-3.5" />
            Cancel
          </button>
        )}
      </div>

      {/* Progress Track */}
      <div className="w-full h-2 bg-surface-solid/70 border border-border/60 rounded-full overflow-hidden">
        <div
          className="h-full bg-accent rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Stats Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-text-secondary">
        <div className="flex flex-wrap items-center gap-2.5">
          <span>Input: {formatFileSize(originalBytes)}</span>
          {compressedBytes > 0 && (
            <span className="text-success font-semibold">
              Output: {formatFileSize(compressedBytes)} (-{reductionPct}%)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {processing > 0 && <span>{processing} in parallel</span>}
          {failed > 0 && (
            <span className="text-danger font-medium">Failed: {failed}</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default BatchProgressBar;
