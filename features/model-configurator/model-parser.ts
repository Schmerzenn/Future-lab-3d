import { Box3, Matrix3, Mesh, Object3D, Vector3 } from "three";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { CUSTOM_ORDER_MAX_MODEL_SIZE_MB } from "@/features/custom-order/custom-order.constants";

export type PreviewFormat = "stl" | "obj";

export type ParsedModel = {
  positions: Float32Array;
  normals: Float32Array;
  dimensions: [number, number, number];
  triangleCount: number;
};

export type ModelFileValidation =
  | { kind: "preview"; format: PreviewFormat }
  | { kind: "no-preview" }
  | { kind: "error"; message: string };

const MAX_TRIANGLES = 750_000;

export function validateModelFile(file: Pick<File, "name" | "size">): ModelFileValidation {
  if (file.size === 0) {
    return { kind: "error", message: "Файл пустой. Выберите другую модель." };
  }
  if (file.size > CUSTOM_ORDER_MAX_MODEL_SIZE_MB * 1024 * 1024) {
    return { kind: "error", message: `Файл должен быть не больше ${CUSTOM_ORDER_MAX_MODEL_SIZE_MB} МБ.` };
  }

  const extension = file.name.toLowerCase().match(/\.([^.]+)$/)?.[1];
  if (extension === "stl" || extension === "obj") {
    return { kind: "preview", format: extension };
  }
  if (extension === "3mf") {
    return { kind: "no-preview" };
  }
  return { kind: "error", message: "Поддерживаются STL, OBJ и 3MF. Предпросмотр доступен для STL и OBJ." };
}

function checkComplexity(buffer: ArrayBuffer, format: PreviewFormat): void {
  if (format === "stl" && buffer.byteLength >= 84) {
    const count = new DataView(buffer).getUint32(80, true);
    if (84 + count * 50 === buffer.byteLength && count > MAX_TRIANGLES) {
      throw new Error("Модель слишком сложная для предпросмотра (более 750 000 треугольников).");
    }
  }
}

function checkTextComplexity(source: string, format: PreviewFormat): void {
  let cursor = 0;
  let triangles = 0;
  while (cursor < source.length) {
    const end = source.indexOf("\n", cursor);
    const line = source.slice(cursor, end === -1 ? source.length : end).trim();
    if (format === "obj" && line.startsWith("f ")) {
      const vertices = line.slice(2).trim().split(/\s+/).length;
      triangles += Math.max(vertices - 2, 0);
    } else if (format === "stl" && line.startsWith("facet ")) {
      triangles += 1;
    }
    if (triangles > MAX_TRIANGLES) {
      throw new Error("Модель слишком сложная для предпросмотра (более 750 000 треугольников).");
    }
    if (end === -1) break;
    cursor = end + 1;
  }
}

export function parseModel(buffer: ArrayBuffer, format: PreviewFormat): ParsedModel {
  checkComplexity(buffer, format);

  let root: Object3D;
  if (format === "stl") {
    const binaryCount = buffer.byteLength >= 84 ? new DataView(buffer).getUint32(80, true) : -1;
    if (84 + binaryCount * 50 !== buffer.byteLength) {
      const source = new TextDecoder().decode(buffer);
      checkTextComplexity(source, format);
    }
    root = new Mesh(new STLLoader().parse(buffer));
  } else {
    const source = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    checkTextComplexity(source, format);
    if (!/^\s*(?:#|v\s|o\s|g\s|s\s|f\s|vn\s|vt\s|usemtl\s|mtllib\s)/m.test(source)) {
      throw new Error("OBJ не содержит распознаваемой геометрии.");
    }
    root = new OBJLoader().parse(source);
  }

  root.updateMatrixWorld(true);
  const meshes: Mesh[] = [];
  let triangleCount = 0;
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const geometry = object.geometry;
    const positions = geometry?.getAttribute("position");
    if (!positions || positions.itemSize !== 3) return;
    const count = geometry.index?.count ?? positions.count;
    if (count % 3 !== 0) throw new Error("Повреждённая геометрия: число вершин не кратно трём.");
    triangleCount += count / 3;
    if (triangleCount > MAX_TRIANGLES) {
      throw new Error("Модель слишком сложная для предпросмотра (более 750 000 треугольников).");
    }
    meshes.push(object);
  });

  if (triangleCount === 0) throw new Error("В файле нет треугольной 3D-геометрии.");

  const positions = new Float32Array(triangleCount * 9);
  const normals = new Float32Array(triangleCount * 9);
  const bounds = new Box3();
  const vertex = new Vector3();
  const normal = new Vector3();
  const first = new Vector3();
  const second = new Vector3();
  const third = new Vector3();
  const faceNormal = new Vector3();
  const edge = new Vector3();
  let offset = 0;

  for (const mesh of meshes) {
    const geometry = mesh.geometry;
    const sourcePosition = geometry.getAttribute("position");
    const sourceNormal = geometry.getAttribute("normal");
    const normalMatrix = new Matrix3().getNormalMatrix(mesh.matrixWorld);
    const index = geometry.index;
    const count = index?.count ?? sourcePosition.count;

    for (let i = 0; i < count; i += 3) {
      const points = [first, second, third];
      let hasValidNormals = Boolean(sourceNormal);
      for (let j = 0; j < 3; j += 1) {
        const sourceIndex = index ? index.getX(i + j) : i + j;
        if (!Number.isInteger(sourceIndex) || sourceIndex < 0 || sourceIndex >= sourcePosition.count) {
          throw new Error("Повреждённая геометрия: неверный индекс вершины.");
        }
        vertex.fromBufferAttribute(sourcePosition, sourceIndex).applyMatrix4(mesh.matrixWorld);
        if (![vertex.x, vertex.y, vertex.z].every(Number.isFinite)) {
          throw new Error("Повреждённая геометрия: координаты модели некорректны.");
        }
        points[j].copy(vertex);
        bounds.expandByPoint(vertex);
        const target = offset + j * 3;
        positions.set([vertex.x, vertex.y, vertex.z], target);
        if (sourceNormal && sourceIndex < sourceNormal.count) {
          normal.fromBufferAttribute(sourceNormal, sourceIndex).applyMatrix3(normalMatrix).normalize();
          if ([normal.x, normal.y, normal.z].every(Number.isFinite) && normal.lengthSq() > 0) {
            normals.set([normal.x, normal.y, normal.z], target);
          } else {
            hasValidNormals = false;
          }
        } else {
          hasValidNormals = false;
        }
      }
      if (!hasValidNormals) {
        faceNormal.subVectors(second, first).cross(edge.subVectors(third, first)).normalize();
        for (let j = 0; j < 3; j += 1) normals.set([faceNormal.x, faceNormal.y, faceNormal.z], offset + j * 3);
      }
      offset += 9;
    }
  }

  const size = bounds.getSize(new Vector3());
  if (bounds.isEmpty() || ![size.x, size.y, size.z].every(Number.isFinite) || Math.max(size.x, size.y, size.z) <= 0) {
    throw new Error("Не удалось определить габариты модели.");
  }
  const center = bounds.getCenter(new Vector3());
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] -= center.x;
    positions[i + 1] -= center.y;
    positions[i + 2] -= center.z;
  }

  return {
    positions,
    normals,
    dimensions: [size.x, size.y, size.z],
    triangleCount
  };
}
