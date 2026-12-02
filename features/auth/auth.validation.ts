import {
  normalizeEmail,
  readRecord,
  readString
} from "@/lib/validation";
import { BadRequestError } from "@/lib/errors";

export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterInput = LoginInput & {
  name: string;
};

function readPassword(record: Record<string, unknown>) {
  const password = readString(record, "password", {
    max: 120,
    min: 8
  });

  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new BadRequestError("password must contain letters and digits", {
      field: "password"
    });
  }

  return password;
}

export function parseLoginPayload(payload: unknown): LoginInput {
  const record = readRecord(payload);

  return {
    email: normalizeEmail(
      readString(record, "email", {
        max: 120,
        min: 5
      })
    ),
    password: readString(record, "password", {
      max: 120,
      min: 1
    })
  };
}

export function parseRegisterPayload(payload: unknown): RegisterInput {
  const record = readRecord(payload);

  return {
    email: normalizeEmail(
      readString(record, "email", {
        max: 120,
        min: 5
      })
    ),
    name: readString(record, "name", {
      max: 80,
      min: 2
    }),
    password: readPassword(record)
  };
}
