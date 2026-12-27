import * as THREE from 'three';

const canvas = document.querySelector('#world');
const scene = new THREE.Scene();
const sky = new THREE.Color('#8b999b');
scene.background = sky;
scene.fog = new THREE.FogExp2(sky, 0.0027);
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 1500);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

scene.add(new THREE.HemisphereLight('#e5f0f0', '#424c4c', 2.0));
const keyLight = new THREE.DirectionalLight('#fff0d9', 3.2);
keyLight.position.set(-20, 38, 17);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -24; keyLight.shadow.camera.right = 24;
keyLight.shadow.camera.top = 24; keyLight.shadow.camera.bottom = -24;
keyLight.shadow.normalBias = 0.035;
scene.add(keyLight);
const coolFill = new THREE.DirectionalLight('#b7d9ed', 1.15);
coolFill.position.set(12, 8, -20); scene.add(coolFill);

function makeGroundTexture() {
  const size = 256, data = new Uint8Array(size * size * 4);
  let seed = 41;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < size * size; i++) {
    const n = Math.floor(102 + rand() * 31);
    data[i * 4] = n * 0.87; data[i * 4 + 1] = n * 0.96; data[i * 4 + 2] = n; data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(115, 115);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); tex.needsUpdate = true;
  return tex;
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.MeshStandardMaterial({ map: makeGroundTexture(), roughness: 1, metalness: 0 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.045; ground.receiveShadow = true; scene.add(ground);

// A loose drift of quiet, distant motes gives the empty plain a little depth.
const dustCount = 520, dustPositions = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
  const a = Math.random() * Math.PI * 2, r = 5 + Math.random() * 120;
  dustPositions[i * 3] = Math.cos(a) * r;
  dustPositions[i * 3 + 1] = 0.15 + Math.random() * 8;
  dustPositions[i * 3 + 2] = Math.sin(a) * r;
}
const dustGeometry = new THREE.BufferGeometry(); dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({ color: '#e5f4f3', size: 0.055, transparent: true, opacity: 0.38, sizeAttenuation: true, depthWrite: false })); scene.add(dust);

const mats = {
  suit: new THREE.MeshStandardMaterial({ color: '#11171b', roughness: 0.76, metalness: 0.06 }),
  suitLight: new THREE.MeshStandardMaterial({ color: '#202a30', roughness: 0.68, metalness: 0.08 }),
  seam: new THREE.MeshStandardMaterial({ color: '#69767a', roughness: 0.58, metalness: 0.18 }),
  skin: new THREE.MeshStandardMaterial({ color: '#e0b99f', roughness: 0.78 }),
  hair: new THREE.MeshStandardMaterial({ color: '#edf2f0', roughness: 0.54, metalness: 0.02 }),
  hairShade: new THREE.MeshStandardMaterial({ color: '#c9d6d9', roughness: 0.65 }),
  blindfold: new THREE.MeshStandardMaterial({ color: '#090c10', roughness: 0.92 }),
  shoe: new THREE.MeshStandardMaterial({ color: '#0a0d10', roughness: 0.48, metalness: 0.15 }),
  sole: new THREE.MeshStandardMaterial({ color: '#313a3d', roughness: 0.9 }),
  blue: new THREE.MeshStandardMaterial({ color: '#9de5ff', emissive: '#32b5e8', emissiveIntensity: 1.8, roughness: 0.22, metalness: 0.1 })
};
function mesh(geometry, material, parent, x = 0, y = 0, z = 0) {
  const obj = new THREE.Mesh(geometry, material); obj.position.set(x, y, z); obj.castShadow = true; obj.receiveShadow = true; parent.add(obj); return obj;
}
function capsule(parent, radius, length, material, x, y, z, segments = 7) {
  return mesh(new THREE.CapsuleGeometry(radius, length, segments, 10), material, parent, x, y, z);
}
function cylinder(parent, rt, rb, h, material, x, y, z, sides = 12) {
  return mesh(new THREE.CylinderGeometry(rt, rb, h, sides), material, parent, x, y, z);
}
const gojo = new THREE.Group(); scene.add(gojo);
const rig = new THREE.Group(); gojo.add(rig);

// Tailored uniform: compact torso, raised collar, clean piping and layered lapels.
capsule(rig, 0.29, 0.39, mats.suit, 0, 1.33, 0);
const shoulders = mesh(new THREE.SphereGeometry(0.35, 18, 12), mats.suit, rig, 0, 1.61, 0);
shoulders.scale.set(1.13, 0.47, 0.78);
cylinder(rig, 0.19, 0.18, 0.28, mats.suitLight, 0, 1.85, 0, 18);
const collar = mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.24, 16, 1, true), mats.suit, rig, 0, 1.96, 0);
collar.rotation.z = Math.PI;
// Two quiet, pointed front panels make the high-neck silhouette read as Gojo's uniform.
function lapel(side) {
  const shape = new THREE.Shape(); shape.moveTo(0, 0.15); shape.lineTo(0.18, 0.13); shape.lineTo(0.12, -0.31); shape.lineTo(0.02, -0.17); shape.closePath();
  const panel = mesh(new THREE.ShapeGeometry(shape), mats.suitLight, rig, side * 0.03, 1.82, 0.246);
  panel.scale.x = side; panel.material.side = THREE.DoubleSide;
}
lapel(-1); lapel(1);
// Narrow zipper and seam accents.
const zip = mesh(new THREE.BoxGeometry(0.012, 0.4, 0.012), mats.seam, rig, 0, 1.35, 0.294);
zip.castShadow = false;
for (const side of [-1, 1]) {
  const seam = mesh(new THREE.BoxGeometry(0.012, 0.44, 0.012), mats.seam, rig, side * 0.205, 1.31, 0.18);
  seam.rotation.z = side * -0.08; seam.castShadow = false;
}

// Articulated arms and legs, so walking and running have a readable, relaxed gait.
const limbs = { arms: [], legs: [] };
for (const side of [-1, 1]) {
  const arm = new THREE.Group(); arm.position.set(side * 0.355, 1.62, 0); rig.add(arm); limbs.arms.push(arm);
  capsule(arm, 0.105, 0.31, mats.suit, 0, -0.2, 0);
  const elbow = new THREE.Group(); elbow.position.y = -0.39; arm.add(elbow);
  capsule(elbow, 0.09, 0.32, mats.suit, 0, -0.19, 0.005);
  const cuff = mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.055, 12), mats.suitLight, elbow, 0, -0.37, 0.005);
  capsule(elbow, 0.082, 0.105, mats.suitLight, 0, -0.47, 0.025, 5);
  const leg = new THREE.Group(); leg.position.set(side * 0.155, 0.91, 0); rig.add(leg); limbs.legs.push(leg);
  capsule(leg, 0.14, 0.34, mats.suit, 0, -0.22, 0);
  const knee = new THREE.Group(); knee.position.y = -0.4; leg.add(knee);
  capsule(knee, 0.115, 0.34, mats.suit, 0, -0.19, 0.008);
  // Subtle ankle band and low-profile shoe.
  cylinder(knee, 0.12, 0.12, 0.045, mats.suitLight, 0, -0.375, 0.01, 12);
  const shoe = mesh(new THREE.BoxGeometry(0.24, 0.14, 0.37), mats.shoe, knee, 0, -0.465, 0.065);
  shoe.rotation.x = -0.04;
  mesh(new THREE.BoxGeometry(0.245, 0.035, 0.38), mats.sole, knee, 0, -0.53, 0.07).castShadow = false;
}

// Head, ears, wrapped blindfold, and a sculpted crown of wind-swept white spikes.
const head = new THREE.Group(); head.position.set(0, 2.12, 0); rig.add(head);
const face = mesh(new THREE.SphereGeometry(0.255, 24, 18), mats.skin, head, 0, 0, 0);
face.scale.set(0.91, 1.16, 0.84);
for (const side of [-1, 1]) {
  const ear = mesh(new THREE.SphereGeometry(0.073, 12, 10), mats.skin, head, side * 0.23, -0.005, -0.005);
  ear.scale.set(0.62, 0.9, 0.48);
}
// Soft ellipse ribbon wrapping right around the eye line.
const bandVerts = [], bandIndices = [], nBand = 48;
for (let row = 0; row < 2; row++) {
  const y = row === 0 ? -0.067 : 0.082;
  for (let i = 0; i <= nBand; i++) {
    const a = i / nBand * Math.PI * 2;
    bandVerts.push(Math.sin(a) * 0.238, y, Math.cos(a) * 0.216);
  }
}
for (let i = 0; i < nBand; i++) { const a = i, b = i + nBand + 1; bandIndices.push(a, a + 1, b, a + 1, b + 1, b); }
const bandGeo = new THREE.BufferGeometry(); bandGeo.setAttribute('position', new THREE.Float32BufferAttribute(bandVerts, 3)); bandGeo.setIndex(bandIndices); bandGeo.computeVertexNormals();
mesh(bandGeo, mats.blindfold, head, 0, 0, 0).material.side = THREE.DoubleSide;
// A tiny nose and a gentle jaw line peek below the wrap.
const nose = mesh(new THREE.SphereGeometry(0.027, 10, 8), mats.skin, head, 0, -0.105, 0.205); nose.scale.set(0.68, 1.15, 0.7);
const mouth = mesh(new THREE.BoxGeometry(0.065, 0.006, 0.006), new THREE.MeshStandardMaterial({ color: '#996c62', roughness: 1 }), head, 0, -0.183, 0.208); mouth.castShadow = false;
// Hair cap plus long, tapered spikes arranged around the crown and swept backwards.
const cap = mesh(new THREE.SphereGeometry(0.27, 24, 18), mats.hair, head, 0, 0.19, -0.005); cap.scale.set(1.02, 0.77, 0.92);
const spikeGeo = new THREE.ConeGeometry(0.115, 0.49, 7, 1);
function addSpike(x, y, z, direction, radius = 1) {
  const spike = mesh(spikeGeo, mats.hair, head, x, y, z);
  spike.scale.set(radius, 1 + Math.random() * 0.22, radius);
  spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  return spike;
}
for (let i = 0; i < 13; i++) {
  const a = i / 13 * Math.PI * 2;
  const x = Math.sin(a) * 0.18, z = Math.cos(a) * 0.16;
  const dir = new THREE.Vector3(Math.sin(a) * 0.76, 0.64 + Math.random() * 0.18, Math.cos(a) * 0.55 - 0.1);
  addSpike(x, 0.27 + Math.random() * 0.08, z, dir, 0.82 + Math.random() * 0.3);
}
addSpike(-0.15, 0.24, 0.12, new THREE.Vector3(-0.38, 0.65, 0.84), 0.91);
addSpike(0.04, 0.27, 0.16, new THREE.Vector3(0.12, 0.65, 0.95), 0.84);
addSpike(0.17, 0.25, 0.08, new THREE.Vector3(0.68, 0.6, 0.55), 0.9);
for (let i = 0; i < 4; i++) {
  const side = i % 2 ? -1 : 1;
  addSpike(side * 0.2, 0.04 - i * 0.075, -0.07 - i * 0.025, new THREE.Vector3(side * 0.66, 0.18, -0.68), 0.7);
}

// Infinity effect: faint volumetric shell and three slow, crossing orbit lines.
const aura = new THREE.Group(); aura.visible = false; gojo.add(aura);
const auraSphere = mesh(new THREE.SphereGeometry(1.22, 40, 32), new THREE.MeshBasicMaterial({ color: '#63c9f2', transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false }), aura, 0, 1.15, 0);
auraSphere.castShadow = false;
for (let i = 0; i < 3; i++) {
  const ring = mesh(new THREE.TorusGeometry(1.28 + i * 0.045, 0.008, 8, 100), new THREE.MeshBasicMaterial({ color: i === 1 ? '#c8f3ff' : '#70d4fb', transparent: true, opacity: 0.62 }), aura, 0, 1.15, 0);
  ring.rotation.x = i * 0.84 + 0.7; ring.rotation.y = i * 0.9;
}
const auraLight = new THREE.PointLight('#4fcaff', 0, 5); gojo.add(auraLight); auraLight.position.set(0, 1.7, 0);

const clock = new THREE.Clock();
let yaw = 0, cameraDistance = 5.2, cameraHeight = 2.35;
let velocityX = 0, velocityZ = 0, speed = 0, runHeld = false;
let auraTime = 0, auraCooldown = 0, walkPhase = 0;
const keys = new Set(), move = new THREE.Vector2();
const target = new THREE.Vector3();
const camPos = new THREE.Vector3();
const tmpDir = new THREE.Vector3();
const lookPoint = new THREE.Vector3();

function activateInfinity() {
  if (auraCooldown > 0) return;
  aura.visible = true; auraTime = 5.2; auraCooldown = 12; auraLight.intensity = 4.2;
  document.querySelector('#abilityStatus').textContent = 'INFINITY ACTIVE';
}
document.querySelector('#infinityButton').addEventListener('click', activateInfinity);
document.querySelector('#infinityTouch').addEventListener('click', activateInfinity);
window.addEventListener('keydown', (e) => {
  if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
  keys.add(e.code); if (e.code === 'KeyE' && !e.repeat) activateInfinity();
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') runHeld = true;
});
window.addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') runHeld = false; });
window.addEventListener('blur', () => { keys.clear(); runHeld = false; });

let dragging = false, previousX = 0, previousY = 0;
canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; dragging = true; previousX = e.clientX; previousY = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - previousX, dy = e.clientY - previousY; previousX = e.clientX; previousY = e.clientY;
  yaw -= dx * 0.005; cameraHeight = THREE.MathUtils.clamp(cameraHeight + dy * 0.009, 1.6, 4.4);
});
canvas.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('pointercancel', () => { dragging = false; });
canvas.addEventListener('wheel', (e) => { cameraDistance = THREE.MathUtils.clamp(cameraDistance + e.deltaY * 0.004, 3.4, 8.5); }, { passive: true });

// Touch joystick and run button work without competing with camera drag.
const joystick = document.querySelector('#joystick'), stick = joystick.querySelector('.stick');
let joyPointer = null, joyX = 0, joyY = 0;
function updateStick(e) {
  const rect = joystick.getBoundingClientRect(), dx = e.clientX - (rect.left + rect.width / 2), dy = e.clientY - (rect.top + rect.height / 2);
  const length = Math.min(37, Math.hypot(dx, dy)), angle = Math.atan2(dy, dx);
  joyX = Math.cos(angle) * length / 37; joyY = Math.sin(angle) * length / 37;
  stick.style.transform = `translate(calc(-50% + ${joyX * 28}px),calc(-50% + ${joyY * 28}px))`;
}
joystick.addEventListener('pointerdown', (e) => { joyPointer = e.pointerId; joystick.setPointerCapture(e.pointerId); updateStick(e); });
joystick.addEventListener('pointermove', (e) => { if (e.pointerId === joyPointer) updateStick(e); });
function releaseJoy() { joyPointer = null; joyX = joyY = 0; stick.style.transform = 'translate(-50%,-50%)'; }
joystick.addEventListener('pointerup', releaseJoy); joystick.addEventListener('pointercancel', releaseJoy);
const runButton = document.querySelector('#runTouch');
runButton.addEventListener('pointerdown', (e) => { runHeld = true; runButton.classList.add('active'); runButton.setPointerCapture(e.pointerId); });
for (const ev of ['pointerup','pointercancel','lostpointercapture']) runButton.addEventListener(ev, () => { runHeld = false; runButton.classList.remove('active'); });

const toast = document.querySelector('#toast');
setTimeout(() => toast.classList.add('visible'), 700);
setTimeout(() => toast.classList.remove('visible'), 4300);
let lastStep = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.04), t = clock.elapsedTime;
  const forward = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - joyY;
  const strafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + joyX;
  const inputLen = Math.hypot(forward, strafe);
  const norm = inputLen > 1 ? 1 / inputLen : 1;
  const speedMax = runHeld ? 6.2 : 3.55;
  const targetVX = (Math.sin(yaw) * forward + Math.cos(yaw) * strafe) * norm * speedMax;
  const targetVZ = (Math.cos(yaw) * forward - Math.sin(yaw) * strafe) * norm * speedMax;
  const ease = 1 - Math.exp(-7.5 * dt);
  velocityX = THREE.MathUtils.lerp(velocityX, targetVX, ease); velocityZ = THREE.MathUtils.lerp(velocityZ, targetVZ, ease);
  gojo.position.x += velocityX * dt; gojo.position.z += velocityZ * dt;
  speed = Math.hypot(velocityX, velocityZ);
  if (speed > 0.15) {
    const desiredRotation = Math.atan2(velocityX, velocityZ);
    let diff = (desiredRotation - rig.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    rig.rotation.y += diff * (1 - Math.exp(-9 * dt));
  }
  const moving = speed > 0.14;
  walkPhase += dt * (runHeld ? 12 : 8) * (moving ? Math.min(speed / 2.6, 1.8) : 0.22);
  const gait = moving ? Math.sin(walkPhase) : 0;
  limbs.legs.forEach((limb, i) => { const sign = i === 0 ? 1 : -1; limb.rotation.x = gait * 0.48 * sign * Math.min(speed / 2.1, 1); limb.rotation.z = sign * (moving ? 0.025 : 0); });
  limbs.arms.forEach((limb, i) => { const sign = i === 0 ? 1 : -1; limb.rotation.x = -gait * 0.39 * sign * Math.min(speed / 2.1, 1) - (runHeld && moving ? 0.12 : 0); limb.rotation.z = sign * 0.06; });
  rig.position.y = moving ? Math.abs(Math.sin(walkPhase * 2)) * (runHeld ? 0.055 : 0.022) : Math.sin(t * 1.3) * 0.012;
  rig.rotation.z = moving ? Math.sin(walkPhase) * 0.025 : Math.sin(t * 0.7) * 0.006;
  auraTime = Math.max(0, auraTime - dt); auraCooldown = Math.max(0, auraCooldown - dt);
  aura.visible = auraTime > 0;
  aura.rotation.y += dt * 0.72;
  aura.children.forEach((o, i) => { if (o.geometry?.type === 'TorusGeometry') { o.rotation.y += dt * (i % 2 ? -0.42 : 0.3); o.rotation.x += dt * 0.18; } });
  auraLight.intensity = auraTime > 0 ? 3.8 + Math.sin(t * 8) * 0.6 : 0;
  const status = document.querySelector('#abilityStatus');
  if (auraTime <= 0) status.textContent = auraCooldown > 0 ? `RECHARGING ${Math.ceil(auraCooldown)}S` : 'READY TO ACTIVATE';
  document.querySelector('#abilityMeter').style.width = `${Math.max(0, (1 - auraCooldown / 12) * 100)}%`;
  document.querySelector('#speedValue').textContent = speed.toFixed(1);
  document.querySelector('#speedBar').style.width = `${Math.min(speed / 6.2 * 100, 100)}%`;
  if (moving && t - lastStep > (runHeld ? 0.26 : 0.39)) lastStep = t;

  target.set(gojo.position.x, 1.26 + rig.position.y, gojo.position.z);
  camPos.set(target.x + Math.sin(yaw) * cameraDistance, target.y + cameraHeight, target.z + Math.cos(yaw) * cameraDistance);
  camera.position.lerp(camPos, 1 - Math.exp(-5.3 * dt));
  lookPoint.copy(target); lookPoint.y += 0.28; camera.lookAt(lookPoint);
  dust.rotation.y = t * 0.003;
  renderer.render(scene, camera);
}

let audioContext = null, ambientSource = null, ambientGain = null;
document.querySelector('#soundToggle').addEventListener('click', async (e) => {
  const button = e.currentTarget;
  try {
    if (!audioContext) {
      audioContext = new AudioContext();
      const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 2, audioContext.sampleRate);
      const channel = buffer.getChannelData(0); for (let i = 0; i < channel.length; i++) channel[i] = (Math.random() * 2 - 1) * 0.18;
      ambientSource = audioContext.createBufferSource(); ambientSource.buffer = buffer; ambientSource.loop = true;
      const filter = audioContext.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 240;
      ambientGain = audioContext.createGain(); ambientGain.gain.value = 0;
      ambientSource.connect(filter).connect(ambientGain).connect(audioContext.destination); ambientSource.start();
    }
    await audioContext.resume();
    const on = button.dataset.on !== 'true'; button.dataset.on = String(on);
    ambientGain.gain.setTargetAtTime(on ? 0.055 : 0, audioContext.currentTime, 0.35);
    button.querySelector('span').textContent = on ? 'ON' : 'OFF'; button.title = on ? 'Turn ambient sound off' : 'Turn ambient sound on';
  } catch { button.querySelector('span').textContent = 'OFF'; }
});

window.addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8)); });
animate();
