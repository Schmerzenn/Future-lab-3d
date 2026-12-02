import assert from "node:assert/strict";
import { it } from "node:test";
import { readBoundedFormData } from "./bounded-form-data";

it("accepts a bounded multipart form", async () => {
  const form = new FormData();
  form.set("material", "PLA");
  const request = new Request("http://localhost/api/custom-order", { method: "POST", body: form });
  assert.equal((await readBoundedFormData(request)).get("material"), "PLA");
});

it("rejects oversized declared and streamed multipart bodies before parsing", async () => {
  const declared = new Request("http://localhost/api/custom-order", {
    method: "POST",
    headers: { "content-length": "1000", "content-type": "multipart/form-data; boundary=x" },
    body: "small"
  });
  await assert.rejects(readBoundedFormData(declared, 100), /too large/);
  const streamed = new Request("http://localhost/api/custom-order", {
    method: "POST",
    headers: { "content-type": "multipart/form-data; boundary=x" },
    body: new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(101)); controller.close(); } }),
    duplex: "half"
  } as RequestInit);
  await assert.rejects(readBoundedFormData(streamed, 100), /too large/);
});
