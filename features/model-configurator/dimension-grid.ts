import {
  BufferGeometry, CanvasTexture, GridHelper, Group, Line, LineBasicMaterial, PerspectiveCamera,
  Sprite, SpriteMaterial, Vector3
} from "three";
import { formatGridValue, type GridMetrics } from "./grid-metrics";

export type DimensionGrid = {
  group: Group;
  updateLabelSizes: (worldPerPixel: number, camera: PerspectiveCamera, width: number, height: number) => void;
  dispose: () => void;
};

export function createDimensionGrid(metrics: GridMetrics, modelHeight: number): DimensionGrid {
  const { step, size, divisions, floorY, unitToMm } = metrics;
  const group = new Group();
  group.position.y = floorY;
  const base = new GridHelper(size, divisions, 0x78818d, 0xb4bdc6);
  group.add(base);
  const lines: Line[] = [];
  const sprites: { sprite: Sprite; priority: number; width: number; aspect: number }[] = [];

  function axis(points: Vector3[], color: number) {
    const line = new Line(new BufferGeometry().setFromPoints(points), new LineBasicMaterial({ color, depthTest: false }));
    line.renderOrder = 5;
    group.add(line);
    lines.push(line);
  }

  function label(text: string, position: Vector3, color = "#fff", priority = 1) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(50, Math.min(100, text.length * 16 + 30));
    canvas.height = 48;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.fillStyle = "rgba(22, 26, 31, .88)";
    context.beginPath();
    context.roundRect(3, 4, canvas.width - 6, 40, 9);
    context.fill();
    context.fillStyle = color;
    context.font = "bold 23px Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, canvas.width / 2, 24);
    const texture = new CanvasTexture(canvas);
    const sprite = new Sprite(new SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false }));
    sprite.position.copy(position);
    sprite.renderOrder = 10;
    group.add(sprite);
    sprites.push({ sprite, priority, width: 22 * canvas.width / 48, aspect: canvas.width / 48 });
  }

  const epsilon = step * 0.008;
  const half = size / 2;
  axis([new Vector3(-half, epsilon, 0), new Vector3(half, epsilon, 0)], 0xf27136);
  axis([new Vector3(0, epsilon, -half), new Vector3(0, epsilon, half)], 0x4e97cc);
  label("0", new Vector3(-step * 0.28, epsilon, -step * 0.28), "#fff", 0);
  for (let mark = 1; mark <= 3; mark += 1) {
    const value = formatGridValue(mark * step * unitToMm);
    label(value, new Vector3(mark * step, epsilon, -step * 0.36));
    label(value, new Vector3(-step * 0.36, epsilon, mark * step));
  }
  label("X", new Vector3(half - step * 0.35, epsilon, -step * 0.36), "#ff9b67", 0);
  label("Z", new Vector3(-step * 0.36, epsilon, half - step * 0.35), "#94d0ff", 0);

  // Place the vertical axis behind the model so it does not obscure its geometry.
  const yX = -half + step;
  const yZ = -half + step;
  const yHeight = Math.max(modelHeight, step * 2);
  axis([new Vector3(yX, 0, yZ), new Vector3(yX, yHeight, yZ)], 0x75ba91);
  label("Y", new Vector3(yX, yHeight, yZ), "#b1f2c9", 0);

  return {
    group,
    updateLabelSizes(worldPerPixel, camera, width, height) {
      group.updateWorldMatrix(true, true);
      camera.updateMatrixWorld();
      const occupied: { x: number; y: number; width: number }[] = [];
      for (const { sprite, width: labelWidth, aspect } of [...sprites].sort((a, b) => a.priority - b.priority)) {
        const screen = sprite.getWorldPosition(new Vector3()).project(camera);
        const x = (screen.x + 1) * width / 2;
        const y = (1 - screen.y) * height / 2;
        const collision = occupied.some((item) => Math.abs(item.x - x) < (item.width + labelWidth) / 2 + 3 && Math.abs(item.y - y) < 20);
        sprite.visible = !collision && screen.z > -1 && screen.z < 1 && x > 0 && x < width && y > 0 && y < height;
        if (sprite.visible) occupied.push({ x, y, width: labelWidth });
        const spriteHeight = worldPerPixel * 22;
        sprite.scale.set(spriteHeight * aspect, spriteHeight, 1);
      }
    },
    dispose() {
      base.geometry.dispose();
      if (Array.isArray(base.material)) base.material.forEach((material) => material.dispose());
      else base.material.dispose();
      for (const line of lines) {
        line.geometry.dispose();
        if (Array.isArray(line.material)) line.material.forEach((material) => material.dispose());
        else line.material.dispose();
      }
      for (const { sprite } of sprites) {
        sprite.material.map?.dispose();
        sprite.material.dispose();
      }
    }
  };
}
