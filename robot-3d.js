import * as THREE from './assets/vendor/three.module.min.js';

// Original procedural 3D model: real geometry, materials, lights and articulated parts.
export function mountRobot(button, reducedMotion) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  const canvas = renderer.domElement;
  canvas.className = 'robot-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
  camera.position.set(0, 0.25, 6.5);
  camera.lookAt(0, 0.2, 0);
  scene.add(new THREE.HemisphereLight(0xbce6ff, 0x172c54, 2.6));
  const key = new THREE.DirectionalLight(0xe5f6ff, 4);
  key.position.set(-3, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x168bff, 5);
  rim.position.set(4, 2, -2);
  scene.add(rim);
  const shell = new THREE.MeshStandardMaterial({ color: 0x477da6, metalness: 0.65, roughness: 0.3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x04101e, metalness: 0.25, roughness: 0.22 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x90b7d1, metalness: 0.8, roughness: 0.25 });
  const light = new THREE.MeshStandardMaterial({ color: 0x86e4ff, emissive: 0x28bcff, emissiveIntensity: 2 });
  const robot = new THREE.Group();
  scene.add(robot);
  function ellipsoid(parent, material, x, y, z, sx, sy, sz) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    parent.add(mesh);
    return mesh;
  }
  const head = new THREE.Group();
  head.position.y = 0.72;
  robot.add(head);
  ellipsoid(head, shell, 0, 0, 0, 0.83, 0.65, 0.55);
  ellipsoid(head, dark, 0, 0.02, 0.36, 0.68, 0.4, 0.25);
  const eyes = [-0.25, 0.25].map(x => ellipsoid(head, light, x, 0.06, 0.594, 0.075, 0.16, 0.035));
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.017, 8, 24, Math.PI), light);
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.17, 0.605);
  head.add(smile);
  [-1, 1].forEach(side => ellipsoid(head, trim, side * 0.79, 0, 0, 0.13, 0.24, 0.24));
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.28, 12), trim);
  antenna.position.set(0, 0.73, 0);
  head.add(antenna);
  ellipsoid(head, light, 0, 0.92, 0, 0.075, 0.075, 0.075);
  ellipsoid(robot, trim, 0, 0.08, 0, 0.17, 0.22, 0.17);
  ellipsoid(robot, shell, 0, -0.42, 0, 0.51, 0.55, 0.36);
  ellipsoid(robot, dark, 0, -0.36, 0.32, 0.3, 0.23, 0.065);
  [-0.12, 0, 0.12].forEach(x => ellipsoid(robot, light, x, -0.36, 0.38, 0.025, 0.07, 0.02));
  const arms = [-1, 1].map(side => {
    const joint = new THREE.Group();
    joint.position.set(side * 0.51, -0.12, 0);
    robot.add(joint);
    ellipsoid(joint, trim, 0, 0, 0, 0.14, 0.14, 0.14);
    ellipsoid(joint, shell, side * 0.21, -0.22, 0, 0.15, 0.31, 0.16);
    ellipsoid(joint, trim, side * 0.3, -0.47, 0.01, 0.16, 0.18, 0.16);
    return joint;
  });
  [-0.26, 0.26].forEach(x => ellipsoid(robot, trim, x, -0.98, 0.08, 0.2, 0.14, 0.27));
  button.append(canvas);
  button.classList.add('has-3d');
  let inView = true, frame = 0, time = 0, last = 0;
  let pointer = { x: 0, y: 0 };
  function resize() {
    const { width, height } = button.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(button);
  function loop(now) {
    frame = 0;
    time += last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    robot.rotation.y = reducedMotion.matches ? -0.18 : -0.18 + Math.sin(time * 0.5) * 0.12;
    robot.position.y = reducedMotion.matches ? 0 : Math.sin(time * 1.5) * 0.06;
    head.rotation.y += (pointer.x * 0.35 - head.rotation.y) * 0.07;
    head.rotation.x += (-pointer.y * 0.18 - head.rotation.x) * 0.07;
    arms[1].rotation.z = reducedMotion.matches ? 0 : 1.9 + Math.sin(time * 3) * 0.25;
    const blink = !reducedMotion.matches && time % 6 > 5.8 ? 0.025 : 0.16;
    eyes.forEach(eye => { eye.scale.y = blink; });
    renderer.render(scene, camera);
    if (inView && !document.hidden && !reducedMotion.matches) frame = requestAnimationFrame(loop);
  }
  function resume() {
    cancelAnimationFrame(frame);
    last = 0;
    if (inView && !document.hidden) frame = requestAnimationFrame(loop);
  }
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; resume(); }).observe(button);
  document.addEventListener('visibilitychange', resume);
  reducedMotion.addEventListener('change', resume);
  window.addEventListener('pointermove', event => {
    if (!inView || reducedMotion.matches) return;
    const rect = button.getBoundingClientRect();
    pointer = { x: THREE.MathUtils.clamp((event.clientX - rect.left - rect.width / 2) / 300, -1, 1), y: THREE.MathUtils.clamp((event.clientY - rect.top - rect.height / 2) / 300, -1, 1) };
  }, { passive: true });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    button.classList.remove('has-3d');
  });
  canvas.addEventListener('webglcontextrestored', () => { button.classList.add('has-3d'); resize(); resume(); });
  resize();
  resume();
}
