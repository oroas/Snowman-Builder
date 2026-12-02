import {
  buildStarterSnowman,
  startRenderLoop,
  selectObject,
  setTransformMode,
  transformControls,
  sceneObjects,
  selectedId,
} from './scene.js';
import { initSketch2D } from './sketch2d.js';
import { initPartsAndIO } from './parts-io.js';
import { initMagnetDock } from './magnet-dock.js';

function openSheet(id) {
  document.querySelectorAll('.sheet').forEach((s) => s.classList.add('hidden'));
  if (id) document.getElementById(id).classList.remove('hidden');
}

document.querySelectorAll('.close-sheet[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => openSheet(null));
});

document.getElementById('btn-open-canvas').addEventListener('click', () => openSheet('sheet-canvas'));
document.getElementById('btn-open-parts').addEventListener('click', () => openSheet('sheet-parts'));
document.getElementById('btn-objects').addEventListener('click', () => openSheet('sheet-objects'));

document.getElementById('mode-translate').addEventListener('click', () => setTransformMode('translate'));
document.getElementById('mode-scale').addEventListener('click', () => setTransformMode('scale'));
document.getElementById('mode-rotate').addEventListener('click', () => setTransformMode('rotate'));
document.getElementById('btn-deselect').addEventListener('click', () => selectObject(null));

document.getElementById('btn-toggle-transform').addEventListener('click', () => {
  if (!selectedId && sceneObjects.length > 0) {
    selectObject(sceneObjects[sceneObjects.length - 1].id);
  } else {
    const modes = ['translate', 'scale', 'rotate'];
    const next = modes[(modes.indexOf(transformControls.mode) + 1) % modes.length];
    setTransformMode(next);
  }
});

buildStarterSnowman();
initSketch2D(() => openSheet(null));
initPartsAndIO(() => openSheet(null));
initMagnetDock();
startRenderLoop();
