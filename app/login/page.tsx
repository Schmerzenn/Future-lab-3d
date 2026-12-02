import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui";
import { LoginForm } from "@/features/auth/components/LoginForm";

export const metadata: Metadata = {
  title: "Вход",
  description: "Вход в аккаунт Лаборатории будущего."
};

export default function LoginPage() {
  return (
    <main className="page-main pb-10 sm:pb-14">
      <Container>
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </Container>
    </main>
  );
}
