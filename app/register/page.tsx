import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { RegisterForm } from "@/features/auth/components/RegisterForm";

export const metadata: Metadata = {
  title: "Регистрация",
  description: "Регистрация покупателя Лаборатории будущего."
};

export default function RegisterPage() {
  return (
    <main className="page-main pb-10 sm:pb-14">
      <Container>
        <RegisterForm />
      </Container>
    </main>
  );
}
