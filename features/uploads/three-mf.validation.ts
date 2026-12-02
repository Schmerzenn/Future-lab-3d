import { inflateRawSync } from "node:zlib";

const MAX_XML_BYTES = 16 * 1024 * 1024;
const MODEL_NAMESPACE = "http://schemas.microsoft.com/3dmanufacturing/core/2015/02";
const CONTENT_TYPES_NAMESPACE = "http://schemas.openxmlformats.org/package/2006/content-types";
const RELATIONSHIPS_NAMESPACE = "http://schemas.openxmlformats.org/package/2006/relationships";
const MODEL_CONTENT_TYPE = "application/vnd.ms-package.3dmanufacturing-3dmodel+xml";
const MODEL_RELATIONSHIP = "http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel";

type XmlNode = { name: string; attributes: Record<string, string>; children: XmlNode[] };
type ZipEntry = { flags: number; method: number; compressedSize: number; size: number; offset: number; checksum: number };

function crc32(bytes: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function parseXml(bytes: Buffer): XmlNode {
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes).replace(/^\uFEFF/, "");
  const xml = source.replace(/<!--[\s\S]*?-->/g, "");
  if (xml.includes("<!")) throw new Error("Unsupported XML declaration");
  if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);)/.test(xml)) throw new Error("Invalid XML entity");
  const stack: XmlNode[] = [];
  let root: XmlNode | undefined;
  let cursor = 0;
  while (cursor < xml.length) {
    const start = xml.indexOf("<", cursor);
    if (start < 0) {
      if (xml.slice(cursor).trim() && !stack.length) throw new Error("Text outside XML root");
      break;
    }
    if (xml.slice(cursor, start).trim() && !stack.length) throw new Error("Text outside XML root");
    let end = start + 1;
    let quote = "";
    for (; end < xml.length; end += 1) {
      const char = xml[end];
      if (quote) { if (char === quote) quote = ""; }
      else if (char === '"' || char === "'") quote = char;
      else if (char === ">") break;
    }
    if (end === xml.length || quote) throw new Error("Malformed XML tag");
    const token = xml.slice(start + 1, end).trim();
    cursor = end + 1;
    if (token.startsWith("?")) {
      if (start !== 0 || !/^\?xml\s+[^?]*\?$/.test(token)) throw new Error("Unsupported XML processing instruction");
      continue;
    }
    if (token.startsWith("/")) {
      const node = stack.pop();
      if (!node || token.slice(1).trim() !== node.name) throw new Error("Mismatched XML tag");
      continue;
    }
    const selfClosing = token.endsWith("/");
    const body = selfClosing ? token.slice(0, -1).trimEnd() : token;
    const name = /^[A-Za-z_][\w.:-]*/.exec(body)?.[0];
    if (!name) throw new Error("Invalid XML element");
    const attributes: Record<string, string> = {};
    const attributePattern = /\s+([A-Za-z_][\w.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/y;
    let position = name.length;
    while (position < body.length) {
      attributePattern.lastIndex = position;
      const match = attributePattern.exec(body);
      if (!match) throw new Error("Invalid XML attribute");
      if (Object.hasOwn(attributes, match[1])) throw new Error("Duplicate XML attribute");
      attributes[match[1]] = match[2] ?? match[3];
      position = attributePattern.lastIndex;
    }
    const node: XmlNode = { name, attributes, children: [] };
    if (stack.length) stack[stack.length - 1].children.push(node);
    else if (root) throw new Error("Multiple XML roots");
    else root = node;
    if (!selfClosing) stack.push(node);
  }
  if (!root || stack.length) throw new Error("Incomplete XML document");
  return root;
}

function children(node: XmlNode, name: string) { return node.children.filter((child) => child.name === name); }

function zipEntries(bytes: Buffer): Map<string, ZipEntry> {
  if (bytes.length < 22 || bytes.readUInt32LE(0) !== 0x04034b50) throw new Error("Invalid ZIP header");
  let end = -1;
  for (let offset = bytes.length - 22; offset >= Math.max(0, bytes.length - 65_557); offset -= 1) {
    if (bytes.readUInt32LE(offset) === 0x06054b50 && offset + 22 + bytes.readUInt16LE(offset + 20) === bytes.length) { end = offset; break; }
  }
  if (end < 0 || bytes.readUInt16LE(end + 4) !== 0 || bytes.readUInt16LE(end + 6) !== 0) throw new Error("Invalid ZIP directory");
  const count = bytes.readUInt16LE(end + 10);
  const size = bytes.readUInt32LE(end + 12);
  const beginning = bytes.readUInt32LE(end + 16);
  if (count < 3 || count > 1000 || beginning + size !== end) throw new Error("Invalid ZIP directory size");
  const entries = new Map<string, ZipEntry>();
  let cursor = beginning;
  for (let index = 0; index < count; index += 1) {
    if (cursor + 46 > end || bytes.readUInt32LE(cursor) !== 0x02014b50) throw new Error("Invalid ZIP entry");
    const flags = bytes.readUInt16LE(cursor + 8);
    const method = bytes.readUInt16LE(cursor + 10);
    const checksum = bytes.readUInt32LE(cursor + 16);
    const compressedSize = bytes.readUInt32LE(cursor + 20);
    const entrySize = bytes.readUInt32LE(cursor + 24);
    const nameLength = bytes.readUInt16LE(cursor + 28);
    const extraLength = bytes.readUInt16LE(cursor + 30);
    const commentLength = bytes.readUInt16LE(cursor + 32);
    const offset = bytes.readUInt32LE(cursor + 42);
    const next = cursor + 46 + nameLength + extraLength + commentLength;
    if (next > end || flags & 1 || ![0, 8].includes(method)) throw new Error("Unsupported ZIP entry");
    const name = bytes.toString("utf8", cursor + 46, cursor + 46 + nameLength);
    if (entries.has(name) || name.includes("\\") || name.includes("..") || name.startsWith("/")) throw new Error("Unsafe ZIP entry name");
    entries.set(name, { flags, method, compressedSize, size: entrySize, offset, checksum });
    cursor = next;
  }
  if (cursor !== end) throw new Error("Invalid ZIP directory end");
  return entries;
}

function readXmlPart(bytes: Buffer, entries: Map<string, ZipEntry>, name: string): XmlNode {
  const entry = entries.get(name);
  if (!entry || entry.size > MAX_XML_BYTES || entry.compressedSize > bytes.length) throw new Error("Missing or oversized 3MF part");
  const { offset } = entry;
  if (offset + 30 > bytes.length || bytes.readUInt32LE(offset) !== 0x04034b50) throw new Error("Invalid ZIP local entry");
  if (bytes.readUInt16LE(offset + 6) !== entry.flags || bytes.readUInt16LE(offset + 8) !== entry.method) throw new Error("ZIP entry metadata mismatch");
  const localNameLength = bytes.readUInt16LE(offset + 26);
  const extraLength = bytes.readUInt16LE(offset + 28);
  if (bytes.toString("utf8", offset + 30, offset + 30 + localNameLength) !== name) throw new Error("ZIP entry name mismatch");
  const beginning = offset + 30 + localNameLength + extraLength;
  const end = beginning + entry.compressedSize;
  if (end > bytes.length) throw new Error("Truncated ZIP entry");
  const compressed = bytes.subarray(beginning, end);
  const content = entry.method === 0 ? compressed : inflateRawSync(compressed, { maxOutputLength: MAX_XML_BYTES });
  if (content.length !== entry.size || crc32(content) !== entry.checksum) throw new Error("ZIP entry integrity check failed");
  return parseXml(content);
}

function positiveInteger(value: string | undefined) { return value !== undefined && /^(0|[1-9]\d*)$/.test(value) && Number.isSafeInteger(Number(value)); }
function coordinate(value: string | undefined) { return value !== undefined && value.trim() !== "" && Number.isFinite(Number(value)); }

export function validate3mfPackage(bytes: Buffer): void {
  const entries = zipEntries(bytes);
  const contentTypes = readXmlPart(bytes, entries, "[Content_Types].xml");
  const relationships = readXmlPart(bytes, entries, "_rels/.rels");
  if (contentTypes.name !== "Types" || contentTypes.attributes.xmlns !== CONTENT_TYPES_NAMESPACE ||
      relationships.name !== "Relationships" || relationships.attributes.xmlns !== RELATIONSHIPS_NAMESPACE) throw new Error("Invalid 3MF package metadata");
  const modelRelation = children(relationships, "Relationship").find((item) => item.attributes.Type === MODEL_RELATIONSHIP && item.attributes.TargetMode !== "External");
  const modelPath = modelRelation?.attributes.Target?.replace(/^\//, "");
  if (!modelPath || !/^3D\/[^/]+\.model$/i.test(modelPath) || !entries.has(modelPath)) throw new Error("Missing 3MF model relationship");
  if (!children(contentTypes, "Override").some((item) => item.attributes.PartName === `/${modelPath}` && item.attributes.ContentType === MODEL_CONTENT_TYPE) &&
      !children(contentTypes, "Default").some((item) => item.attributes.Extension?.toLowerCase() === "model" && item.attributes.ContentType === MODEL_CONTENT_TYPE)) {
    throw new Error("Missing 3MF model content type");
  }
  const model = readXmlPart(bytes, entries, modelPath);
  if (model.name !== "model" || model.attributes.xmlns !== MODEL_NAMESPACE) throw new Error("Invalid 3MF model root");
  const resources = children(model, "resources")[0];
  const build = children(model, "build")[0];
  if (!resources || !build) throw new Error("3MF has no resources or build");
  const objects = children(resources, "object");
  const objectIds = new Set<string>();
  const objectById = new Map<string, XmlNode>();
  for (const object of objects) {
    const id = object.attributes.id;
    if (!positiveInteger(id) || Number(id) === 0 || objectIds.has(id)) throw new Error("Invalid 3MF object ID");
    objectIds.add(id);
    objectById.set(id, object);
    const mesh = children(object, "mesh")[0];
    if (!mesh) continue; // Component objects can refer to a mesh in another object.
    const vertexList = children(mesh, "vertices")[0];
    const triangleList = children(mesh, "triangles")[0];
    const vertices = vertexList ? children(vertexList, "vertex") : [];
    const triangles = triangleList ? children(triangleList, "triangle") : [];
    if (vertices.length < 3 || triangles.length < 1) throw new Error("Empty 3MF mesh");
    if (vertices.some((vertex) => !["x", "y", "z"].every((axis) => coordinate(vertex.attributes[axis])))) throw new Error("Invalid 3MF vertex");
    if (triangles.some((triangle) => !["v1", "v2", "v3"].every((key) => positiveInteger(triangle.attributes[key]) && Number(triangle.attributes[key]) < vertices.length))) throw new Error("Invalid 3MF triangle");
  }
  function hasMesh(id: string, visited = new Set<string>()): boolean {
    const object = objectById.get(id);
    if (!object || visited.has(id)) return false;
    if (children(object, "mesh").length) return true;
    visited.add(id);
    const components = children(children(object, "components")[0] ?? { name: "", attributes: {}, children: [] }, "component");
    return components.length > 0 && components.every((component) => hasMesh(component.attributes.objectid, new Set(visited)));
  }
  const items = children(build, "item");
  if (!items.length || !items.every((item) => hasMesh(item.attributes.objectid))) throw new Error("3MF has no printable model");
}
