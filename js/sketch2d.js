import * as THREE from 'three';
import { addSceneObject } from './scene.js';

export function initSketch2D(onSent) {
  const canvas = document.getElementById('draw-canvas');
  const ctx = canvas.getContext('2d');
  const sendBtn = document.getElementById('btn-send-3d');
  const colorPicker = document.getElementById('color-picker');
  const depthSlider = document.getElementById('depth-slider');
  const depthVal = document.getElementById('depth-val');
  const bevelToggle = document.getElementById('bevel-toggle');

  let activeTool = 'circle';
  let isDrawing = false;
  let currentPoints = [];
  let completedShapes = [];

  document.querySelectorAll('.swatch-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.swatch-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      colorPicker.value = btn.dataset.color;
    });
  });

  colorPicker.addEventListener('input', () => {
    document.querySelectorAll('.swatch-btn').forEach((b) => b.classList.remove('active'));
  });

  depthSlider.addEventListener('input', () => {
    depthVal.textContent = depthSlider.value;
  });

  document.querySelectorAll('.tool-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tool-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeTool = btn.dataset.tool;
    });
  });

  function updateSendButton() {
    sendBtn.disabled = completedShapes.length === 0;
    sendBtn.textContent = `Send to 3D (${completedShapes.length})`;
  }

  document.getElementById('btn-undo-canvas').addEventListener('click', () => {
    completedShapes.pop();
    redrawCanvas();
    updateSendButton();
  });

  document.getElementById('btn-clear-canvas').addEventListener('click', () => {
    completedShapes = [];
    currentPoints = [];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    updateSendButton();
  });

  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    isDrawing = true;
    currentPoints = [getCanvasPos(e)];
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!isDrawing) return;
    currentPoints.push(getCanvasPos(e));
    redrawCanvas();
  });

  canvas.addEventListener('pointerup', () => {
    if (!isDrawing) return;
    isDrawing = false;
    if (currentPoints.length >= 3) {
      completedShapes.push({
        tool: activeTool,
        points: currentPoints.slice(),
        color: colorPicker.value,
        depth: parseFloat(depthSlider.value),
        bevel: bevelToggle.checked,
      });
      updateSendButton();
    }
    currentPoints = [];
    redrawCanvas();
  });

  function drawOneShape(s) {
    if (s.points.length < 2) return;
    ctx.strokeStyle = s.color;
    ctx.fillStyle = s.color + '33';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (s.tool === 'circle') {
      const a = s.points[0];
      const b = s.points[s.points.length - 1];
      ctx.arc(a.x, a.y, Math.hypot(b.x - a.x, b.y - a.y), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (s.tool === 'rect') {
      const a = s.points[0];
      const b = s.points[s.points.length - 1];
      ctx.rect(a.x, a.y, b.x - a.x, b.y - a.y);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) ctx.lineTo(s.points[i].x, s.points[i].y);
      if (s.tool === 'closed') {
        ctx.closePath();
        ctx.fill();
      }
      ctx.stroke();
    }
  }

  function redrawCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    completedShapes.forEach(drawOneShape);
    if (currentPoints.length >= 2) {
      drawOneShape({ tool: activeTool, points: currentPoints, color: colorPicker.value });
    }
  }

  function toWorld2D(pt) {
    return new THREE.Vector2(((pt.x / canvas.width) - 0.5) * 3.2, (1 - pt.y / canvas.height) * 2.4 + 0.3);
  }

  sendBtn.addEventListener('click', () => {
    completedShapes.forEach((s) => {
      const mat = new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.55 });
      if (s.tool === 'stroke') {
        const curvePts = s.points
          .filter((_, i) => i % 3 === 0 || i === s.points.length - 1)
          .map((p) => {
            const v = toWorld2D(p);
            return new THREE.Vector3(v.x, v.y, 0.6);
          });
        if (curvePts.length < 2) return;
        const geom = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 32, s.depth * 0.25, 12, false);
        geom.computeBoundingBox();
        const center = new THREE.Vector3();
        geom.boundingBox.getCenter(center);
        geom.center();
        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.copy(center);
        addSceneObject(mesh, '2D Stroke', s.color);
        return;
      }

      const shape = new THREE.Shape();
      if (s.tool === 'circle') {
        const c = toWorld2D(s.points[0]);
        const e = toWorld2D(s.points[s.points.length - 1]);
        shape.absarc(c.x, c.y, Math.max(0.08, c.distanceTo(e)), 0, Math.PI * 2, false);
      } else if (s.tool === 'rect') {
        const a = toWorld2D(s.points[0]);
        const b = toWorld2D(s.points[s.points.length - 1]);
        shape.moveTo(a.x, a.y);
        shape.lineTo(b.x, a.y);
        shape.lineTo(b.x, b.y);
        shape.lineTo(a.x, b.y);
        shape.closePath();
      } else {
        const sampled = s.points.filter((_, i) => i % 2 === 0);
        const first = toWorld2D(sampled[0]);
        shape.moveTo(first.x, first.y);
        for (let i = 1; i < sampled.length; i++) {
          const v = toWorld2D(sampled[i]);
          shape.lineTo(v.x, v.y);
        }
        shape.closePath();
      }
      const geom = new THREE.ExtrudeGeometry(shape, {
        depth: s.depth,
        bevelEnabled: s.bevel,
        bevelThickness: s.bevel ? 0.05 : 0,
        bevelSize: s.bevel ? 0.04 : 0,
        bevelSegments: 3,
      });
      geom.translate(0, 0, -s.depth / 2 + 0.5);
      geom.computeBoundingBox();
      const center = new THREE.Vector3();
      geom.boundingBox.getCenter(center);
      geom.center();
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.copy(center);
      addSceneObject(mesh, s.tool === 'circle' ? '2D Circle' : '2D Shape', s.color);
    });

    completedShapes = [];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    updateSendButton();
    if (onSent) onSent();
  });
}
