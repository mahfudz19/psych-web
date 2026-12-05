import Chip from "../../../components/ui/Chip";

export function ChipShowcase() {
  const COLORS = [
    "primary",
    "secondary",
    "success",
    "error",
    "warning",
    "info",
    "white",
  ] as const;

  const VARIANTS = [
    { key: "contained", title: "Contained (Default)" },
    { key: "outlined", title: "Outlined" },
    { key: "light", title: "Light" },
  ] as const;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-16 bg-neutral-50 dark:bg-neutral-900 min-h-screen rounded-xl text-neutral-800 dark:text-neutral-100">
      {/* Header */}
      <div className="border-b pb-6">
        <h1 className="text-4xl font-extrabold tracking-tight">
          Komponen Chip Showcase
        </h1>
        <p className="text-neutral-500 mt-2 text-lg">
          Galeri lengkap untuk menguji semua variasi, ukuran, dan ikon pada
          komponen Chip.
        </p>
      </div>

      {/* BAGIAN 1: VARIANTS & COLORS */}
      <div className="space-y-12">
        <div className="border-l-4 border-primary-main pl-4">
          <h2 className="text-3xl font-bold">1. Variants & Colors</h2>
          <p className="text-neutral-500 text-sm mt-1">
            Kombinasi antara tipe varian (Contained, Outlined, Light) dengan
            skema warna yang tersedia.
          </p>
        </div>

        <section className="space-y-8">
          {VARIANTS.map(({ key, title }) => (
            <div key={key} className="space-y-3">
              <h3 className="text-sm font-medium uppercase tracking-wider text-neutral-400">
                {title}
              </h3>
              <div className="flex flex-wrap items-center gap-4 p-6 border border-divider rounded-xl bg-white/50 dark:bg-neutral-800/50">
                {COLORS.map((color) => (
                  <Chip key={`${key}-${color}`} variant={key} color={color}>
                    {color}
                  </Chip>
                ))}
              </div>
            </div>
          ))}
        </section>
      </div>

      {/* BAGIAN 2: SIZES & ICONS */}
      <div className="space-y-12 pt-8 border-t border-divider">
        <div className="border-l-4 border-secondary-main pl-4">
          <h2 className="text-3xl font-bold">2. Sizes & Icons</h2>
          <p className="text-neutral-500 text-sm mt-1">
            Pengujian skala ukuran dan integrasi ikon opsional (Start Icon & End
            Icon).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Sizes */}
          <section className="space-y-4">
            <h3 className="text-xl font-semibold">2.1 Sizes</h3>
            <div className="flex flex-wrap items-center gap-4 p-6 border border-divider rounded-xl h-full">
              <Chip size="sm" color="primary">
                Small
              </Chip>
              <Chip size="md" color="primary">
                Medium (Default)
              </Chip>
              <Chip size="lg" color="primary">
                Large
              </Chip>
            </div>
          </section>

          {/* Icons */}
          <section className="space-y-4">
            <h3 className="text-xl font-semibold">2.2 With Icons</h3>
            <div className="flex flex-wrap items-center gap-4 p-6 border border-divider rounded-xl h-full">
              <Chip variant="light" color="success" startIcon={<span>✨</span>}>
                Start Icon
              </Chip>
              <Chip variant="outlined" color="error" endIcon={<span>✕</span>}>
                Dismissible
              </Chip>
              <Chip
                variant="contained"
                color="info"
                startIcon={<span>🚀</span>}
                endIcon={<span>⚡</span>}
              >
                Both Icons
              </Chip>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
