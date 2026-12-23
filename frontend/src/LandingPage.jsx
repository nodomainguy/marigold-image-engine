import { useMemo, useRef, useState } from "react";
import FileSaver from "file-saver";
import JSZip from "jszip";
import {
  UploadCloud,
  Sliders,
  Target,
  Zap,
  Download,
  Archive,
  Trash2,
  RotateCcw,
  Eye,
  Plus,
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Clock,
  Loader2,
  Sparkles,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { MarigoldLogo, BotanicalFlourish } from "./MarigoldLogo.jsx";
import BatchProgressBar from "./BatchProgressBar.jsx";
import CompareModal from "./CompareModal.jsx";
import Spinner from "./Spinner.jsx";
import useScrollReveal from "./useScrollReveal.js";
import { USE_CASE_PRESETS } from "./presets.js";
import { formatFileSize, getFormatLabel } from "./utils.js";

const SUPPORTED_FORMATS = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

function LandingPage({
  batchItems = [],
  compressing = false,
  queueProgress = null,
  onAddFiles,
  onRemoveItem,
  onClearAll,
  onStartCompression,
  onCancelCompression,
  onRetryItem,
  onOpenStudio,
  onOpenDownloads,
  onApplyPreset,
  compression,
  setCompression,
  usingRange,
  setUsingRange,
  desiredSize,
  setDesiredSize,
  measure,
  setMeasure,
  allowResize,
  setAllowResize,
  activePresetId,
}) {
  useScrollReveal();

  const [dragOver, setDragOver] = useState(false);
  const [compareItem, setCompareItem] = useState(null);
  const [isZipping, setIsZipping] = useState(false);
  const fileInputRef = useRef(null);
  const addMoreInputRef = useRef(null);

  const activePreset = useMemo(
    () => USE_CASE_PRESETS.find((p) => p.id === activePresetId) || null,
    [activePresetId]
  );

  const successItems = useMemo(
    () => batchItems.filter((i) => i.status === "SUCCESS" && i.compressedBlob),
    [batchItems]
  );

  const totalOriginalBytes = useMemo(
    () => batchItems.reduce((acc, i) => acc + (i.size || 0), 0),
    [batchItems]
  );

  const totalSuccessOrigBytes = useMemo(
    () => successItems.reduce((acc, i) => acc + (i.size || 0), 0),
    [successItems]
  );

  const totalCompressedBytes = useMemo(
    () => successItems.reduce((acc, i) => acc + (i.compressedSize || 0), 0),
    [successItems]
  );

  const totalSavedBytes = Math.max(
    0,
    totalSuccessOrigBytes - totalCompressedBytes
  );
  const totalSavedPct =
    totalSuccessOrigBytes > 0
      ? Math.round((totalSavedBytes / totalSuccessOrigBytes) * 100)
      : 0;

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer?.files?.length) {
      onAddFiles(e.dataTransfer.files, { append: batchItems.length > 0 });
    }
  };

  const handleDownloadSingle = (item) => {
    if (!item?.compressedBlob) return;
    FileSaver.saveAs(item.compressedBlob, `marigold_${item.name || "image.jpg"}`);
  };

  const handleDownloadAll = async () => {
    if (successItems.length === 0 || isZipping) return;
    if (successItems.length === 1) {
      handleDownloadSingle(successItems[0]);
      return;
    }

    setIsZipping(true);
    const toastId = toast.loading("Packaging compressed images into ZIP...");
    try {
      const zip = new JSZip();
      successItems.forEach((item) => {
        zip.file(`marigold_${item.name || "image.jpg"}`, item.compressedBlob);
      });
      const zipBlob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: { level: 6 },
      });
      FileSaver.saveAs(zipBlob, `marigold_batch_${successItems.length}_images.zip`);
      toast.success("ZIP archive downloaded!", { id: toastId });
    } catch {
      toast.error("Failed to package ZIP archive", { id: toastId });
    } finally {
      setIsZipping(false);
    }
  };

  const hasQueue = batchItems.length > 0;
  const hasQueuedOrError = batchItems.some(
    (i) => i.status === "QUEUED" || i.status === "ERROR"
  );

  return (
    <div className="w-full">
      {/* ================================================================= */}
      {/* 1. HERO + ACTIVE COMPRESSOR ZONE (ABOVE THE FOLD)                 */}
      {/* ================================================================= */}
      <section
        id="compress"
        className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-14 sm:pb-20 scroll-mt-20"
      >
        {/* Editorial Hero Header */}
        <div className="flex flex-col items-center text-center max-w-2xl mx-auto space-y-4 sm:space-y-5 animate-fadeInUp">
          {/* Ephemeral RAM-only top badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-card text-[11px] sm:text-xs font-medium text-text-secondary">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            <span>
              Ephemeral RAM-only batch compression · Never saved to disk
            </span>
          </div>

          {/* Symmetrical botanical flourish + 46px Marigold centerpiece */}
          <BotanicalFlourish logoSize={46} className="pt-1" />

          {/* Serif Display Headline */}
          <h1 className="font-serif text-[clamp(2.65rem,6vw,4.35rem)] leading-[1.03] tracking-[-0.02em] text-text">
            Images made <span className="italic text-accent">lighter</span>,
            <br className="hidden sm:inline" /> never lingering behind.
          </h1>

          {/* Concise Subtitle */}
          <p className="text-[15px] sm:text-base leading-relaxed text-text-secondary max-w-xl">
            Quiet, parallel compression for JPEG, PNG, and WebP. Streamed
            directly into server memory for fast processing and purged
            immediately after compression or on exit.
          </p>

          {/* Subtle Format Badges */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
            {["JPG / JPEG", "PNG", "WEBP"].map((fmt) => (
              <span
                key={fmt}
                className="font-mono text-[11px] font-medium px-2.5 py-1 rounded-full bg-accent-soft text-accent border border-accent-border"
              >
                {fmt}
              </span>
            ))}
          </div>
        </div>

        {/* Interactive Glassmorphic Dropzone Card */}
        <div className="mt-8 sm:mt-10 max-w-3xl mx-auto">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragEnter={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) {
                setDragOver(false);
              }
            }}
            onDrop={handleDrop}
            className={`glass-card rounded-[28px] p-3 sm:p-4 transition-all duration-300 ease-out ${
              dragOver ? "scale-[1.012]" : ""
            }`}
            style={{
              boxShadow: dragOver ? "var(--shadow-glow)" : "var(--shadow-glass)",
            }}
          >
            {/* Dashed Drop Area */}
            <label
              htmlFor="marigold-file-input"
              className={`group flex flex-col items-center justify-center text-center rounded-[22px] border border-dashed px-5 py-8 sm:px-8 sm:py-11 cursor-pointer select-none transition-all duration-300 ${
                dragOver
                  ? "border-accent bg-accent-soft/65"
                  : "border-border-strong bg-surface-solid/45 hover:border-accent/65 hover:bg-surface-solid/75"
              }`}
            >
              <div className="relative mb-4">
                <span
                  aria-hidden="true"
                  className={`absolute inset-0 -m-3 rounded-full blur-xl transition-opacity duration-300 pointer-events-none ${
                    dragOver || compressing ? "opacity-75" : "opacity-0 group-hover:opacity-40"
                  }`}
                  style={{
                    background:
                      "radial-gradient(circle, rgba(242,140,24,0.45) 0%, transparent 72%)",
                  }}
                />
                <MarigoldLogo
                  size={54}
                  pulse={dragOver || compressing}
                  className="relative"
                />
              </div>

              <p className="font-serif text-2xl sm:text-[28px] leading-tight text-text mb-1.5">
                {dragOver
                  ? "Release to add to your batch"
                  : compressing
                  ? "Compressing in memory…"
                  : "Drop your images here"}
              </p>
              <p className="text-xs sm:text-[13px] text-text-muted max-w-md mb-5">
                Single or multiple files up to{" "}
                <span className="font-mono text-text-secondary">1 GB</span> each
                · JPEG, PNG, and WebP
              </p>

              <div className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover active:scale-[0.98] text-white font-semibold text-sm px-6 py-3 rounded-full shadow-sm transition-all duration-200">
                <UploadCloud className="w-4 h-4" />
                <span>Select Images</span>
              </div>

              <input
                ref={fileInputRef}
                id="marigold-file-input"
                type="file"
                multiple
                hidden
                accept={SUPPORTED_FORMATS.join(", ")}
                onChange={(e) => {
                  if (e.target.files?.length) {
                    onAddFiles(e.target.files, { append: hasQueue });
                  }
                  e.target.value = "";
                }}
              />
            </label>

            {/* Quick Inline Compression Controls */}
            <div className="mt-3 rounded-[20px] control-well border border-border/70 px-4 py-3.5 sm:px-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-solid/80 border border-border/80">
                  <button
                    type="button"
                    disabled={compressing}
                    onClick={() => setUsingRange(true)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer ${
                      usingRange
                        ? "bg-accent text-white shadow-xs"
                        : "text-text-secondary hover:text-text"
                    }`}
                  >
                    <Sliders className="w-3 h-3" />
                    <span>Quality</span>
                  </button>
                  <button
                    type="button"
                    disabled={compressing}
                    onClick={() => setUsingRange(false)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer ${
                      !usingRange
                        ? "bg-accent text-white shadow-xs"
                        : "text-text-secondary hover:text-text"
                    }`}
                  >
                    <Target className="w-3 h-3" />
                    <span>Target Size</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {activePreset && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-accent-soft text-accent border border-accent-border">
                      <Sparkles className="w-3 h-3" />
                      {activePreset.title}
                    </span>
                  )}
                  <span className="hidden sm:inline font-mono text-[11px] text-text-muted">
                    {usingRange
                      ? `Strength: ${compression}%`
                      : desiredSize
                      ? `Max: ${desiredSize} ${measure}`
                      : "Set target"}
                  </span>
                </div>
              </div>

              {usingRange ? (
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-0.5">
                  <div className="flex-1 flex items-center gap-3">
                    <span className="text-[11px] font-mono text-text-muted shrink-0">
                      10%
                    </span>
                    <input
                      type="range"
                      min="10"
                      max="100"
                      value={compression}
                      disabled={compressing}
                      onChange={(e) => setCompression(Number(e.target.value))}
                      aria-label="Compression strength"
                      className="marigold-slider flex-1"
                    />
                    <span
                      className={`text-xs font-mono font-semibold w-10 text-right shrink-0 ${
                        compression === 100 ? "text-warn" : "text-accent"
                      }`}
                    >
                      {compression}%
                    </span>
                  </div>

                  {compression === 100 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-warn">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      Aggressive color quantization
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                  <div className="flex items-center gap-1.5 flex-1 min-w-[180px] max-w-[260px]">
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={desiredSize}
                      disabled={compressing}
                      onChange={(e) => setDesiredSize(e.target.value)}
                      placeholder="e.g. 250"
                      aria-label="Target file size"
                      className="w-full min-w-0 font-mono text-sm px-3 py-1.5 rounded-xl border border-border bg-surface-solid/90 text-text placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
                    />
                    <select
                      value={measure}
                      disabled={compressing}
                      onChange={(e) => setMeasure(e.target.value)}
                      aria-label="Size unit"
                      className="font-mono text-xs font-semibold px-2.5 py-2 rounded-xl border border-border bg-surface-solid/90 text-text focus:outline-none focus:border-accent cursor-pointer shrink-0"
                    >
                      <option value="KB">KB</option>
                      <option value="MB">MB</option>
                    </select>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs text-text-secondary cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={allowResize}
                      disabled={compressing}
                      onChange={(e) => setAllowResize(e.target.checked)}
                      className="w-4 h-4 rounded accent-accent cursor-pointer"
                    />
                    <span>Allow dimension downscaling</span>
                  </label>
                </div>
              )}
            </div>
          </div>

          <p className="text-center text-[11px] sm:text-xs text-text-muted mt-3.5">
            Ephemeral RAM-only processing — never written to disk, purged
            immediately after compression or on exit.
          </p>
        </div>

        {/* ================================================================= */}
        {/* ACTIVE QUEUE & RESULTS AREA (INLINE ON HOMEPAGE)                  */}
        {/* ================================================================= */}
        {hasQueue && (
          <div className="mt-10 max-w-3xl mx-auto animate-fadeIn">
            <div className="glass-card rounded-[26px] p-4 sm:p-6 space-y-4">
              {/* Queue Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="font-serif text-[26px] leading-none text-text">
                      Active Queue
                    </h2>
                    <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-accent-soft text-accent border border-accent-border">
                      {batchItems.length}{" "}
                      {batchItems.length === 1 ? "image" : "images"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-text-muted">
                    <span>Total: {formatFileSize(totalOriginalBytes)}</span>
                    {successItems.length > 0 && (
                      <>
                        <ArrowRight className="w-3 h-3" />
                        <span className="text-text font-semibold">
                          {formatFileSize(totalCompressedBytes)}
                        </span>
                        {totalSavedPct > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-success-soft text-success font-semibold">
                            -{totalSavedPct}% saved
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Queue utility actions */}
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={addMoreInputRef}
                    type="file"
                    multiple
                    hidden
                    accept={SUPPORTED_FORMATS.join(", ")}
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        onAddFiles(e.target.files, { append: true });
                      }
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    disabled={compressing}
                    onClick={() => addMoreInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-surface-solid/75 hover:border-border-strong text-xs font-medium text-text-secondary hover:text-text disabled:opacity-45 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={onOpenStudio}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-surface-solid/75 hover:border-accent/50 text-xs font-medium text-text-secondary hover:text-accent transition-colors cursor-pointer"
                  >
                    <span>Studio</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={compressing}
                    onClick={onClearAll}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-surface-solid/75 hover:border-danger/50 text-xs font-medium text-text-muted hover:text-danger disabled:opacity-45 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear
                  </button>
                </div>
              </div>

              {/* Live Batch Progress Bar */}
              {compressing && queueProgress && (
                <BatchProgressBar
                  progress={queueProgress}
                  onCancelAll={onCancelCompression}
                  isProcessing={compressing}
                />
              )}

              {/* Item Cards */}
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-0.5 no-scrollbar">
                {batchItems.map((item) => {
                  const isQueued = item.status === "QUEUED";
                  const isProcessing = item.status === "PROCESSING";
                  const isSuccess = item.status === "SUCCESS";
                  const isError = item.status === "ERROR";
                  const fmt = getFormatLabel(item.file);
                  const savedPct =
                    isSuccess && item.size > 0
                      ? Math.round(
                          ((item.size - item.compressedSize) / item.size) * 100
                        )
                      : 0;

                  return (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl border border-border bg-surface-solid/70 hover:border-border-strong transition-colors"
                    >
                      {/* Thumbnail + metadata */}
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-border/80 control-well">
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

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            {fmt && (
                              <span className="font-mono text-[9px] font-semibold px-1.5 py-0.5 rounded bg-accent-soft text-accent border border-accent-border shrink-0">
                                {fmt}
                              </span>
                            )}
                            <p
                              className="text-xs sm:text-sm font-medium text-text truncate"
                              title={item.name}
                            >
                              {item.name}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-text-muted mt-0.5">
                            <span>{formatFileSize(item.size)}</span>
                            {item.dimensions && (
                              <span>
                                · {item.dimensions.width}×{item.dimensions.height}
                              </span>
                            )}
                            {isSuccess && (
                              <>
                                <ArrowRight className="w-3 h-3 inline text-text-muted" />
                                <span className="text-text font-semibold">
                                  {formatFileSize(item.compressedSize)}
                                </span>
                                {savedPct > 0 && (
                                  <span className="px-1.5 py-0.2 rounded-full bg-success-soft text-success text-[10px] font-semibold">
                                    -{savedPct}%
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Status & row actions */}
                      <div className="flex items-center justify-end gap-1.5 shrink-0">
                        {isQueued && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium px-2 py-1 rounded-full control-well text-text-muted">
                            <Clock className="w-3 h-3" />
                            Queued
                          </span>
                        )}

                        {isProcessing && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold px-2.5 py-1 rounded-full bg-accent-soft text-accent">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            Compressing
                          </span>
                        )}

                        {isSuccess && (
                          <>
                            <span className="hidden md:inline-flex items-center gap-1 font-mono text-[10px] font-semibold px-2 py-1 rounded-full bg-success-soft text-success">
                              <CheckCircle2 className="w-3 h-3" />
                              Ready
                            </span>
                            <button
                              type="button"
                              onClick={() => setCompareItem(item)}
                              title="Compare Before & After"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-border bg-surface-solid/80 hover:border-accent/60 text-[11px] font-medium text-text-secondary hover:text-accent transition-colors cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Compare</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadSingle(item)}
                              title="Download compressed image"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-accent hover:bg-accent-hover text-white text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              <span className="hidden sm:inline">Save</span>
                            </button>
                          </>
                        )}

                        {isError && (
                          <>
                            <span
                              className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-full bg-danger-soft text-danger"
                              title={item.error}
                            >
                              <AlertCircle className="w-3 h-3" />
                              Failed
                            </span>
                            <button
                              type="button"
                              onClick={() => onRetryItem(item.id)}
                              title="Retry"
                              className="p-1.5 rounded-full border border-border hover:border-accent/60 text-text-secondary hover:text-accent transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}

                        {!compressing && (
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            title="Remove image"
                            aria-label={`Remove ${item.name}`}
                            className="p-1.5 rounded-full text-text-muted hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Primary Footer Bar */}
              <div className="pt-2 border-t border-border/70 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {successItems.length > 0 && (
                    <button
                      type="button"
                      onClick={onOpenDownloads}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-border bg-surface-solid/80 hover:border-border-strong text-xs font-semibold text-text-secondary hover:text-text transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Compare View</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  {compressing ? (
                    <button
                      type="button"
                      onClick={onCancelCompression}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-danger/40 bg-danger-soft text-danger text-sm font-semibold hover:bg-danger/15 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  ) : null}

                  {successItems.length > 0 && !compressing && (
                    <button
                      type="button"
                      disabled={isZipping}
                      onClick={handleDownloadAll}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
                    >
                      {isZipping ? (
                        <Spinner className="w-4 h-4" />
                      ) : successItems.length > 1 ? (
                        <Archive className="w-4 h-4" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>
                        {isZipping
                          ? "Creating ZIP…"
                          : successItems.length > 1
                          ? `Download All (${successItems.length})`
                          : "Download Image"}
                      </span>
                    </button>
                  )}

                  {(hasQueuedOrError || successItems.length === 0) && (
                    <button
                      type="button"
                      disabled={compressing}
                      onClick={onStartCompression}
                      className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-accent hover:bg-accent-hover disabled:opacity-65 text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
                    >
                      {compressing ? (
                        <Spinner className="w-4 h-4" />
                      ) : (
                        <Zap className="w-4 h-4" />
                      )}
                      <span>
                        {compressing
                          ? `Compressing ${queueProgress?.completed || 0}/${batchItems.length}…`
                          : batchItems.length > 1
                          ? `Compress ${batchItems.length} Images`
                          : "Compress Image"}
                      </span>
                    </button>
                  )}

                  {!hasQueuedOrError &&
                    successItems.length > 0 &&
                    !compressing && (
                      <button
                        type="button"
                        onClick={onStartCompression}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-border bg-surface-solid/80 hover:border-accent/50 text-xs font-semibold text-text-secondary hover:text-accent transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Re-run</span>
                      </button>
                    )}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ================================================================= */}
      {/* 2. INTERACTIVE USE-CASE PRESETS SECTION                           */}
      {/* ================================================================= */}
      <section
        id="use-cases"
        className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 border-t border-border/70 scroll-mt-20"
      >
        <div className="reveal max-w-2xl mx-auto text-center space-y-3 mb-10 sm:mb-14">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent font-medium">
            Workflow Presets
          </p>
          <h2 className="font-serif text-[clamp(2rem,4vw,3.1rem)] leading-[1.08] tracking-[-0.015em] text-text">
            Tuned for how you publish.
          </h2>
          <p className="text-sm sm:text-[15px] text-text-secondary leading-relaxed">
            Pick a thoughtful starting point to configure Marigold’s active
            parameters, then drop your images above.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {USE_CASE_PRESETS.map((preset, idx) => {
            const isActive = activePresetId === preset.id;
            return (
              <article
                key={preset.id}
                style={{ transitionDelay: `${idx * 60}ms` }}
                className={`reveal glass-card rounded-[24px] p-6 sm:p-7 flex flex-col justify-between gap-6 transition-all duration-300 ${
                  isActive
                    ? "border-accent ring-1 ring-accent/35"
                    : "hover:border-border-strong hover:-translate-y-0.5"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-serif text-[26px] leading-tight text-text">
                        {preset.title}
                      </h3>
                      <p className="text-xs font-medium text-text-muted mt-1">
                        {preset.subtitle}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-[10px] font-semibold px-2.5 py-1 rounded-full shrink-0 border ${
                        isActive
                          ? "bg-accent text-white border-accent"
                          : "bg-accent-soft text-accent border-accent-border"
                      }`}
                    >
                      {preset.badge}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-text-secondary">
                    {preset.description}
                  </p>

                  {/* Recommended specs */}
                  <div className="grid grid-cols-3 gap-2 pt-2">
                    {preset.specs.map((spec) => (
                      <div
                        key={spec.label}
                        className="rounded-xl control-well border border-border/60 px-3 py-2"
                      >
                        <p className="text-[10px] uppercase tracking-wider text-text-muted">
                          {spec.label}
                        </p>
                        <p className="font-mono text-[11px] font-semibold text-text mt-0.5 truncate">
                          {spec.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-border/60">
                  <span className="font-mono text-[11px] text-text-muted">
                    {isActive ? "Currently active" : "Ready to apply"}
                  </span>
                  <button
                    type="button"
                    onClick={() => onApplyPreset(preset)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer ${
                      isActive
                        ? "bg-accent-soft text-accent border border-accent-border"
                        : "bg-text text-background hover:bg-accent hover:text-white"
                    }`}
                  >
                    {isActive ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Applied</span>
                      </>
                    ) : (
                      <>
                        <span>Apply Preset</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Before / After visual comparison modal */}
      <CompareModal
        item={compareItem}
        onClose={() => setCompareItem(null)}
        onDownload={handleDownloadSingle}
      />
    </div>
  );
}

export default LandingPage;
