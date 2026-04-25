import { createHandModelEngine } from "./bootstrap.js";

/**
 * Debug launcher: this is the single file that wires everything together.
 * It expects a <canvas id="aslCanvas"></canvas> in the page.
 */
const canvas = document.getElementById("aslCanvas");

if (!canvas) {
  throw new Error("Missing #aslCanvas for hand-model debug entry.");
}

const engine = createHandModelEngine({ canvas });
engine.start();

// Expose globally for quick debugging in DevTools.
window.__aslHandModel = engine;
