"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import { useState } from "react";
import { Button, Card, Input, Select, Textarea } from "@/components/ui";
import { cn } from "@/components/ui/cn";
import type { AdminCategoryDto } from "@/features/admin/categories/category.service";
import type { AdminProductDto } from "@/features/admin/products/product.service";
import { SLUG_PATTERN } from "@/lib/validation";

type ProductFormMode = "create" | "edit";

type ProductFormErrors = Partial<
  Record<
    | "categoryId"
    | "colorOptions"
    | "description"
    | "galleryImages"
    | "mainImageFile"
    | "materialOptions"
    | "price"
    | "printTimeHours"
    | "shortDescription"
    | "sizeOptions"
    | "slug"
    | "title",
    string
  >
>;

type AdminProductFormProps =
  | {
      categories: AdminCategoryDto[];
      mode: "create";
      product?: never;
    }
  | {
      categories: AdminCategoryDto[];
      mode: "edit";
      product: AdminProductDto;
    };

type ProductApiResponse =
  | {
      product: {
        id: string;
        slug: string;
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

const fileInputClass =
  "w-full rounded-2xl border border-line bg-white/85 px-4 py-3 text-sm text-foreground shadow-inner-soft outline-none transition file:mr-4 file:rounded-full file:border-0 file:bg-accent file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white focus:border-accent focus:ring-4 focus:ring-accentSoft";

const PRODUCT_MATERIAL_OPTIONS = [
  "PLA",
  "PETG",
  "ABS",
  "Фотополимер",
  "Нейлон"
];

const PRODUCT_COLOR_OPTIONS = [
  "Белый",
  "Черный",
  "Серый",
  "Светло-серый",
  "Темно-серый",
  "Красный",
  "Бордовый",
  "Розовый",
  "Оранжевый",
  "Желтый",
  "Лимонный",
  "Зеленый",
  "Светло-зеленый",
  "Темно-зеленый",
  "Синий",
  "Голубой",
  "Темно-синий",
  "Бирюзовый",
  "Фиолетовый",
  "Сиреневый",
  "Коричневый",
  "Бежевый",
  "Песочный",
  "Молочный",
  "Прозрачный",
  "Полупрозрачный",
  "Матовый белый",
  "Матовый черный",
  "Глянцевый белый",
  "Глянцевый черный",
  "Серебристый",
  "Золотой",
  "Бронзовый",
  "Медный",
  "Графитовый",
  "Антрацит",
  "Хаки",
  "Оливковый",
  "Мятный",
  "Лавандовый",
  "Коралловый",
  "Вишневый",
  "Малиновый",
  "Небесно-голубой",
  "Изумрудный",
  "Салатовый",
  "Карамельный",
  "Терракотовый"
];

function joinOptions(options?: string[]) {
  return options?.join("\n") ?? "";
}

function mergeOptions(options: string[], selected: string[]) {
  return Array.from(new Set([...options, ...selected.filter(Boolean)]));
}

function formatPrice(value: number | null | undefined) {
  return typeof value === "number" ? String(value) : "";
}

const cyrillicToLatin: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "e",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "h",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "shch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya"
};

function createProductSlug(value: string) {
  const transliterated = Array.from(value)
    .map((char) => cyrillicToLatin[char.toLowerCase()] ?? char)
    .join("");

  return transliterated
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 100)
    .replace(/-+$/g, "");
}

function validateProductForm(formData: FormData, mode: ProductFormMode) {
  const errors: ProductFormErrors = {};
  const title = String(formData.get("title") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  const price = Number(String(formData.get("price") ?? "").replace(",", "."));
  const categoryId = String(formData.get("categoryId") ?? "").trim();
  const mainImageFile = formData.get("mainImageFile");
  const hasMainImageFile =
    mainImageFile instanceof File && mainImageFile.size > 0;

  if (title.length < 3) {
    errors.title = "Укажите название товара";
  }

  if (!SLUG_PATTERN.test(slug)) {
    errors.slug = "Адрес страницы: латиница, цифры и дефисы, без пробелов";
  }

  if (!categoryId) {
    errors.categoryId = "Выберите категорию";
  }

  if (!Number.isFinite(price) || price <= 0) {
    errors.price = "Укажите корректную цену";
  }

  if (mode === "create" && !hasMainImageFile) {
    errors.mainImageFile = "Загрузите главное изображение";
  }

  return errors;
}

function isProductField(field: string): field is keyof ProductFormErrors {
  return [
    "categoryId",
    "colorOptions",
    "description",
    "galleryImages",
    "mainImageFile",
    "materialOptions",
    "price",
    "printTimeHours",
    "shortDescription",
    "sizeOptions",
    "slug",
    "title"
  ].includes(field);
}

type MultiOptionFieldProps = {
  error?: string;
  helperText: string;
  label: string;
  name: string;
  onChange: (value: string[]) => void;
  options: string[];
  selected: string[];
};

function MultiOptionField({
  error,
  helperText,
  label,
  name,
  onChange,
  options,
  selected
}: MultiOptionFieldProps) {
  function toggleOption(option: string) {
    if (selected.includes(option)) {
      onChange(selected.filter((item) => item !== option));
      return;
    }

    onChange([...selected, option]);
  }

  return (
    <fieldset className="block space-y-2">
      <legend className="text-sm font-semibold text-foreground">{label}</legend>
      <input name={name} type="hidden" value={joinOptions(selected)} />
      <div
        className={cn(
          "flex max-h-56 min-h-32 flex-wrap content-start gap-2 overflow-y-auto rounded-2xl border border-line bg-white/85 p-4 pr-3 shadow-inner-soft",
          error && "border-red-500"
        )}
      >
        {options.map((option) => {
          const isSelected = selected.includes(option);

          return (
            <button
              aria-pressed={isSelected}
              className={cn(
                "inline-flex h-9 items-center justify-center rounded-full border px-4 text-sm font-semibold transition",
                isSelected
                  ? "border-foreground bg-foreground text-white"
                  : "border-line bg-surface text-foreground hover:border-foreground"
              )}
              key={option}
              onClick={() => toggleOption(option)}
              type="button"
            >
              {option}
            </button>
          );
        })}
      </div>
      {error ? (
        <span className="text-sm font-medium text-red-600">{error}</span>
      ) : (
        <span className="text-sm text-muted">{helperText}</span>
      )}
    </fieldset>
  );
}

export function AdminProductForm({
  categories,
  mode,
  product
}: AdminProductFormProps) {
  const router = useRouter();
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [titleValue, setTitleValue] = useState(product?.title ?? "");
  const [slugValue, setSlugValue] = useState(product?.slug ?? "");
  const [isSlugEdited, setIsSlugEdited] = useState(false);
  const [materialOptions, setMaterialOptions] = useState<string[]>(
    product?.materialOptions ?? []
  );
  const [colorOptions, setColorOptions] = useState<string[]>(
    product?.colorOptions ?? []
  );
  const materialChoices = mergeOptions(PRODUCT_MATERIAL_OPTIONS, materialOptions);
  const colorChoices = mergeOptions(PRODUCT_COLOR_OPTIONS, colorOptions);

  function handleTitleChange(event: ChangeEvent<HTMLInputElement>) {
    const nextTitle = event.target.value;

    setTitleValue(nextTitle);

    if (!isSlugEdited) {
      setSlugValue(createProductSlug(nextTitle));
    }
  }

  function handleSlugChange(event: ChangeEvent<HTMLInputElement>) {
    const nextSlug = createProductSlug(event.target.value);

    setSlugValue(nextSlug);
    setIsSlugEdited(nextSlug.length > 0);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const nextErrors = validateProductForm(formData, mode);

    setErrors(nextErrors);
    setSubmitError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const endpoint =
        mode === "create"
          ? "/api/admin/products"
          : `/api/admin/products/${product.id}`;
      const response = await fetch(endpoint, {
        body: formData,
        method: mode === "create" ? "POST" : "PATCH"
      });
      const payload = (await response.json()) as ProductApiResponse;

      if (!response.ok || !("product" in payload)) {
        if ("error" in payload && payload.error.details?.field) {
          const field = payload.error.details.field;

          if (isProductField(field)) {
            setErrors({
              [field]: payload.error.message
            });
          }
        }

        setSubmitError(
          "error" in payload ? payload.error.message : "Не удалось сохранить товар"
        );
        return;
      }

      router.push(
        `/admin/products?status=${mode === "create" ? "created" : "updated"}`
      );
      router.refresh();
    } catch {
      setSubmitError("Не удалось сохранить товар. Попробуйте еще раз.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <form className="space-y-6" onSubmit={handleSubmit}>
        <div>
          <h2 className="font-display text-2xl font-black text-foreground">
            {mode === "create" ? "Новый товар" : "Редактирование товара"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Заполните карточку товара, параметры 3D-печати, изображения и SEO.
            Для скрытия товара снимите флаг публикации.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            value={titleValue}
            error={errors.title}
            label="Название"
            maxLength={120}
            name="title"
            onChange={handleTitleChange}
            placeholder="Настольная фигурка дракона"
          />
          <Input
            value={slugValue}
            error={errors.slug}
            helperText="Например: nastolnaya-figurka-drakona"
            label="Адрес страницы"
            maxLength={100}
            name="slug"
            onChange={handleSlugChange}
            placeholder="nastolnaya-figurka-drakona"
          />
        </div>

        <Select
          defaultValue={product?.categoryId ?? ""}
          error={errors.categoryId}
          label="Категория"
          name="categoryId"
          placeholder="Выберите категорию"
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            defaultValue={formatPrice(product?.price)}
            error={errors.price}
            label="Цена"
            min="0"
            name="price"
            placeholder="2500"
            step="0.01"
            type="number"
          />
          <Input
            defaultValue={formatPrice(product?.oldPrice)}
            label="Старая цена"
            min="0"
            name="oldPrice"
            placeholder="3200"
            step="0.01"
            type="number"
          />
        </div>

        <Input
          defaultValue={String(product?.printTimeHours ?? 12)}
          error={errors.printTimeHours}
          label="Время печати, часов"
          min="1"
          name="printTimeHours"
          placeholder="12"
          type="number"
        />

        <Textarea
          defaultValue={product?.shortDescription ?? ""}
          error={errors.shortDescription}
          label="Краткое описание"
          maxLength={240}
          name="shortDescription"
          placeholder="Короткое описание для карточки каталога"
        />

        <Textarea
          defaultValue={product?.description ?? ""}
          error={errors.description}
          label="Полное описание"
          maxLength={5000}
          name="description"
          placeholder="Подробности модели, сценарии использования, особенности печати"
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <MultiOptionField
            error={errors.materialOptions}
            helperText="Можно выбрать несколько материалов."
            label="Материалы"
            name="materialOptions"
            onChange={setMaterialOptions}
            options={materialChoices}
            selected={materialOptions}
          />
          <MultiOptionField
            error={errors.colorOptions}
            helperText="Можно выбрать несколько цветов."
            label="Цвета"
            name="colorOptions"
            onChange={setColorOptions}
            options={colorChoices}
            selected={colorOptions}
          />
          <Textarea
            defaultValue={joinOptions(product?.sizeOptions)}
            error={errors.sizeOptions}
            helperText="Каждый вариант с новой строки или через запятую."
            label="Размеры"
            name="sizeOptions"
            placeholder={"S\nM\nL"}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="flex items-center gap-3 rounded-2xl border border-line bg-surfaceMuted p-4 text-sm font-semibold">
            <input
              defaultChecked={product?.inStock ?? true}
              name="inStock"
              type="checkbox"
            />
            В наличии
          </label>
          <label className="flex items-center gap-3 rounded-2xl border border-line bg-surfaceMuted p-4 text-sm font-semibold">
            <input
              defaultChecked={product?.isPublished ?? true}
              name="isPublished"
              type="checkbox"
            />
            Опубликован
          </label>
          <label className="flex items-center gap-3 rounded-2xl border border-line bg-surfaceMuted p-4 text-sm font-semibold">
            <input
              defaultChecked={product?.isFeatured ?? false}
              name="isFeatured"
              type="checkbox"
            />
            Рекомендуемый
          </label>
        </div>

        <div className="space-y-4 rounded-3xl border border-line bg-surfaceMuted p-5">
          <h3 className="font-display text-xl font-black text-foreground">
            Изображения
          </h3>
          {product ? (
            <div className="flex flex-wrap gap-4">
              <div className="relative size-28 overflow-hidden rounded-2xl border border-line bg-surface">
                <Image
                  alt={product.title}
                  className="object-contain p-2"
                  fill
                  sizes="112px"
                  src={product.mainImage}
                />
              </div>
              {product.images.map((image) => (
                <div
                  className="relative size-20 overflow-hidden rounded-2xl border border-line bg-surface"
                  key={image.id}
                >
                  <Image
                    alt={image.alt ?? product.title}
                    className="object-contain p-2"
                    fill
                    sizes="80px"
                    src={image.url}
                  />
                </div>
              ))}
            </div>
          ) : null}
          <label className="block space-y-2">
            <span className="text-sm font-semibold text-foreground">
              Главное изображение: файл
            </span>
            <input
              accept="image/jpeg,image/png,image/webp"
              className={fileInputClass}
              name="mainImageFile"
              type="file"
            />
            {errors.mainImageFile ? (
              <span className="text-sm font-medium text-red-600">
                {errors.mainImageFile}
              </span>
            ) : (
              <span className="text-sm text-muted">
                Поддерживаются JPG, PNG, WebP до 5 МБ.
              </span>
            )}
          </label>
          <Textarea
            defaultValue=""
            helperText="Дополнительные пути к изображениям, каждый с новой строки."
            label="Дополнительные изображения: пути"
            name="galleryImageUrls"
            placeholder="/uploads/products/detail-1.webp"
          />
          <label className="block space-y-2">
            <span className="text-sm font-semibold text-foreground">
              Дополнительные изображения: файлы
            </span>
            <input
              accept="image/jpeg,image/png,image/webp"
              className={fileInputClass}
              multiple
              name="galleryImages"
              type="file"
            />
            <span className="text-sm text-muted">
              Можно добавить несколько изображений за один раз.
            </span>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            defaultValue={product?.seoTitle ?? ""}
            label="SEO-заголовок"
            maxLength={120}
            name="seoTitle"
            placeholder="Фигурка дракона на 3D-принтере"
          />
          <Input
            defaultValue={product?.seoDescription ?? ""}
            label="SEO-описание"
            maxLength={180}
            name="seoDescription"
            placeholder="Печать декоративной фигурки из PLA, PETG или ABS"
          />
        </div>

        {submitError ? (
          <p className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
            {submitError}
          </p>
        ) : null}

        <Button disabled={isSubmitting} size="lg" type="submit">
          {isSubmitting
            ? "Сохраняем..."
            : mode === "create"
              ? "Создать товар"
              : "Сохранить изменения"}
        </Button>
      </form>
    </Card>
  );
}
