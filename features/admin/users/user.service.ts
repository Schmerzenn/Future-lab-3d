import type { UserRole } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { BadRequestError, NotFoundError } from "@/lib/errors";

const adminUserSelect = {
  createdAt: true,
  email: true,
  id: true,
  image: true,
  name: true,
  phone: true,
  role: true,
  updatedAt: true
};

type AdminUserRecord = {
  createdAt: Date;
  email: string;
  id: string;
  image: string | null;
  name: string | null;
  phone: string | null;
  role: UserRole;
  updatedAt: Date;
};

export type AdminUserDto = {
  createdAt: string;
  email: string;
  id: string;
  image: string | null;
  name: string | null;
  phone: string | null;
  role: UserRole;
  updatedAt: string;
};

function mapAdminUser(user: AdminUserRecord): AdminUserDto {
  return {
    createdAt: user.createdAt.toISOString(),
    email: user.email,
    id: user.id,
    image: user.image,
    name: user.name,
    phone: user.phone,
    role: user.role,
    updatedAt: user.updatedAt.toISOString()
  };
}

export async function getAdminUsers() {
  const users = await prisma.user.findMany({
    orderBy: {
      createdAt: "desc"
    },
    select: adminUserSelect
  });

  return users.map(mapAdminUser);
}

export async function updateAdminUserRole(
  targetUserId: string,
  nextRole: UserRole,
  currentAdminId: string
) {
  const targetUser = await prisma.user.findUnique({
    select: {
      id: true,
      role: true
    },
    where: {
      id: targetUserId
    }
  });

  if (!targetUser) {
    throw new NotFoundError("Пользователь не найден", { targetUserId });
  }

  if (targetUser.id === currentAdminId && nextRole !== "ADMIN") {
    throw new BadRequestError("Нельзя изменить собственную роль администратора");
  }

  const user = await prisma.user.update({
    data: {
      role: nextRole
    },
    select: adminUserSelect,
    where: {
      id: targetUserId
    }
  });

  return mapAdminUser(user);
}
