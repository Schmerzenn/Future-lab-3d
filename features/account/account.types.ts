import type { UserRole } from "@prisma/client";

export type AccountProfileDto = {
  createdAt: string;
  email: string;
  id: string;
  image: string | null;
  name: string | null;
  phone: string | null;
  role: UserRole;
};
