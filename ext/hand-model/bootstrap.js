import { SHAPES } from "./data/shapes.js";
import { HandRig } from "./hand-rig.js";
import { AnimPlayer } from "./anim-player.js";

/**
 * Single debug entry for the portable hand model runtime.
 *
 * Usage:
 *   const engine = createHandModelEngine({ canvas: document.querySelector('canvas') });
 *   engine.playWord("HELLO");
 *
 * Requires global THREE on window.
 */
export function createHandModelEngine({ canvas, getUserSigns = () => ({}) }) {
  const THREE = window.THREE;
  if (!THREE) {
    throw new Error("THREE is required on window for hand-model runtime.");
  }
  if (!canvas) {
    throw new Error("A canvas element is required.");
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.01, 100);
  camera.position.set(0, 0.5, 6.5);
  camera.lookAt(0, 0.3, 0);

  scene.add(new THREE.AmbientLight(0x1a1a33, 1.2));

  const key = new THREE.DirectionalLight(0x6699ff, 2.5);
  key.position.set(0, 3, 4);
  scene.add(key);

  const fillR = new THREE.PointLight(0x00ffff, 1.8, 12);
  fillR.position.set(2, 1, 3);
  scene.add(fillR);

  const fillL = new THREE.PointLight(0x4444ff, 1.2, 12);
  fillL.position.set(-2, 1, 3);
  scene.add(fillL);

  const rimLight = new THREE.DirectionalLight(0x003366, 1.0);
  rimLight.position.set(0, -2, -3);
  scene.add(rimLight);

  scene.fog = new THREE.FogExp2(0x03040f, 0.12);

  const rightHand = new HandRig(scene, true);
  const leftHand = new HandRig(scene, false);
  const player = new AnimPlayer(rightHand, leftHand, getUserSigns);
  let handScale = 1;

  function applyHandScale() {
    rightHand.root.scale.setScalar(handScale);
    leftHand.root.scale.setScalar(handScale);
  }

  function resize() {
    const wrap = canvas.parentElement || canvas;
    const w = wrap.clientWidth || 640;
    const h = wrap.clientHeight || 360;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  let rafId = null;
  let prevTime = performance.now();
  let camSwayT = 0;

  function frame() {
    rafId = requestAnimationFrame(frame);

    const now = performance.now();
    const dt = Math.min((now - prevTime) / 1000, 0.05);
    prevTime = now;

    camSwayT += dt * 0.3;
    camera.position.y = 0.5 + Math.sin(camSwayT) * 0.03;
    camera.lookAt(0, 0.3, 0);

    fillR.intensity = 1.6 + Math.sin(now * 0.002) * 0.3;
    fillL.intensity = 1.0 + Math.sin(now * 0.0015 + 1) * 0.2;

    player.update(dt);
    renderer.render(scene, camera);
  }

  function start() {
    resize();
    if (rafId == null) frame();
  }

  function stop() {
    if (rafId != null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    player.stop();
  }

  function playWord(key) {
    player.stop();
    player.enqueue([{ type: "word", key, src: key.toLowerCase() }]);
  }

  function playLetter(letter) {
    player.stop();
    player.enqueue([{ type: "fingerspell", word: letter, src: letter }]);
  }

  function playTokens(tokens) {
    player.stop();
    player.enqueue(tokens);
  }

  function applyPose(shapeName) {
    const shape = SHAPES[shapeName] || SHAPES.rest;
    rightHand.applyPose(shape, 1);
  }

  function setSpeed(speed) {
    player.speed = speed;
  }

  function setHandScale(scale) {
    handScale = Math.max(0.5, Math.min(2.0, scale));
    applyHandScale();
  }

  function destroy() {
    stop();
    window.removeEventListener("resize", resize);
    renderer.dispose();
  }

  window.addEventListener("resize", resize);

  return {
    start,
    stop,
    resize,
    destroy,
    playWord,
    playLetter,
    playTokens,
    applyPose,
    setSpeed,
    setHandScale,
    player,
    scene,
    camera,
    renderer,
  };
}
