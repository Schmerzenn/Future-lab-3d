"use client";

import { useEffect, useRef } from "react";
import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  DirectionalLight,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { ParsedModel } from "../model-parser";
import { createDimensionGrid } from "../dimension-grid";
import { getGridMetrics } from "../grid-metrics";
import type { ModelUnit } from "../print-settings.types";

type Props = {
  color: string;
  model: ParsedModel;
  onError: (message: string) => void;
  resetKey: number;
  scalePercent: number;
  showGrid: boolean;
  modelUnit: ModelUnit;
};

type SceneState = {
  controls: OrbitControls;
  fit: () => void;
  setGrid: (scale: number, unit: ModelUnit) => void;
  setGridVisible: (visible: boolean) => void;
  material: MeshStandardMaterial;
  mesh: Mesh;
  render: () => void;
};

export default function ModelCanvas({ color, model, onError, resetKey, scalePercent, showGrid, modelUnit }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneState | null>(null);
  const onErrorRef = useRef(onError);
  const colorRef = useRef(color);
  const scaleRef = useRef(scalePercent);
  const gridVisibleRef = useRef(showGrid);
  const unitRef = useRef(modelUnit);
  onErrorRef.current = onError;
  colorRef.current = color;
  scaleRef.current = scalePercent;
  gridVisibleRef.current = showGrid;
  unitRef.current = modelUnit;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      onErrorRef.current("Не удалось запустить 3D-графику. Проверьте поддержку WebGL в браузере.");
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.domElement.className = "block h-full w-full touch-none";
    renderer.domElement.setAttribute("aria-label", "3D-модель");
    container.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(45, 1, 0.001, 1000);
    scene.add(new AmbientLight(0xffffff, 1.4));
    const frontLight = new DirectionalLight(0xffffff, 2.2);
    frontLight.position.set(5, 8, 10);
    scene.add(frontLight);
    const backLight = new DirectionalLight(0xffffff, 0.8);
    backLight.position.set(-6, -4, -8);
    scene.add(backLight);

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(model.positions, 3));
    geometry.setAttribute("normal", new BufferAttribute(model.normals, 3));
    geometry.computeBoundingSphere();
    const material = new MeshStandardMaterial({ color: colorRef.current, metalness: 0.08, roughness: 0.72, side: DoubleSide });
    const mesh = new Mesh(geometry, material);
    mesh.scale.setScalar(scaleRef.current / 100);
    scene.add(mesh);

    let grid = createDimensionGrid(getGridMetrics(model.dimensions, scaleRef.current, unitRef.current), model.dimensions[1] * scaleRef.current / 100);
    grid.group.visible = gridVisibleRef.current;
    scene.add(grid.group);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.screenSpacePanning = false;

    let frame = 0;
    const render = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        controls.update();
        const worldPerPixel = 2 * camera.position.distanceTo(controls.target) * Math.tan(camera.fov * Math.PI / 360) / Math.max(container.clientHeight, 1);
        grid.updateLabelSizes(worldPerPixel, camera, container.clientWidth, container.clientHeight);
        renderer.render(scene, camera);
      });
    };
    controls.addEventListener("change", render);

    const [x, y, z] = model.dimensions;
    const radius = Math.max(Math.hypot(x, y, z) / 2, 0.001);
    const fit = () => {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      camera.aspect = width / height;
      const verticalHalfAngle = (camera.fov * Math.PI) / 360;
      const horizontalHalfAngle = Math.atan(Math.tan(verticalHalfAngle) * camera.aspect);
      // Leave room for the 200% preview scale without replacing a rotated view.
      const distance = (radius / Math.sin(Math.min(verticalHalfAngle, horizontalHalfAngle))) * 2.3;
      camera.position.set(distance * 0.65, distance * 0.5, distance);
      camera.near = Math.max(distance / 10_000, 0.001);
      camera.far = Math.max(distance * 20, 1_000);
      camera.updateProjectionMatrix();
      controls.target.set(0, 0, 0);
      controls.minDistance = Math.max(radius * 0.05, 0.001);
      controls.maxDistance = distance * 12;
      controls.update();
      render();
    };

    const observer = new ResizeObserver(() => {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      render();
    });
    observer.observe(container);
    const setGrid = (scale: number, unit: ModelUnit) => {
      const visible = grid.group.visible;
      scene.remove(grid.group);
      grid.dispose();
      grid = createDimensionGrid(getGridMetrics(model.dimensions, scale, unit), model.dimensions[1] * scale / 100);
      grid.group.visible = visible;
      scene.add(grid.group);
      render();
    };
    sceneRef.current = { controls, fit, setGrid, setGridVisible: (visible) => { grid.group.visible = visible; render(); }, material, mesh, render };
    fit();

    return () => {
      sceneRef.current = null;
      observer.disconnect();
      controls.removeEventListener("change", render);
      controls.dispose();
      window.cancelAnimationFrame(frame);
      geometry.dispose();
      grid.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      container.removeChild(renderer.domElement);
    };
  }, [model]);

  useEffect(() => {
    const state = sceneRef.current;
    if (!state) return;
    state.material.color.set(color);
    state.render();
  }, [color]);

  useEffect(() => {
    const state = sceneRef.current;
    if (!state) return;
    state.mesh.scale.setScalar(scalePercent / 100);
    state.setGrid(scalePercent, modelUnit);
    state.render();
  }, [model.dimensions, scalePercent, modelUnit]);

  useEffect(() => {
    const state = sceneRef.current;
    if (!state) return;
    state.setGridVisible(showGrid);
  }, [showGrid]);

  useEffect(() => {
    const state = sceneRef.current;
    if (!state) return;
    state.controls.reset();
    state.fit();
  }, [resetKey]);

  return <div className="h-full w-full" ref={containerRef} />;
}
