import { useEffect, useState, useMemo } from "react";
import FileSaver from "file-saver";
import JSZip from "jszip";
import { Download, RotateCcw, Share2, Archive, CheckCircle2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import ImageCompareSlider from "./ImageCompareSlider.jsx";
import { formatFileSize, getFormatLabel } from "./utils.js";
import Spinner from "./Spinner.jsx";

function DownloadsPage({ batchItems, setPhase, resetBatch }) {
  const [selectedId, setSelectedId] = useState(batchItems[0]?.id || null);
  const [isZipping, setIsZipping] = useState(false);
  const [canShare, setCanShare] = useState(false);

  const activeItem = useMemo(
    () => batchItems.find((i) => i.id === selectedId) || batchItems[0] || null,
    [batchItems, selectedId]
  );

  const [originalURL, setOriginalURL] = useState("");
  const [compressedURL, setCompressedURL] = useState("");

  useEffect(() => {
    if (!activeItem?.file) return;

    const orig = URL.createObjectURL(activeItem.file);
    const comp = activeItem.compressedBlob
      ? URL.createObjectURL(activeItem.compressedBlob)
      : "";

    setOriginalURL(orig);
    setCompressedURL(comp);

    return () => {
      URL.revokeObjectURL(orig);
      if (comp) URL.revokeObjectURL(comp);
    };
  }, [activeItem]);

  const getOutputFilename = (item) => item?.name || "image.jpg";
  const getOutputFormatLabel = (item) =>
    item?.file ? getFormatLabel(item.file) : "";

  useEffect(() => {
    if (
      typeof navigator !== "undefined" &&
      navigator.canShare &&
      activeItem?.compressedBlob
    ) {
      try {
        const testFile = new File(
          [activeItem.compressedBlob],
          `marigold_${getOutputFilename(activeItem)}`,
          { type: activeItem.compressedBlob.type }
        );
        setCanShare(navigator.canShare({ files: [testFile] }));
      } catch {
        setCanShare(false);
      }
    }
  }, [activeItem]);

  const successItems = useMemo(
    () => batchItems.filter((i) => i.status === "SUCCESS" && i.compressedBlob),
    [batchItems]
  );

  const totalOriginalBytes = useMemo(
    () => successItems.reduce((acc, i) => acc + (i.size || 0), 0),
    [successItems]
  );

  const totalCompressedBytes = useMemo(
    () => successItems.reduce((acc, i) => acc + (i.compressedSize || 0), 0),
    [successItems]
  );

  const totalSavedBytes = Math.max(0, totalOriginalBytes - totalCompressedBytes);
  const totalReductionPct =
    totalOriginalBytes > 0
      ? Math.round(
          ((totalOriginalBytes - totalCompressedBytes) / totalOriginalBytes) * 100
        )
      : 0;

  const downloadSingle = (item = activeItem) => {
    if (!item?.compressedBlob) return;
    FileSaver.saveAs(item.compressedBlob, `marigold_${getOutputFilename(item)}`);
  };

  const downloadAllAsZip = async () => {
    if (successItems.length === 0 || isZipping) return;

    if (successItems.length === 1) {
      downloadSingle(successItems[0]);
      return;
    }

    setIsZipping(true);
    const toastId = toast.loading("Packaging compressed images into ZIP...");

    try {
      const zip = new JSZip();
      successItems.forEach((item) => {
        zip.file(`marigold_${getOutputFilename(item)}`, item.compressedBlob);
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

  const handleShare = async () => {
    if (!activeItem?.compressedBlob) return;
    try {
      const file = new File(
        [activeItem.compressedBlob],
        `marigold_${getOutputFilename(activeItem)}`,
        { type: activeItem.compressedBlob.type }
      );
      await navigator.share({
        files: [file],
        title: "Compressed with Marigold",
      });
    } catch (err) {
      if (err.name !== "AbortError") {
        downloadSingle(activeItem);
      }
    }
  };

  const isBatch = batchItems.length > 1;

  return (
    <div className="w-full min-h-full box-border px-4 py-5 sm:p-6 flex justify-center safe-bottom">
      <div className="w-full max-w-4xl flex flex-col gap-4">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={() => setPhase("landing")}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-accent transition-colors mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </button>
            <h1 className="font-serif text-3xl sm:text-[40px] leading-none text-text tracking-[-0.015em]">
              {isBatch ? "Batch Complete" : "Before & After"}
            </h1>
            <p className="text-xs sm:text-sm text-text-secondary mt-1.5">
              {isBatch
                ? `Processed ${successItems.length} of ${batchItems.length} images in volatile RAM · Purged on exit`
                : "Slide the divider to inspect quality · Ephemeral RAM-only session"}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 bg-success-soft border border-success/25 px-3.5 py-2 rounded-full self-start sm:self-auto">
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
            <span className="font-mono text-xs sm:text-[13px] font-semibold text-success">
              Saved {formatFileSize(totalSavedBytes)} (-{totalReductionPct}%)
            </span>
          </div>
        </div>

        {/* Multi-Item Carousel Selector */}
        {isBatch && (
          <div className="glass-card rounded-2xl p-3">
            <div className="flex items-center justify-between text-xs px-1 mb-2">
              <span className="font-mono uppercase tracking-wider text-[10px] text-text-muted font-medium">
                Select image to compare ({batchItems.length})
              </span>
              <span className="font-mono text-[11px] text-success font-medium">
                {successItems.length} ready
              </span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 no-scrollbar">
              {batchItems.map((item, idx) => {
                const isSelected = item.id === selectedId;
                const isSuccess = item.status === "SUCCESS";
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`relative flex items-center gap-2 p-1.5 rounded-xl border shrink-0 transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? "border-accent bg-accent-soft/80 ring-1 ring-accent/35"
                        : "border-border bg-surface-solid/60 hover:border-border-strong opacity-80 hover:opacity-100"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg overflow-hidden control-well shrink-0 border border-border/60">
                      <img
                        src={item.previewUrl}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="text-left pr-1.5">
                      <p className="text-[11px] font-medium text-text truncate max-w-[96px]">
                        #{idx + 1} {item.name}
                      </p>
                      <p className="font-mono text-[10px] text-text-muted">
                        {isSuccess ? formatFileSize(item.compressedSize) : item.status}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Before/After Comparison Card */}
        <div className="glass-card rounded-[26px] p-3.5 sm:p-5 space-y-3.5">
          {activeItem && compressedURL ? (
            <ImageCompareSlider
              originalSrc={originalURL}
              compressedSrc={compressedURL}
            />
          ) : (
            <div className="w-full aspect-video flex items-center justify-center control-well rounded-2xl border border-border">
              <p className="text-sm text-text-muted">
                Image comparison unavailable
              </p>
            </div>
          )}

          {activeItem && (
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 pt-3 border-t border-border/70 text-xs sm:text-sm">
              <div className="flex items-center gap-2 min-w-0">
                <span className="shrink-0 font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent-soft text-accent border border-accent-border">
                  {getOutputFormatLabel(activeItem)}
                </span>
                <p className="text-text-secondary font-medium truncate max-w-[210px] sm:max-w-[340px]">
                  {getOutputFilename(activeItem)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
                <span className="text-text-muted">
                  {formatFileSize(activeItem.size)} →{" "}
                  <strong className="text-text">
                    {formatFileSize(activeItem.compressedSize)}
                  </strong>
                </span>
                {activeItem.size > activeItem.compressedSize && (
                  <span className="text-success font-semibold px-2 py-0.5 rounded-full bg-success-soft">
                    Saved{" "}
                    {formatFileSize(activeItem.size - activeItem.compressedSize)}{" "}
                    (
                    {Math.round(
                      ((activeItem.size - activeItem.compressedSize) /
                        activeItem.size) *
                        100
                    )}
                    %)
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 pt-1">
          {isBatch && (
            <button
              type="button"
              onClick={downloadAllAsZip}
              disabled={isZipping || successItems.length === 0}
              className="w-full sm:flex-1 min-h-[50px] bg-accent hover:bg-accent-hover disabled:opacity-60 text-white font-semibold text-sm rounded-full flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99] cursor-pointer"
            >
              {isZipping ? <Spinner /> : <Archive className="w-4 h-4" />}
              {isZipping
                ? "Creating ZIP…"
                : `Download All as ZIP (${successItems.length})`}
            </button>
          )}

          <button
            type="button"
            onClick={canShare ? handleShare : () => downloadSingle(activeItem)}
            className={`w-full sm:flex-1 min-h-[50px] font-semibold text-sm rounded-full flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer ${
              isBatch
                ? "border border-border bg-surface-solid/80 hover:border-border-strong text-text"
                : "bg-accent hover:bg-accent-hover text-white shadow-sm"
            }`}
          >
            {canShare ? (
              <Share2 className="w-4 h-4" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {isBatch ? "Download Selected" : "Download Compressed Image"}
          </button>

          <button
            type="button"
            onClick={() => {
              if (resetBatch) resetBatch();
              else setPhase("landing");
            }}
            className="w-full sm:w-auto px-6 min-h-[50px] border border-border bg-surface-solid/70 hover:border-border-strong text-text-secondary hover:text-text font-semibold text-sm rounded-full flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            {isBatch ? "New Batch" : "New Image"}
          </button>
        </div>

        <p className="text-center text-[11px] text-text-muted pb-2">
          Processed in volatile RAM only — never written to disk, purged
          immediately when you close or refresh this page.
        </p>
      </div>
    </div>
  );
}

export default DownloadsPage;
