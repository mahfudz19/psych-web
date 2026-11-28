import { useState, useRef } from "react";
import {
  ArrowDown,
  ArrowUp,
  ImageIcon,
  Loader2,
  Plus,
  Type,
  Upload,
  X,
} from "lucide-react";
import type {
  TestExample,
  TestExampleImage,
  TestExampleOption,
} from "../../-api/test-definitions.type";
import type { SectionFormInitial } from "./SectionForm";
import UploadDialog from "../../../../../../../components/reusebale-components/UploadDialog";
import Button from "../../../../../../../components/ui/Button";
import Checkbox from "../../../../../../../components/ui/Checkbox";
import IconButton from "../../../../../../../components/ui/IconButton";
import Input, { inputVariants } from "../../../../../../../components/ui/Input";
import Label from "../../../../../../../components/ui/Label";
import Textarea from "../../../../../../../components/ui/Textarea";
import Tooltip from "../../../../../../../components/ui/Tooltip";
import { uploadApi } from "../../../../../../../components/utility/uploadApi";

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex min-w-6 shrink-0 items-center justify-center rounded bg-divider/50 px-1.5 py-0.5 text-xs font-medium text-text-secondary dark:bg-white/10">
      {children}
    </span>
  );
}

function Thumb({ url, sm = false }: { url: string; sm?: boolean }) {
  if (!/^https?:\/\//i.test(url)) return null;
  let className =
    "w-full max-w-xs shrink-0 rounded border border-divider object-contain";
  if (sm)
    className = "h-7 w-7 shrink-0 rounded border border-divider object-cover";

  return (
    <img
      key={url}
      src={url}
      alt=""
      className={className}
      onError={(e) => (e.currentTarget.style.display = "none")}
    />
  );
}

type OptionMode = "text" | "image";

function ExampleOptionUploadDialog(props: {
  imageUrl: string;
  isUploading: boolean;
  onUploadStart: () => void;
  onUploadSuccess: (url: string) => void;
  onUploadError: (err: string) => void;
}) {
  const {
    imageUrl,
    isUploading,
    onUploadStart,
    onUploadSuccess,
    onUploadError,
  } = props;

  return (
    <UploadDialog
      isUploading={isUploading}
      trigger={(openDialog) => (
        <label
          className={inputVariants({
            className: "flex gap-2 items-center w-full",
            size: "sm",
          })}
        >
          <Tooltip
            classNames={{ children: "flex w-full gap-1 items-center" }}
            title={<Thumb url={imageUrl} />}
          >
            <Thumb sm url={imageUrl} />
            <div className="line-clamp-1 w-full text-text-secondary">
              {imageUrl || "Klik untuk upload gambar opsi"}
            </div>
          </Tooltip>
          <button
            type="button"
            disabled={isUploading}
            className="p-[0.315rem] text-primary-main"
            onClick={openDialog}
          >
            {isUploading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Upload size={14} />
            )}
          </button>
        </label>
      )}
      upload={async (file: File) => {
        try {
          onUploadStart();
          const res = await uploadApi(file, "TEST_ASSETS");
          const publicUrl = res.uploadUrl.split("?")[0];
          onUploadSuccess(publicUrl);
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Gagal mengunggah gambar";
          onUploadError(message);
        }
      }}
    />
  );
}

function ExampleOptionsEditor(props: {
  options: TestExampleOption[];
  onChange: (options: TestExampleOption[]) => void;
}) {
  const { options, onChange } = props;
  const textInputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<Record<number, string>>({});
  const [modes, setModes] = useState<Record<number, OptionMode>>(() => {
    const initial: Record<number, OptionMode> = {};
    options.forEach((o, idx) => {
      const img = (o.imageUrl || "").trim();
      initial[idx] = img && !o.label?.trim() ? "image" : "text";
    });
    return initial;
  });

  const getMode = (index: number, opt: TestExampleOption): OptionMode => {
    if (modes[index]) return modes[index];
    const img = (opt.imageUrl || "").trim();
    return img ? "image" : "text";
  };

  const handleSwitchMode = (index: number, nextMode: OptionMode) => {
    setModes((prev) => ({ ...prev, [index]: nextMode }));
    setUploadError((prev) => ({ ...prev, [index]: "" }));

    if (nextMode === "text") {
      const next = [...options];
      next[index] = { ...next[index], imageUrl: "" };
      onChange(next);
      requestAnimationFrame(() => textInputRefs.current[index]?.focus());
    } else {
      const next = [...options];
      next[index] = { ...next[index], label: "" };
      onChange(next);
    }
  };

  const handleRemoveOption = (index: number) => {
    const next = options.filter((_, i) => i !== index);
    onChange(next);
    setModes((prev) => {
      const updated: Record<number, OptionMode> = {};
      Object.keys(prev).forEach((k) => {
        const num = Number(k);
        if (num < index) updated[num] = prev[num];
        if (num > index) updated[num - 1] = prev[num];
      });
      return updated;
    });
  };

  const handleAddOption = () => {
    const nextKey = String.fromCharCode(97 + options.length);
    onChange([...options, { key: nextKey, label: "" }]);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>Opsi Jawaban</Label>
        <button
          type="button"
          onClick={handleAddOption}
          className="text-xs underline text-primary-main hover:text-primary-dark"
        >
          + Tambah Opsi
        </button>
      </div>

      <div className="space-y-2">
        {options.map((opt, optIdx) => {
          const currentMode = getMode(optIdx, opt);
          const isUploading = uploadingIndex === optIdx;
          const currentImg = (opt.imageUrl || "").trim();

          return (
            <div key={optIdx} className="space-y-1">
              <div className="flex items-center gap-2">
                <Input
                  type="text"
                  value={opt.key}
                  onChange={(e) => {
                    const next = [...options];
                    next[optIdx] = { ...next[optIdx], key: e.target.value };
                    onChange(next);
                  }}
                  className="w-12 text-center font-mono"
                  placeholder="a"
                />

                {/* Mode Switcher */}
                <div
                  className="inline-flex rounded-md border border-divider bg-surface-secondary p-0.5 shrink-0"
                  role="group"
                  aria-label="Tipe konten opsi"
                >
                  <button
                    type="button"
                    onClick={() => handleSwitchMode(optIdx, "text")}
                    title="Gunakan Teks"
                    className={`flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors ${
                      currentMode === "text"
                        ? "bg-surface text-text-primary shadow-xs"
                        : "text-text-secondary hover:text-text-primary"
                    }`}
                  >
                    <Type size={13} />
                    <span>Teks</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchMode(optIdx, "image")}
                    title="Gunakan Gambar"
                    className={`flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors ${
                      currentMode === "image"
                        ? "bg-surface text-text-primary shadow-xs"
                        : "text-text-secondary hover:text-text-primary"
                    }`}
                  >
                    <ImageIcon size={13} />
                    <span>Gambar</span>
                  </button>
                </div>

                {/* Content Area */}
                {currentMode === "text" ? (
                  <Input
                    ref={(el) => {
                      textInputRefs.current[optIdx] = el;
                    }}
                    type="text"
                    value={opt.label ?? ""}
                    onChange={(e) => {
                      const next = [...options];
                      next[optIdx] = {
                        ...next[optIdx],
                        label: e.target.value,
                        imageUrl: "",
                      };
                      onChange(next);
                    }}
                    className="flex-1"
                    placeholder={`Teks opsi ${opt.key}`}
                  />
                ) : (
                  <div className="flex flex-1 items-center gap-2">
                    <ExampleOptionUploadDialog
                      imageUrl={currentImg}
                      isUploading={isUploading}
                      onUploadStart={() => {
                        setUploadError((prev) => ({ ...prev, [optIdx]: "" }));
                        setUploadingIndex(optIdx);
                      }}
                      onUploadSuccess={(url) => {
                        const next = [...options];
                        next[optIdx] = {
                          ...next[optIdx],
                          label: "",
                          imageUrl: url,
                        };
                        onChange(next);
                        setUploadingIndex(null);
                      }}
                      onUploadError={(err) => {
                        setUploadError((prev) => ({ ...prev, [optIdx]: err }));
                        setUploadingIndex(null);
                      }}
                    />
                  </div>
                )}

                {options.length > 2 && (
                  <IconButton
                    type="button"
                    variant="ghost"
                    size="sm"
                    color="error"
                    disabled={isUploading}
                    onClick={() => handleRemoveOption(optIdx)}
                  >
                    <X size={16} />
                  </IconButton>
                )}
              </div>

              {uploadError[optIdx] && (
                <p className="pl-14 text-xs text-error">
                  {uploadError[optIdx]}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ExampleStimulusImages({
  images,
  onChange,
}: {
  images: TestExampleImage[];
  onChange: (images: TestExampleImage[]) => void;
}) {
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});

  const imageLabel = (index: number) => String.fromCharCode(65 + index);

  const moveRow = (from: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next.map((item, idx) => ({ ...item, label: imageLabel(idx) })));
  };

  const removeRow = (index: number) => {
    const next = images.filter((_, idx) => idx !== index);
    onChange(next.map((item, idx) => ({ ...item, label: imageLabel(idx) })));
  };

  const addRow = () => {
    onChange([...images, { label: imageLabel(images.length), url: "" }]);
  };

  return (
    <div className="space-y-2">
      {images.map((img, i) => {
        const isUploading = uploadingIndex === i;
        const currentUrl = (img.url ?? img.assetId ?? "").trim();

        return (
          <div key={i} className="space-y-1 flex items-center gap-1">
            <Tag>{img.label || imageLabel(i)}</Tag>

            <div
              className={inputVariants({
                className: "flex gap-2 items-center w-full",
                size: "sm",
              })}
            >
              <Tooltip
                classNames={{ children: "flex w-full gap-1 items-center" }}
                title={<Thumb url={currentUrl} />}
              >
                <Thumb sm url={currentUrl} />
                <div className="line-clamp-1 w-full text-text-secondary">
                  {currentUrl || "Klik tombol upload untuk memilih gambar"}
                </div>
              </Tooltip>

              <UploadDialog
                isUploading={isUploading}
                upload={async (file) => {
                  try {
                    setRowErrors((prev) => ({ ...prev, [i]: "" }));
                    setUploadingIndex(i);
                    const res = await uploadApi(file, "TEST_ASSETS");
                    const cleanUrl = res.uploadUrl.split("?")[0];

                    const next = images.map((item, idx) =>
                      idx === i
                        ? {
                            ...item,
                            label: item.label || imageLabel(idx),
                            url: cleanUrl,
                          }
                        : item,
                    );
                    onChange(next);
                  } catch (err) {
                    const message =
                      err instanceof Error
                        ? err.message
                        : "Gagal mengunggah gambar";
                    setRowErrors((prev) => ({ ...prev, [i]: message }));
                  } finally {
                    setUploadingIndex(null);
                  }
                }}
              />

              <IconButton
                type="button"
                variant="ghost"
                size="sm"
                disabled={i === 0 || isUploading}
                onClick={() => moveRow(i, i - 1)}
              >
                <ArrowUp size={16} />
              </IconButton>

              <IconButton
                type="button"
                variant="ghost"
                size="sm"
                disabled={i === images.length - 1 || isUploading}
                onClick={() => moveRow(i, i + 1)}
              >
                <ArrowDown size={16} />
              </IconButton>
            </div>
            <IconButton
              type="button"
              variant="ghost"
              color="error"
              size="sm"
              disabled={isUploading}
              onClick={() => removeRow(i)}
            >
              <X size={16} />
            </IconButton>

            {rowErrors[i] && (
              <p className="pl-8 text-xs text-error">{rowErrors[i]}</p>
            )}
          </div>
        );
      })}

      <div className="flex items-center justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={addRow}
          className={images.length === 0 ? "w-full" : undefined}
          startIcon={<Plus size={16} />}
        >
          Gambar stimulus
        </Button>
      </div>
    </div>
  );
}

type RawTestExample = Partial<TestExample> & {
  label?: string;
};

function normalizeExamples(
  rawExamples?: Array<RawTestExample> | null,
): TestExample[] {
  if (!Array.isArray(rawExamples)) return [];

  return rawExamples.map((item) => {
    const text = item.content?.text ?? item.label ?? "";
    const rawImages = item.content?.images ?? [];
    const images: TestExampleImage[] = rawImages
      .map((img) => ({
        label: img.label ?? "",
        url: img.url ?? img.assetId ?? "",
        ...(img.assetId ? { assetId: img.assetId } : {}),
      }))
      .filter((img) => Boolean(img.url));

    const singleImageUrl = item.content?.imageUrl ?? item.content?.imgUrl;
    if (singleImageUrl && images.length === 0) {
      images.push({ label: "A", url: singleImageUrl });
    }

    const options = item.options?.map((opt) => {
      const img = opt.imageUrl ?? opt.imgUrl ?? "";
      return {
        key: opt.key ?? "",
        label: opt.label ?? "",
        ...(img ? { imageUrl: img } : {}),
      };
    });

    return {
      content: { text, ...(images.length > 0 ? { images } : {}) },
      ...(options ? { options } : {}),
      ...(item.answer !== undefined ? { answer: item.answer } : {}),
      ...(item.explanation !== undefined
        ? { explanation: item.explanation }
        : {}),
    };
  });
}

const createEmptyExample = (
  needOptions: boolean,
  optionsCount = 5,
): TestExample => ({
  content: { text: "" },
  ...(needOptions
    ? {
        options: Array.from({ length: optionsCount }, (_, i) => ({
          key: String.fromCharCode(97 + i), // a, b, c, d, e
          label: "",
        })),
      }
    : {}),
  answer: "",
  explanation: "",
});

const CHOICE_TYPES = new Set([
  "SINGLE_CHOICE",
  "MULTIPLE_CHOICE",
  "MULTI_CHOICE",
  "FORCED_CHOICE",
]);

const ExampleField = ({ section }: { section?: SectionFormInitial }) => {
  const [examples, setExamples] = useState<TestExample[]>(() =>
    normalizeExamples(section?.examples),
  );
  const [jsonMode, setJsonMode] = useState(false);
  const [rawJson, setRawJson] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);

  const itemType = section?.defaultItemType ?? "SINGLE_CHOICE";
  const config = section?.config ?? {};

  const isChoice = CHOICE_TYPES.has(itemType);
  const isMultiChoice =
    itemType === "MULTIPLE_CHOICE" || itemType === "MULTI_CHOICE";
  const showOptionsEditor = isChoice;
  console.log({ itemType, config });
  const defaultOptionsCount = itemType === "FORCED_CHOICE" ? 2 : 5;

  const toggleJsonMode = () => {
    if (!jsonMode) {
      setRawJson(JSON.stringify(examples, null, 2));
      setJsonError(null);
    }
    setJsonMode((prev) => !prev);
  };

  const updateExample = (
    index: number,
    updater: (prev: TestExample) => TestExample,
  ) => {
    setExamples((prev) =>
      prev.map((item, i) => (i === index ? updater(item) : item)),
    );
  };

  const addExample = () => {
    setExamples((prev) => [
      ...prev,
      createEmptyExample(showOptionsEditor, defaultOptionsCount),
    ]);
  };

  const removeExample = (index: number) => {
    setExamples((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4 border border-divider rounded-xl p-4">
      <div className="flex items-center justify-between gap-4">
        <Checkbox
          name="showExamplesFirst"
          label="Tampilkan contoh soal sebelum soal pertama"
          defaultChecked={section?.showExamplesFirst ?? true}
        />
        <button
          type="button"
          onClick={toggleJsonMode}
          className="text-xs underline text-text-secondary hover:text-text-primary"
        >
          {jsonMode ? "Gunakan Form Builder" : "Edit JSON Mentah"}
        </button>
      </div>

      {/* Nilai final yang dikirim saat form di-submit */}
      {!jsonMode && (
        <input type="hidden" name="examples" value={JSON.stringify(examples)} />
      )}

      {jsonMode ? (
        <div className="space-y-1">
          <Label htmlFor="examples" required>
            Contoh Soal (JSON)
          </Label>
          <Textarea
            id="examples"
            name="examples"
            value={rawJson}
            onChange={(e) => {
              const next = e.target.value;
              setRawJson(next);
              try {
                const parsed = JSON.parse(next);
                if (!Array.isArray(parsed)) {
                  setJsonError("Format JSON harus berupa array.");
                  return;
                }
                setExamples(normalizeExamples(parsed));
                setJsonError(null);
              } catch {
                setJsonError("Format JSON belum valid.");
              }
            }}
            rows={10}
            spellCheck={false}
            className="w-full font-mono"
          />
          {jsonError && <p className="text-xs text-red-500">{jsonError}</p>}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>Contoh Soal ({examples.length})</Label>
            <button
              type="button"
              onClick={addExample}
              className="rounded-lg border border-divider px-3 py-1.5 text-xs font-medium hover:bg-surface-secondary"
            >
              + Tambah Contoh
            </button>
          </div>

          {examples.length === 0 && (
            <p className="text-xs text-text-secondary italic">
              Belum ada contoh soal untuk subtes ini.
            </p>
          )}

          {examples.map((ex, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-divider p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Contoh #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeExample(idx)}
                  className="text-xs text-red-500 hover:underline"
                >
                  Hapus
                </button>
              </div>

              {/* Teks Soal / Label Contoh */}
              <div>
                <Label>Teks Soal / Judul Contoh</Label>
                <Input
                  type="text"
                  value={ex.content.text ?? ""}
                  onChange={(e) =>
                    updateExample(idx, (prev) => ({
                      ...prev,
                      content: { ...prev.content, text: e.target.value },
                    }))
                  }
                  placeholder="Kosongkan jika soal hanya berupa pilihan kata (mis. IST WA)"
                  className="w-full"
                />
              </div>

              {/* Gambar Stimulus Contoh Soal */}
              <div>
                <Label tooltip="Gambar yang ditampilkan bersama contoh soal. Unggah gambar atau tempel URL.">
                  Gambar stimulus
                </Label>
                <ExampleStimulusImages
                  images={ex.content.images ?? []}
                  onChange={(images) =>
                    updateExample(idx, (prev) => ({
                      ...prev,
                      content: {
                        ...prev.content,
                        ...(images.length > 0 ? { images } : { images: [] }),
                      },
                    }))
                  }
                />
              </div>

              {/* Opsi Jawaban (Hanya jika Choice) */}
              {showOptionsEditor && (
                <ExampleOptionsEditor
                  options={ex.options ?? []}
                  onChange={(options) =>
                    updateExample(idx, (prev) => ({
                      ...prev,
                      options,
                    }))
                  }
                />
              )}

              {/* Kunci Jawaban & Penjelasan */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Label>Kunci Jawaban</Label>
                  <Input
                    type={
                      itemType === "TEXT_INPUT" && config.inputType === "NUMBER"
                        ? "number"
                        : "text"
                    }
                    value={
                      Array.isArray(ex.answer)
                        ? ex.answer.join(", ")
                        : (ex.answer ?? "")
                    }
                    onChange={(e) =>
                      updateExample(idx, (prev) => ({
                        ...prev,
                        answer: isMultiChoice
                          ? e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean)
                          : e.target.value,
                      }))
                    }
                    placeholder={
                      isChoice ? "a (opsional)" : "Jawaban benar (opsional)"
                    }
                    className="w-full"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label>Penjelasan</Label>
                  <Input
                    type="text"
                    value={ex.explanation ?? ""}
                    onChange={(e) =>
                      updateExample(idx, (prev) => ({
                        ...prev,
                        explanation: e.target.value,
                      }))
                    }
                    placeholder="Penjelasan singkat (opsional)"
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ExampleField;
