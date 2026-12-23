import { useState, useRef, useCallback, useEffect } from "react";
import { GripVertical } from "lucide-react";

/**
 * Vertical curtain-wipe slider for comparing two images.
 * Left side = original ("Before"), right side = compressed ("After").
 */
function ImageCompareSlider({ originalSrc, compressedSrc }) {
  const [sliderPos, setSliderPos] = useState(50);
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef(null);
  const isDragging = useRef(false);

  const [origDims, setOrigDims] = useState(null);
  const [compDims, setCompDims] = useState(null);

  useEffect(() => {
    if (!originalSrc) return;
    const img = new Image();
    img.onload = () => setOrigDims({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = originalSrc;
    return () => {
      img.onload = null;
      img.src = "";
    };
  }, [originalSrc]);

  useEffect(() => {
    if (!compressedSrc) return;
    const img = new Image();
    img.onload = () => setCompDims({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = compressedSrc;
    return () => {
      img.onload = null;
      img.src = "";
    };
  }, [compressedSrc]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    observer.observe(el);
    setContainerWidth(el.offsetWidth);

    return () => observer.disconnect();
  }, []);

  const updatePosition = useCallback((clientX) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const x = clientX - rect.left;
    const pct = Math.min(100, Math.max(0, (x / rect.width) * 100));
    setSliderPos(pct);
  }, []);

  const handlePointerDown = useCallback(
    (e) => {
      isDragging.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      updatePosition(e.clientX);
    },
    [updatePosition]
  );

  const handlePointerMove = useCallback(
    (e) => {
      if (!isDragging.current) return;
      updatePosition(e.clientX);
    },
    [updatePosition]
  );

  const handlePointerUp = useCallback(() => {
    isDragging.current = false;
  }, []);

  const handleKeyDown = useCallback((e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setSliderPos((prev) => Math.max(0, prev - 1));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setSliderPos((prev) => Math.min(100, prev + 1));
    }
  }, []);

  const aspectRatio = origDims ? origDims.w / origDims.h : 16 / 9;
  const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
  const maxHeight =
    typeof window !== "undefined"
      ? window.innerHeight * (isMobile ? 0.44 : 0.54)
      : 500;
  const rawHeight = containerWidth > 0 ? containerWidth / aspectRatio : 0;
  const displayHeight = rawHeight > 0 ? Math.min(rawHeight, maxHeight) : 0;

  const resolutionChanged =
    origDims && compDims && (origDims.w !== compDims.w || origDims.h !== compDims.h);

  const imgStyle = {
    width: containerWidth > 0 ? `${containerWidth}px` : "100%",
    height: displayHeight > 0 ? `${displayHeight}px` : "auto",
    objectFit: "contain",
  };

  return (
    <div className="w-full flex flex-col items-center">
      <div
        ref={containerRef}
        className="relative w-full overflow-hidden rounded-2xl select-none cursor-col-resize control-well border border-border touch-pan-y"
        style={{
          height: displayHeight > 0 ? `${displayHeight}px` : "auto",
          aspectRatio: displayHeight > 0 ? undefined : "16 / 9",
          touchAction: "pan-y",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="slider"
        aria-label="Image comparison slider"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(sliderPos)}
        tabIndex={0}
        onKeyDown={handleKeyDown}
      >
        {/* Bottom layer: Compressed image */}
        <img
          src={compressedSrc}
          alt="Compressed"
          className="absolute top-0 left-0 pointer-events-none"
          style={imgStyle}
          draggable={false}
        />

        {/* Top layer: Original image, clipped */}
        <div
          className="absolute top-0 left-0 overflow-hidden pointer-events-none"
          style={{ width: `${sliderPos}%`, height: "100%" }}
        >
          <img
            src={originalSrc}
            alt="Original"
            className="absolute top-0 left-0 pointer-events-none"
            style={imgStyle}
            draggable={false}
          />
        </div>

        {/* Vertical divider */}
        <div
          className="absolute top-0 bottom-0 pointer-events-none"
          style={{ left: `${sliderPos}%`, transform: "translateX(-50%)" }}
        >
          <div className="w-0.5 h-full bg-white/95 shadow-[0_0_10px_rgba(28,25,23,0.45)]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 sm:w-9 sm:h-9 bg-white text-[#1C1917] rounded-full shadow-lg border border-accent/40 flex items-center justify-center active:scale-110 transition-transform">
            <GripVertical className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-accent" />
          </div>
        </div>

        {/* Labels */}
        <span className="absolute top-2.5 left-2.5 bg-[#1C1917]/75 backdrop-blur-md text-[#F5F2EB] text-[11px] font-medium px-2.5 py-0.5 rounded-full pointer-events-none flex items-center gap-1.5 shadow-sm">
          <span>Before</span>
          {origDims && !isMobile && (
            <span className="font-mono opacity-75 text-[10px]">
              {origDims.w}×{origDims.h}
            </span>
          )}
        </span>
        <span className="absolute top-2.5 right-2.5 bg-[#1C1917]/75 backdrop-blur-md text-[#F5F2EB] text-[11px] font-medium px-2.5 py-0.5 rounded-full pointer-events-none flex items-center gap-1.5 shadow-sm">
          <span>After</span>
          {compDims && !isMobile && (
            <span className="font-mono opacity-75 text-[10px]">
              {compDims.w}×{compDims.h}
            </span>
          )}
        </span>

        {resolutionChanged && (
          <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 bg-accent/92 backdrop-blur-md text-white font-mono text-[10px] font-medium px-3 py-0.5 rounded-full pointer-events-none shadow-sm max-w-[90%] truncate">
            {origDims.w}×{origDims.h} → {compDims.w}×{compDims.h}
          </span>
        )}
      </div>
    </div>
  );
}

export default ImageCompareSlider;
