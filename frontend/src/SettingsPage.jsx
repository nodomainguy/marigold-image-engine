import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import axios from "axios";
import {
  RotateCcw,
  Zap,
  Info,
  Sliders,
  Layers,
  FileImage,
  AlertTriangle,
  Target,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";
import Spinner from "./Spinner.jsx";
import { formatFileSize, getFormatLabel } from "./utils.js";
import { getFileFormat } from "./utils/priorityQueue.js";
import BatchItemCard from "./BatchItemCard.jsx";
import BatchFilmstrip from "./BatchFilmstrip.jsx";
import BatchProgressBar from "./BatchProgressBar.jsx";

const base_url = import.meta.env.VITE_API_URL;

const PRESET_CHIPS = [
  { label: "25%", value: 25, hint: "Low" },
  { label: "50%", value: 50, hint: "Balanced" },
  { label: "75%", value: 75, hint: "High" },
  { label: "100%", value: 100, hint: "Max" },
];

function SettingsPage({
  batchItems,
  setPhase,
  resetBatch,
  compressing,
  queueProgress,
  onStartCompression,
  onCancelCompression,
  onRetryItem,
  onRemoveItem,
  onBoostItem,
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
}) {
  const targetSizeBytes = useMemo(() => {
    const num = Number(desiredSize);
    return Number.isFinite(num) && num > 0
      ? num * (measure === "KB" ? 1024 : 1024 * 1024)
      : 0;
  }, [desiredSize, measure]);

  const [selectedId, setSelectedId] = useState(batchItems[0]?.id || null);
  const [activeTab, setActiveTab] = useState(usingRange ? "slider" : "target");
  const prevCompressionRef = useRef(compression);

  // Mobile UX states
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [isHoldingOriginal, setIsHoldingOriginal] = useState(false);

  // Keep selectedId valid if items are removed
  useEffect(() => {
    if (batchItems.length === 0) {
      setPhase("landing");
      return;
    }
    if (!batchItems.some((i) => i.id === selectedId)) {
      setSelectedId(batchItems[0].id);
    }
  }, [batchItems, selectedId, setPhase]);

  const triggerHaptic = useCallback((pattern = "tick") => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        if (pattern === "warning") navigator.vibrate([20, 50, 20]);
        else if (pattern === "step") navigator.vibrate(12);
        else navigator.vibrate(8);
      } catch {}
    }
  }, []);

  const handleCompressionChange = useCallback(
    (newVal) => {
      const val = Number(newVal);
      if (val % 25 === 0) triggerHaptic("step");
      if (val === 100 && prevCompressionRef.current < 100) {
        triggerHaptic("warning");
        toast.warning(
          "Maximum Compression Warning: 100% compression aggressively quantizes color palettes and may produce heavily distorted, washed-out, or discolored images.",
          { id: "max-compression-warn", duration: 5000 }
        );
      }
      prevCompressionRef.current = val;
      setCompression(val);
    },
    [triggerHaptic, setCompression]
  );

  // Calibration state for batch estimation
  const [calibrationFactor, setCalibrationFactor] = useState(1.0);
  const [activeItemExactBytes, setActiveItemExactBytes] = useState(null);
  const activeEstimateAbortRef = useRef(null);
  const activeDebounceRef = useRef(null);

  const activeItem = useMemo(
    () => batchItems.find((i) => i.id === selectedId) || batchItems[0] || null,
    [batchItems, selectedId]
  );

  // Tier 2: Sampled Anchor Calibration (Probe largest file once at Q=50)
  useEffect(() => {
    if (!batchItems || batchItems.length === 0) return;

    const sampleItem = [...batchItems].sort((a, b) => b.size - a.size)[0];
    if (!sampleItem) return;

    const controller = new AbortController();
    const formData = new FormData();
    formData.append("image", sampleItem.file);

    axios
      .post(`${base_url}/estimate`, formData, {
        params: { r: 0.5 },
        signal: controller.signal,
      })
      .then((resp) => {
        const serverBytes = resp.data.estimated_bytes;
        if (serverBytes && serverBytes > 0) {
          const fmt = getFileFormat(sampleItem.file);
          const bpp = fmt === "png" ? 1.05 : fmt === "webp" ? 0.65 : 0.85;
          const dims = sampleItem.dimensions;
          const baseHeuristic = dims
            ? (dims.width * dims.height * bpp) / 8
            : sampleItem.size *
              (fmt === "png" ? 0.15 : fmt === "webp" ? 0.6 : 0.22);

          if (baseHeuristic > 0) {
            const factor = Math.max(
              0.1,
              Math.min(3.0, serverBytes / baseHeuristic)
            );
            setCalibrationFactor(factor);
          }
        }
      })
      .catch(() => {
        // Keep default calibration factor on error
      });

    return () => controller.abort();
  }, [batchItems.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Tier 3: Active item exact server estimate (debounced 150ms)
  const fetchActiveExactEstimate = useCallback(
    (isRange, compValue, targetBytes, resizeAllowed, item) => {
      if (!item?.file) return;

      if (activeEstimateAbortRef.current) {
        activeEstimateAbortRef.current.abort();
      }
      if (activeDebounceRef.current) {
        clearTimeout(activeDebounceRef.current);
      }

      activeDebounceRef.current = setTimeout(async () => {
        const controller = new AbortController();
        activeEstimateAbortRef.current = controller;

        try {
          const formData = new FormData();
          formData.append("image", item.file);

          if (!isRange && (!targetBytes || targetBytes <= 0)) {
            return;
          }

          const params = isRange
            ? { r: (100 - compValue) / 100 }
            : {
                s: Math.round(targetBytes),
                allow_resize: resizeAllowed ? 1 : 0,
              };

          const resp = await axios.post(`${base_url}/estimate`, formData, {
            params,
            signal: controller.signal,
          });

          if (!controller.signal.aborted) {
            setActiveItemExactBytes(resp.data.estimated_bytes);
          }
        } catch {
          // Fallback to heuristic
        }
      }, 150);
    },
    []
  );

  useEffect(() => {
    if (activeItem) {
      setActiveItemExactBytes(null);
      fetchActiveExactEstimate(
        usingRange,
        compression,
        targetSizeBytes,
        allowResize,
        activeItem
      );
    }
    return () => {
      if (activeDebounceRef.current) clearTimeout(activeDebounceRef.current);
    };
  }, [
    compression,
    activeItem,
    usingRange,
    targetSizeBytes,
    allowResize,
    fetchActiveExactEstimate,
  ]);

  // Codec-aware BPP heuristic
  const calculateItemHeuristic = useCallback(
    (item, comp) => {
      const q = Math.max(1, 100 - comp);
      const curveMultiplier = Math.pow(q / 50, 1.35);
      const fmt = getFileFormat(item.file);
      const bpp = fmt === "png" ? 1.05 : fmt === "webp" ? 0.65 : 0.85;

      const base = item.dimensions
        ? (item.dimensions.width * item.dimensions.height * bpp) / 8
        : item.size * (fmt === "png" ? 0.15 : fmt === "webp" ? 0.6 : 0.22);

      return Math.max(
        256,
        Math.min(item.size, Math.round(base * curveMultiplier * calibrationFactor))
      );
    },
    [calibrationFactor]
  );

  const totalOriginalBytes = useMemo(
    () => batchItems.reduce((acc, i) => acc + (i.size || 0), 0),
    [batchItems]
  );

  const totalEstimatedBytes = useMemo(() => {
    if (!usingRange) {
      return targetSizeBytes > 0
        ? targetSizeBytes * batchItems.length
        : totalOriginalBytes * 0.5;
    }
    return batchItems.reduce((acc, i) => {
      if (i.status === "SUCCESS" && i.compressedSize > 0) {
        return acc + i.compressedSize;
      }
      return acc + calculateItemHeuristic(i, compression);
    }, 0);
  }, [
    batchItems,
    usingRange,
    compression,
    targetSizeBytes,
    totalOriginalBytes,
    calculateItemHeuristic,
  ]);

  const activeEstimatedSize = useMemo(() => {
    if (!usingRange) {
      if (activeItemExactBytes !== null) return activeItemExactBytes;
      return targetSizeBytes > 0 ? targetSizeBytes : 0;
    }
    if (!activeItem) return 0;
    if (activeItemExactBytes !== null) return activeItemExactBytes;
    return calculateItemHeuristic(activeItem, compression);
  }, [
    usingRange,
    targetSizeBytes,
    activeItem,
    activeItemExactBytes,
    calculateItemHeuristic,
    compression,
  ]);

  const smartTargetPresets = useMemo(() => {
    if (!activeItem || !activeItem.size) return [];
    const sizeKB = activeItem.size / 1024;
    const presets = [];

    const halfKB = Math.round(sizeKB * 0.5);
    if (halfKB >= 10) {
      presets.push({
        label: "50% Size",
        value: halfKB >= 1024 ? (halfKB / 1024).toFixed(1) : halfKB,
        unit: halfKB >= 1024 ? "MB" : "KB",
        hint: `~${formatFileSize(halfKB * 1024)}`,
      });
    }

    const quarterKB = Math.round(sizeKB * 0.25);
    if (quarterKB >= 10 && quarterKB !== halfKB) {
      presets.push({
        label: "25% Size",
        value: quarterKB >= 1024 ? (quarterKB / 1024).toFixed(1) : quarterKB,
        unit: quarterKB >= 1024 ? "MB" : "KB",
        hint: `~${formatFileSize(quarterKB * 1024)}`,
      });
    }

    if (sizeKB > 550) {
      presets.push({ label: "500 KB", value: 500, unit: "KB", hint: "Email / Web" });
    }
    if (sizeKB > 250) {
      presets.push({ label: "200 KB", value: 200, unit: "KB", hint: "Compact" });
    }
    if (presets.length < 2) {
      presets.push({ label: "100 KB", value: 100, unit: "KB", hint: "Ultra Small" });
    }

    return presets.slice(0, 4);
  }, [activeItem]);

  const handleSelectActiveItem = (id) => {
    setSelectedId(id);
    if (onBoostItem) onBoostItem(id);
  };

  const isBatch = batchItems.length > 1;
  const activeReductionPct =
    activeItem && activeItem.size > 0 && activeEstimatedSize > 0
      ? Math.round(
          ((activeItem.size - activeEstimatedSize) / activeItem.size) * 100
        )
      : 0;

  return (
    <div className="w-full h-full flex flex-col lg:flex-row gap-0 lg:gap-5 p-0 lg:p-5 max-w-[1440px] mx-auto overflow-hidden">
      {/* ================================================================= */}
      {/* MOBILE STUDIO LAYOUT (< lg)                                       */}
      {/* ================================================================= */}
      <div className="lg:hidden flex flex-col w-full h-full overflow-hidden">
        {/* Top Preview Canvas */}
        <div
          className={`relative w-full border-b border-border overflow-hidden shrink-0 transition-all duration-300 ease-out ${
            isInputFocused
              ? "h-12 bg-surface-elevated px-3 py-1 flex items-center justify-between z-20"
              : "h-[33vh] min-h-[190px] max-h-[270px] control-well flex items-center justify-center p-3"
          }`}
        >
          {isInputFocused ? (
            <div className="w-full flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg overflow-hidden control-well shrink-0 border border-border">
                  <img
                    src={activeItem?.previewUrl}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 truncate">
                  <p className="font-medium truncate max-w-[160px] text-xs text-text">
                    {activeItem?.name}
                  </p>
                  <p className="font-mono text-[10px] text-text-muted">
                    {formatFileSize(activeItem?.size)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (
                    document.activeElement &&
                    typeof document.activeElement.blur === "function"
                  ) {
                    document.activeElement.blur();
                  }
                  setIsInputFocused(false);
                }}
                className="px-3 py-1 rounded-full bg-accent-soft text-accent font-semibold text-xs shrink-0 cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <div
                onDoubleClick={() => {
                  setIsZoomed((prev) => !prev);
                  triggerHaptic("step");
                }}
                onTouchStart={() => setIsHoldingOriginal(true)}
                onTouchEnd={() => setIsHoldingOriginal(false)}
                onMouseDown={() => setIsHoldingOriginal(true)}
                onMouseUp={() => setIsHoldingOriginal(false)}
                className="w-full h-full flex items-center justify-center overflow-hidden cursor-pointer"
              >
                {activeItem?.previewUrl ? (
                  <img
                    src={activeItem.previewUrl}
                    alt={activeItem.name}
                    className={`max-w-full max-h-full object-contain rounded-lg select-none transition-transform duration-200 ${
                      isZoomed
                        ? "scale-[2.2] cursor-zoom-out"
                        : "scale-100 cursor-zoom-in"
                    }`}
                  />
                ) : (
                  <div className="text-xs text-text-muted flex items-center gap-1.5">
                    <FileImage className="w-4 h-4" /> No image selected
                  </div>
                )}
              </div>

              {/* Top Overlay */}
              <div className="absolute top-2.5 inset-x-3 flex items-center justify-between pointer-events-none">
                <span className="font-mono text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#1C1917]/75 backdrop-blur-md text-[#F5F2EB] shadow-xs pointer-events-auto flex items-center gap-1">
                  <FileImage className="w-3 h-3 text-accent-bright" />
                  {getFormatLabel(activeItem?.file)}
                  {isBatch &&
                    ` · #${batchItems.findIndex((i) => i.id === selectedId) + 1}/${batchItems.length}`}
                </span>

                <div className="flex items-center gap-1.5 pointer-events-auto">
                  {isHoldingOriginal && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent text-white shadow-md">
                      Original
                    </span>
                  )}
                  {isZoomed && (
                    <button
                      type="button"
                      onClick={() => setIsZoomed(false)}
                      className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#1C1917]/75 text-[#F5F2EB] backdrop-blur-md"
                    >
                      Reset Zoom
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (compressing) onCancelCompression();
                      setPhase("landing");
                    }}
                    className="w-7 h-7 rounded-full bg-[#1C1917]/75 backdrop-blur-md text-[#F5F2EB] flex items-center justify-center shadow-xs active:scale-95 transition-transform"
                    title="Back to Home"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Floating Metric Pill */}
              <div className="absolute bottom-2 inset-x-3 flex items-center justify-between bg-[#1C1917]/80 backdrop-blur-md text-[#F5F2EB] px-3 py-1.5 rounded-full shadow-md pointer-events-none text-xs">
                <span className="font-medium truncate max-w-[44%]">
                  {activeItem?.name}
                </span>
                <div className="flex items-center gap-1.5 font-mono text-[11px]">
                  <span className="opacity-65 line-through">
                    {formatFileSize(activeItem?.size)}
                  </span>
                  <span className="opacity-50">→</span>
                  <span className="text-accent-bright font-semibold">
                    {formatFileSize(activeEstimatedSize)}
                  </span>
                  {activeReductionPct > 0 && (
                    <span className="text-[#4ADE80] bg-[#4ADE80]/15 px-1.5 py-0.2 rounded-full font-semibold text-[10px]">
                      -{activeReductionPct}%
                    </span>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Batch Thumbnail Quick-Strip */}
        {isBatch && (
          <div className="w-full glass-card border-x-0 border-t-0 rounded-none px-3 py-2 flex items-center gap-2 overflow-x-auto shrink-0 no-scrollbar">
            {batchItems.map((item) => {
              const isSelected = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectActiveItem(item.id)}
                  className={`w-9 h-9 rounded-lg overflow-hidden shrink-0 border transition-all active:scale-95 ${
                    isSelected
                      ? "border-accent ring-2 ring-accent/45"
                      : "border-border opacity-70"
                  }`}
                  title={item.name}
                >
                  <img
                    src={item.previewUrl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* Segmented Control Dock */}
        <div className="px-3 pt-2.5 pb-1 shrink-0">
          <div
            className={`max-w-xl mx-auto grid ${
              isBatch ? "grid-cols-3" : "grid-cols-2"
            } p-1 rounded-full control-well border border-border/70 text-xs font-medium`}
          >
            <button
              type="button"
              onClick={() => {
                setActiveTab("slider");
                setUsingRange(true);
              }}
              className={`py-2 rounded-full flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "slider"
                  ? "bg-surface-solid text-text shadow-xs"
                  : "text-text-secondary"
              }`}
            >
              <Sliders className="w-3.5 h-3.5 text-accent" />
              <span>Quality</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("target");
                setUsingRange(false);
              }}
              className={`py-2 rounded-full flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "target"
                  ? "bg-surface-solid text-text shadow-xs"
                  : "text-text-secondary"
              }`}
            >
              <Target className="w-3.5 h-3.5 text-accent" />
              <span>Target Size</span>
            </button>

            {isBatch && (
              <button
                type="button"
                onClick={() => setActiveTab("queue")}
                className={`py-2 rounded-full flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === "queue"
                    ? "bg-surface-solid text-text shadow-xs"
                    : "text-text-secondary"
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-accent" />
                <span>Queue ({batchItems.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Controls */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 pb-24 overscroll-contain space-y-3">
          {compressing && queueProgress && (
            <BatchProgressBar
              progress={queueProgress}
              onCancelAll={onCancelCompression}
              isProcessing={compressing}
            />
          )}

          {activeTab === "slider" && (
            <div className="space-y-3">
              <div className="glass-card rounded-2xl p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm flex items-center gap-1.5 text-text">
                    <Sliders className="w-4 h-4 text-accent" />
                    Compression Level
                  </span>
                  <span
                    className={`font-mono font-semibold text-base ${
                      compression === 100 ? "text-warn" : "text-accent"
                    }`}
                  >
                    {compression}%
                  </span>
                </div>

                <div className="py-1.5">
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={compression}
                    onChange={(e) => handleCompressionChange(e.target.value)}
                    disabled={compressing}
                    className="marigold-slider"
                    style={{ touchAction: "none" }}
                  />
                </div>

                <div className="flex justify-between font-mono text-[11px] text-text-muted">
                  <span>Low (10%)</span>
                  <span className={compression === 100 ? "text-warn font-semibold" : ""}>
                    Max (100%)
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5 pt-1">
                  {PRESET_CHIPS.map((chip) => {
                    const isActive = compression === chip.value;
                    const isMax = chip.value === 100;
                    return (
                      <button
                        key={chip.value}
                        type="button"
                        disabled={compressing}
                        onClick={() => handleCompressionChange(chip.value)}
                        className={`min-h-[42px] py-1 px-1 rounded-xl text-xs font-medium flex flex-col items-center justify-center transition-all cursor-pointer active:scale-95 ${
                          isActive
                            ? "bg-accent text-white shadow-xs"
                            : isMax
                            ? "border border-warn/40 text-warn hover:bg-warn-soft"
                            : "border border-border bg-surface-solid/60 text-text-secondary hover:border-border-strong"
                        }`}
                      >
                        <span className="font-mono font-semibold flex items-center gap-0.5">
                          {chip.label}
                          {isMax && !isActive && (
                            <AlertTriangle className="w-2.5 h-2.5" />
                          )}
                        </span>
                        <span
                          className={`text-[9px] ${
                            isActive ? "text-white/85" : "text-text-muted"
                          }`}
                        >
                          {chip.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {compression === 100 && (
                  <div className="bg-warn-soft border border-warn/30 rounded-xl p-3 flex items-start gap-2.5 text-warn text-xs animate-fadeIn">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="font-semibold">
                        Heavy Quality &amp; Color Degradation
                      </p>
                      <p className="opacity-90 leading-relaxed text-[11px]">
                        100% compression aggressively quantizes pixel color depth
                        and may noticeably distort images.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {isBatch && (
                <div className="rounded-2xl border border-accent-border bg-accent-soft/55 p-3 flex items-center justify-between text-xs">
                  <span className="font-medium text-accent flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5" /> Batch Predicted
                  </span>
                  <span className="font-mono font-semibold text-text">
                    {formatFileSize(totalOriginalBytes)} →{" "}
                    {formatFileSize(totalEstimatedBytes)}
                  </span>
                </div>
              )}
            </div>
          )}

          {activeTab === "target" && (
            <div className="space-y-3">
              <div className="glass-card rounded-2xl p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm flex items-center gap-1.5 text-text">
                    <Target className="w-4 h-4 text-accent" /> Target File Size
                  </span>
                  <span className="font-mono text-[11px] text-text-muted">
                    {formatFileSize(activeItem?.size || 0)}
                  </span>
                </div>

                <div className="flex gap-1.5 items-center">
                  <button
                    type="button"
                    disabled={compressing || !desiredSize || Number(desiredSize) <= 10}
                    onClick={() => {
                      const val = Math.max(1, Math.round(Number(desiredSize) * 0.9));
                      setDesiredSize(String(val));
                      triggerHaptic("step");
                    }}
                    className="w-11 h-10 rounded-xl border border-border bg-surface-solid/75 flex items-center justify-center font-mono font-semibold text-[11px] text-text-secondary hover:border-border-strong disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    -10%
                  </button>

                  <input
                    type="text"
                    inputMode="decimal"
                    pattern="[0-9]*"
                    value={desiredSize}
                    onChange={(e) =>
                      setDesiredSize(e.target.value.replace(/[^0-9.]/g, ""))
                    }
                    onFocus={() => setIsInputFocused(true)}
                    onBlur={() => setIsInputFocused(false)}
                    disabled={compressing}
                    placeholder="e.g. 500"
                    className="w-full min-w-0 font-mono border border-border rounded-xl px-3 py-2 bg-surface-solid/90 text-text text-base font-semibold focus:outline-none focus:border-accent disabled:opacity-50"
                  />

                  <button
                    type="button"
                    disabled={compressing}
                    onClick={() => {
                      const current = Number(desiredSize) || 100;
                      setDesiredSize(String(Math.round(current * 1.15)));
                      triggerHaptic("step");
                    }}
                    className="w-11 h-10 rounded-xl border border-border bg-surface-solid/75 flex items-center justify-center font-mono font-semibold text-[11px] text-text-secondary hover:border-border-strong disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    +15%
                  </button>

                  <select
                    value={measure}
                    onChange={(e) => {
                      setMeasure(e.target.value);
                      triggerHaptic("step");
                    }}
                    onFocus={() => setIsInputFocused(true)}
                    onBlur={() => setIsInputFocused(false)}
                    disabled={compressing}
                    className="font-mono border border-border rounded-xl px-2.5 py-2 bg-surface-solid/90 text-text text-sm font-semibold focus:outline-none focus:border-accent cursor-pointer shrink-0"
                  >
                    <option value="KB">KB</option>
                    <option value="MB">MB</option>
                  </select>
                </div>

                {smartTargetPresets.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-text-muted px-0.5">
                      Quick suggestions:
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {smartTargetPresets.map((preset, idx) => {
                        const isMatch =
                          desiredSize === String(preset.value) &&
                          measure === preset.unit;
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={compressing}
                            onClick={() => {
                              setDesiredSize(String(preset.value));
                              setMeasure(preset.unit);
                              triggerHaptic("step");
                            }}
                            className={`min-h-[42px] py-1 px-1 rounded-xl text-[11px] font-medium flex flex-col items-center justify-center transition-all cursor-pointer active:scale-95 ${
                              isMatch
                                ? "bg-accent text-white shadow-xs"
                                : "border border-border bg-surface-solid/60 text-text-secondary hover:border-border-strong"
                            }`}
                          >
                            <span className="font-mono font-semibold">
                              {preset.label}
                            </span>
                            <span
                              className={`text-[9px] ${
                                isMatch ? "text-white/85" : "text-text-muted"
                              }`}
                            >
                              {preset.hint}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-border control-well cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allowResize}
                    onChange={(e) => {
                      setAllowResize(e.target.checked);
                      triggerHaptic("step");
                    }}
                    disabled={compressing}
                    className="w-4 h-4 mt-0.5 rounded accent-accent cursor-pointer shrink-0"
                  />
                  <div className="space-y-0.5 min-w-0">
                    <span className="font-medium text-xs text-text block">
                      Allow dimension downscaling (Width × Height)
                    </span>
                    <span className="text-[11px] text-text-muted leading-relaxed block">
                      {allowResize
                        ? "Dimensions may be reduced if needed to hit your target size."
                        : activeItem?.dimensions
                        ? `Locks native resolution (${activeItem.dimensions.width} × ${activeItem.dimensions.height}).`
                        : "Locks native resolution and optimizes quality only."}
                    </span>
                  </div>
                </label>

                {!allowResize &&
                  activeEstimatedSize > targetSizeBytes &&
                  targetSizeBytes > 0 && (
                    <div className="bg-warn-soft border border-warn/30 rounded-xl p-2.5 flex items-start gap-2 text-warn text-[11px] animate-fadeIn">
                      <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        Resolution locked. Smallest achievable size is around{" "}
                        <strong className="font-mono">
                          {formatFileSize(activeEstimatedSize)}
                        </strong>
                        .
                      </span>
                    </div>
                  )}
              </div>
            </div>
          )}

          {activeTab === "queue" && isBatch && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-text-muted px-1">
                <span>Queued files (tap to inspect):</span>
                <span className="font-mono">{batchItems.length} items</span>
              </div>
              {batchItems.map((item) => (
                <BatchItemCard
                  key={item.id}
                  item={item}
                  isSelected={item.id === selectedId}
                  onSelect={() => handleSelectActiveItem(item.id)}
                  onRetry={onRetryItem}
                  onRemove={onRemoveItem}
                />
              ))}
            </div>
          )}
        </div>

        {/* Fixed Mobile Bottom CTA */}
        <div className="fixed bottom-0 inset-x-0 glass-nav border-t border-border border-b-0 p-3 safe-bottom z-30">
          <div className="max-w-xl mx-auto flex gap-2">
            <button
              type="button"
              onClick={() => {
                triggerHaptic("step");
                onStartCompression();
              }}
              disabled={compressing}
              className="relative overflow-hidden flex-1 min-h-[50px] bg-accent hover:bg-accent-hover disabled:opacity-75 text-white rounded-full font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99] cursor-pointer"
            >
              {compressing && queueProgress && (
                <div
                  className="absolute inset-y-0 left-0 bg-white/20 transition-all duration-300 pointer-events-none"
                  style={{ width: `${queueProgress.progressPct || 0}%` }}
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                {compressing ? <Spinner /> : <Zap className="w-4 h-4" />}
                {compressing
                  ? `Compressing ${queueProgress?.completed || 0}/${batchItems.length} (${queueProgress?.progressPct || 0}%)`
                  : isBatch
                  ? `Compress ${batchItems.length} Images`
                  : "Compress Image"}
              </span>
            </button>

            {compressing && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("step");
                  onCancelCompression();
                }}
                className="px-4 min-h-[50px] rounded-full border border-danger/40 bg-danger-soft text-danger font-semibold text-sm cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* DESKTOP & TABLET STUDIO LAYOUT (>= lg)                            */}
      {/* ================================================================= */}
      <div className="hidden lg:flex w-full h-full gap-5 min-h-0 overflow-hidden">
        {/* Left: Studio Preview Stage + Filmstrip */}
        <div className="flex-1 min-w-0 flex flex-col h-full gap-4">
          <div className="glass-card rounded-[26px] p-5 w-full flex flex-col flex-1 min-h-0 overflow-hidden">
            {/* Stage Header */}
            <div className="flex items-center justify-between mb-3.5 shrink-0 gap-3">
              <div className="min-w-0 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPhase("landing")}
                  className="w-8 h-8 rounded-full border border-border bg-surface-solid/75 hover:border-border-strong flex items-center justify-center text-text-secondary hover:text-text transition-colors cursor-pointer shrink-0"
                  title="Back to Home"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <h2 className="font-serif text-[28px] leading-none text-text truncate">
                    {isBatch ? "Selected Preview" : "Studio Preview"}
                  </h2>
                  <p className="text-xs text-text-muted mt-1">
                    {isBatch
                      ? `Viewing item #${
                          batchItems.findIndex((i) => i.id === selectedId) + 1
                        } of ${batchItems.length} · Volatile RAM session`
                      : "Ephemeral RAM-only processing — never written to disk"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (compressing) onCancelCompression();
                  resetBatch();
                }}
                className="border border-border bg-surface-solid/75 hover:border-border-strong px-3.5 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-text transition-colors cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Start Over
              </button>
            </div>

            {/* Stage Viewport */}
            <div className="flex-1 min-h-0 flex items-center justify-center control-well border border-border/70 rounded-2xl p-4 overflow-hidden relative">
              {activeItem?.previewUrl ? (
                <img
                  src={activeItem.previewUrl}
                  alt={activeItem.name}
                  className="max-w-full max-h-full object-contain rounded-xl shadow-xs"
                />
              ) : (
                <p className="text-sm text-text-muted">No image selected</p>
              )}

              {activeItem && (
                <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-[#1C1917]/75 backdrop-blur-md px-3 py-1 rounded-full text-[#F5F2EB] font-mono text-[11px] font-medium pointer-events-none shadow-sm">
                  <span>{getFormatLabel(activeItem.file)}</span>
                  {activeItem.dimensions && (
                    <span className="opacity-80">
                      · {activeItem.dimensions.width}×
                      {activeItem.dimensions.height}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Stage Metadata Bar */}
            {activeItem && (
              <div className="flex justify-between items-center mt-3.5 pt-3 border-t border-border/70 text-xs sm:text-sm gap-3 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0 font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent-soft text-accent border border-accent-border">
                    {getFormatLabel(activeItem.file)}
                  </span>
                  <p
                    className="truncate text-text-secondary font-medium max-w-[300px] xl:max-w-[400px]"
                    title={activeItem.name}
                  >
                    {activeItem.name}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0 font-mono text-xs">
                  <span className="text-text-muted">
                    {formatFileSize(activeItem.size)}
                  </span>
                  <span className="text-text-muted">→</span>
                  <span className="text-accent font-semibold">
                    Est. {formatFileSize(activeEstimatedSize)}
                  </span>
                  {activeReductionPct > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-success-soft text-success font-semibold text-[11px]">
                      -{activeReductionPct}%
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {isBatch && (
            <BatchFilmstrip
              items={batchItems}
              selectedId={selectedId}
              onSelect={handleSelectActiveItem}
              onRemove={onRemoveItem}
              onRetry={onRetryItem}
              compressing={compressing}
            />
          )}
        </div>

        {/* Right: 3-Tier Inspector Panel */}
        <div className="w-[360px] xl:w-[400px] flex flex-col h-full shrink-0">
          <div className="glass-card rounded-[26px] flex flex-col h-full overflow-hidden">
            {/* Tier 1: Header + Mode Switcher */}
            <div className="p-5 pb-4 border-b border-border/70 shrink-0 space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-[28px] leading-none text-text">
                  {isBatch ? "Batch Settings" : "Settings"}
                </h2>
                {isBatch && (
                  <span className="font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-accent-soft text-accent border border-accent-border">
                    {batchItems.length} files
                  </span>
                )}
              </div>

              {compressing && queueProgress && (
                <BatchProgressBar
                  progress={queueProgress}
                  onCancelAll={onCancelCompression}
                  isProcessing={compressing}
                />
              )}

              <div className="grid grid-cols-2 p-1 rounded-full control-well border border-border/70 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("slider");
                    setUsingRange(true);
                  }}
                  className={`py-2 rounded-full flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    usingRange
                      ? "bg-surface-solid text-text shadow-xs"
                      : "text-text-secondary hover:text-text"
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5 text-accent" />
                  <span>Quality</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("target");
                    setUsingRange(false);
                  }}
                  className={`py-2 rounded-full flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    !usingRange
                      ? "bg-surface-solid text-text shadow-xs"
                      : "text-text-secondary hover:text-text"
                  }`}
                >
                  <Target className="w-3.5 h-3.5 text-accent" />
                  <span>Target Size</span>
                </button>
              </div>
            </div>

            {/* Tier 2: Scrollable Controls */}
            <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4 no-scrollbar">
              {usingRange ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm text-text">
                      Compression Strength
                    </span>
                    <span
                      className={`font-mono font-semibold text-base ${
                        compression === 100 ? "text-warn" : "text-accent"
                      }`}
                    >
                      {compression}%
                    </span>
                  </div>

                  <div className="py-1">
                    <input
                      type="range"
                      min="10"
                      max="100"
                      value={compression}
                      onChange={(e) => handleCompressionChange(e.target.value)}
                      disabled={compressing}
                      className="marigold-slider"
                      style={{ touchAction: "none" }}
                    />
                  </div>

                  <div className="flex justify-between font-mono text-[11px] text-text-muted">
                    <span>Low (10%)</span>
                    <span
                      className={
                        compression === 100 ? "text-warn font-semibold" : ""
                      }
                    >
                      Max (100%)
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {PRESET_CHIPS.map((chip) => {
                      const isActive = compression === chip.value;
                      const isMax = chip.value === 100;
                      return (
                        <button
                          key={chip.value}
                          type="button"
                          disabled={compressing}
                          onClick={() => handleCompressionChange(chip.value)}
                          className={`min-h-[42px] py-1 px-1.5 rounded-xl text-xs font-medium flex flex-col items-center justify-center transition-all cursor-pointer active:scale-95 ${
                            isActive
                              ? "bg-accent text-white shadow-xs"
                              : isMax
                              ? "border border-warn/40 text-warn hover:bg-warn-soft"
                              : "border border-border bg-surface-solid/60 text-text-secondary hover:border-border-strong"
                          }`}
                        >
                          <span className="font-mono font-semibold flex items-center gap-0.5">
                            {chip.label}
                            {isMax && !isActive && (
                              <AlertTriangle className="w-2.5 h-2.5" />
                            )}
                          </span>
                          <span
                            className={`text-[9px] ${
                              isActive ? "text-white/85" : "text-text-muted"
                            }`}
                          >
                            {chip.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {compression === 100 && (
                    <div className="bg-warn-soft border border-warn/30 rounded-xl p-3 flex items-start gap-2.5 text-warn text-xs animate-fadeIn">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <p className="font-semibold">
                          Heavy Quality &amp; Color Degradation
                        </p>
                        <p className="opacity-90 leading-relaxed text-[11px]">
                          100% compression aggressively quantizes pixel color
                          depth. Images may appear distorted or washed out.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm text-text">
                      Target File Size
                    </span>
                    <span className="font-mono text-[11px] text-text-muted">
                      Original: {formatFileSize(activeItem?.size || 0)}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={desiredSize}
                      onChange={(e) => setDesiredSize(e.target.value)}
                      disabled={compressing}
                      min="0"
                      step="any"
                      placeholder="e.g. 500"
                      className="w-full min-w-0 font-mono border border-border rounded-xl px-3 py-2 bg-surface-solid/90 text-text text-sm focus:outline-none focus:border-accent disabled:opacity-50"
                    />

                    <select
                      value={measure}
                      onChange={(e) => setMeasure(e.target.value)}
                      disabled={compressing}
                      className="font-mono border border-border rounded-xl px-3 py-2 bg-surface-solid/90 text-text text-sm font-semibold focus:outline-none focus:border-accent cursor-pointer shrink-0"
                    >
                      <option value="KB">KB</option>
                      <option value="MB">MB</option>
                    </select>
                  </div>

                  {smartTargetPresets.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-medium text-text-muted px-0.5">
                        Quick suggestions:
                      </span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {smartTargetPresets.map((preset, idx) => {
                          const isMatch =
                            desiredSize === String(preset.value) &&
                            measure === preset.unit;
                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={compressing}
                              onClick={() => {
                                setDesiredSize(String(preset.value));
                                setMeasure(preset.unit);
                              }}
                              className={`min-h-[42px] py-1 px-1 rounded-xl text-[11px] font-medium flex flex-col items-center justify-center transition-all cursor-pointer active:scale-95 ${
                                isMatch
                                  ? "bg-accent text-white shadow-xs"
                                  : "border border-border bg-surface-solid/60 text-text-secondary hover:border-border-strong"
                              }`}
                            >
                              <span className="font-mono font-semibold">
                                {preset.label}
                              </span>
                              <span
                                className={`text-[9px] ${
                                  isMatch ? "text-white/85" : "text-text-muted"
                                }`}
                              >
                                {preset.hint}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <label className="flex items-start gap-2.5 p-3 rounded-xl border border-border control-well cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={allowResize}
                      onChange={(e) => setAllowResize(e.target.checked)}
                      disabled={compressing}
                      className="w-4 h-4 mt-0.5 rounded accent-accent cursor-pointer shrink-0"
                    />
                    <div className="space-y-0.5 min-w-0">
                      <span className="font-medium text-xs text-text block">
                        Allow dimension downscaling (Width × Height)
                      </span>
                      <span className="text-[11px] text-text-muted leading-relaxed block">
                        {allowResize
                          ? "Dimensions may be reduced if needed to hit your target size."
                          : activeItem?.dimensions
                          ? `Locks native resolution (${activeItem.dimensions.width} × ${activeItem.dimensions.height}).`
                          : "Locks native resolution and optimizes quality only."}
                      </span>
                    </div>
                  </label>

                  {!allowResize &&
                    activeEstimatedSize > targetSizeBytes &&
                    targetSizeBytes > 0 && (
                      <div className="bg-warn-soft border border-warn/30 rounded-xl p-3 flex items-start gap-2 text-warn text-xs animate-fadeIn">
                        <Info className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          Resolution locked. Smallest achievable size is around{" "}
                          <strong className="font-mono">
                            {formatFileSize(activeEstimatedSize)}
                          </strong>
                          .
                        </span>
                      </div>
                    )}

                  <p className="text-[11px] text-text-muted leading-relaxed">
                    Encoder dynamically balances quality and dimensions in RAM
                    to fit under your target threshold.
                  </p>
                </div>
              )}
            </div>

            {/* Tier 3: Sticky Estimate + Primary CTA */}
            <div className="p-5 border-t border-border/70 shrink-0 space-y-3 bg-surface-solid/35">
              <div className="rounded-2xl border border-accent-border bg-accent-soft/55 p-3.5">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5 text-accent">
                    <Info className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-xs font-semibold">
                      {isBatch ? "Estimated Batch Total" : "Predicted Output"}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-text-muted">
                    RAM estimate
                  </span>
                </div>

                <div className="flex items-baseline gap-2 font-mono">
                  <p className="text-xs text-text-muted line-through">
                    {formatFileSize(totalOriginalBytes)}
                  </p>
                  <span className="text-text-muted text-xs">→</span>
                  <p className="text-lg font-semibold text-accent">
                    {formatFileSize(totalEstimatedBytes)}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onStartCompression}
                  disabled={compressing}
                  className="flex-1 min-h-[48px] bg-accent hover:bg-accent-hover disabled:opacity-65 text-white rounded-full font-semibold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer shadow-sm"
                >
                  {compressing ? <Spinner /> : <Zap className="w-4 h-4" />}
                  {compressing
                    ? `Compressing ${queueProgress?.completed || 0}/${batchItems.length}…`
                    : isBatch
                    ? `Compress ${batchItems.length} Images`
                    : "Compress Image"}
                </button>

                {compressing && (
                  <button
                    type="button"
                    onClick={onCancelCompression}
                    className="px-4 min-h-[48px] rounded-full border border-danger/40 bg-danger-soft text-danger font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
