export const USE_CASE_PRESETS = [
  {
    id: "web-ecommerce",
    title: "Web & E-Commerce",
    subtitle: "Storefronts, product catalogs & hero banners",
    description:
      "Balanced compression tuned for fast page loads and sharp product detail across desktop and mobile viewports.",
    badge: "Recommended",
    settings: {
      usingRange: true,
      compression: 60,
      desiredSize: "",
      measure: "KB",
      allowResize: true,
    },
    specs: [
      { label: "Mode", value: "Compression Level" },
      { label: "Strength", value: "60%" },
      { label: "Formats", value: "JPEG · PNG · WEBP" },
    ],
  },
  {
    id: "design-photography",
    title: "Design & Photography",
    subtitle: "Portfolios, client proofs & high-DPI galleries",
    description:
      "Gentle compression that preserves fine tonal gradients, crisp edges, and native resolution for visual review.",
    badge: "High Fidelity",
    settings: {
      usingRange: true,
      compression: 28,
      desiredSize: "",
      measure: "KB",
      allowResize: false,
    },
    specs: [
      { label: "Mode", value: "Compression Level" },
      { label: "Strength", value: "28%" },
      { label: "Dimensions", value: "Locked Native" },
    ],
  },
  {
    id: "editorial-newsletters",
    title: "Editorial & Newsletters",
    subtitle: "Email campaigns, articles & CMS uploads",
    description:
      "Target a predictable 200 KB budget per asset so newsletters deliver reliably and blog posts load immediately.",
    badge: "Exact Target",
    settings: {
      usingRange: false,
      compression: 50,
      desiredSize: "200",
      measure: "KB",
      allowResize: true,
    },
    specs: [
      { label: "Mode", value: "Target File Size" },
      { label: "Budget", value: "200 KB max" },
      { label: "Downscaling", value: "Allowed" },
    ],
  },
];
