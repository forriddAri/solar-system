import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import './style.css';


// Scene
const scene = new THREE.Scene();

//textures
const textureLoader = new THREE.TextureLoader();

const mercuryTexture = textureLoader.load('/textures/mercury.jpg');
const venusTexture   = textureLoader.load('/textures/venus.jpg');
const venusAtmoTexture   = textureLoader.load('/textures/venus-atmo.jpg');
const earthTexture   = textureLoader.load('/textures/earth.jpg');
const marsTexture    = textureLoader.load('/textures/mars.jpg');
const jupiterTexture = textureLoader.load('/textures/jupiter.jpg');
const saturnTexture  = textureLoader.load('/textures/saturn.jpg');
const ringTexture = textureLoader.load('/textures/saturn-ring.jpg');
const uranusTexture  = textureLoader.load('/textures/uranus.jpg');
const neptuneTexture = textureLoader.load('/textures/neptune.jpg');

// STARFIELD
const starCount = 10000;
const starGeometry = new THREE.BufferGeometry();
const starPositions = new Float32Array(starCount * 3);
const starColors = new Float32Array(starCount * 3);

const palette = [new THREE.Color(0xffffff), new THREE.Color(0xfff4e5), new THREE.Color(0xcad9ff)];

for (let i = 0; i < starCount; i++) {
  const i3 = i * 3;
  starPositions[i3]     = (Math.random() - 0.5) * 3000;
  starPositions[i3 + 1] = (Math.random() - 0.5) * 3000;
  starPositions[i3 + 2] = (Math.random() - 0.5) * 3000;

  // Random star color
  const color = palette[Math.floor(Math.random() * palette.length)];
  starColors[i3]     = color.r;
  starColors[i3 + 1] = color.g;
  starColors[i3 + 2] = color.b;
}

starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

const starMaterial = new THREE.PointsMaterial({
  size: 1.2,
  vertexColors: true,
  blending: THREE.AdditiveBlending,  // makes them glow a bit
  transparent: true
});

const stars = new THREE.Points(starGeometry, starMaterial);
scene.add(stars);


// Camera
let focusedPlanet = null;
const followOffset = new THREE.Vector3(2, 1, 2);
const worldPos = new THREE.Vector3();   // <— FIX for the error
const desiredPos = new THREE.Vector3();
const _tmp = new THREE.Vector3();         // reusable temp vector to avoid GC

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);


// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  1.3,   // strength (try 1.0–2.0)
  0.6,   // radius (spread)
  0.2    // threshold (what counts as “bright”)
);
composer.addPass(bloomPass);


function addOutline(planet, color = 0xffffff) {
  const scale = 1.02; 
  const outlineGeometry = planet.geometry.clone();
  const outlineMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.25,
    side: THREE.BackSide,
    depthWrite: false, // keeps it from blocking light
  });
  const outline = new THREE.Mesh(outlineGeometry, outlineMaterial);
  outline.scale.multiplyScalar(scale);
  planet.add(outline);
  return outline;
}

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 2;
controls.maxDistance = 80;

// orbit lines
const orbitLines = [];
function createOrbitLine(radius) {
  const curve = new THREE.EllipseCurve(
    0, 0,
    radius, radius,
    0, 2 * Math.PI,
    false,
    0
  );

  const points = curve.getPoints(256);
  const geometry = new THREE.BufferGeometry().setFromPoints(points);

  const material = new THREE.LineBasicMaterial({
    color: 0x4444aa,
    transparent: true,
    opacity: 0.6
  });

  const line = new THREE.LineLoop(geometry, material);
  line.rotation.x = Math.PI / 2; // make it flat like a real orbit

  return line;
}



// Sun setup (before tuning intensity)
const geometry = new THREE.SphereGeometry(1, 32, 32);
const material = new THREE.MeshBasicMaterial({ color: 0xffff00 });
const sun = new THREE.Mesh(geometry, material);
const sunLight = new THREE.PointLight(0xffffff, 12, 400);
sunLight.position.set(0, 0, 0);
sunLight.castShadow = true;
sun.material.color.setHex(0xffffaa);
scene.add(sunLight);
scene.add(sun);

// Now tweak values safely
bloomPass.strength = 1.0;
bloomPass.radius = 0.6;
bloomPass.threshold = 0.25;
sunLight.intensity = 3.5;

const distances = {
  sun:     0,
  mercury: 2,
  venus:   3,
  earth:   4.5,
  mars:    6,
  jupiter: 9,
  saturn:  12,
  uranus:  15,
  neptune: 18
};



// Mercury
const mercuryOrbit = new THREE.Object3D();
scene.add(mercuryOrbit);
const mercury = new THREE.Mesh(
  new THREE.SphereGeometry(0.2, 32, 32),
  new THREE.MeshStandardMaterial({ map: mercuryTexture })
);
mercury.position.set(distances.mercury, 0, 0);
mercuryOrbit.add(mercury);
addOutline(mercury);
const mercuryOrbitLine = createOrbitLine(distances.mercury);
scene.add(mercuryOrbitLine);
orbitLines.push(mercuryOrbitLine);

// Venus
const venusOrbit = new THREE.Object3D();
scene.add(venusOrbit);
const venus = new THREE.Mesh(
  new THREE.SphereGeometry(0.35, 32, 32),
  new THREE.MeshStandardMaterial({ map: venusTexture })
);
venus.position.set(distances.venus, 0, 0);
venusOrbit.add(venus);
addOutline(venus);
const venusOrbitLine = createOrbitLine(distances.venus);
scene.add(venusOrbitLine);
orbitLines.push(venusOrbitLine);

// --- VENUS ATMOSPHERE ---
const atmosphereGeometry = new THREE.SphereGeometry(0.38, 32, 32); // slightly larger than Venus
const atmosphereMaterial = new THREE.MeshStandardMaterial({
  map: venusAtmoTexture,  // optional if you have a texture
  transparent: true,
  opacity: 0.7,
  side: THREE.DoubleSide,
});
const venusAtmosphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
venus.add(venusAtmosphere);

// Earth
const earthOrbit = new THREE.Object3D();
scene.add(earthOrbit);
const earth = new THREE.Mesh(
  new THREE.SphereGeometry(0.4, 32, 32),
  new THREE.MeshStandardMaterial({ map: earthTexture })
);
earth.position.set(distances.earth, 0, 0);
earthOrbit.add(earth);
addOutline(earth);
const earthOrbitLine = createOrbitLine(distances.earth);
scene.add(earthOrbitLine);
orbitLines.push(earthOrbitLine);

// Mars
const marsOrbit = new THREE.Object3D();
scene.add(marsOrbit);
const mars = new THREE.Mesh(
  new THREE.SphereGeometry(0.3, 32, 32),
  new THREE.MeshStandardMaterial({ map: marsTexture })
);
mars.position.set(distances.mars, 0, 0);
marsOrbit.add(mars);
addOutline(mars);
const marsOrbitLine = createOrbitLine(distances.mars);
scene.add(marsOrbitLine);
orbitLines.push(marsOrbitLine);

// Jupiter
const jupiterOrbit = new THREE.Object3D();
scene.add(jupiterOrbit);
const jupiter = new THREE.Mesh(
  new THREE.SphereGeometry(0.9, 32, 32),
  new THREE.MeshStandardMaterial({ map: jupiterTexture })
);
jupiter.position.set(distances.jupiter, 0, 0);
jupiterOrbit.add(jupiter);
addOutline(jupiter);
const jupiterOrbitLine = createOrbitLine(distances.jupiter);
scene.add(jupiterOrbitLine);
orbitLines.push(jupiterOrbitLine);


// Saturn
const saturnOrbit = new THREE.Object3D();
scene.add(saturnOrbit);
const saturn = new THREE.Mesh(
  new THREE.SphereGeometry(0.75, 32, 32),
  new THREE.MeshStandardMaterial({ map: saturnTexture })
);
saturn.position.set(distances.saturn, 0, 0);
saturnOrbit.add(saturn);
addOutline(saturn);
const saturnOrbitLine = createOrbitLine(distances.saturn);
scene.add(saturnOrbitLine);
orbitLines.push(saturnOrbitLine);

// --- SATURN RINGS (bands go around) ---
const innerRadius = 0.9;
const outerRadius = 1.4;
const segments = 256;

const ringGeometry = new THREE.RingGeometry(innerRadius, outerRadius, segments);

// ✅ Proper UVs: texture wraps AROUND (not towards center)
const pos = ringGeometry.attributes.position;
const uv = new Float32Array(pos.count * 2);

for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i);
  const y = pos.getY(i);
  const angle = Math.atan2(y, x);
  const radius = Math.sqrt(x * x + y * y);

  // Swap angle ↔ radius mapping for circular band look
  const u = (radius - innerRadius) / (outerRadius - innerRadius); // horizontal = radial distance
  const v = (angle + Math.PI) / (2 * Math.PI); // vertical = angle around
  uv[i * 2] = u;
  uv[i * 2 + 1] = v;
}

ringGeometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));


ringTexture.wrapS = THREE.RepeatWrapping;
ringTexture.wrapT = THREE.RepeatWrapping;
ringTexture.center.set(0.5, 0.5);

const ringMaterial = new THREE.MeshStandardMaterial({
  map: ringTexture,
  transparent: true,
  side: THREE.DoubleSide,
});

const saturnRings = new THREE.Mesh(ringGeometry, ringMaterial);
saturnRings.rotation.x = Math.PI / 2.3;
saturn.add(saturnRings);


// Uranus
const uranusOrbit = new THREE.Object3D();
scene.add(uranusOrbit);
const uranus = new THREE.Mesh(
  new THREE.SphereGeometry(0.55, 32, 32),
  new THREE.MeshStandardMaterial({ map: uranusTexture })
);
uranus.position.set(distances.uranus, 0, 0);
uranusOrbit.add(uranus);
addOutline(uranus);
const uranusOrbitLine = createOrbitLine(distances.uranus);
scene.add(uranusOrbitLine);
orbitLines.push(uranusOrbitLine);

// Neptune
const neptuneOrbit = new THREE.Object3D();
scene.add(neptuneOrbit);
const neptune = new THREE.Mesh(
  new THREE.SphereGeometry(0.5, 32, 32),
  new THREE.MeshStandardMaterial({ map: neptuneTexture })
);
neptune.position.set(distances.neptune, 0, 0);
neptuneOrbit.add(neptune);
addOutline(neptune);
const neptuneOrbitLine = createOrbitLine(distances.neptune);
scene.add(neptuneOrbitLine);
orbitLines.push(neptuneOrbitLine);

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// light
const ambientLight = new THREE.AmbientLight(0x404060, 0.15);
scene.add(ambientLight);
scene.fog = new THREE.FogExp2(0x000015, 0.000001);  
let speedMultiplier = 1;

// Loop
function animate() {
  requestAnimationFrame(animate);
  controls.update();
if (focusedPlanet) {
  focusedPlanet.getWorldPosition(worldPos);
  controls.target.lerp(worldPos, 0.2);  // smooth orbit target
}
  renderer.render(scene, camera);
  composer.render();

 mercuryOrbit.rotation.y += 0.0045  * speedMultiplier; mercury.rotation.y += 0.02  * speedMultiplier;
  venusOrbit.rotation.y   += 0.0025  * speedMultiplier; venus.rotation.y   += 0.005 * speedMultiplier;
  earthOrbit.rotation.y   += 0.0012  * speedMultiplier; earth.rotation.y   += 0.04  * speedMultiplier; earthOrbit.rotation.x = 0.05;
  marsOrbit.rotation.y    += 0.0009  * speedMultiplier; mars.rotation.y    += 0.03  * speedMultiplier; marsOrbit.rotation.x = -0.04;
  jupiterOrbit.rotation.y += 0.0004  * speedMultiplier; jupiter.rotation.y += 0.05  * speedMultiplier; jupiterOrbit.rotation.x = 0.03;
  saturnOrbit.rotation.y  += 0.0003  * speedMultiplier; saturn.rotation.y  += 0.04  * speedMultiplier; saturnOrbit.rotation.x = -0.02;
  uranusOrbit.rotation.y  += 0.0002  * speedMultiplier; uranus.rotation.y  += 0.03  * speedMultiplier;
  neptuneOrbit.rotation.y += 0.00015 * speedMultiplier; neptune.rotation.y += 0.03  * speedMultiplier;
}
animate();

const input  = document.getElementById('console-input');
const output = document.getElementById('console-output');
venusAtmosphere.material.opacity = 0.45 + Math.sin(Date.now() * 0.001) * 0.05;

function appendMiniLine(text) {
  const miniOut = document.getElementById('mini-output');
  if (!miniOut) return;

  if (!miniOut.dataset.initialized) {
    miniOut.textContent = '';
    miniOut.dataset.initialized = 'true';
  }

  const line = document.createElement('div');
  line.textContent = text;
  miniOut.appendChild(line);

  // Keep enough history so full help output remains visible.
  const maxLines = 80;
  while (miniOut.childElementCount > maxLines) {
    miniOut.removeChild(miniOut.firstElementChild);
  }

  miniOut.scrollTop = miniOut.scrollHeight;
}

function appendMiniMessage(msg, prefix = '> ') {
  const lines = String(msg).replace(/\r/g, '').split('\n');

  lines.forEach((raw, index) => {
    const content = raw.trimEnd();
    if (!content.trim()) return;
    appendMiniLine(`${index === 0 ? prefix : '  '}${content}`);
  });
}

function logToConsole(msg) {
  const output = document.getElementById('console-output');

  // Create a new line element for the popup console
  const line = document.createElement('div');
  line.textContent = `> ${msg}`;
  output.appendChild(line);

  // Auto-scroll to bottom
  output.scrollTop = output.scrollHeight;

  // Keep mini console output on explicit line boundaries.
  appendMiniMessage(msg, '> ');
}

input.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const cmd = input.value.trim().toLowerCase();
    input.value = '';
    if (cmd) appendMiniMessage(cmd, '$ ');
    handleCommand(cmd);
  }
});

function handleCommand(cmd) {
  const parts = cmd.split(/\s+/);
  const main  = parts[0];
  const arg   = parts[1];

  switch (main) {
  case 'help':
  logToConsole(
  `🪐 Available Commands
  ────────────────────────────
  help ......................... Show this help menu
  list ......................... List all planets
  focus [planet] ............... Follow a planet (sun, earth, saturn…)
  unfocus ....................... Stop following
  speed [num] .................. Set orbit speed (e.g., speed 2)
  pause / resume ............... Control planetary motion
  console open ................. Open the big console panel
  toggle outlines ............... Toggle planet outlines
  toggle orbits ................. Toggle orbit path lines
  clear ........................ Clear console

  💡 Lighting Controls:
  light sun [value] ............ Sun brightness (recommended: 2–5)
  light ambient [value] ........ Ambient brightness (0.05–0.5)
  light bloom [value] .......... Bloom/glow strength (0.5–2)

  ✨ Presets:
  preset cinematic .............. Soft, dramatic, glowing
  preset bright ................. Clear, high-visibility
  preset dark ................... Deep space, minimal light
  preset rings .................. Best visibility for Saturn's rings
  `
  );
  break;

  

  case 'light': {
  const target = parts[1];
  const value  = parseFloat(parts[2]);

  if (!target || isNaN(value)) {
    logToConsole('Usage: light [sun|ambient|bloom] [value]');
    break;
  }

  if (target === 'sun') {
    sunLight.intensity = value;
    logToConsole(`🔆 Sun light set to ${value}`);
  }
  else if (target === 'ambient') {
    ambientLight.intensity = value;
    logToConsole(`🌌 Ambient light set to ${value}`);
  }
  else if (target === 'bloom') {
    bloomPass.strength = value;
    logToConsole(`✨ Bloom strength set to ${value}`);
  }
  else {
    logToConsole('Unknown light target. Use: sun, ambient, bloom');
  }

  break;
}

case 'preset': {
    const preset = parts[1];

    if (!preset) {
        logToConsole('Usage: preset [cinematic|bright|dark|rings]');
        break;
    }

    switch (preset) {
      case 'cinematic':
        sunLight.intensity = 3.2;
        ambientLight.intensity = 0.15;
        bloomPass.strength = 1.4;
        logToConsole('🎥 Cinematic preset applied.');
        break;

      case 'bright':
        sunLight.intensity = 4.5;
        ambientLight.intensity = 0.3;
        bloomPass.strength = 1.0;
        logToConsole('🔆 Bright preset applied.');
        break;

      case 'dark':
        sunLight.intensity = 2.0;
        ambientLight.intensity = 0.05;
        bloomPass.strength = 1.8;
        logToConsole('🌑 Dark space preset applied.');
        break;

      case 'rings':
        sunLight.intensity = 4.0;
        ambientLight.intensity = 0.25;
        bloomPass.strength = 0.6;
        logToConsole('💍 Ring-optimized lighting applied.');
        break;

      default:
        logToConsole('Unknown preset. Choose: cinematic, bright, dark, rings');
    }
    break;
}


  case 'focus': {
    if (!arg) { logToConsole('Usage: focus [planet]'); break; }
    const p = getPlanet(arg);
    if (!p) { logToConsole(`❌ Planet "${arg}" not found`); break; }
    focusedPlanet = p;
    // get current world position of the planet
    p.getWorldPosition(worldPos);
    // snap camera and target immediately
    controls.target.copy(worldPos);
    camera.position.lerp(worldPos.clone().add(new THREE.Vector3(4, 2, 4)), 0.5);
    logToConsole(`🎯 Following ${arg}. Type "unfocus" to stop.`);
    break;
  }

  case 'unfocus':
  focusedPlanet = null;
  logToConsole('🧭 Stopped following.');
  break;

  case 'toggle':
  if (arg === 'outlines') {
    const visible = !earth.children[0].visible;
    [mercury, venus, earth, mars, jupiter, saturn, uranus, neptune].forEach(p => {
      p.children[0].visible = visible; 
    });
    logToConsole(`🧩 Outlines ${visible ? 'enabled' : 'disabled'}.`);
  } 
  
  else if (arg === 'orbits') {
    const visible = !orbitLines[0].visible;
    orbitLines.forEach(o => o.visible = visible);
    logToConsole(`🌀 Orbit lines ${visible ? 'shown' : 'hidden'}.`);
  } 
  
  else {
    logToConsole('Usage: toggle [outlines|orbits]');
  }
  break;



  case 'speed':
    if (!arg || isNaN(arg)) {
      logToConsole('Usage: speed [number]');
    } else {
      speedMultiplier = parseFloat(arg);
      logToConsole(`⏩ Speed set to ${speedMultiplier}x`);
    }
    break;

  case 'pause':
    speedMultiplier = 0;
    logToConsole('⏸️ Animation paused.');
    break;

  case 'resume':
    if (speedMultiplier === 0) {
      speedMultiplier = 1;
      logToConsole('▶️ Animation resumed.');
    } else {
      logToConsole('Animation is already running.');
    }
    break;

  case 'toggle':
    if (arg === 'outlines') {
      const visible = !earth.children[0].visible;
      [mercury, venus, earth, mars, jupiter, saturn, uranus, neptune].forEach(p => {
        p.children[0].visible = visible; 
      });
      logToConsole(`🧩 Outlines ${visible ? 'enabled' : 'disabled'}.`);
    } else {
      logToConsole('Usage: toggle outlines');
    }
    break;

  case 'console':
  case 'panel': {
    const action = (arg || 'toggle').toLowerCase();
    if (action === 'open' || action === 'show') {
      setConsoleVisible(true);
      logToConsole('🪟 Console opened.');
    } else if (action === 'close' || action === 'hide') {
      setConsoleVisible(false);
      logToConsole('❌ Console closed.');
    } else if (action === 'toggle') {
      toggleConsole();
      logToConsole(`Console ${consoleVisible ? 'opened' : 'closed'}.`);
    } else {
      logToConsole('Usage: console [open|close|toggle]');
    }
    break;
  }

  case 'clear':
    output.innerHTML = '';
    logToConsole('🧹 Console cleared.');
    break;

  default:
    logToConsole(`❓ Unknown command: "${cmd}". Type "help" for list.`);
}
}

// helper
function getPlanet(name) {
  switch (name) {
    case 'sun': return sun;
    case 'mercury': return mercury;
    case 'venus': return venus;
    case 'earth': return earth;
    case 'mars': return mars;
    case 'jupiter': return jupiter;
    case 'saturn': return saturn;
    case 'uranus': return uranus;
    case 'neptune': return neptune;
    default: return null;
  }
}
const consoleBox = document.getElementById("command-console");
const consoleHeader = document.getElementById("console-header");
const consoleInput = document.getElementById("console-input");
const consoleOutput = document.getElementById("console-output");

const miniConsole = document.getElementById('mini-console');
const miniInput   = document.getElementById('mini-input');
const miniOutput  = document.getElementById('mini-output');


let consoleVisible = false;
let isDragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

// ---- Show / hide the console ----
function setConsoleVisible(visible) {
  consoleVisible = visible;
  consoleBox.style.display = visible ? "flex" : "none";
  if (visible) consoleInput.focus();

  // ✅ Slide mini console off screen when open
  if (miniConsole) {
    if (visible) miniConsole.classList.add('offscreen');
    else miniConsole.classList.remove('offscreen');
  }
}
function toggleConsole() {
  setConsoleVisible(!consoleVisible);
}
function focusActiveConsole() {
  if (consoleVisible) consoleInput.focus();
  else if (miniInput) miniInput.focus();
}

// ---- Make the console draggable ----
consoleHeader.addEventListener("mousedown", (e) => {
  isDragging = true;
  dragOffsetX = e.clientX - consoleBox.offsetLeft;
  dragOffsetY = e.clientY - consoleBox.offsetTop;
});

window.addEventListener("mouseup", () => (isDragging = false));

window.addEventListener("mousemove", (e) => {
  if (!isDragging) return;
  consoleBox.style.left = `${e.clientX - dragOffsetX}px`;
  consoleBox.style.top = `${e.clientY - dragOffsetY}px`;
});

// ---- Toggle with backtick (~) ----
window.addEventListener("keydown", (e) => {
  if (e.key === "`") toggleConsole();
});

if (miniInput) {
  miniInput.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const cmd = miniInput.value.trim().toLowerCase();
    miniInput.value = '';
    if (!cmd) return;
    appendMiniLine(`$ ${cmd}`);

    // Special case: open/close popup console
    if (cmd === 'console open' || cmd === 'console show') { 
      setConsoleVisible(true);
      logToConsole('Console opened ✅');
      return;
    }
    if (cmd === 'console close' || cmd === 'console hide') { 
      setConsoleVisible(false);
      logToConsole('Console closed ❌');
      return;
    }

    // Forward all other commands
    handleCommand(cmd);
  });
}

// Toggle popup console with ° key (or ` if your keyboard uses that)
window.addEventListener('keydown', e => {
  if (e.key === '°' || e.key === '`') toggleConsole();
});

window.addEventListener('keydown', (e) => {
  // ignore if popup console is open
  if (consoleVisible) return;

  // ignore if user is holding control/alt/shift to avoid breaking shortcuts
  if (e.ctrlKey || e.altKey || e.metaKey) return;

  // focus mini console automatically
  if (miniInput) {
    miniInput.focus();

    // optional: if it's empty and user types a normal letter, start writing
    if (miniInput.value === '' && e.key.length === 1) {
      miniInput.value = e.key;
      e.preventDefault();
    }
  }
});

// Toggle popup console with ° or `
window.addEventListener('keydown', (e) => {
  if (e.key === '°' || e.key === '`') toggleConsole();
});

// Keep focus on whichever console is active
window.addEventListener('click', () => focusActiveConsole());
window.addEventListener('keydown', (e) => {
  const active = document.activeElement;
  const onInput = active && (active === consoleInput || active === miniInput);
  if (!onInput && e.key.length === 1) focusActiveConsole();
});

// Prevent mini from losing focus
if (miniInput) {
  miniInput.addEventListener('blur', () => {
    if (!consoleVisible) miniInput.focus();
  });
}