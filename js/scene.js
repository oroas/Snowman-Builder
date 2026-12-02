import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

const viewport = document.getElementById('viewport');
export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8ecae6);
scene.fog = new THREE.Fog(0x8ecae6, 16, 38);

export const camera = new THREE.PerspectiveCamera(45, viewport.clientWidth / viewport.clientHeight, 0.1, 100);
camera.position.set(0, 2.4, 6.2);

export const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
viewport.appendChild(renderer.domElement);

export const orbitControls = new OrbitControls(camera, renderer.domElement);
orbitControls.enableDamping = true;
orbitControls.target.set(0, 1.5, 0);

export const transformControls = new TransformControls(camera, renderer.domElement);
transformControls.addEventListener('dragging-changed', (e) => {
  orbitControls.enabled = !e.value;
});
scene.add(transformControls.getHelper());

scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d2c7, 1.25));
const dirLight = new THREE.DirectionalLight(0xffffff, 1.4);
dirLight.position.set(4, 8, 5);
dirLight.castShadow = true;
scene.add(dirLight);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(8, 48),
  new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.95 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

function addClouds() {
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  const positions = [
    [-5, 5.5, -10],
    [4.5, 6.2, -12],
    [0, 6.8, -15],
    [-8, 4.8, -14],
    [8, 5.2, -11],
  ];
  positions.forEach(([x, y, z]) => {
    const cloud = new THREE.Group();
    [
      [0, 0, 0, 0.9],
      [-0.75, -0.15, 0.1, 0.65],
      [0.75, -0.1, -0.1, 0.7],
      [0.2, 0.35, 0.15, 0.6],
    ].forEach(([cx, cy, cz, r]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), cloudMat);
      puff.position.set(cx, cy, cz);
      cloud.add(puff);
    });
    cloud.position.set(x, y, z);
    scene.add(cloud);
  });
}
addClouds();

export const snowmanGroup = new THREE.Group();
scene.add(snowmanGroup);

export const sceneObjects = [];
let nextId = 1;
export let selectedId = null;

const transformPill = document.getElementById('transform-pill');

export function selectObject(id) {
  selectedId = id;
  const item = sceneObjects.find((o) => o.id === id);
  if (item) {
    transformControls.attach(item.mesh);
    transformPill.classList.remove('hidden');
  } else {
    transformControls.detach();
    transformPill.classList.add('hidden');
  }
  renderObjectList();
}

export function addSceneObject(mesh, name, colorHex) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  snowmanGroup.add(mesh);
  const id = nextId++;
  sceneObjects.push({ id, name, color: colorHex, mesh });
  selectObject(id);
}

export function renderObjectList() {
  const list = document.getElementById('object-list');
  document.getElementById('obj-count').textContent = sceneObjects.length;
  list.innerHTML = '';
  sceneObjects.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'object-item' + (item.id === selectedId ? ' selected' : '');
    li.innerHTML = `
      <span><span class="swatch" style="background:${item.color}"></span>${item.name}</span>
      <button class="close-sheet" data-id="${item.id}">✕</button>
    `;
    li.addEventListener('click', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      selectObject(item.id);
    });
    li.querySelector('button').addEventListener('click', () => {
      if (selectedId === item.id) selectObject(null);
      snowmanGroup.remove(item.mesh);
      const idx = sceneObjects.findIndex((o) => o.id === item.id);
      if (idx !== -1) sceneObjects.splice(idx, 1);
      renderObjectList();
    });
    list.appendChild(li);
  });
}

export function setTransformMode(mode) {
  transformControls.setMode(mode);
  document.querySelectorAll('.pill-btn').forEach((b) => b.classList.remove('active'));
  document.getElementById(`mode-${mode}`)?.classList.add('active');
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 5) return;
  if (transformControls.dragging) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(snowmanGroup.children, true);
  if (hits.length > 0) {
    let obj = hits[0].object;
    while (obj.parent && obj.parent !== snowmanGroup) obj = obj.parent;
    const found = sceneObjects.find((o) => o.mesh === obj);
    if (found) selectObject(found.id);
  }
});

export function buildStarterSnowman() {
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.9, 32, 24), snowMat);
  base.position.y = 0.85;
  addSceneObject(base, 'Base Snowball', '#ffffff');

  const mid = new THREE.Mesh(new THREE.SphereGeometry(0.65, 32, 24), snowMat);
  mid.position.y = 2.05;
  addSceneObject(mid, 'Torso Snowball', '#ffffff');

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 32, 24), snowMat);
  head.position.y = 2.95;
  addSceneObject(head, 'Head Snowball', '#ffffff');

  const carrot = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.4, 16),
    new THREE.MeshStandardMaterial({ color: 0xe05236, roughness: 0.6 })
  );
  carrot.rotation.x = Math.PI / 2;
  carrot.position.set(0, 2.95, 0.55);
  addSceneObject(carrot, 'Carrot Nose', '#e05236');
  selectObject(null);
}

export function startRenderLoop() {
  window.addEventListener('resize', () => {
    camera.aspect = viewport.clientWidth / viewport.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(viewport.clientWidth, viewport.clientHeight);
  });

  function animate() {
    requestAnimationFrame(animate);
    orbitControls.update();
    renderer.render(scene, camera);
  }
  animate();
}
