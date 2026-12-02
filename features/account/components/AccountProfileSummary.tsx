"use client";

import type { ChangeEvent, FormEvent } from "react";
import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Input } from "@/components/ui";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import type { AccountProfileDto } from "../account.types";

type AccountProfileSummaryProps = {
  initialProfile: AccountProfileDto;
  roleLabel: string;
};

type ApiErrorResponse = {
  error?: {
    message?: string;
  };
};

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "long",
  year: "numeric"
});

function getAvatarInitial(profile: AccountProfileDto) {
  const source = profile.name?.trim() || profile.email.trim() || "П";

  return source.charAt(0).toUpperCase();
}

function getDisplayName(name: string | null) {
  return name?.trim() || "Пользователь";
}

function formatDate(value: string) {
  return dateFormatter.format(new Date(value));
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

function CameraIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M8.5 7 10 5h4l1.5 2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3.5Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path
        d="M12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}

export function AccountProfileSummary({
  initialProfile,
  roleLabel
}: AccountProfileSummaryProps) {
  const router = useRouter();
  const modalTitleId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profile, setProfile] = useState(initialProfile);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [formValues, setFormValues] = useState({
    email: initialProfile.email,
    name: getDisplayName(initialProfile.name),
    phone: initialProfile.phone ?? ""
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const avatarSrc = photoPreview ?? profile.image;

  function openEditor() {
    setFormValues({
      email: profile.email,
      name: getDisplayName(profile.name),
      phone: profile.phone ?? ""
    });
    setError(null);
    setSuccessMessage(null);
    setIsEditorOpen(true);
  }

  function closeEditor() {
    setIsEditorOpen(false);
    setError(null);
    setSuccessMessage(null);
    setSelectedFile(null);

    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
      setPhotoPreview(null);
    }
  }

  function openFilePicker() {
    if (!isEditorOpen) {
      openEditor();
      window.setTimeout(() => fileInputRef.current?.click(), 0);
      return;
    }

    fileInputRef.current?.click();
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    const nextValue = name === "phone" ? formatRussianPhone(value) : value;

    setFormValues((currentValues) => ({
      ...currentValues,
      [name]: nextValue
    }));
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    setSelectedFile(file);

    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
      setPhotoPreview(null);
    }

    if (file) {
      setPhotoPreview(URL.createObjectURL(file));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setIsSaving(true);

    const formData = new FormData();
    formData.set("email", formValues.email);
    formData.set("name", formValues.name);
    formData.set("phone", formValues.phone);

    if (selectedFile) {
      formData.set("imageFile", selectedFile);
    }

    try {
      const response = await fetch("/api/account/profile", {
        body: formData,
        method: "PUT"
      });

      if (!response.ok) {
        const payload = (await response.json()) as ApiErrorResponse;
        throw new Error(payload.error?.message ?? "Не удалось сохранить профиль");
      }

      const payload = (await response.json()) as {
        profile: AccountProfileDto;
      };

      setProfile(payload.profile);
      setSelectedFile(null);
      setSuccessMessage("Профиль обновлен.");

      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
        setPhotoPreview(null);
      }

      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Не удалось сохранить профиль"
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card className="grid gap-8 border-[#E2E4E8] p-7 sm:p-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)] lg:items-stretch lg:p-10">
      <section className="flex flex-col gap-6">
        <div className="max-w-3xl">
          <h1 className="font-display text-4xl font-black text-foreground sm:text-5xl">
            Профиль
          </h1>
        </div>

        <div className="flex flex-col gap-6 rounded-[1.75rem] border border-[#DADDE3] bg-[#F6F7F9] p-6 sm:flex-row sm:items-center sm:p-7">
          <button
            aria-label="Изменить фото профиля"
            className="group relative mx-auto flex size-28 shrink-0 items-center justify-center overflow-visible rounded-full sm:mx-0 sm:size-30"
            onClick={openFilePicker}
            type="button"
          >
            <span
              className="flex size-28 items-center justify-center overflow-hidden rounded-full border border-[#DADDE3] bg-surface bg-cover bg-center font-display text-4xl font-black text-foreground shadow-soft transition duration-200 group-hover:-translate-y-0.5 sm:size-30"
              style={
                avatarSrc ? { backgroundImage: `url("${avatarSrc}")` } : undefined
              }
            >
              {avatarSrc ? null : getAvatarInitial(profile)}
            </span>
            <span
              className="absolute bottom-1 right-1 flex size-9 items-center justify-center rounded-full border border-[#DADDE3] bg-foreground text-white shadow-soft transition group-hover:bg-[#605858]"
              aria-hidden="true"
            >
              <CameraIcon />
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <p className="font-display text-2xl font-black text-foreground">
              {getDisplayName(profile.name)}
            </p>
            <p className="mt-1 break-all text-sm font-semibold text-muted">
              {profile.email}
            </p>
            <p className="mt-2 text-sm font-bold text-foreground">{roleLabel}</p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button
                className="border border-foreground bg-surface hover:bg-accentSoft hover:text-foreground"
                onClick={openEditor}
                type="button"
                variant="ghost"
              >
                Редактировать профиль
              </Button>
            </div>
          </div>
        </div>
      </section>

      <aside className="flex h-full flex-col rounded-[1.75rem] border border-[#DADDE3] bg-[#F6F7F9] p-6 sm:p-7">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
          Аккаунт
        </p>
        <dl className="mt-5 divide-y divide-[#DADDE3] text-sm">
          <div className="py-3 first:pt-0">
            <dt className="font-semibold text-muted">Имя</dt>
            <dd className="mt-1 font-bold text-foreground">
              {getDisplayName(profile.name)}
            </dd>
          </div>
          <div className="py-3">
            <dt className="font-semibold text-muted">Email</dt>
            <dd className="mt-1 break-all font-bold text-foreground">
              {profile.email}
            </dd>
          </div>
          <div className="py-3">
            <dt className="font-semibold text-muted">Телефон</dt>
            <dd className="mt-1 font-bold text-foreground">
              {profile.phone || "Не указан"}
            </dd>
          </div>
          <div className="py-3">
            <dt className="font-semibold text-muted">Роль</dt>
            <dd className="mt-1 font-bold text-foreground">{roleLabel}</dd>
          </div>
          <div className="py-3 last:pb-0">
            <dt className="font-semibold text-muted">Дата регистрации</dt>
            <dd className="mt-1 font-bold text-foreground">
              {formatDate(profile.createdAt)}
            </dd>
          </div>
        </dl>

        <div className="mt-auto grid gap-3 pt-6">
          <LogoutButton fullWidth />
        </div>
      </aside>

      {isEditorOpen ? (
        <div
          aria-labelledby={modalTitleId}
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
        >
          <div className="w-full max-w-xl rounded-[2rem] border border-line bg-surface p-6 shadow-soft">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                  Профиль
                </p>
                <h2
                  className="mt-2 font-display text-2xl font-black text-foreground"
                  id={modalTitleId}
                >
                  Редактировать профиль
                </h2>
              </div>
              <button
                aria-label="Закрыть"
                className="rounded-full border border-line px-3 py-1 text-sm font-bold transition hover:border-foreground"
                onClick={closeEditor}
                type="button"
              >
                ×
              </button>
            </div>

            <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div
                  className="flex size-24 items-center justify-center overflow-hidden rounded-full border border-line bg-surfaceMuted bg-cover bg-center text-4xl font-black text-foreground"
                  style={
                    photoPreview || profile.image
                      ? { backgroundImage: `url("${photoPreview ?? profile.image}")` }
                      : undefined
                  }
                >
                  {photoPreview || profile.image ? null : (
                    <span>{getAvatarInitial(profile)}</span>
                  )}
                </div>
                <div>
                  <input
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    name="imageFile"
                    onChange={handlePhotoChange}
                    ref={fileInputRef}
                    type="file"
                  />
                  <Button onClick={openFilePicker} type="button" variant="secondary">
                    Выбрать фото
                  </Button>
                  <p className="mt-2 text-xs leading-5 text-muted">
                    Поддерживаются JPG, PNG и WEBP до 5 МБ.
                  </p>
                </div>
              </div>

              <Input
                label="Имя"
                name="name"
                onChange={handleInputChange}
                placeholder="Иван"
                value={formValues.name}
              />
              <Input
                label="Email"
                name="email"
                onChange={handleInputChange}
                placeholder="client@mail.ru"
                type="email"
                value={formValues.email}
              />
              <Input
                helperText="Можно оставить пустым."
                label="Телефон"
                maxLength={16}
                name="phone"
                onChange={handleInputChange}
                placeholder="+7 900 000-00-00"
                type="tel"
                value={formValues.phone}
              />

              {error ? (
                <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
                  {error}
                </p>
              ) : null}
              {successMessage ? (
                <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
                  {successMessage}
                </p>
              ) : null}

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button disabled={isSaving} type="submit">
                  {isSaving ? "Сохраняем..." : "Сохранить изменения"}
                </Button>
                <Button onClick={closeEditor} type="button" variant="secondary">
                  Отмена
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
