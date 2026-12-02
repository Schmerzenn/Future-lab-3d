"use client";

import type { FormEvent, KeyboardEvent } from "react";
import { useEffect, useId, useRef, useState } from "react";
import { Button, Card, Input, Textarea } from "@/components/ui";
import { cn } from "@/components/ui/cn";
import { SelectChevron, selectFieldClass, selectFieldState, selectMenuClass, selectOptionClass } from "@/components/ui/select-appearance";
import {
  CUSTOM_ORDER_ALLOWED_MODEL_EXTENSIONS,
  CUSTOM_ORDER_COLOR_OPTIONS,
  CUSTOM_ORDER_MATERIAL_OPTIONS,
  CUSTOM_ORDER_MAX_MODEL_SIZE_MB
} from "../custom-order.constants";
import { EMAIL_PATTERN } from "@/lib/validation";
import { ModelViewer, type PreviewStatus } from "@/features/model-configurator/components/ModelViewer";
import { validateModelFile } from "@/features/model-configurator/model-parser";
import { PRICING_CONFIG } from "@/features/model-configurator/pricing.config";
import { type InfillPercent } from "@/features/model-configurator/print-settings.types";
import { GUEST_REQUEST_STORAGE_KEY } from "@/features/account/guest-request-storage";
import { CustomOrderSuccessDialog } from "./CustomOrderSuccessDialog";

type CustomOrderFormErrors = Partial<
  Record<
    | "color"
    | "comment"
    | "customerEmail"
    | "customerName"
    | "customerPhone"
    | "fileUrl"
    | "infillPercent"
    | "material"
    | "modelFile"
    | "quantity"
    | "scalePercent",
    string
  >
>;

type CustomOrderResponse =
  | {
      customOrder: {
        id: string;
        status: string;
        claimToken?: string;
      };
    }
  | {
      error: {
        details?: {
          field?: string;
        };
        message: string;
      };
    };

const allowedExtensionText = CUSTOM_ORDER_ALLOWED_MODEL_EXTENSIONS.join(", ");
const formControlClass =
  "border-[#D6D9E0] bg-white placeholder:text-[#6B7280] hover:border-[#AEB4BF] focus:border-foreground focus:ring-[3px] focus:ring-black/5";

function normalizeSearch(value: string) {
  return value.toLowerCase().replaceAll("ё", "е");
}

function formatRussianPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  const localDigits = digits.replace(/^([78])/, "").slice(0, 10);

  if (!localDigits) {
    return "";
  }

  const firstPart = localDigits.slice(0, 3);
  const secondPart = localDigits.slice(3, 6);
  const thirdPart = localDigits.slice(6, 8);
  const fourthPart = localDigits.slice(8, 10);
  const parts = [`+7 ${firstPart}`];

  if (secondPart) {
    parts.push(` ${secondPart}`);
  }

  if (thirdPart) {
    parts.push(`-${thirdPart}`);
  }

  if (fourthPart) {
    parts.push(`-${fourthPart}`);
  }

  return parts.join("");
}

function isCustomOrderField(field: string): field is keyof CustomOrderFormErrors {
  return [
    "color",
    "comment",
    "customerEmail",
    "customerName",
    "customerPhone",
    "fileUrl",
    "infillPercent",
    "material",
    "modelFile",
    "quantity",
    "scalePercent"
  ].includes(field);
}

function hasAllowedExtension(value: string) {
  return CUSTOM_ORDER_ALLOWED_MODEL_EXTENSIONS.some((extension) =>
    value.toLowerCase().endsWith(extension)
  );
}

function validateCustomOrderForm(formData: FormData) {
  const errors: CustomOrderFormErrors = {};
  const customerName = String(formData.get("customerName") ?? "").trim();
  const customerPhone = String(formData.get("customerPhone") ?? "").trim();
  const customerEmail = String(formData.get("customerEmail") ?? "").trim();
  const material = String(formData.get("material") ?? "").trim();
  const color = String(formData.get("color") ?? "").trim();
  const quantity = Number(formData.get("quantity"));
  const comment = String(formData.get("comment") ?? "").trim();
  const fileUrl = String(formData.get("fileUrl") ?? "").trim();
  const modelFile = formData.get("modelFile");
  const hasModelFile = modelFile instanceof File && modelFile.size > 0;

  if (customerName.length < 2) {
    errors.customerName = "Укажите имя";
  }

  if (customerPhone.length < 7) {
    errors.customerPhone = "Укажите телефон";
  }

  if (!EMAIL_PATTERN.test(customerEmail)) {
    errors.customerEmail = "Укажите корректный email";
  }

  if (!material) {
    errors.material = "Выберите материал";
  }

  if (!color) {
    errors.color = "Выберите цвет";
  }

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    errors.quantity = "Количество должно быть от 1 до 99";
  }

  if (comment.length > 1000) {
    errors.comment = "Комментарий не должен быть длиннее 1000 символов";
  }

  if (!hasModelFile && !fileUrl) {
    errors.modelFile = "Загрузите файл модели или укажите ссылку";
  }

  if (hasModelFile) {
    const file = modelFile as File;

    if (!hasAllowedExtension(file.name)) {
      errors.modelFile = `Поддерживаются только ${allowedExtensionText}`;
    }

    if (file.size > CUSTOM_ORDER_MAX_MODEL_SIZE_MB * 1024 * 1024) {
      errors.modelFile = `Файл должен быть не больше ${CUSTOM_ORDER_MAX_MODEL_SIZE_MB} МБ`;
    }
  }

  if (fileUrl) {
    try {
      const url = new URL(fileUrl);

      if (!["http:", "https:"].includes(url.protocol)) {
        errors.fileUrl = "Ссылка должна начинаться с http или https";
      } else if (!hasAllowedExtension(url.pathname)) {
        errors.fileUrl = `Ссылка должна вести на ${allowedExtensionText}`;
      }
    } catch {
      errors.fileUrl = "Укажите корректную ссылку";
    }
  }

  return errors;
}

function SearchableSelect({
  disabled = false,
  error,
  label,
  name,
  notFoundText,
  onChange,
  options,
  placeholder,
  value
}: {
  disabled?: boolean;
  error?: string;
  label: string;
  name: string;
  notFoundText: string;
  onChange: (value: string) => void;
  options: readonly string[];
  placeholder?: string;
  value: string;
}) {
  const inputId = useId();
  const listboxId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const normalizedQuery = normalizeSearch(query.trim());
  const directMatches = normalizedQuery
    ? options.filter((option) =>
        normalizeSearch(option).includes(normalizedQuery)
      )
    : options;
  const filteredOptions = directMatches;
  const hasDirectMatches = directMatches.length > 0;
  const activeOption = filteredOptions[activeIndex];

  function openList(nextQuery = value) {
    if (disabled) return;
    setQuery(nextQuery);
    setIsOpen(true);
    setActiveIndex(
      Math.max(
        filteredOptions.findIndex((option) => option === value),
        0
      )
    );
  }

  function closeList() {
    setIsOpen(false);
    setQuery(value);
  }

  function selectOption(option: string) {
    onChange(option);
    setQuery(option);
    setIsOpen(false);
    inputRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();

      if (!isOpen) {
        openList();
        return;
      }

      setActiveIndex((currentIndex) =>
        Math.min(currentIndex + 1, Math.max(filteredOptions.length - 1, 0))
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();

      if (!isOpen) {
        openList();
        return;
      }

      setActiveIndex((currentIndex) => Math.max(currentIndex - 1, 0));
      return;
    }

    if (event.key === "Enter" && isOpen) {
      event.preventDefault();

      if (activeOption) {
        selectOption(activeOption);
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      closeList();
      return;
    }

    if (event.key === "Tab") {
      closeList();
    }
  }

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !wrapperRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
        setQuery(value);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isOpen, value]);

  return (
    <div className={cn("relative block space-y-2.5", isOpen ? "z-30" : "z-20")} ref={wrapperRef}>
      <label className="text-sm font-semibold text-foreground" htmlFor={inputId}>
        {label}
      </label>
      <input name={name} type="hidden" value={value} />
      <div className="relative">
      <input
        aria-activedescendant={
          isOpen && activeOption ? `${listboxId}-${activeIndex}` : undefined
        }
        aria-autocomplete="list"
        aria-controls={listboxId}
        aria-expanded={isOpen}
        aria-invalid={Boolean(error)}
        className={cn(
          selectFieldClass,
          selectFieldState(isOpen, Boolean(error))
        )}
        disabled={disabled}
        id={inputId}
        onChange={(event) => {
          setQuery(event.target.value);
          setIsOpen(true);
          setActiveIndex(0);
        }}
        onClick={() => openList()}
        onFocus={() => openList()}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        ref={inputRef}
        role="combobox"
        type="text"
        value={isOpen ? query : value}
      />
      <SelectChevron open={isOpen} />
      {isOpen ? (
        <div
          className={selectMenuClass}
          id={listboxId}
          role="listbox"
        >
          <div className="max-h-72 overflow-y-auto py-2">
            {filteredOptions.map((option, index) => {
              const isActive = index === activeIndex;
              const isSelected = option === value;

              return (
                <button
                  aria-selected={isSelected}
                  className={cn(
                    selectOptionClass,
                    isActive && "bg-accentSoft text-accentDark",
                    isSelected && "bg-accentSoft text-accentDark"
                  )}
                  id={`${listboxId}-${index}`}
                  key={option}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    selectOption(option);
                  }}
                  role="option"
                  type="button"
                >
                  <span>{option}</span>
                  {isSelected ? <span aria-hidden="true">✓</span> : null}
                </button>
              );
            })}
            {!hasDirectMatches ? (
              <p className="px-4 py-2.5 text-sm font-medium text-muted">
                {notFoundText}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
      </div>
      {error ? (
        <span className="text-sm font-medium text-red-600">{error}</span>
      ) : null}
    </div>
  );
}

export function CustomOrderForm({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);
  const [errors, setErrors] = useState<CustomOrderFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ id: string; claimToken: string | null } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customerPhone, setCustomerPhone] = useState("");
  const [material, setMaterial] = useState("");
  const [color, setColor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [infillPercent, setInfillPercent] = useState<InfillPercent>(20);
  const [scalePercent, setScalePercent] = useState(100);
  const [modelUnit, setModelUnit] = useState<"mm" | "cm" | "in">("mm");
  const [preliminaryEstimateRub, setPreliminaryEstimateRub] = useState<number | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [previewStatus, setPreviewStatus] = useState<PreviewStatus>("idle");

  function selectFile(file: File, fromDrop = false) {
    const result = validateModelFile(file);
    setSuccess(null);
    setPreliminaryEstimateRub(null);
    if (result.kind === "error") {
      setSelectedFile(null);
      setSelectionError(result.message);
      setPreviewStatus("error");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setSelectedFile(file);
    setSelectionError(null);
    setPreviewStatus(result.kind === "preview" ? "loading" : "no-preview");
    setErrors((current) => ({ ...current, modelFile: undefined }));
    if (fromDrop && fileInputRef.current) fileInputRef.current.value = "";
  }

  function removeFile() {
    setSelectedFile(null);
    setPreliminaryEstimateRub(null);
    setSelectionError(null);
    setPreviewStatus("idle");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    const formData = new FormData(event.currentTarget);
    if (selectedFile) formData.set("modelFile", selectedFile);
    else formData.delete("modelFile");
    formData.set("material", material);
    formData.set("color", color);
    formData.set("quantity", String(quantity));
    formData.set("infillPercent", String(infillPercent));
    formData.set("scalePercent", String(scalePercent));
    formData.set("modelUnit", modelUnit);
    if (selectedFile && preliminaryEstimateRub !== null) {
      formData.set("preliminaryEstimateRub", String(preliminaryEstimateRub));
    } else {
      formData.delete("preliminaryEstimateRub");
    }
    const nextErrors = validateCustomOrderForm(formData);
    if (selectedFile && previewStatus === "loading") {
      nextErrors.modelFile = "Дождитесь завершения обработки модели.";
    } else if (selectedFile && previewStatus === "error") {
      nextErrors.modelFile = "Не удалось проверить модель. Выберите другой файл.";
    }

    setErrors(nextErrors);
    setSubmitError(null);
    setSuccess(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/custom-order", {
        body: formData,
        method: "POST"
      });
      const payload = (await response.json()) as CustomOrderResponse;

      if (!response.ok || !("customOrder" in payload) || typeof payload.customOrder.id !== "string" || !payload.customOrder.id) {
        if ("error" in payload && payload.error.details?.field) {
          const field = payload.error.details.field;

          if (isCustomOrderField(field)) {
            setErrors({
              [field]: payload.error.message
            });
          }
        }

        setSubmitError(
          "error" in payload
            ? payload.error.message
            : "Не удалось отправить заявку"
        );
        return;
      }

      formRef.current?.reset();
      removeFile();
      setCustomerPhone("");
      setMaterial("");
      setColor("");
      setQuantity(1);
      setInfillPercent(20);
      setScalePercent(100);
      setModelUnit("mm");
      setPreliminaryEstimateRub(null);
      const code = payload.customOrder.claimToken;
      setSuccess({ id: payload.customOrder.id, claimToken: code ?? null });
      if (code) {
        try {
          const saved: unknown = JSON.parse(localStorage.getItem(GUEST_REQUEST_STORAGE_KEY) ?? "[]");
          const codes = Array.isArray(saved) ? saved.filter((value): value is string => typeof value === "string") : [];
          localStorage.setItem(GUEST_REQUEST_STORAGE_KEY, JSON.stringify([...codes, code]));
        } catch {
          localStorage.setItem(GUEST_REQUEST_STORAGE_KEY, JSON.stringify([code]));
        }
      }
    } catch {
      setSubmitError("Не удалось отправить заявку. Попробуйте еще раз.");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="rounded-[28px] border-[#DADDE3] bg-[#F7F7F8] p-6 shadow-[0_18px_50px_rgba(0,0,0,0.06)] sm:p-8">
      {success ? <CustomOrderSuccessDialog claimToken={success.claimToken} isAuthenticated={isAuthenticated} onClose={() => setSuccess(null)} orderId={success.id} /> : null}
      <form className="space-y-7" onSubmit={handleSubmit} ref={formRef}>
        <div>
          <h2 className="font-display text-3xl font-black leading-tight text-foreground">
            Данные для расчета
          </h2>
          <p className="mt-3 max-w-3xl text-base leading-7 text-[#4B5563]">
            Загрузите STL, OBJ или 3MF либо оставьте ссылку на файл. Для STL и OBJ
            доступен предварительный демонстрационный расчёт; менеджер проверит модель и уточнит стоимость.
          </p>
        </div>

        {submitError ? (
          <p className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
            {submitError}
          </p>
        ) : null}

        <input
          accept={CUSTOM_ORDER_ALLOWED_MODEL_EXTENSIONS.join(",")}
          aria-label="Файл модели"
          className="sr-only"
          id="modelFile"
          name="modelFile"
          onChange={(event) => {
            const file = event.target.files?.item(0);
            if (file) selectFile(file);
            else removeFile();
          }}
          ref={fileInputRef}
          type="file"
        />
        <ModelViewer
          color={color}
          file={selectedFile}
          infillPercent={infillPercent}
          material={material}
          modelUnit={modelUnit}
          onModelUnitChange={setModelUnit}
          onChooseFile={() => fileInputRef.current?.click()}
          onColorChange={setColor}
          onFileSelect={(file) => selectFile(file, true)}
          onMaterialChange={setMaterial}
          onInfillChange={setInfillPercent}
          onScaleChange={setScalePercent}
          onEstimateChange={setPreliminaryEstimateRub}
          onQuantityChange={setQuantity}
          onRemoveFile={removeFile}
          onStatusChange={setPreviewStatus}
          quantity={quantity}
          scalePercent={scalePercent}
          selectionError={selectionError}
        />
        {errors.modelFile ? <p className="text-sm font-medium text-red-600">{errors.modelFile}</p> : null}
        <Input
          className={formControlClass}
          error={errors.fileUrl}
          helperText="Можно указать ссылку вместо загрузки файла."
          label="Ссылка на файл модели"
          maxLength={500}
          name="fileUrl"
          placeholder="https://storage.example.com/model.stl"
          type="url"
        />

        <div className="border-t border-[#DADDE3] pt-6"><h3 className="font-display text-xl font-black text-foreground">Контактные данные</h3><p className="mt-1 text-sm text-muted">Чтобы мы могли связаться с вами после проверки модели.</p></div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            autoComplete="name"
            className={formControlClass}
            error={errors.customerName}
            label="Имя"
            maxLength={80}
            name="customerName"
            placeholder="Иван"
          />
          <Input
            autoComplete="tel"
            className={formControlClass}
            error={errors.customerPhone}
            label="Телефон"
            maxLength={16}
            name="customerPhone"
            onChange={(event) =>
              setCustomerPhone(formatRussianPhone(event.target.value))
            }
            placeholder="+7 900 000-00-00"
            type="tel"
            value={customerPhone}
          />
          <Input
            autoComplete="email"
            className={cn("sm:col-span-2", formControlClass)}
            error={errors.customerEmail}
            label="Email"
            maxLength={120}
            name="customerEmail"
            placeholder="client@mail.ru"
            type="email"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <SearchableSelect
            error={errors.material}
            label="Материал"
            name="material"
            notFoundText="Материал не найден"
            onChange={setMaterial}
            options={CUSTOM_ORDER_MATERIAL_OPTIONS}
            placeholder="Выберите материал"
            value={material}
          />
          <SearchableSelect
            error={errors.color}
            label="Цвет"
            name="color"
            notFoundText="Цвет не найден"
            onChange={setColor}
            options={CUSTOM_ORDER_COLOR_OPTIONS}
            placeholder="Выберите цвет"
            value={color}
          />
          <Input
            className={formControlClass}
            error={errors.quantity}
            label="Количество"
            max={PRICING_CONFIG.maxQuantity}
            min={PRICING_CONFIG.minQuantity}
            name="quantity"
            onChange={(event) => {
              const next = Number(event.target.value);
              if (Number.isInteger(next) && next >= PRICING_CONFIG.minQuantity && next <= PRICING_CONFIG.maxQuantity) {
                setQuantity(next);
              }
            }}
            step="1"
            type="number"
            value={quantity}
          />
        </div>


        <Textarea
          className={formControlClass}
          error={errors.comment}
          helperText="Опишите назначение детали, требования к прочности, срок или особые пожелания."
          label="Комментарий"
          maxLength={1000}
          name="comment"
          placeholder="Нужна печать корпуса для прототипа, важна точность креплений."
        />

        <Button
          className="h-12 w-full px-7 font-bold shadow-sm hover:-translate-y-0.5 hover:bg-accentDark hover:shadow-[0_10px_24px_rgba(0,0,0,0.16)] sm:w-auto"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Отправка..." : "Отправить заявку"}
        </Button>
      </form>
    </Card>
  );
}
