const SHAPES = (() => {
  const t = (ry,rz,s0,s1,s2) => [ry,rz,s0,s1,s2];
  const f = (sp,s0,s1,s2) => [sp,s0,s1,s2];
  const w = (rx=0,ry=0,rz=0) => [rx,ry,rz];
  return {
    rest:{wrist:w(0,0,0),thumb:t(-30,15,15,15,8),index:f(4,12,15,8),middle:f(0,12,15,8),ring:f(-4,12,15,8),pinky:f(-7,12,15,8)},
    A:{wrist:w(),thumb:t(-35,5,10,8,5),index:f(0,82,90,70),middle:f(0,82,90,70),ring:f(0,82,90,70),pinky:f(0,82,90,70)},
    B:{wrist:w(),thumb:t(20,25,50,20,5),index:f(0,0,0,0),middle:f(0,0,0,0),ring:f(0,0,0,0),pinky:f(0,0,0,0)},
    C:{wrist:w(),thumb:t(-35,-10,15,12,8),index:f(12,45,55,30),middle:f(0,45,55,30),ring:f(-6,45,55,30),pinky:f(-10,48,58,35)},
    D:{wrist:w(),thumb:t(-15,0,50,40,20),index:f(0,0,0,0),middle:f(0,72,82,62),ring:f(-4,72,82,62),pinky:f(-7,72,82,62)},
    E:{wrist:w(),thumb:t(25,20,28,18,10),index:f(0,78,70,18),middle:f(0,78,70,18),ring:f(0,78,70,18),pinky:f(0,78,70,18)},
    F:{wrist:w(),thumb:t(-10,0,50,38,22),index:f(5,65,78,55),middle:f(10,0,0,0),ring:f(0,0,0,0),pinky:f(-8,0,0,0)},
    L:{wrist:w(),thumb:t(-70,0,0,0,0),index:f(0,0,0,0),middle:f(0,82,90,70),ring:f(0,82,90,70),pinky:f(0,82,90,70)},
    O:{wrist:w(),thumb:t(-20,0,32,22,18),index:f(8,52,65,45),middle:f(0,52,65,45),ring:f(-5,52,65,45),pinky:f(-10,52,65,45)},
    S:{wrist:w(),thumb:t(20,30,18,8,5),index:f(0,80,90,70),middle:f(0,80,90,70),ring:f(0,80,90,70),pinky:f(0,80,90,70)},
    U:{wrist:w(),thumb:t(15,10,15,10,5),index:f(-4,0,0,0),middle:f(4,0,0,0),ring:f(0,80,90,70),pinky:f(0,80,90,70)},
    V:{wrist:w(),thumb:t(15,10,15,10,5),index:f(-16,0,0,0),middle:f(16,0,0,0),ring:f(0,80,90,70),pinky:f(0,80,90,70)},
    W:{wrist:w(),thumb:t(20,20,22,15,5),index:f(-18,0,0,0),middle:f(0,0,0,0),ring:f(18,0,0,0),pinky:f(0,80,90,70)},
    X:{wrist:w(),thumb:t(15,10,15,10,5),index:f(0,45,82,28),middle:f(0,80,90,70),ring:f(0,80,90,70),pinky:f(0,80,90,70)},
    Y:{wrist:w(),thumb:t(-60,0,0,0,0),index:f(0,80,90,70),middle:f(0,80,90,70),ring:f(0,80,90,70),pinky:f(-8,0,0,0)},
  };
})();

const V = {
  sub: (a,b) => ({x:a.x-b.x, y:a.y-b.y, z:a.z-b.z}),
  dot: (a,b) => a.x*b.x + a.y*b.y + a.z*b.z,
  cross: (a,b) => ({x:a.y*b.z-a.z*b.y, y:a.z*b.x-a.x*b.z, z:a.x*b.y-a.y*b.x}),
  len: v => Math.sqrt(v.x*v.x + v.y*v.y + v.z*v.z),
  norm: v => { const l=V.len(v); return l>1e-6?{x:v.x/l,y:v.y/l,z:v.z/l}:{x:0,y:1,z:0}; },
  angle: (a,b) => { const d=Math.max(-1,Math.min(1,V.dot(V.norm(a),V.norm(b)))); return Math.acos(d)*180/Math.PI; },
};

function curlAngle(lm, i0, i1, i2) {
  const a = V.sub(lm[i1], lm[i0]);
  const b = V.sub(lm[i2], lm[i1]);
  return V.angle(a, b);
}

function spreadAngle(lm, mcpIdx, pipIdx, refMcp, refPip) {
  const finger = V.norm(V.sub(lm[pipIdx], lm[mcpIdx]));
  const ref    = V.norm(V.sub(lm[refPip], lm[refMcp]));
  const cross  = V.cross(ref, finger);
  return Math.asin(Math.max(-1, Math.min(1, V.len(cross)))) * 180 / Math.PI * (cross.z >= 0 ? 1 : -1);
}

function landmarksToShape(lm) {
  const palmUp    = V.norm(V.sub(lm[9], lm[0]));
  const palmRight = V.norm(V.sub(lm[17], lm[5]));
  const palmNorm  = V.norm(V.cross(palmUp, palmRight));
  const rx = Math.atan2(palmNorm.z, palmNorm.y) * 180/Math.PI;
  const ry = Math.atan2(palmNorm.x, palmNorm.z) * 180/Math.PI;
  const rz = Math.atan2(palmRight.y, palmRight.x) * 180/Math.PI;

  const tCurl0 = curlAngle(lm, 1, 2, 3);
  const tCurl1 = curlAngle(lm, 2, 3, 4);
  const thumbDir = V.norm(V.sub(lm[2], lm[1]));
  const tRy = Math.atan2(thumbDir.x, thumbDir.y) * 180/Math.PI;
  const tRz = Math.atan2(thumbDir.z, thumbDir.y) * 180/Math.PI;
  const tCurlBase = curlAngle(lm, 0, 1, 2);

  function fingerAngles(mcp, pip, dip, tip) {
    const s0 = curlAngle(lm, mcp-1 === 0 ? 0 : mcp, mcp, pip);  
    const s1 = curlAngle(lm, mcp, pip, dip);
    const s2 = curlAngle(lm, pip, dip, tip);
    const sp = spreadAngle(lm, mcp, pip, 9, 10);
    return [Math.round(sp), Math.round(s0), Math.round(s1), Math.round(s2)];
  }

  return {
    wrist: [Math.round(rx), Math.round(ry), Math.round(rz)],
    thumb: [Math.round(tRy), Math.round(tRz), Math.round(tCurlBase), Math.round(tCurl0), Math.round(tCurl1)],
    index:  fingerAngles(5,6,7,8),
    middle: fingerAngles(9,10,11,12),
    ring:   fingerAngles(13,14,15,16),
    pinky:  fingerAngles(17,18,19,20),
  };
}

function landmarksToPosition(lm) {
  const DEF = {x:1.25, y:0, z:0.6};
  const w = lm[0];
  return {
    x: DEF.x + (w.x - 0.5) * 3.0,
    y: DEF.y + (0.5 - w.y) * 3.0,
    z: DEF.z + (w.z || 0) * 2.0,
  };
}

function landmarksToRotation(lm) {
  const palmUp   = V.norm(V.sub(lm[9], lm[0]));
  const palmR    = V.norm(V.sub(lm[17], lm[5]));
  const palmN    = V.norm(V.cross(palmUp, palmR));
  return {
    rx: Math.round(Math.atan2(-palmN.z, palmN.y) * 180/Math.PI),
    ry: Math.round(Math.atan2(palmR.z, palmR.x) * 180/Math.PI),
    rz: Math.round(Math.atan2(palmUp.x, palmUp.y) * 180/Math.PI),
  };
}

function shapeDistance(a, b) {
  let d = 0;
  for (let i=0;i<3;i++) d += (a.wrist[i]-b.wrist[i])**2 * 0.3;
  for (let i=0;i<5;i++) d += (a.thumb[i]-b.thumb[i])**2;
  for (const f of ['index','middle','ring','pinky']) {
    for (let i=0;i<4;i++) d += (a[f][i]-b[f][i])**2;
  }
  return Math.sqrt(d);
}

function findClosestShape(shape) {
  let best = null, bestDist = Infinity;
  for (const [name, ref] of Object.entries(SHAPES)) {
    const d = shapeDistance(shape, ref);
    if (d < bestDist) { bestDist = d; best = name; }
  }
  return {name: best, distance: bestDist, score: Math.max(0, 100 - bestDist)};
}

const recorder = {
  isRecording: false,
  frames: [],
  startTime: 0,
  frameInterval: null,
};

const $ = id => document.getElementById(id);
const dom = {};

function cacheDom() {
  ['webcam','overlay','btnCamera','btnRecord','btnExport','btnCopy',
   'signLabel','statusDot','statusText','cameraBadge','fpsCounter',
   'recIndicator','closestShape','matchScore','handCount','wristAngles',
   'frameCount','duration','keyframeCount','progressFill','exportOutput'
  ].forEach(id => dom[id] = $(id));
}

let hands = null;
let camera = null;
let cameraRunning = false;
let lastResults = null;
let fpsFrames = 0, fpsLast = performance.now();

function initMediaPipe() {
  hands = new Hands({
    locateFile: file => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
  });
  hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.5,
  });
  hands.onResults(onResults);
  setStatus('ready', 'Ready — start camera');
}

function setStatus(cls, text) {
  dom.statusDot.className = 'status-dot ' + (cls||'');
  dom.statusText.textContent = text;
}

function onResults(results) {
  lastResults = results;


  fpsFrames++;
  const now = performance.now();
  if (now - fpsLast >= 1000) {
    dom.fpsCounter.textContent = fpsFrames + ' FPS';
    fpsFrames = 0;
    fpsLast = now;
  }

  const canvas = dom.overlay;
  const ctx = canvas.getContext('2d');
  canvas.width = dom.webcam.videoWidth || 640;
  canvas.height = dom.webcam.videoHeight || 480;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);

  if (results.image) {
    ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
  }

  const numHands = results.multiHandLandmarks ? results.multiHandLandmarks.length : 0;
  dom.handCount.textContent = numHands;

  if (results.multiHandLandmarks) {
    for (const landmarks of results.multiHandLandmarks) {
      drawConnectors(ctx, landmarks, HAND_CONNECTIONS, {color: 'rgba(6,182,212,0.5)', lineWidth: 2});
      drawLandmarks(ctx, landmarks, {color: 'rgba(59,130,246,0.8)', lineWidth: 1, radius: 3});
    }
  }

  ctx.restore();

  if (numHands > 0) {
    const lm = results.multiHandLandmarks[0];
    const shape = landmarksToShape(lm);
    const match = findClosestShape(shape);
    dom.closestShape.textContent = match.name;
    dom.matchScore.textContent = match.score.toFixed(0) + '%';
    dom.matchScore.style.color = match.score > 60 ? 'var(--accent-green)' : match.score > 30 ? 'var(--accent-amber)' : 'var(--accent-red)';
    dom.wristAngles.textContent = `rx:${shape.wrist[0]} ry:${shape.wrist[1]} rz:${shape.wrist[2]}`;
  } else {
    dom.closestShape.textContent = '—';
    dom.matchScore.textContent = '—';
    dom.matchScore.style.color = '';
    dom.wristAngles.textContent = '—';
  }

  if (recorder.isRecording && numHands > 0) {
    captureFrame(results);
  }
}

function captureFrame(results) {
  const elapsed = (performance.now() - recorder.startTime) / 1000;

  for (let h = 0; h < results.multiHandLandmarks.length; h++) {
    const lm = results.multiHandLandmarks[h];
    const handedness = results.multiHandedness[h].label;
    const isRight = handedness === 'Right';

    recorder.frames.push({
      time: elapsed,
      hand: isRight ? 'right' : 'left',
      shape: landmarksToShape(lm),
      pos: landmarksToPosition(lm),
      rot: landmarksToRotation(lm),
    });
  }

  dom.frameCount.textContent = recorder.frames.length;
  dom.duration.textContent = elapsed.toFixed(1) + 's';
}

function startRecording() {
  recorder.frames = [];
  recorder.startTime = performance.now();
  recorder.isRecording = true;

  dom.btnRecord.innerHTML = '<span class="btn-icon">⏹</span> Stop Recording';
  dom.btnRecord.classList.add('recording');
  dom.recIndicator.classList.add('active');
  dom.statusDot.className = 'status-dot recording';
  dom.statusText.textContent = 'Recording…';
  dom.frameCount.textContent = '0';
  dom.duration.textContent = '0.0s';
  dom.keyframeCount.textContent = '0';
  dom.progressFill.style.width = '0%';
  dom.btnExport.disabled = true;
}

function stopRecording() {
  recorder.isRecording = false;

  dom.btnRecord.innerHTML = '<span class="btn-icon">⏺</span> Start Recording';
  dom.btnRecord.classList.remove('recording');
  dom.recIndicator.classList.remove('active');
  setStatus('ready', `Captured ${recorder.frames.length} frames`);
  dom.btnExport.disabled = recorder.frames.length === 0;
  dom.progressFill.style.width = '100%';


  processKeyframes();
}


function processKeyframes() {
  if (recorder.frames.length === 0) return;


  const rightFrames = recorder.frames.filter(f => f.hand === 'right');
  const leftFrames  = recorder.frames.filter(f => f.hand === 'left');

  const processHand = (frames) => {
    if (frames.length === 0) return [];

    const keyframes = [];
    let lastShape = null;
    const sampleInterval = 0.15;
    let nextSample = 0;

    for (const frame of frames) {
      if (frame.time < nextSample && lastShape !== null) continue;
      nextSample = frame.time + sampleInterval;

      const match = findClosestShape(frame.shape);
      const shapeName = match.score > 25 ? match.name : 'rest';


      if (lastShape === shapeName && keyframes.length > 0) {
        const prev = keyframes[keyframes.length - 1];
        const posDiff = Math.sqrt(
          (frame.pos.x - prev.pos.x)**2 +
          (frame.pos.y - prev.pos.y)**2 +
          (frame.pos.z - prev.pos.z)**2
        );
        if (posDiff < 0.15) continue;
      }

      keyframes.push({
        time: frame.time,
        shape: shapeName,
        pos: {x: +frame.pos.x.toFixed(2), y: +frame.pos.y.toFixed(2), z: +frame.pos.z.toFixed(2)},
        rot: frame.rot,
      });
      lastShape = shapeName;
    }


    for (let i = 0; i < keyframes.length; i++) {
      if (i < keyframes.length - 1) {
        keyframes[i].dur = +(keyframes[i+1].time - keyframes[i].time).toFixed(2);
      } else {
        keyframes[i].dur = 0.25;
      }

      keyframes[i].dur = Math.max(0.1, Math.min(1.0, keyframes[i].dur));
    }

    return keyframes;
  };

  const kfR = processHand(rightFrames);
  const kfL = processHand(leftFrames);

  recorder.keyframesR = kfR;
  recorder.keyframesL = kfL;
  dom.keyframeCount.textContent = kfR.length + kfL.length;
}


function exportSign() {
  const label = (dom.signLabel.value || 'CUSTOM')
    .toUpperCase().replace(/\s+/g, '_').replace(/[^A-Z0-9_]/g, '');

  if (!label) { dom.signLabel.focus(); return; }

  const kfR = recorder.keyframesR || [];
  const kfL = recorder.keyframesL || [];
  const DEF_R = {x:1.25, y:0, z:0.6};

  const hasBoth = kfR.length > 0 && kfL.length > 0;


  const fmtKfR = kf => {
    const px = +(kf.pos.x - DEF_R.x).toFixed(1);
    const py = +(kf.pos.y - DEF_R.y).toFixed(1);
    const pz = +(kf.pos.z - DEF_R.z).toFixed(1);
    return `      kf("${kf.shape}", ${px}, ${py}, ${pz}, ${kf.rot.rx}, ${kf.rot.ry}, ${kf.rot.rz}, ${kf.dur})`;
  };


  const fmtKfL = kf => {
    const lines = [
      `      {`,
      `        shape: "${kf.shape}",`,
      `        pos: { x: ${kf.pos.x}, y: ${kf.pos.y}, z: ${kf.pos.z} },`,
      `        rot: { rx: d(${kf.rot.rx}), ry: d(${kf.rot.ry}), rz: d(${kf.rot.rz}) },`,
      `        dur: ${kf.dur},`,
      `      }`,
    ];
    return lines.join('\n');
  };

  let output = '';

  if (hasBoth) {
    output += `  signs.${label} = {\n`;
    output += `    hand: "both",\n`;
    output += `    framesR: [\n`;
    output += kfR.map(fmtKfR).join(',\n') + ',\n';
    output += `    ],\n`;
    output += `    framesL: [\n`;
    output += kfL.map(fmtKfL).join(',\n') + ',\n';
    output += `    ],\n`;
    output += `  };\n`;
  } else if (kfR.length > 0) {
    output += `  signs.${label} = {\n`;
    output += `    hand: "right",\n`;
    output += `    frames: [\n`;
    output += kfR.map(fmtKfR).join(',\n') + ',\n';
    output += `    ],\n`;
    output += `  };\n`;
  } else if (kfL.length > 0) {
    output += `  signs.${label} = {\n`;

    output += `    hand: "right",\n`;
    output += `    frames: [\n`;
    output += kfL.map(fmtKfL).join(',\n') + ',\n';
    output += `    ],\n`;
    output += `  };\n`;
  } else {
    output = '// No keyframes captured. Record a gesture first.';
  }

  output += `\n  "${label.toLowerCase()}": "${label}",\n`;

  dom.exportOutput.querySelector('code').textContent = output;
  dom.btnCopy.disabled = false;
}


async function toggleCamera() {
  if (cameraRunning) {
    if (camera) camera.stop();
    cameraRunning = false;
    dom.btnCamera.innerHTML = '<span class="btn-icon">📷</span> Start Camera';
    dom.cameraBadge.classList.remove('hidden');
    dom.fpsCounter.classList.remove('visible');
    dom.btnRecord.disabled = true;
    setStatus('', 'Camera stopped');
    return;
  }

  try {
    setStatus('', 'Starting camera…');
    dom.cameraBadge.textContent = 'LOADING…';

    camera = new Camera(dom.webcam, {
      onFrame: async () => {
        await hands.send({image: dom.webcam});
      },
      width: 640,
      height: 480,
      facingMode: 'user',
    });
    await camera.start();

    cameraRunning = true;
    dom.btnCamera.innerHTML = '<span class="btn-icon">📷</span> Stop Camera';
    dom.cameraBadge.classList.add('hidden');
    dom.fpsCounter.classList.add('visible');
    dom.btnRecord.disabled = false;
    setStatus('ready', 'Camera active — detecting hands');
  } catch (err) {
    console.error('Camera error:', err);
    setStatus('', 'Camera error: ' + err.message);
    dom.cameraBadge.textContent = 'CAMERA ERROR';
  }
}


function init() {
  cacheDom();
  initMediaPipe();

  dom.btnCamera.addEventListener('click', toggleCamera);

  dom.btnRecord.addEventListener('click', () => {
    if (recorder.isRecording) stopRecording();
    else startRecording();
  });

  dom.btnExport.addEventListener('click', exportSign);

  dom.btnCopy.addEventListener('click', () => {
    const text = dom.exportOutput.querySelector('code').textContent;
    navigator.clipboard.writeText(text).then(() => {
      dom.btnCopy.textContent = '✅ Copied!';
      setTimeout(() => { dom.btnCopy.textContent = '📋 Copy'; }, 1500);
    });
  });


  dom.signLabel.addEventListener('input', () => {
    dom.signLabel.value = dom.signLabel.value.toUpperCase().replace(/\s+/g, '_').replace(/[^A-Z0-9_]/g, '');
  });
}

document.addEventListener('DOMContentLoaded', init);
