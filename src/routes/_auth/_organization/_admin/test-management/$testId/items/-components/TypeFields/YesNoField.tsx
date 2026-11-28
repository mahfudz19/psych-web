import { X } from "lucide-react";
import type { DraftOption } from "./index";
import type { ItemScaleOption } from "../ItemForm";
import Select from "../../../../../../../../../components/ui/Select";

interface Props {
  options: DraftOption[];
  updateOption: (index: number, patch: Partial<DraftOption>) => void;
  scales: ItemScaleOption[];
}

export default function YesNoField({ options, updateOption, scales }: Props) {
  const handleAddScale = (optIdx: number, scaleId: string) => {
    if (!scaleId) return;
    const opt = options[optIdx];
    const targetScale = scales.find((s) => s.id === scaleId);
    if (!targetScale) return;

    const currentScorings = opt.scorings || [];
    if (currentScorings.some((s) => s.scaleId === scaleId || s.scaleCode === targetScale.code)) {
      return;
    }

    const nextScorings = [
      ...currentScorings,
      { scaleId: targetScale.id, scaleCode: targetScale.code, points: 1, genderFilter: null },
    ];
    updateOption(optIdx, { scorings: nextScorings });
  };

  const handleUpdateGender = (
    optIdx: number,
    scIdx: number,
    genderFilter: "MALE" | "FEMALE" | null,
  ) => {
    const opt = options[optIdx];
    const currentScorings = opt.scorings || [];
    const nextScorings = currentScorings.map((sc, idx) =>
      idx === scIdx ? { ...sc, genderFilter } : sc,
    );
    updateOption(optIdx, { scorings: nextScorings });
  };

  const handleRemoveScale = (optIdx: number, scIdx: number) => {
    const opt = options[optIdx];
    const currentScorings = opt.scorings || [];
    const nextScorings = currentScorings.filter((_, idx) => idx !== scIdx);
    updateOption(optIdx, { scorings: nextScorings });
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-text-secondary">
        Format Ya / Tidak (MMPI). Tambahkan satu atau beberapa skala klinis / validitas yang mendapat poin bila opsi dipilih.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {options.map((opt, optIdx) => {
          const scorings = opt.scorings || [];
          const usedScaleIds = new Set(
            scorings.map((s) => s.scaleId || scales.find((sc) => sc.code === s.scaleCode)?.id),
          );
          const availableScales = scales.filter((s) => !usedScaleIds.has(s.id));

          return (
            <div
              key={opt.key || optIdx}
              className="rounded-2xl border border-divider bg-bg-paper p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-text-primary">
                  Opsi: {opt.label || (opt.key === "yes" ? "Ya" : "Tidak")}
                </span>
                <span className="text-xs text-text-secondary font-mono uppercase">
                  key: {opt.key || (optIdx === 0 ? "yes" : "no")}
                </span>
              </div>

              {/* List skala yang ditambahkan */}
              <div className="min-h-16 rounded-xl border border-dashed border-divider p-2.5 flex flex-wrap content-start gap-1.5 bg-bg-default/50">
                {scorings.length === 0 ? (
                  <span className="text-xs text-text-secondary italic self-center m-auto">
                    Tidak ada poin skala (skor 0)
                  </span>
                ) : (
                  scorings.map((sc, scIdx) => (
                    <span
                      key={sc.scaleCode || sc.scaleId || scIdx}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary-main/10 border border-primary-main/20 px-2 py-1 text-xs font-semibold text-primary-main"
                    >
                      <span>{sc.scaleCode || scales.find((s) => s.id === sc.scaleId)?.code}</span>
                      <select
                        value={sc.genderFilter || ""}
                        onChange={(e) =>
                          handleUpdateGender(
                            optIdx,
                            scIdx,
                            (e.target.value as "MALE" | "FEMALE") || null,
                          )
                        }
                        className="rounded border border-primary-main/30 bg-bg-paper px-1 py-0.5 text-[10px] text-text-primary focus:outline-none focus:ring-1 focus:ring-primary-main"
                        title="Filter gender peserta"
                      >
                        <option value="">Semua</option>
                        <option value="MALE">L (MALE)</option>
                        <option value="FEMALE">P (FEMALE)</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveScale(optIdx, scIdx)}
                        className="text-text-secondary hover:text-error-main transition-colors ml-0.5"
                        title="Hapus skala"
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))
                )}
              </div>

              {/* Tambah skala */}
              <div>
                <Select
                  value=""
                  onChange={(e) => handleAddScale(optIdx, e.target.value)}
                  className="w-full text-xs"
                  aria-label={`Tambah skala untuk opsi ${opt.label}`}
                >
                  <option value="">+ Tambah Skala ke Opsi Ini</option>
                  {availableScales.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
