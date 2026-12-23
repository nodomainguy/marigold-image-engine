import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { Toaster, toast } from "sonner";
import Navbar from "./Navbar.jsx";
import LandingPage from "./LandingPage.jsx";
import SettingsPage from "./SettingsPage.jsx";
import DownloadsPage from "./DownloadsPage.jsx";
import Footer from "./Footer.jsx";
import ErrorBoundary from "./ErrorBoundary.jsx";
import { BatchWorkerPool } from "./utils/priorityQueue.js";

const base_url = import.meta.env.VITE_API_URL;
const MAX_FILE_SIZE = 1024 * 1024 * 1024; // 1 GB supported by server
const SUPPORTED_FORMATS = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const PHASES = Object.freeze({
  LANDING: "landing",
  SETTINGS: "settings",
  DOWNLOADS: "downloads",
});

function getInitialDarkMode() {
  if (typeof window === "undefined") return false;
  try {
    const saved = localStorage.getItem("marigold-theme");
    if (saved === "dark") return true;
    if (saved === "light") return false;
    const legacy = localStorage.getItem("darkMode");
    if (legacy === "true") return true;
    if (legacy === "false") return false;
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    );
  } catch {
    return false;
  }
}

function App() {
  const [phase, setPhase] = useState(PHASES.LANDING);
  const [batchItems, setBatchItems] = useState([]);
  const [compressing, setCompressing] = useState(false);
  const [queueProgress, setQueueProgress] = useState(null);
  const [darkMode, setDarkMode] = useState(getInitialDarkMode);

  // Shared compression parameters (used across Homepage inline controls, Presets, and Studio)
  const [compression, setCompression] = useState(50);
  const [usingRange, setUsingRange] = useState(true);
  const [desiredSize, setDesiredSize] = useState("");
  const [measure, setMeasure] = useState("KB");
  const [allowResize, setAllowResize] = useState(true);
  const [activePresetId, setActivePresetId] = useState(null);

  const poolRef = useRef(null);
  const batchItemsRef = useRef(batchItems);
  batchItemsRef.current = batchItems;

  // Sync theme token class and localStorage
  useEffect(() => {
    try {
      localStorage.setItem("marigold-theme", darkMode ? "dark" : "light");
    } catch {}
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  // Release object URLs & cancel active worker pool on unmount / exit
  useEffect(() => {
    const cleanup = () => {
      if (poolRef.current) {
        poolRef.current.cancelAll();
        poolRef.current = null;
      }
      batchItemsRef.current.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
        item.compressedBlob = null;
      });
    };
    window.addEventListener("beforeunload", cleanup);
    return () => {
      window.removeEventListener("beforeunload", cleanup);
      cleanup();
    };
  }, []);

  // Asynchronously populate natural image dimensions for priority queue & UI readouts
  useEffect(() => {
    const images = [];
    batchItems.forEach((item) => {
      if (!item.dimensions && item.previewUrl) {
        const img = new Image();
        img.onload = () => {
          setBatchItems((prev) =>
            prev.map((it) =>
              it.id === item.id
                ? {
                    ...it,
                    dimensions: {
                      width: img.naturalWidth,
                      height: img.naturalHeight,
                    },
                  }
                : it
            )
          );
        };
        img.src = item.previewUrl;
        images.push(img);
      }
    });
    return () => {
      images.forEach((img) => {
        img.onload = null;
        img.src = "";
      });
    };
  }, [batchItems]);

  const toggleTheme = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  const resetBatch = useCallback(() => {
    if (poolRef.current) {
      poolRef.current.cancelAll();
      poolRef.current = null;
    }
    setBatchItems((prev) => {
      prev.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
        item.compressedBlob = null;
      });
      return [];
    });
    setQueueProgress(null);
    setCompressing(false);
    setPhase(PHASES.LANDING);
  }, []);

  const addFiles = useCallback((fileList, options = {}) => {
    const { append = false, openStudio = false } = options;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    const validItems = [];
    let skippedFormat = 0;
    let skippedSize = 0;

    files.forEach((file) => {
      if (
        !file.type.startsWith("image/") ||
        !SUPPORTED_FORMATS.includes(file.type)
      ) {
        skippedFormat++;
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        skippedSize++;
        return;
      }

      validItems.push({
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        name: file.name,
        size: file.size,
        status: "QUEUED",
        previewUrl: URL.createObjectURL(file),
        dimensions: null,
        compressedBlob: null,
        compressedSize: 0,
        error: null,
        isSelected: false,
      });
    });

    if (skippedFormat > 0) {
      toast.warning(
        `${skippedFormat} file(s) skipped — only JPG, PNG, and WebP are supported.`
      );
    }
    if (skippedSize > 0) {
      toast.error(
        `${skippedSize} file(s) skipped — exceeds maximum size of 1 GB.`
      );
    }

    if (validItems.length === 0) {
      if (skippedFormat === 0 && skippedSize === 0) {
        toast.error("Please provide valid image files.");
      }
      return;
    }

    if (append) {
      setBatchItems((prev) => [...prev, ...validItems]);
      toast.success(
        `${validItems.length} image${validItems.length > 1 ? "s" : ""} added to queue.`
      );
    } else {
      setBatchItems((prev) => {
        prev.forEach((item) => {
          if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
          item.compressedBlob = null;
        });
        validItems[0].isSelected = true;
        return validItems;
      });
      setQueueProgress(null);
      if (validItems.length > 1) {
        toast.success(`${validItems.length} images queued for batch compression.`);
      }
    }

    if (openStudio) {
      setPhase(PHASES.SETTINGS);
    }
  }, []);

  const removeItem = useCallback(
    (id) => {
      if (compressing) return;
      setBatchItems((prev) => {
        const target = prev.find((i) => i.id === id);
        if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
        return prev.filter((i) => i.id !== id);
      });
    },
    [compressing]
  );

  const cancelBatch = useCallback(() => {
    if (poolRef.current) {
      poolRef.current.cancelAll();
      poolRef.current = null;
    }
    setCompressing(false);
    toast.info("Batch compression cancelled.");
  }, []);

  const retryItem = useCallback((id) => {
    if (poolRef.current) {
      poolRef.current.retryItem(id);
    }
  }, []);

  const boostItem = useCallback((id) => {
    if (poolRef.current) {
      poolRef.current.boostItem(id);
    }
  }, []);

  const startBatchCompression = useCallback(
    ({ goToDownloads = false } = {}) => {
      const currentItems = batchItemsRef.current;
      if (compressing || currentItems.length === 0) return;

      const numericTarget = Number(desiredSize);
      const targetSizeBytes =
        Number.isFinite(numericTarget) && numericTarget > 0
          ? numericTarget * (measure === "KB" ? 1024 : 1024 * 1024)
          : 0;

      if (!usingRange && (!desiredSize || targetSizeBytes <= 0)) {
        toast.error("Enter a valid desired file size.");
        return;
      }

      // Reset items to QUEUED if re-compressing with new settings
      const itemsToRun = currentItems.map((it) => ({
        ...it,
        status: "QUEUED",
        compressedBlob: null,
        compressedSize: 0,
        error: null,
      }));
      setBatchItems(itemsToRun);
      setCompressing(true);

      const pool = new BatchWorkerPool({
        concurrency: 2,
        compressFn: async (item, signal) => {
          const formData = new FormData();
          formData.append("image", item.file);

          const params = usingRange
            ? { r: (100 - compression) / 100 }
            : {
                s: Math.round(targetSizeBytes),
                allow_resize: allowResize ? 1 : 0,
              };

          const resp = await axios.post(`${base_url}/compress`, formData, {
            responseType: "blob",
            params,
            signal,
          });

          if (!resp.data || resp.data.size === 0) {
            throw new Error("Empty compressed image received");
          }

          return resp.data;
        },
        onItemStart: (item) => {
          setBatchItems((prev) =>
            prev.map((i) =>
              i.id === item.id ? { ...i, status: "PROCESSING" } : i
            )
          );
        },
        onItemSuccess: (item) => {
          setBatchItems((prev) =>
            prev.map((i) =>
              i.id === item.id
                ? {
                    ...i,
                    status: "SUCCESS",
                    compressedBlob: item.compressedBlob,
                    compressedSize: item.compressedSize,
                    error: null,
                  }
                : i
            )
          );
        },
        onItemError: (item, err) => {
          setBatchItems((prev) =>
            prev.map((i) =>
              i.id === item.id
                ? {
                    ...i,
                    status: "ERROR",
                    error: err.message || "Failed to compress",
                  }
                : i
            )
          );
        },
        onProgress: (p) => {
          setQueueProgress(p);
        },
        onComplete: (finalItems) => {
          poolRef.current = null;
          setCompressing(false);
          const successCount = finalItems.filter(
            (i) => i.status === "SUCCESS"
          ).length;
          if (successCount > 0) {
            toast.success(
              `Batch compression finished (${successCount}/${finalItems.length} succeeded).`
            );
            if (goToDownloads) {
              setPhase(PHASES.DOWNLOADS);
            }
          } else {
            toast.error("Batch failed. Please review errors and retry.");
          }
        },
      });

      poolRef.current = pool;
      pool.setItems(itemsToRun);
      pool.start();
    },
    [compressing, usingRange, compression, desiredSize, measure, allowResize]
  );

  const applyPreset = useCallback((preset) => {
    setUsingRange(preset.settings.usingRange);
    setCompression(preset.settings.compression);
    setDesiredSize(preset.settings.desiredSize);
    setMeasure(preset.settings.measure);
    setAllowResize(preset.settings.allowResize);
    setActivePresetId(preset.id);
    toast.success(`Applied "${preset.title}" preset`);
    const el = document.getElementById("compress");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const handleNavigateSection = useCallback(
    (sectionId) => {
      if (phase !== PHASES.LANDING) {
        if (compressing) {
          toast.warning(
            "Compression in progress — please wait before navigating away."
          );
          return;
        }
        setPhase(PHASES.LANDING);
        setTimeout(() => {
          const el = document.getElementById(sectionId);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 60);
        return;
      }
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [phase, compressing]
  );

  const handleBrandClick = useCallback(() => {
    if (compressing) {
      toast.warning(
        "Compression in progress — please wait before navigating away."
      );
      return;
    }
    if (phase !== PHASES.LANDING) {
      setPhase(PHASES.LANDING);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [compressing, phase]);

  const settingsProps = {
    compression,
    setCompression: (val) => {
      setCompression(val);
      setActivePresetId(null);
    },
    usingRange,
    setUsingRange: (val) => {
      setUsingRange(val);
      setActivePresetId(null);
    },
    desiredSize,
    setDesiredSize: (val) => {
      setDesiredSize(val);
      setActivePresetId(null);
    },
    measure,
    setMeasure: (val) => {
      setMeasure(val);
      setActivePresetId(null);
    },
    allowResize,
    setAllowResize: (val) => {
      setAllowResize(val);
      setActivePresetId(null);
    },
    activePresetId,
  };

  const isLanding = phase === PHASES.LANDING;

  return (
    <div
      className={`relative bg-background text-text theme-transition flex flex-col ${
        isLanding
          ? "min-h-[100dvh]"
          : "h-[100dvh] min-h-[100dvh] overflow-hidden"
      }`}
    >
      {/* Site-wide calm ambient breathing aura */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 z-0 overflow-hidden ${
          isLanding ? "h-[820px]" : "h-[480px] aura-subtle"
        }`}
      >
        <div className="ambient-aura w-full h-full" />
      </div>

      <Navbar
        onBrandClick={handleBrandClick}
        onNavigateSection={handleNavigateSection}
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        phase={phase}
        hasItems={batchItems.length > 0}
        onOpenStudio={() => setPhase(PHASES.SETTINGS)}
      />

      <Toaster
        position="top-center"
        theme={darkMode ? "dark" : "light"}
        toastOptions={{
          style: {
            background: darkMode ? "rgba(28, 25, 22, 0.94)" : "rgba(255, 255, 255, 0.94)",
            border: darkMode
              ? "1px solid rgba(255, 232, 200, 0.14)"
              : "1px solid #E8E2D9",
            color: darkMode ? "#F5F2EB" : "#1C1917",
            backdropFilter: "blur(16px)",
            borderRadius: "16px",
          },
        }}
      />

      <main
        className={`relative z-10 flex-1 ${
          isLanding ? "w-full" : "min-h-0 overflow-y-auto overscroll-contain"
        }`}
      >
        <ErrorBoundary>
          <div
            key={phase}
            className={`${isLanding ? "w-full" : "h-full"} animate-fadeIn`}
          >
            {phase === PHASES.LANDING && (
              <LandingPage
                batchItems={batchItems}
                compressing={compressing}
                queueProgress={queueProgress}
                onAddFiles={addFiles}
                onRemoveItem={removeItem}
                onClearAll={resetBatch}
                onStartCompression={() =>
                  startBatchCompression({ goToDownloads: false })
                }
                onCancelCompression={cancelBatch}
                onRetryItem={retryItem}
                onOpenStudio={() => setPhase(PHASES.SETTINGS)}
                onOpenDownloads={() => setPhase(PHASES.DOWNLOADS)}
                onApplyPreset={applyPreset}
                {...settingsProps}
              />
            )}

            {phase === PHASES.SETTINGS && (
              <SettingsPage
                batchItems={batchItems}
                setPhase={setPhase}
                resetBatch={resetBatch}
                compressing={compressing}
                queueProgress={queueProgress}
                onStartCompression={() =>
                  startBatchCompression({ goToDownloads: true })
                }
                onCancelCompression={cancelBatch}
                onRetryItem={retryItem}
                onRemoveItem={removeItem}
                onBoostItem={boostItem}
                {...settingsProps}
              />
            )}

            {phase === PHASES.DOWNLOADS && (
              <DownloadsPage
                batchItems={batchItems}
                setPhase={setPhase}
                resetBatch={resetBatch}
              />
            )}
          </div>
        </ErrorBoundary>
      </main>

      {isLanding && <Footer onNavigateSection={handleNavigateSection} />}
    </div>
  );
}

export default App;
