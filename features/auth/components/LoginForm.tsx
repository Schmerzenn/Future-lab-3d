"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { Button, Card, Input } from "@/components/ui";
import { EMAIL_PATTERN } from "@/lib/validation";

type LoginFormValues = {
  email: string;
  password: string;
};

type LoginFormErrors = Partial<Record<keyof LoginFormValues, string>>;

function validateLoginForm(values: LoginFormValues) {
  const errors: LoginFormErrors = {};

  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Укажите корректный email";
  }

  if (!values.password) {
    errors.password = "Введите пароль";
  }

  return errors;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [values, setValues] = useState<LoginFormValues>({
    email: "",
    password: ""
  });
  const [errors, setErrors] = useState<LoginFormErrors>({});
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

    const nextErrors = validateLoginForm(values);
    setErrors(nextErrors);
    setSubmitError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    const callbackUrl = searchParams.get("callbackUrl") ?? "/";
    const result = await signIn("credentials", {
      email: values.email.trim(),
      password: values.password,
      redirect: false
    });

    setIsSubmitting(false);

    if (result?.error) {
      setSubmitError("Неверный email или пароль");
      return;
    }

    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <Card className="mx-auto max-w-xl">
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <h1 className="font-display text-3xl font-black text-foreground">
            Вход
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Войдите через email и пароль.
          </p>
        </div>

        <Input
          autoComplete="email"
          error={errors.email}
          label="Email"
          name="email"
          onChange={handleChange}
          placeholder="Введите почту"
          type="email"
          value={values.email}
        />
        <Input
          autoComplete="current-password"
          error={errors.password}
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
          {isSubmitting ? "Входим..." : "Войти"}
        </Button>

        <p className="text-center text-sm text-muted">
          Нет аккаунта?{" "}
          <Link className="font-bold text-accentDark" href="/register">
            Зарегистрироваться
          </Link>
        </p>
      </form>
    </Card>
  );
}
