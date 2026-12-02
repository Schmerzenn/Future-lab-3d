import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { deflateRawSync } from "node:zlib";
import {
  readPrivateModelFile,
  savePrivateModelFile,
  signedModelDownloadPath,
  verifySignedModelDownload
} from "./private-model.storage";
import { validate3mfPackage } from "./three-mf.validation";

function triangleStl() {
  const bytes = Buffer.alloc(134);
  bytes.writeUInt32LE(1, 80);
  const points = [[0, 0, 0], [2, 0, 0], [0, 3, 0]];
  points.forEach((point, index) => point.forEach((value, axis) => bytes.writeFloatLE(value, 96 + index * 12 + axis * 4)));
  return bytes;
}

function crc32(bytes: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

const validModel = `<?xml version="1.0" encoding="UTF-8"?>
<model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" unit="millimeter">
  <resources><object id="1" type="model"><mesh><vertices>
    <vertex x="0" y="0" z="0"/><vertex x="1" y="0" z="0"/><vertex x="0" y="1" z="0"/>
  </vertices><triangles><triangle v1="0" v2="1" v3="2"/></triangles></mesh></object></resources>
  <build><item objectid="1"/></build>
</model>`;
const validContentTypes = `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/3D/3dmodel.model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`;
const validRelationships = `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" Target="/3D/3dmodel.model"/></Relationships>`;

function small3mfZip(overrides: Record<string, string> = {}, compressed = false) {
  const files = {
    "[Content_Types].xml": validContentTypes,
    "_rels/.rels": validRelationships,
    "3D/3dmodel.model": validModel,
    ...overrides
  };
  const locals: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, value] of Object.entries(files)) {
    const fileName = Buffer.from(name);
    const contents = Buffer.from(value);
    const stored = compressed ? deflateRawSync(contents) : contents;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(compressed ? 8 : 0, 8);
    local.writeUInt32LE(crc32(contents), 14);
    local.writeUInt32LE(stored.length, 18);
    local.writeUInt32LE(contents.length, 22);
    local.writeUInt16LE(fileName.length, 26);
    locals.push(local, fileName, stored);
    const directory = Buffer.alloc(46);
    directory.writeUInt32LE(0x02014b50, 0);
    directory.writeUInt16LE(20, 4);
    directory.writeUInt16LE(20, 6);
    directory.writeUInt16LE(compressed ? 8 : 0, 10);
    directory.writeUInt32LE(crc32(contents), 16);
    directory.writeUInt32LE(stored.length, 20);
    directory.writeUInt32LE(contents.length, 24);
    directory.writeUInt16LE(fileName.length, 28);
    directory.writeUInt32LE(offset, 42);
    central.push(directory, fileName);
    offset += local.length + fileName.length + stored.length;
  }
  const centralLength = central.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(centralLength, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...central, end]);
}

describe("3MF package validation", () => {
  it("accepts a ZIP with a real 3MF model, relationships and content types", () => {
    assert.doesNotThrow(() => validate3mfPackage(small3mfZip()));
    assert.doesNotThrow(() => validate3mfPackage(small3mfZip({}, true)));
  });

  it("rejects named parts with invalid XML or no printable mesh", () => {
    const broken: Record<string, string>[] = [
      { "3D/3dmodel.model": "not XML" },
      { "3D/3dmodel.model": validModel.replace("</model>", "") },
      { "3D/3dmodel.model": validModel.replace("v3=\"2\"", "v3=\"9\"") },
      { "3D/3dmodel.model": validModel.replace("<item objectid=\"1\"/>", "") },
      { "3D/3dmodel.model": validModel.replace("<triangle v1=\"0\" v2=\"1\" v3=\"2\"/>", "") },
      { "3D/3dmodel.model": validModel.replace("x=\"0\"", "x=\"NaN\"") },
      { "3D/3dmodel.model": validModel.replace("<model xmlns=", "<document xmlns=").replace("</model>", "</document>") },
      { "_rels/.rels": validRelationships.replace('Target="/3D/3dmodel.model"', 'Target="https://example.test/model"') },
      { "[Content_Types].xml": validContentTypes.replace("3dmanufacturing-3dmodel+xml", "xml") }
    ];
    for (const parts of broken) assert.throws(() => validate3mfPackage(small3mfZip(parts)));
  });

  it("rejects a truncated ZIP part and a declared decompression bomb", () => {
    const truncated = small3mfZip();
    const modelName = Buffer.from("3D/3dmodel.model");
    const centralName = truncated.lastIndexOf(modelName);
    truncated.writeUInt32LE(100_000, centralName - 46 + 20);
    assert.throws(() => validate3mfPackage(truncated));
    const oversized = small3mfZip();
    const secondName = oversized.lastIndexOf(modelName);
    oversized.writeUInt32LE(17 * 1024 * 1024, secondName - 46 + 24);
    assert.throws(() => validate3mfPackage(oversized));
    const corrupted = small3mfZip();
    const vertex = corrupted.indexOf(Buffer.from('vertex x="0"'));
    corrupted[vertex + 10] = "1".charCodeAt(0);
    assert.throws(() => validate3mfPackage(corrupted));
  });
});

describe("private model storage", () => {
  it("stores validated STL and OBJ outside public with unique keys", async () => {
    const previous = process.env.MODEL_STORAGE_DIR;
    const directory = await mkdtemp(path.join(os.tmpdir(), "schmerzenn-model-test-"));
    process.env.MODEL_STORAGE_DIR = directory;
    try {
      const stl = triangleStl();
      const first = await savePrivateModelFile(new File([stl], "part.stl", { type: "model/stl" }), "modelFile");
      const second = await savePrivateModelFile(new File([stl], "part.stl", { type: "model/stl" }), "modelFile");
      assert.notEqual(first.storageKey, second.storageKey);
      assert.equal(first.geometry?.triangleCount, 1);
      assert.deepEqual(await readPrivateModelFile(first.storageKey), stl);
      const obj = await savePrivateModelFile(new File(["v 0 0 0\nv 2 0 0\nv 0 3 0\nf 1 2 3\n"], "part.obj", { type: "text/plain" }), "modelFile");
      assert.equal(obj.geometry?.triangleCount, 1);
      const package3mf = await savePrivateModelFile(new File([small3mfZip()], "part.3mf", { type: "model/3mf" }), "modelFile");
      assert.equal(package3mf.geometry, null);
      await assert.rejects(readPrivateModelFile("../part.stl"));
    } finally {
      if (previous === undefined) delete process.env.MODEL_STORAGE_DIR;
      else process.env.MODEL_STORAGE_DIR = previous;
      assert.ok(directory.startsWith(os.tmpdir()));
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("rejects damaged, empty, mislabeled and oversized uploads", async () => {
    await assert.rejects(savePrivateModelFile(new File([], "empty.stl"), "modelFile"));
    await assert.rejects(savePrivateModelFile(new File(["broken"], "broken.obj"), "modelFile"));
    await assert.rejects(savePrivateModelFile(new File([triangleStl()], "image.stl", { type: "image/png" }), "modelFile"));
    await assert.rejects(savePrivateModelFile(new File([new Uint8Array(25 * 1024 * 1024 + 1)], "big.stl"), "modelFile"));
    await assert.rejects(savePrivateModelFile(new File(["bad"], "bad.3mf"), "modelFile"));
    await assert.rejects(savePrivateModelFile(new File([small3mfZip({ "3D/3dmodel.model": "<model/>" })], "named-but-invalid.3mf", { type: "model/3mf" }), "modelFile"));
    const complexObj = "v 0 0 0\nv 2 0 0\nv 0 3 0\n" + "f 1 2 3\n".repeat(750_001);
    await assert.rejects(savePrivateModelFile(new File([complexObj], "complex.obj", { type: "text/plain" }), "modelFile"));
  });

  it("requires a valid, unexpired signed CRM download token", () => {
    const previous = process.env.MODEL_DOWNLOAD_SECRET;
    process.env.MODEL_DOWNLOAD_SECRET = "a-test-secret-at-least-thirty-two-characters-long";
    try {
      const now = 1_800_000_000_000;
      const url = new URL(signedModelDownloadPath("request-1", now), "http://localhost");
      const expires = url.searchParams.get("expires");
      const signature = url.searchParams.get("signature");
      assert.equal(verifySignedModelDownload("request-1", expires, signature, now), true);
      assert.equal(verifySignedModelDownload("request-1", null, null, now), false);
      assert.equal(verifySignedModelDownload("request-1", expires, null, now), false);
      assert.equal(verifySignedModelDownload("request-2", expires, signature, now), false);
      assert.equal(verifySignedModelDownload("request-1", expires, signature, now + 25 * 60 * 60 * 1000), false);
      assert.equal(verifySignedModelDownload("request-1", expires, "bad", now), false);
      assert.equal(verifySignedModelDownload("request-1", expires, "0".repeat(64), now), false);
      assert.equal(verifySignedModelDownload("request-1", String(Math.floor(now / 1000) - 1), signature, now), false);
      assert.equal(verifySignedModelDownload("request-1", String(Math.floor(now / 1000) + 24 * 60 * 60 + 1), signature, now), false);
    } finally {
      if (previous === undefined) delete process.env.MODEL_DOWNLOAD_SECRET;
      else process.env.MODEL_DOWNLOAD_SECRET = previous;
    }
  });

  it("requires a distinct model download secret", () => {
    const previousModel = process.env.MODEL_DOWNLOAD_SECRET;
    const previousAuth = process.env.NEXTAUTH_SECRET;
    const same = "same-test-secret-at-least-thirty-two-characters";
    try {
      delete process.env.MODEL_DOWNLOAD_SECRET;
      assert.throws(() => signedModelDownloadPath("request-1"), /MODEL_DOWNLOAD_SECRET/);
      process.env.MODEL_DOWNLOAD_SECRET = same;
      process.env.NEXTAUTH_SECRET = same;
      assert.throws(() => signedModelDownloadPath("request-1"), /differ/);
    } finally {
      if (previousModel === undefined) delete process.env.MODEL_DOWNLOAD_SECRET;
      else process.env.MODEL_DOWNLOAD_SECRET = previousModel;
      if (previousAuth === undefined) delete process.env.NEXTAUTH_SECRET;
      else process.env.NEXTAUTH_SECRET = previousAuth;
    }
  });
});
