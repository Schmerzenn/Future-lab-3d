"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState, type DragEvent } from "react";
import { Select } from "@/components/ui";
import { validateModelFile, type ParsedModel } from "../model-parser";
import { calculatePrice, type GeometryMetrics } from "../pricing";
import { MODEL_UNIT_TO_MM, PRINT_COLORS, isPrintColor, isPrintMaterial, type InfillPercent, type ModelUnit, type PrintColor, type PrintMaterial } from "../print-settings.types";
import { PrintSettingsPanel } from "./PrintSettingsPanel";
import { PriceEstimateCard } from "./PriceEstimateCard";
import { formatGridValue, getGridMetrics } from "../grid-metrics";

const ModelCanvas = dynamic(() => import("./ModelCanvas"), {
  ssr: false,
  loading: () => <p className="text-sm text-muted">Подготовка 3D-сцены…</p>
});

export type PreviewStatus = "idle" | "loading" | "ready" | "error" | "no-preview";

type Props = {
  color: string;
  file: File | null;
  infillPercent: InfillPercent;
  material: string;
  modelUnit: ModelUnit;
  onModelUnitChange: (unit: ModelUnit) => void;
  onChooseFile: () => void;
  onColorChange: (color: PrintColor) => void;
  onFileSelect: (file: File) => void;
  onMaterialChange: (material: PrintMaterial) => void;
  onInfillChange: (infill: InfillPercent) => void;
  onScaleChange: (scale: number) => void;
  onEstimateChange: (estimate: number | null) => void;
  onQuantityChange: (quantity: number) => void;
  onRemoveFile: () => void;
  onStatusChange: (status: PreviewStatus) => void;
  quantity: number;
  scalePercent: number;
  selectionError: string | null;
};

type WorkerReply =
  | { kind: "success"; result: ParsedModel; geometry: GeometryMetrics }
  | { kind: "error"; message: string };

const LOAD_TIMEOUT_MS = 30_000;

function formatDimension(value: number): string {
  return value.toLocaleString("ru-RU", { maximumFractionDigits: 2 });
}

function formatFileSize(bytes: number): string {
  if (bytes < 1_024) return `${bytes} Б`;
  if (bytes < 1_024 * 1_024) return `${formatDimension(bytes / 1_024)} КБ`;
  return `${formatDimension(bytes / (1_024 * 1_024))} МБ`;
}

export function ModelViewer({
  color,
  file,
  infillPercent,
  material,
  modelUnit,
  onModelUnitChange,
  onChooseFile,
  onColorChange,
  onFileSelect,
  onMaterialChange,
  onInfillChange,
  onScaleChange,
  onEstimateChange,
  onQuantityChange,
  onRemoveFile,
  onStatusChange,
  quantity,
  scalePercent,
  selectionError
}: Props) {
  const [model, setModel] = useState<ParsedModel | null>(null);
  const [geometry, setGeometry] = useState<GeometryMetrics | null>(null);
  const [status, setStatus] = useState<PreviewStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const gridStep = model ? getGridMetrics(model.dimensions, scalePercent, modelUnit).stepMm : null;

  const estimate = useMemo(() => {
    if (!geometry || status !== "ready" || !isPrintMaterial(material) || !isPrintColor(color)) return null;
    try {
      return calculatePrice({ material, color, infillPercent, scalePercent, quantity, modelUnit }, geometry);
    } catch { return null; }
  }, [geometry, status, material, color, infillPercent, scalePercent, quantity, modelUnit]);
  useEffect(() => {
    onEstimateChange(estimate?.totalRub ?? null);
  }, [estimate, onEstimateChange]);
  const unavailableReason = status === "no-preview"
    ? "Для 3MF автоматический расчёт недоступен: специалист рассчитает стоимость после проверки файла."
    : !model || status !== "ready"
      ? "Загрузите STL или OBJ для предварительного расчёта."
      : !isPrintMaterial(material) || !isPrintColor(color)
        ? "Для расчёта выберите PLA, PETG или ABS и один из шести цветов панели."
        : "Не удалось рассчитать стоимость для этой модели.";

  useEffect(() => {
    setModel(null);
    setGeometry(null);
    setError(null);
    setResetKey((current) => current + 1);

    if (!file) {
      setStatus("idle");
      onStatusChange("idle");
      return;
    }

    const validation = validateModelFile(file);
    if (validation.kind === "error") {
      setStatus("error");
      setError(validation.message);
      onStatusChange("error");
      return;
    }
    if (validation.kind === "no-preview") {
      setStatus("no-preview");
      onStatusChange("no-preview");
      return;
    }

    let cancelled = false;
    let worker: Worker;
    try {
      worker = new Worker(new URL("../workers/model-parse.worker.ts", import.meta.url));
    } catch {
      setStatus("error");
      setError("Браузер не смог запустить обработку модели. Попробуйте другой браузер.");
      onStatusChange("error");
      return;
    }
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      worker.terminate();
      setStatus("error");
      setError("Модель обрабатывается слишком долго. Попробуйте более простой файл.");
      onStatusChange("error");
    }, LOAD_TIMEOUT_MS);

    setStatus("loading");
    onStatusChange("loading");

    worker.onmessage = (event: MessageEvent<WorkerReply>) => {
      if (cancelled) return;
      window.clearTimeout(timer);
      worker.terminate();
      if (event.data.kind === "success") {
        setModel(event.data.result);
        setGeometry(event.data.geometry);
        setStatus("ready");
        onStatusChange("ready");
      } else {
        setError(event.data.message);
        setStatus("error");
        onStatusChange("error");
      }
    };
    worker.onerror = () => {
      if (cancelled) return;
      window.clearTimeout(timer);
      worker.terminate();
      setError("Не удалось открыть модель. Проверьте файл и попробуйте снова.");
      setStatus("error");
      onStatusChange("error");
    };

    file.arrayBuffer()
      .then((buffer) => {
        if (!cancelled) worker.postMessage({ buffer, format: validation.format }, [buffer]);
      })
      .catch(() => {
        if (cancelled) return;
        window.clearTimeout(timer);
        worker.terminate();
        setError("Не удалось прочитать файл. Выберите его ещё раз.");
        setStatus("error");
        onStatusChange("error");
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      worker.terminate();
    };
  }, [file, onStatusChange]);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const dropped = event.dataTransfer.files.item(0);
    if (dropped) onFileSelect(dropped);
  }

  return (
    <section aria-label="Предпросмотр 3D-модели" className="space-y-4 rounded-2xl border border-[#D6D9E0] bg-white p-4 sm:p-5">
      <div
        className={`rounded-2xl border-2 border-dashed p-5 text-center transition sm:p-7 ${isDragging ? "border-foreground bg-[#F0F1F3]" : "border-[#D6D9E0] bg-[#F7F7F8]"}`}
        onDragEnter={(event) => { event.preventDefault(); setIsDragging(true); }}
        onDragLeave={(event) => { event.preventDefault(); setIsDragging(false); }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
      >
        <p className="text-sm font-semibold text-foreground">Перетащите STL, OBJ или 3MF сюда</p>
        <p className="mt-1 text-sm text-muted">До 25 МБ. Предпросмотр доступен для STL и OBJ.</p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <button className="rounded-full bg-foreground px-5 py-2.5 text-sm font-bold text-white" onClick={onChooseFile} type="button">
            {file ? "Заменить файл" : "Выбрать файл"}
          </button>
          {file ? (
            <button className="rounded-full border border-[#D6D9E0] px-5 py-2.5 text-sm font-bold text-foreground" onClick={onRemoveFile} type="button">
              Удалить модель
            </button>
          ) : null}
        </div>
      </div>

      {file ? <p className="break-all text-sm font-medium text-foreground">Файл: {file.name} ({formatFileSize(file.size)})</p> : null}
      {selectionError || error ? <p aria-live="polite" className="text-sm font-medium text-red-600">{selectionError || error}</p> : null}
      {status === "loading" ? <p aria-live="polite" className="text-sm text-muted">Обработка модели…</p> : null}
      {status === "no-preview" ? <p className="text-sm text-muted">3MF можно отправить на расчёт, но предпросмотр этого формата пока недоступен.</p> : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
        <div className="min-w-0 space-y-4">
          {model && status === "ready" ? (
            <>
              <div aria-label="3D-модель" className="h-64 overflow-hidden rounded-2xl bg-[#F0F1F3] sm:h-80 lg:h-96">
                <ModelCanvas
                  color={isPrintColor(color) ? PRINT_COLORS[color] : "#9996a5"}
                  model={model}
                  onError={(message) => {
                    setError(message);
                    setStatus("error");
                    onStatusChange("error");
                  }}
                  resetKey={resetKey}
                  scalePercent={scalePercent}
                  showGrid={showGrid}
                  modelUnit={modelUnit}
                />
              </div>
              <p className="text-xs text-muted">Вращайте мышью или пальцем. Колёсико или жест двумя пальцами меняет масштаб камеры.</p>
              <div className="flex flex-wrap items-center gap-3">
                <button aria-pressed={showGrid} className={`rounded-full border px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${showGrid ? "border-foreground bg-foreground text-white" : "border-[#D6D9E0] text-foreground hover:border-foreground"}`} onClick={() => setShowGrid((value) => !value)} type="button">Сетка: {showGrid ? "вкл" : "выкл"}</button>
                <button className="rounded-full border border-[#D6D9E0] px-4 py-2 text-sm font-semibold text-foreground transition hover:border-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" onClick={() => setResetKey((current) => current + 1)} type="button">Сбросить камеру</button>
              </div>
              <div className="max-w-xs">
                <Select label="Единицы исходной модели" name="modelUnit" onChange={(event) => onModelUnitChange(event.target.value as ModelUnit)} value={modelUnit}>
                  <option value="mm">Миллиметры</option>
                  <option value="cm">Сантиметры</option>
                  <option value="in">Дюймы</option>
                </Select>
              </div>
              {showGrid && gridStep !== null ? <p aria-label="Шаг сетки" className="text-xs font-medium text-muted">Шаг сетки: {formatGridValue(gridStep)} мм · отметки 0, {formatGridValue(gridStep)}, {formatGridValue(gridStep * 2)}, {formatGridValue(gridStep * 3)} мм · оси X, Y, Z</p> : null}
              <div className="grid grid-cols-3 gap-2 text-center sm:max-w-sm">
                {model.dimensions.map((value, index) => (
                  <div className="rounded-xl bg-[#F7F7F8] px-2 py-3" key={index}>
                    <span className="block text-xs font-semibold text-muted">{["X", "Y", "Z"][index]}</span>
                    <strong aria-label={`Размер ${["X", "Y", "Z"][index]}`} className="mt-1 block text-sm text-foreground">{formatDimension(value * scalePercent / 100 * MODEL_UNIT_TO_MM[modelUnit])} мм</strong>
                  </div>
                ))}
              </div>
              <p className="text-xs leading-5 text-muted">Ширина X, высота Y и глубина Z показаны с выбранным масштабом. STL и OBJ не гарантируют физических единиц: по умолчанию предполагаются миллиметры. Проверьте единицы исходной модели перед отправкой.</p>
            </>
          ) : (
            <div className="flex min-h-64 items-center justify-center rounded-2xl bg-[#F0F1F3] p-6 text-center text-sm text-muted">
              {status === "loading" ? "Модель обрабатывается…" : "Предпросмотр появится после загрузки STL или OBJ."}
            </div>
          )}
        </div>
        <div className="space-y-4">
          <PrintSettingsPanel
            color={color}
            infillPercent={infillPercent}
            material={material}
            onColorChange={onColorChange}
            onInfillChange={onInfillChange}
            onMaterialChange={onMaterialChange}
            onQuantityChange={onQuantityChange}
            onScaleChange={onScaleChange}
            quantity={quantity}
            scalePercent={scalePercent}
          />
          <PriceEstimateCard estimate={estimate} unavailableReason={unavailableReason} />
        </div>
      </div>
    </section>
  );
}
