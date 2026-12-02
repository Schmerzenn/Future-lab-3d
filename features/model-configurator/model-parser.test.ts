import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseModel, validateModelFile } from "./model-parser";

function binaryStl(): ArrayBuffer {
  const buffer = new ArrayBuffer(84 + 50);
  const view = new DataView(buffer);
  view.setUint32(80, 1, true);
  // Normal (0, 0, 1), vertices (0, 0, 0), (2, 0, 0), (0, 3, 0).
  const values = [0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 3, 0];
  values.forEach((value, index) => view.setFloat32(84 + index * 4, value, true));
  return buffer;
}

function obj(source: string): ArrayBuffer {
  return new TextEncoder().encode(source).buffer;
}

describe("local model preview parser", () => {
  it("reads and centers a valid binary STL with X/Y/Z dimensions", () => {
    const model = parseModel(binaryStl(), "stl");
    assert.deepEqual(model.dimensions, [2, 3, 0]);
    assert.equal(model.triangleCount, 1);
    assert.deepEqual(Array.from(model.positions), [-1, -1.5, 0, 1, -1.5, 0, -1, 1.5, 0]);
  });

  it("reads a valid OBJ and reports its dimensions", () => {
    const model = parseModel(obj("v 0 0 0\nv 2 0 0\nv 0 3 0\nf 1 2 3\n"), "obj");
    assert.deepEqual(model.dimensions, [2, 3, 0]);
    assert.equal(model.triangleCount, 1);
    assert.equal(model.positions.length, 9);
  });

  it("reads an ASCII STL", () => {
    const source = "solid sample\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 2 0 0\nvertex 0 3 0\nendloop\nendfacet\nendsolid sample\n";
    const model = parseModel(obj(source), "stl");
    assert.deepEqual(model.dimensions, [2, 3, 0]);
    assert.equal(model.triangleCount, 1);
  });

  it("rejects broken and unsupported input", () => {
    assert.throws(() => parseModel(obj("not a model"), "obj"));
    assert.throws(() => parseModel(obj("v 0 0 0\nv 1 0 0\nf 1 2 99\n"), "obj"));
    assert.throws(() => parseModel(new ArrayBuffer(20), "stl"));
    assert.equal(validateModelFile({ name: "image.png", size: 10 }).kind, "error");
    assert.equal(validateModelFile({ name: "empty.stl", size: 0 }).kind, "error");
    assert.equal(validateModelFile({ name: "large.obj", size: 25 * 1024 * 1024 + 1 }).kind, "error");
    assert.equal(validateModelFile({ name: "model.3mf", size: 1024 }).kind, "no-preview");
  });
});
