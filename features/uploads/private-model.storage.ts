import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { BadRequestError } from "@/lib/errors";
import { getFileExtension } from "@/lib/validation";
import { parseModel } from "@/features/model-configurator/model-parser";
import { measureGeometry, type GeometryMetrics } from "@/features/model-configurator/pricing";
import { validate3mfPackage } from "./three-mf.validation";

const MAX_BYTES = 25 * 1024 * 1024;
const STORAGE_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:stl|obj|3mf)$/;
const ALLOWED_MIME: Record<string, ReadonlySet<string>> = {
  ".stl": new Set(["", "application/octet-stream", "model/stl", "application/sla", "application/vnd.ms-pki.stl"]),
  ".obj": new Set(["", "application/octet-stream", "text/plain", "model/obj", "application/x-obj"]),
  ".3mf": new Set(["", "application/octet-stream", "application/vnd.ms-package.3dmanufacturing-3dmodel+xml", "application/zip", "model/3mf"])
};

function storageDirectory() {
  const configured = process.env.MODEL_STORAGE_DIR?.trim();
  const directory = path.resolve(configured || path.join(process.cwd(), "private-uploads", "custom-models"));
  const publicDirectory = path.resolve(process.cwd(), "public");
  const relative = path.relative(publicDirectory, directory);
  if (!relative.startsWith("..") && !path.isAbsolute(relative)) {
    throw new Error("MODEL_STORAGE_DIR must be outside the public directory");
  }
  return directory;
}

function modelPath(key: string) {
  if (!STORAGE_KEY.test(key)) throw new BadRequestError("Invalid model storage key");
  return path.join(storageDirectory(), key);
}

function cleanFileName(name: string) {
  return path.basename(name.replaceAll("\\", "/")).replace(/[\x00-\x1f\x7f]/g, "_").slice(0, 255);
}

export type StoredModel = {
  fileName: string;
  storageKey: string;
  geometry: GeometryMetrics | null;
};

export async function savePrivateModelFile(file: File, field: string): Promise<StoredModel> {
  const extension = getFileExtension(file.name).toLowerCase();
  if (!ALLOWED_MIME[extension]?.has(file.type) || file.size < 1 || file.size > MAX_BYTES) {
    throw new BadRequestError("Unsupported model file type or size", { field });
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length !== file.size || bytes.length > MAX_BYTES) {
    throw new BadRequestError("Model file size changed during upload", { field });
  }

  let geometry: GeometryMetrics | null = null;
  try {
    if (extension === ".3mf") {
      validate3mfPackage(bytes);
    } else {
      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      geometry = measureGeometry(parseModel(buffer, extension === ".stl" ? "stl" : "obj"));
    }
  } catch {
    throw new BadRequestError("Model file is damaged or contains no valid geometry", { field });
  }

  const storageKey = `${randomUUID()}${extension}`;
  await mkdir(storageDirectory(), { recursive: true, mode: 0o700 });
  await writeFile(modelPath(storageKey), bytes, { flag: "wx", mode: 0o600 });
  return { fileName: cleanFileName(file.name), storageKey, geometry };
}

export async function readPrivateModelFile(storageKey: string) {
  return readFile(modelPath(storageKey));
}

export async function removePrivateModelFile(storageKey: string) {
  await unlink(modelPath(storageKey));
}

function signingSecret() {
  const secret = process.env.MODEL_DOWNLOAD_SECRET?.trim();
  if (!secret || secret.length < 32) throw new Error("MODEL_DOWNLOAD_SECRET must contain at least 32 characters");
  if (secret === process.env.NEXTAUTH_SECRET?.trim()) throw new Error("MODEL_DOWNLOAD_SECRET must differ from NEXTAUTH_SECRET");
  return secret;
}

function signature(requestId: string, expires: number) {
  return createHmac("sha256", signingSecret()).update(`${requestId}:${expires}`).digest("hex");
}

export function signedModelDownloadPath(requestId: string, now = Date.now()) {
  const expires = Math.floor(now / 1000) + 24 * 60 * 60;
  const params = new URLSearchParams({ expires: String(expires), signature: signature(requestId, expires) });
  return `/api/custom-order-files/${encodeURIComponent(requestId)}?${params}`;
}

export function verifySignedModelDownload(requestId: string, expiresText: string | null, supplied: string | null, now = Date.now()) {
  const expires = Number(expiresText);
  if (!Number.isSafeInteger(expires) || expires < Math.floor(now / 1000) || expires > Math.floor(now / 1000) + 24 * 60 * 60 || !supplied || !/^[0-9a-f]{64}$/.test(supplied)) {
    return false;
  }
  const expected = Buffer.from(signature(requestId, expires), "hex");
  return timingSafeEqual(expected, Buffer.from(supplied, "hex"));
}
