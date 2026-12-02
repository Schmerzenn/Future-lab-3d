import type { UserRole } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { BadRequestError } from "@/lib/errors";
import { hashPassword, verifyPassword } from "./auth.password";
import type { LoginInput, RegisterInput } from "./auth.validation";

export type AuthUser = {
  email: string;
  id: string;
  image: string | null;
  name: string | null;
  phone: string | null;
  role: UserRole;
};

function mapAuthUser(user: AuthUser): AuthUser {
  return {
    email: user.email,
    id: user.id,
    image: user.image,
    name: user.name,
    phone: user.phone,
    role: user.role
  };
}

export async function authorizeUser(input: LoginInput) {
  const user = await prisma.user.findUnique({
    select: {
      email: true,
      id: true,
      image: true,
      name: true,
      passwordHash: true,
      phone: true,
      role: true
    },
    where: {
      email: input.email
    }
  });

  if (!user || !verifyPassword(input.password, user.passwordHash)) {
    return null;
  }

  return mapAuthUser(user);
}

export async function registerUser(input: RegisterInput) {
  const existingUser = await prisma.user.findUnique({
    select: {
      id: true
    },
    where: {
      email: input.email
    }
  });

  if (existingUser) {
    throw new BadRequestError("Пользователь с таким email уже существует", {
      field: "email"
    });
  }

  const user = await prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      passwordHash: hashPassword(input.password),
      role: "CUSTOMER"
    },
    select: {
      email: true,
      id: true,
      image: true,
      name: true,
      phone: true,
      role: true
    }
  });

  return mapAuthUser(user);
}
