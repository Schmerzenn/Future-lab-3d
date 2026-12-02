import type { UserRole } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import { saveUploadedAvatarImage } from "@/features/uploads/upload.service";
import type { AccountProfileDto } from "./account.types";
import type { UpdateAccountProfileInput } from "./account.validation";

const accountProfileSelect = {
  createdAt: true,
  email: true,
  id: true,
  image: true,
  name: true,
  phone: true,
  role: true
};

type AccountProfileRecord = {
  createdAt: Date;
  email: string;
  id: string;
  image: string | null;
  name: string | null;
  phone: string | null;
  role: UserRole;
};

function mapAccountProfile(user: AccountProfileRecord): AccountProfileDto {
  return {
    createdAt: user.createdAt.toISOString(),
    email: user.email,
    id: user.id,
    image: user.image,
    name: user.name,
    phone: user.phone,
    role: user.role
  };
}

export async function getAccountProfile(userId: string) {
  const user = await prisma.user.findUnique({
    select: accountProfileSelect,
    where: {
      id: userId
    }
  });

  if (!user) {
    throw new NotFoundError("Пользователь не найден");
  }

  return mapAccountProfile(user);
}

export async function updateAccountProfile(
  userId: string,
  input: UpdateAccountProfileInput
) {
  const existingUser = await prisma.user.findFirst({
    select: {
      id: true
    },
    where: {
      email: input.email,
      NOT: {
        id: userId
      }
    }
  });

  if (existingUser) {
    throw new BadRequestError("Пользователь с таким email уже существует", {
      field: "email"
    });
  }

  const image = input.imageFile
    ? await saveUploadedAvatarImage(input.imageFile, "imageFile")
    : undefined;

  const user = await prisma.user.update({
    data: {
      email: input.email,
      ...(image ? { image } : {}),
      name: input.name,
      phone: input.phone
    },
    select: accountProfileSelect,
    where: {
      id: userId
    }
  });

  return mapAccountProfile(user);
}
