import { useEffect, useState } from "react";
import { X, Download, ArrowRight } from "lucide-react";
import ImageCompareSlider from "./ImageCompareSlider.jsx";
import { formatFileSize, getFormatLabel } from "./utils.js";

function CompareModal({ item, onClose, onDownload }) {
  const [compressedUrl, setCompressedUrl] = useState("");

  useEffect(() => {
    if (!item?.compressedBlob) {
      setCompressedUrl("");
      return;
    }
    const url = URL.createObjectURL(item.compressedBlob);
    setCompressedUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [item]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (!item) return null;

  const savedBytes = Math.max(0, (item.size || 0) - (item.compressedSize || 0));
  const savedPct =
    item.size > 0
      ? Math.round(((item.size - item.compressedSize) / item.size) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/55 backdrop-blur-md animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Compare ${item.name}`}
    >
      <div
        className="w-full max-w-4xl rounded-3xl glass-card bg-surface-elevated border border-border-strong p-4 sm:p-6 shadow-2xl space-y-4 max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded-full bg-accent-soft text-accent border border-accent-border">
                {getFormatLabel(item.file)}
              </span>
              <h3 className="font-serif text-2xl leading-none text-text truncate">
                Before &amp; After
              </h3>
            </div>
            <p className="text-xs text-text-secondary truncate mt-1.5">
              {item.name}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className="w-9 h-9 rounded-full border border-border bg-surface-solid/80 hover:border-border-strong flex items-center justify-center text-text-secondary hover:text-text transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Comparison slider */}
        <div className="flex-1 min-h-0 flex items-center justify-center">
          {item.previewUrl && compressedUrl ? (
            <ImageCompareSlider
              originalSrc={item.previewUrl}
              compressedSrc={compressedUrl}
            />
          ) : (
            <div className="w-full aspect-video rounded-2xl control-well flex items-center justify-center text-sm text-text-muted">
              Comparison preview unavailable.
            </div>
          )}
        </div>

        {/* Stats & download footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border shrink-0">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono">
            <span className="text-text-muted line-through">
              {formatFileSize(item.size)}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-text-muted" />
            <span className="text-text font-semibold">
              {formatFileSize(item.compressedSize)}
            </span>
            {savedPct > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-success-soft text-success font-semibold">
                -{savedPct}% ({formatFileSize(savedBytes)} saved)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-border hover:border-border-strong text-xs font-semibold text-text-secondary hover:text-text transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => onDownload(item)}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-all cursor-pointer shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CompareModal;
