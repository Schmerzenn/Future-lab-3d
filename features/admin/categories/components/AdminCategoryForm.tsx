"use client";

import { useRouter } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import { useState } from "react";
import { Button, Card, Input, Textarea } from "@/components/ui";
import type { AdminCategoryDto } from "@/features/admin/categories/category.service";
import { SLUG_PATTERN } from "@/lib/validation";

type CategoryFormMode = "create" | "edit";

type CategoryFormValues = {
  description: string;
  image: string;
  name: string;
  seoDescription: string;
  seoTitle: string;
  slug: string;
};

type CategoryFormErrors = Partial<
  Record<keyof CategoryFormValues | "imageFile", string>
>;

type AdminCategoryFormProps =
  | {
      category?: never;
      mode: "create";
    }
  | {
      category: AdminCategoryDto;
      mode: "edit";
    };

type CategoryApiResponse =
  | {
      category: {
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

function getInitialValues(category?: AdminCategoryDto): CategoryFormValues {
  return {
    description: category?.description ?? "",
    image: category?.image ?? "",
    name: category?.name ?? "",
    seoDescription: category?.seoDescription ?? "",
    seoTitle: category?.seoTitle ?? "",
    slug: category?.slug ?? ""
  };
}

function validateCategoryForm(
  values: CategoryFormValues,
  hasImageFile = false
) {
  const errors: CategoryFormErrors = {};

  if (values.name.trim().length < 2) {
    errors.name = "Укажите название категории";
  }

  if (!SLUG_PATTERN.test(values.slug.trim())) {
    errors.slug = "Адрес страницы: латиница, цифры и дефисы, без пробелов";
  }

  if (values.description.trim().length > 1000) {
    errors.description = "Описание не должно быть длиннее 1000 символов";
  }

  if (values.image.trim().length > 300) {
    errors.image = "Ссылка на изображение слишком длинная";
  } else if (
    !hasImageFile &&
    values.image.trim() &&
    (!values.image.trim().startsWith("/") || values.image.trim().startsWith("//"))
  ) {
    errors.image = "Путь к изображению должен начинаться с /";
  }

  if (values.seoTitle.trim().length > 120) {
    errors.seoTitle = "SEO-заголовок не должен быть длиннее 120 символов";
  }

  if (values.seoDescription.trim().length > 180) {
    errors.seoDescription =
      "SEO-описание не должно быть длиннее 180 символов";
  }

  return errors;
}

function isCategoryField(
  field: string
): field is keyof CategoryFormValues | "imageFile" {
  return [
    "description",
    "image",
    "imageFile",
    "name",
    "seoDescription",
    "seoTitle",
    "slug"
  ].includes(field);
}

export function AdminCategoryForm({ category, mode }: AdminCategoryFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<CategoryFormValues>(
    getInitialValues(category)
  );
  const [errors, setErrors] = useState<CategoryFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = event.target;

    setValues((currentValues) => ({
      ...currentValues,
      [name]: value
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const imageFileInput = form.elements.namedItem(
      "imageFile"
    ) as HTMLInputElement | null;
    const imageFile = imageFileInput?.files?.[0] ?? null;

    const normalizedValues = {
      description: values.description.trim(),
      image: values.image.trim(),
      name: values.name.trim(),
      seoDescription: values.seoDescription.trim(),
      seoTitle: values.seoTitle.trim(),
      slug: values.slug.trim().toLowerCase()
    };
    const nextErrors = validateCategoryForm(
      normalizedValues,
      Boolean(imageFile)
    );

    setErrors(nextErrors);
    setSubmitError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      const payloadValues = {
        ...normalizedValues,
        image: imageFile ? "" : normalizedValues.image
      };

      Object.entries(payloadValues).forEach(([key, value]) => {
        formData.set(key, value);
      });

      if (imageFile) {
        formData.set("imageFile", imageFile);
      }

      const endpoint =
        mode === "create"
          ? "/api/admin/categories"
          : `/api/admin/categories/${category.id}`;
      const response = await fetch(endpoint, {
        body: formData,
        method: mode === "create" ? "POST" : "PATCH"
      });
      const payload = (await response.json()) as CategoryApiResponse;

      if (!response.ok || !("category" in payload)) {
        if ("error" in payload && payload.error.details?.field) {
          const field = payload.error.details.field;

          if (isCategoryField(field)) {
            setErrors({
              [field]: payload.error.message
            });
          }
        }

        setSubmitError(
          "error" in payload
            ? payload.error.message
            : "Не удалось сохранить категорию"
        );
        return;
      }

      router.push(
        `/admin/categories?status=${mode === "create" ? "created" : "updated"}`
      );
      router.refresh();
    } catch {
      setSubmitError("Не удалось сохранить категорию. Попробуйте еще раз.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <h2 className="font-display text-2xl font-black text-foreground">
            {mode === "create" ? "Новая категория" : "Редактирование категории"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Заполните публичные данные категории и SEO-поля. Адрес страницы
            используется в ссылке каталога.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            error={errors.name}
            label="Название"
            maxLength={80}
            name="name"
            onChange={handleChange}
            placeholder="Фигурки"
            value={values.name}
          />
          <Input
            error={errors.slug}
            helperText="Например: figurki или kastomnaya-pechat"
            label="Адрес страницы"
            maxLength={80}
            name="slug"
            onChange={handleChange}
            placeholder="figurki"
            value={values.slug}
          />
        </div>

        <Textarea
          error={errors.description}
          label="Описание"
          maxLength={1000}
          name="description"
          onChange={handleChange}
          placeholder="Краткое описание раздела для публичного каталога"
          value={values.description}
        />

        <input name="image" type="hidden" value={values.image} />

        <label className="block space-y-2">
          <span className="text-sm font-semibold text-foreground">
            Загрузить изображение
          </span>
          <input
            accept="image/jpeg,image/png,image/webp"
            className={fileInputClass}
            name="imageFile"
            type="file"
          />
          {errors.imageFile ? (
            <span className="text-sm font-medium text-red-600">
              {errors.imageFile}
            </span>
          ) : (
            <span className="text-sm text-muted">
              JPG, PNG или WebP до 5 МБ. Если выбран файл, он заменит путь выше.
            </span>
          )}
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            error={errors.seoTitle}
            label="SEO-заголовок"
            maxLength={120}
            name="seoTitle"
            onChange={handleChange}
            placeholder="Фигурки на 3D-принтере"
            value={values.seoTitle}
          />
          <Input
            error={errors.seoDescription}
            label="SEO-описание"
            maxLength={180}
            name="seoDescription"
            onChange={handleChange}
            placeholder="Каталог фигурок и миниатюр для печати"
            value={values.seoDescription}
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
              ? "Создать категорию"
              : "Сохранить изменения"}
        </Button>
      </form>
    </Card>
  );
}
