"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { Button, Card, Input } from "@/components/ui";
import { EMAIL_PATTERN } from "@/lib/validation";

type RegisterFormValues = {
  email: string;
  name: string;
  password: string;
};

type RegisterFormErrors = Partial<Record<keyof RegisterFormValues, string>>;

type RegisterResponse =
  | {
      user: {
        id: string;
      };
    }
  | {
      error: {
        message: string;
      };
    };

function validateRegisterForm(values: RegisterFormValues) {
  const errors: RegisterFormErrors = {};

  if (values.name.trim().length < 2) {
    errors.name = "Укажите имя";
  }

  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Укажите корректный email";
  }

  if (values.password.length < 8) {
    errors.password = "Минимум 8 символов";
  } else if (!/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) {
    errors.password = "Добавьте буквы и цифры";
  }

  return errors;
}

export function RegisterForm() {
  const router = useRouter();
  const [values, setValues] = useState<RegisterFormValues>({
    email: "",
    name: "",
    password: ""
  });
  const [errors, setErrors] = useState<RegisterFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;

    setValues((currentValues) => ({
      ...currentValues,
      [name]: value
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validateRegisterForm(values);
    setErrors(nextErrors);
    setSubmitError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/register", {
        body: JSON.stringify({
          email: values.email.trim(),
          name: values.name.trim(),
          password: values.password
        }),
        headers: {
          "Content-Type": "application/json"
        },
        method: "POST"
      });
      const payload = (await response.json()) as RegisterResponse;

      if (!response.ok || !("user" in payload)) {
        setSubmitError(
          "error" in payload
            ? payload.error.message
            : "Не удалось зарегистрироваться"
        );
        return;
      }

      await signIn("credentials", {
        email: values.email.trim(),
        password: values.password,
        redirect: false
      });
      router.push("/");
      router.refresh();
    } catch {
      setSubmitError("Не удалось зарегистрироваться. Попробуйте еще раз.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="mx-auto max-w-xl">
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <h1 className="font-display text-3xl font-black text-foreground">
            Регистрация
          </h1>
        </div>

        <Input
          autoComplete="name"
          error={errors.name}
          label="Имя"
          name="name"
          onChange={handleChange}
          placeholder="Введите имя"
          value={values.name}
        />
        <Input
          autoComplete="email"
          error={errors.email}
          label="Email"
          name="email"
          onChange={handleChange}
          placeholder="Введите email"
          type="email"
          value={values.email}
        />
        <Input
          autoComplete="new-password"
          error={errors.password}
          helperText="Минимум 8 символов, буквы и цифры."
          label="Пароль"
          name="password"
          onChange={handleChange}
          placeholder="Введите пароль"
          type="password"
          value={values.password}
        />

        {submitError ? (
          <p className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
            {submitError}
          </p>
        ) : null}

        <Button disabled={isSubmitting} fullWidth size="lg" type="submit">
          {isSubmitting ? "Создаем аккаунт..." : "Зарегистрироваться"}
        </Button>

        <p className="text-center text-sm text-muted">
          Уже есть аккаунт?{" "}
          <Link className="font-bold text-accentDark" href="/login">
            Войти
          </Link>
        </p>
      </form>
    </Card>
  );
}
