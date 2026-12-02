import * as THREE from "three";
import { OrbitControls } from "./lib3d/OrbitControls.mjs";
import { ramp } from "./scenarios.mjs?v=2";

const palette = {
  floor: 0xd1dbd7,
  base: 0x728881,
  line: 0xb5c7c0,
  striped: 0xdaaa59,
  racks: 0x405b5b,
  beams: 0x7b9e90,
  white: 0xe9ede6,
  cabinet: 0xaabfb4,
  dark: 0x263b3c,
  metal: 0x657f7b,
  profiles: [0xac7951, 0x77513b, 0x91694d, 0xc29164],
  coils: [0xa67a52, 0xb08b5d, 0x634c36, 0xd0a779],
  cartons: [0xb4824c, 0xc49762, 0xcca372],
  teal: 0x158f78,
};
const backgrounds = { light: 0xe5eeea, shaded: 0x99afa7 };
const materialCache = new Map();
const unitCube = new THREE.BoxGeometry(1, 1, 1);
const up = new THREE.Vector3(0, 1, 0);

function matte(color) {
  if (!materialCache.has(color)) {
    materialCache.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.83 }));
  }
  return materialCache.get(color);
}

function box(owner, x, y, z, w, h, d, color, shadow = true) {
  const mesh = new THREE.Mesh(unitCube, matte(color));
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  owner.add(mesh);
  return mesh;
}

function cylinder(owner, x, y, z, radius, length, color, axis = "y", segments = 24) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, segments), matte(color));
  mesh.position.set(x, y, z);
  if (axis === "x") mesh.rotation.z = Math.PI / 2;
  if (axis === "z") mesh.rotation.x = Math.PI / 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  owner.add(mesh);
  return mesh;
}

function group(owner, x, y, z) {
  const object = new THREE.Group();
  object.position.set(x, y, z);
  owner.add(object);
  return object;
}

function groupStaticBoxes(scene, source) {
  source.updateMatrixWorld(true);
  const sets = new Map();
  source.traverse(mesh => {
    if (!mesh.isMesh || mesh.geometry !== unitCube) return;
    const key = mesh.material.uuid + "/" + mesh.castShadow;
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(mesh);
  });
  for (const meshes of sets.values()) {
    const batch = new THREE.InstancedMesh(unitCube, meshes[0].material, meshes.length);
    batch.castShadow = meshes[0].castShadow;
    batch.receiveShadow = true;
    meshes.forEach((mesh, index) => batch.setMatrixAt(index, mesh.matrixWorld));
    batch.instanceMatrix.needsUpdate = true;
    scene.add(batch);
    meshes.forEach(mesh => mesh.removeFromParent());
  }
}

function floor(scene, model) {
  box(model, 0, -0.47, 0, 43.4, 0.36, 29.3, palette.base, false);
  box(model, 0, -0.19, 0, 43.05, 0.36, 28.95, palette.floor, false);
  const lines = [];
  for (let x = -20; x <= 20; x += 2) lines.push(x, 0.004, -14, x, 0.004, 14);
  for (let z = -14; z <= 14; z += 2) lines.push(-21, 0.004, z, 21, 0.004, z);
  const geom = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
  scene.add(new THREE.LineSegments(geom, new THREE.LineBasicMaterial({ color: palette.line, transparent: true, opacity: 0.55 })));
  for (const z of [5.5, -3.1]) {
    for (let x = -19.5; x < 20; x += 2.1) box(model, x, 0.013, z, 0.87, 0.009, 0.063, 0xb39f67, false);
  }
  for (const z of [13.5, -13.5]) box(model, 0, 0.025, z, 42, 0.02, 0.095, palette.beams, false);
  for (const x of [-20.6, 20.6]) box(model, x, 0.025, 0, 0.095, 0.02, 27, palette.beams, false);
}

function posts(owner, width, height, depth, levels) {
  for (const x of [-width / 2, 0, width / 2]) {
    for (const z of [-depth / 2, depth / 2]) {
      box(owner, x, height / 2, z, 0.15, height, 0.18, palette.racks);
      box(owner, x, 0.08, z, 0.26, 0.16, 0.28, palette.dark);
      box(owner, x, 0.38, z + depth / 2 * 0.055, 0.195, 0.53, 0.21, palette.striped);
    }
  }
  for (const y of levels) {
    box(owner, 0, y, 0, width, 0.13, depth, palette.metal);
    for (const z of [-depth / 2, depth / 2]) box(owner, 0, y - 0.05, z, width, 0.22, 0.165, palette.beams);
  }
}

function woodBundle(owner, length, depth, shade) {
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 5; i++) {
      const y = row * 0.14 + 0.085;
      const z = (i - 2) * depth / 5;
      box(owner, 0, y, z, length, 0.128, depth / 5 - 0.024, palette.profiles[shade]);
      box(owner, length / 2 + 0.002, y, z, 0.008, 0.062, (depth / 5 - 0.02) * 0.73, palette.dark, false);
    }
  }
  for (const x of [-length * 0.29, length * 0.29]) {
    box(owner, x, 0.443, 0, 0.061, 0.018, depth + 0.015, palette.racks);
    for (const z of [-depth / 2, depth / 2]) box(owner, x, 0.226, z, 0.061, 0.446, 0.015, palette.racks);
  }
}

function spool(owner, radius, width, shade) {
  cylinder(owner, 0, 0, 0, radius * 0.89, width, palette.coils[shade], "x");
  for (const x of [-width / 2, width / 2]) {
    cylinder(owner, x, 0, 0, radius, 0.09, palette.dark, "x");
    cylinder(owner, x * 1.02, 0, 0, radius * 0.36, 0.125, palette.base, "x", 16);
    cylinder(owner, x * 1.06, 0, 0, radius * 0.18, 0.17, palette.dark, "x", 16);
  }
  for (let i = 1; i < 8; i++) {
    cylinder(owner, width * (i / 8 - 0.5), 0, 0, radius * 0.9, 0.014, palette.coils[(shade + 1) % 4], "x");
  }
}

function carton(owner, x, y, z, width, height, depth, shade) {
  box(owner, x, y + height / 2, z, width, height, depth, palette.cartons[shade]);
  box(owner, x, y + height + 0.004, z, 0.072, 0.009, depth, 0xe0c3a1, false);
  box(owner, x + width * 0.19, y + height * 0.65, z + depth / 2 + 0.006, width * 0.25, height * 0.18, 0.008, 0xe9e5d6, false);
}

function storage(model) {
  const longRack = group(model, -13.1, 0, -8.4);
  posts(longRack, 10.3, 4.7, 2.4, [0.46, 1.91, 3.42]);
  for (let level = 0; level < 3; level++) {
    for (let i = 0; i < 2; i++) {
      woodBundle(group(longRack, (i - 0.5) * 5.14, [0.56, 2.01, 3.52][level], 0.17), 4.5, 1.31, (i + level) % 4);
    }
  }

  const spoolRack = group(model, 0.2, 0, -8.4);
  posts(spoolRack, 9.7, 4.7, 2.45, [0.45, 2.08, 3.7]);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 6; i++) {
      spool(group(spoolRack, (i - 2.5) * 1.49 + Math.sign(i - 2.5) * 0.14, [1.08, 2.71, 4.33][row], 0.08), 0.57, 0.94, (i + row * 2) % 4);
    }
  }

  for (const rz of [-11.1, -7.8]) {
    const binRack = group(model, 13.4, 0, rz);
    posts(binRack, 10.6, 5.8, 2.16, [0.41, 1.71, 3.03, 4.35, 5.45]);
    for (let level = 0; level < 4; level++) {
      for (let i = 0; i < 8; i++) {
        if ((i + level * 3 + (rz < -10 ? 1 : 0)) % 9 === 0) continue;
        const x = (i - 3.5) * 1.265 + Math.sign(i - 3.5) * 0.12;
        const y = [0.5, 1.8, 3.12, 4.44][level];
        box(binRack, x, y + 0.045, 0.13, 1.04, 0.09, 1.45, palette.racks);
        for (const z of [-0.26, 0.43]) carton(binRack, x, y + 0.102, z, 0.91, 0.65 + (i % 3) * 0.08, 0.62, (i + level) % 3);
      }
    }
  }
}

function station(model, x, z, length, color) {
  const table = group(model, x, 0, z);
  for (const dx of [-length / 2 + 0.18, length / 2 - 0.18]) {
    for (const dz of [-0.87, 0.87]) box(table, dx, 0.51, dz, 0.16, 1.02, 0.16, palette.racks);
  }
  box(table, 0, 1.05, 0, length, 0.16, 2.08, palette.racks);
  box(table, 0, 1.153, 0, length - 0.15, 0.094, 1.97, color);
  box(table, 0, 0.66, 0, length - 0.22, 0.058, 1.52, palette.metal);
  return table;
}

function stations(model) {
  const profileBench = station(model, -13.5, 11.35, 5.0, palette.white);
  for (let i = 0; i < 11; i++) cylinder(profileBench, (i - 5) * 0.406, 1.22, 0, 0.068, 1.89, palette.metal, "z", 10);
  woodBundle(group(profileBench, 0, 1.31, 0), 3.39, 0.79, 3);
  box(profileBench, -2.55, 1.15, 0, 0.64, 2.3, 2.14, palette.cabinet);
  box(profileBench, -2.22, 1.66, 0.71, 0.039, 0.49, 0.39, palette.dark);

  const rollBench = station(model, -2.3, 11.35, 4.3, palette.cabinet);
  spool(group(rollBench, -0.88, 1.72, 0.03), 0.53, 1.15, 3);
  spool(group(rollBench, 0.82, 1.72, 0.03), 0.53, 1.15, 1);
  for (const x of [-1.87, 1.87]) box(rollBench, x, 1.32, 0.33, 0.22, 0.31, 0.65, palette.striped);

  const packing = station(model, 13.1, 11.26, 5.3, palette.white);
  for (const x of [-2.47, 2.47]) box(packing, x, 2.1, -0.73, 0.11, 2.25, 0.15, palette.racks);
  box(packing, 0, 3.18, -0.73, 5.04, 0.135, 0.22, palette.racks);
  box(packing, -0.81, 1.89, -0.67, 0.87, 0.63, 0.09, palette.dark);
  box(packing, -0.81, 1.89, -0.613, 0.72, 0.49, 0.016, 0x75bbad, false);
  carton(packing, 1.35, 1.199, 0.02, 0.91, 0.55, 0.73, 2);
  carton(packing, 0.08, 1.199, 0.32, 0.71, 0.43, 0.86, 0);

  for (const x of [-18.7, -7.3, 5.6, 18.8]) {
    box(model, x, 0.64, -5.0, 0.14, 1.28, 0.18, palette.striped);
    box(model, x, 0.09, -5.0, 0.28, 0.18, 0.34, palette.dark);
  }
  for (const x of [-19.6, 19.6]) {
    for (const z of [-12.6, -6.2, 1.2, 8.1, 12.6]) box(model, x, 0.58, z, 0.17, 1.13, 0.17, palette.racks);
    box(model, x, 0.69, 0, 0.10, 0.15, 25.1, palette.beams);
    box(model, x, 0.91, 0, 0.10, 0.08, 25.1, palette.beams);
  }
}

function routePad(model, x, z, width, depth, color) {
  const p = group(model, x, 0, z);
  box(p, 0, 0.019, 0, width, 0.01, depth, 0xbdccc3, false);
  for (const dx of [-1, 1]) {
    for (const dz of [-1, 1]) {
      box(p, dx * (width / 2 - 0.06), 0.025, dz * (depth / 2 - 0.21), 0.085, 0.012, 0.41, color, false);
      box(p, dx * (width / 2 - 0.23), 0.025, dz * (depth / 2 - 0.047), 0.46, 0.012, 0.085, color, false);
    }
  }
}

function makeRobot(scene, color, size) {
  const robot = new THREE.Group();
  const length = size === "profiles" ? 2.31 : 1.67;
  const width = { profiles: 1.46, coils: 1.25, cartons: 1.1 }[size];
  scene.add(robot);
  box(robot, 0, 0.22, 0, width, 0.26, length, palette.dark);
  box(robot, 0, 0.32, 0, width - 0.08, 0.13, length - 0.07, color);
  const lift = box(robot, 0, 0.39, 0, width * 0.68, 0.075, length * 0.78, palette.metal);
  for (const x of [-width / 2 + 0.066, width / 2 - 0.066]) {
    for (const z of [-length * 0.33, length * 0.33]) cylinder(robot, x, 0.165, z, 0.167, 0.14, 0x162927, "x");
  }
  for (const z of [-length / 2 - 0.004, length / 2 + 0.004]) {
    for (const x of [-width * 0.30, width * 0.30]) box(robot, x, 0.324, z, 0.23, 0.077, 0.024, 0xf1c15c, false);
  }
  return { robot, lift };
}

function makeCargo(scene, id) {
  const cargo = group(scene, 0, 0, 0);
  const dims = { profiles: [4.65, 1.49], coils: [1.86, 1.68], cartons: [1.62, 1.29] };
  const [w, d] = dims[id];
  box(cargo, 0, 0.49, 0, w, 0.12, d, palette.racks);
  for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) {
    for (const z of [-d / 2 + 0.13, d / 2 - 0.13]) box(cargo, x, 0.24, z, 0.20, 0.47, 0.17, palette.metal);
  }
  if (id === "profiles") {
    woodBundle(group(cargo, 0, 0.583, 0), 4.44, 1.19, 0);
    for (const x of [-2.27, 2.27]) box(cargo, x, 0.74, 0, 0.12, 0.39, 1.38, palette.striped);
  } else if (id === "coils") {
    for (const z of [-0.54, 0.54]) {
      const chock = box(cargo, 0, 0.65, z, 1.54, 0.17, 0.22, palette.striped);
      chock.rotation.x = z < 0 ? 0.5 : -0.5;
    }
    spool(group(cargo, 0, 1.19, 0), 0.62, 1.42, 1);
  } else {
    carton(cargo, -0.28, 0.56, 0.05, 0.67, 0.52, 0.96, 1);
    carton(cargo, 0.39, 0.56, 0.12, 0.55, 0.64, 0.83, 2);
  }
  return cargo;
}

function createRoute(scene, model, entry) {
  const points = entry.path.map(([x, z]) => new THREE.Vector3(x, 0.034, z));
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
  const first = points[0];
  const last = points.at(-1);
  const width = entry.id === "profiles" ? 5.05 : 2.45;
  routePad(model, first.x, first.z, width, 2.45, entry.color);
  routePad(model, last.x, last.z, width, 2.45, entry.color);
  const trail = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, 0.044, 6), new THREE.MeshBasicMaterial({ color: entry.color }));
  scene.add(trail);
  const direction = curve.getTangentAt(0.89);
  const tip = curve.getPointAt(0.89);
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.31, 0.66, 3), new THREE.MeshBasicMaterial({ color: entry.color }));
  marker.position.copy(tip);
  marker.position.y = 0.035;
  marker.quaternion.setFromUnitVectors(up, direction);
  scene.add(marker);
  const { robot, lift } = makeRobot(scene, entry.color, entry.id);
  const cargo = makeCargo(scene, entry.id);
  return { curve, trail, marker, robot, lift, cargo };
}

export function createScene(host, entries, onProject) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.19;
  renderer.domElement.setAttribute("aria-label", "Cảnh 3D gồm kho, trạm giao nhận và robot tự hành");
  renderer.domElement.setAttribute("role", "img");
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(backgrounds.light);
  const light = new THREE.HemisphereLight(0xf6fffa, backgrounds.shaded, 2.08);
  scene.add(light);
  const sun = new THREE.DirectionalLight(0xffefe0, 2.45);
  sun.position.set(-21, 30, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 25, bottom: -25, near: 1, far: 88 });
  sun.shadow.normalBias = 0.032;
  sun.shadow.bias = -0.00011;
  scene.add(sun);

  const model = new THREE.Group();
  scene.add(model);
  floor(scene, model);
  storage(model);
  stations(model);
  const routes = entries.map(entry => createRoute(scene, model, entry));
  groupStaticBoxes(scene, model);

  const camera = new THREE.OrthographicCamera(-29, 29, 16, -16, 0.1, 125);
  const iso = new THREE.Vector3(23, 30, 36);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.minZoom = 0.76;
  controls.maxZoom = 2.6;
  controls.enablePan = false;
  controls.minPolarAngle = 0;
  controls.maxPolarAngle = Math.PI * 0.457;
  let topDown = false;
  let active = 0;
  let dirty = true;
  let placedWidth = 1;
  let placedHeight = 1;
  const projected = new THREE.Vector3();

  function reset() {
    camera.zoom = 1;
    controls.target.set(0, 0.55, 0);
    camera.position.copy(topDown ? new THREE.Vector3(0, 53, 0.001) : iso);
    camera.updateProjectionMatrix();
    controls.update();
    dirty = true;
  }

  function changeView() {
    topDown = !topDown;
    controls.enableRotate = !topDown;
    reset();
    return topDown;
  }

  function resize() {
    placedWidth = Math.max(1, host.clientWidth);
    placedHeight = Math.max(1, host.clientHeight);
    const aspect = placedWidth / placedHeight;
    const halfHeight = Math.max(topDown ? 16 : 16.15, 27 / aspect);
    Object.assign(camera, { top: halfHeight, bottom: -halfHeight, right: halfHeight * aspect, left: -halfHeight * aspect });
    camera.updateProjectionMatrix();
    renderer.setSize(placedWidth, placedHeight, false);
    dirty = true;
  }

  function select(index, focus = false) {
    active = index;
    routes.forEach((route, i) => {
      route.trail.visible = route.marker.visible = route.robot.visible = route.cargo.visible = i === index;
    });
    if (focus) {
      const pivot = routes[index].curve.getPointAt(0.5);
      const next = new THREE.Vector3(pivot.x * 0.60, 0.85, pivot.z * 0.50);
      camera.position.add(next.clone().sub(controls.target));
      controls.target.copy(next);
      camera.zoom = 1.22;
      camera.updateProjectionMatrix();
      controls.update();
    }
    dirty = true;
  }

  function update(time) {
    const route = routes[active];
    const parameter = ramp(time, 5, 14);
    const location = route.curve.getPointAt(parameter);
    const tangent = route.curve.getTangentAt(parameter);
    const retreat = ramp(time, 17.2, 19.4) * 1.54;
    const yaw = Math.atan2(tangent.x, tangent.z);
    route.robot.position.set(location.x - tangent.x * retreat, 0, location.z - tangent.z * retreat);
    route.robot.rotation.y = yaw;
    const raised = 0.15 * ramp(time, 2.5, 5) * (1 - ramp(time, 14.6, 17.2));
    route.lift.position.y = 0.39 + raised;
    route.cargo.position.set(location.x, raised, location.z);
    route.cargo.rotation.y = yaw;
    dirty = true;
  }

  controls.addEventListener("change", () => { dirty = true; });
  new ResizeObserver(resize).observe(host);
  reset();
  resize();
  select(0);

  function render() {
    if (!dirty) return;
    dirty = false;
    renderer.render(scene, camera);
    entries.forEach((entry, index) => {
      const [x, y, z] = entry.anchor;
      projected.set(x, topDown ? 0 : y, z).project(camera);
      onProject(index, (projected.x + 1) * placedWidth / 2, (1 - projected.y) * placedHeight / 2, placedWidth, placedHeight);
    });
  }

  function zoom(factor) {
    camera.zoom = THREE.MathUtils.clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom);
    camera.updateProjectionMatrix();
    controls.update();
    dirty = true;
  }

  return { reset, resize, changeView, select, update, render, zoom };
}
