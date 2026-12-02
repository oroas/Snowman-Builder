import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  scene,
  camera,
  renderer,
  transformControls,
  snowmanGroup,
  sceneObjects,
  addSceneObject,
  selectObject,
  renderObjectList,
} from './scene.js';

export function initPartsAndIO(closeSheets) {
  document.getElementById('add-snowball').addEventListener('click', () => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 28, 20),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 })
    );
    m.position.set((Math.random() - 0.5) * 1.2, 0.8 + Math.random(), 0);
    addSceneObject(m, 'Snowball', '#ffffff');
  });

  document.getElementById('add-carrot').addEventListener('click', () => {
    const m = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.4, 16),
      new THREE.MeshStandardMaterial({ color: 0xe05236, roughness: 0.6 })
    );
    m.rotation.x = Math.PI / 2;
    m.position.set(0, 2.95, 0.55);
    addSceneObject(m, 'Carrot Nose', '#e05236');
  });

  document.getElementById('add-hat').addEventListener('click', () => {
    const hat = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x24221e, roughness: 0.7 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 24), mat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.55, 24), mat);
    crown.position.y = 0.28;
    hat.add(brim, crown);
    hat.position.set(0, 3.35, 0);
    addSceneObject(hat, 'Top Hat', '#24221e');
  });

  document.getElementById('add-coal').addEventListener('click', () => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0x24221e, roughness: 0.9 })
    );
    m.position.set((Math.random() > 0.5 ? 1 : -1) * 0.16, 3.08, 0.42);
    addSceneObject(m, 'Coal Eye', '#24221e');
  });

  document.getElementById('glb-upload').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    new GLTFLoader().load(url, (gltf) => {
      gltf.scene.position.set(0, 0.5, 0);
      addSceneObject(gltf.scene, file.name, '#d8c49e');
      URL.revokeObjectURL(url);
      closeSheets();
    });
  });

  document.getElementById('btn-export-png').addEventListener('click', () => {
    const helper = transformControls.getHelper();
    const wasVisible = helper.visible;
    helper.visible = false;
    renderer.render(scene, camera);
    const a = document.createElement('a');
    a.href = renderer.domElement.toDataURL('image/png');
    a.download = 'snowman-view.png';
    a.click();
    helper.visible = wasVisible;
  });

  document.getElementById('btn-export-glb').addEventListener('click', () => {
    new GLTFExporter().parse(
      snowmanGroup,
      (result) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([result], { type: 'model/gltf-binary' }));
        a.download = 'snowman.glb';
        a.click();
      },
      (err) => console.error('GLB Export Error:', err),
      { binary: true }
    );
  });

  document.getElementById('btn-reset-scene').addEventListener('click', () => {
    selectObject(null);
    while (snowmanGroup.children.length > 0) snowmanGroup.remove(snowmanGroup.children[0]);
    sceneObjects.length = 0;
    renderObjectList();
  });
}
