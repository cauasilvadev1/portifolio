import * as THREE from './assets/vendor/three.module.min.js';

const W = 180, H = 190;

function rounded(width, height, depth, radius, material) {
  const x = width / 2, y = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-x + radius, -y);
  shape.lineTo(x - radius, -y);
  shape.quadraticCurveTo(x, -y, x, -y + radius);
  shape.lineTo(x, y - radius);
  shape.quadraticCurveTo(x, y, x - radius, y);
  shape.lineTo(-x + radius, y);
  shape.quadraticCurveTo(-x, y, -x, y - radius);
  shape.lineTo(-x, -y + radius);
  shape.quadraticCurveTo(-x, -y, -x + radius, -y);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, curveSegments: 8, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 3
  });
  geometry.translate(0, 0, -depth / 2);
  return new THREE.Mesh(geometry, material);
}

export function mountRobot(host, motion, { actor = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = 'robot-canvas';
  canvas.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1.32, 1.32, 1.393, -1.393, .1, 20);
  camera.position.set(0, .28, 6);
  camera.lookAt(0, .28, 0);
  scene.add(new THREE.HemisphereLight(0xb9dcff, 0x243e63, 2.1));
  const key = new THREE.DirectionalLight(0xcceaff, 2.3);
  key.position.set(-3, 5, 5);
  scene.add(key);
  const edge = new THREE.DirectionalLight(0x47a6ff, 2);
  edge.position.set(3, 1, -3);
  scene.add(edge);

  const shell = new THREE.MeshStandardMaterial({ color: 0x21496d, metalness: .22, roughness: .37 });
  const rim = new THREE.MeshStandardMaterial({ color: 0x497797, metalness: .25, roughness: .42 });
  const visor = new THREE.MeshStandardMaterial({ color: 0x040e19, roughness: .34 });
  const glow = new THREE.MeshBasicMaterial({ color: 0x9ce8ff });
  const body = new THREE.Group();
  const head = new THREE.Group();
  scene.add(body);
  body.add(head);
  head.position.y = .42;

  function put(group, mesh, x, y, z) {
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  put(head, rounded(1.84, 1.37, .52, .38, shell), 0, 0, 0);
  put(head, rounded(1.48, .72, .07, .23, visor), 0, .09, .29);
  const eyes = [-.28, .28].map(x => put(head, rounded(.15, .30, .025, .075, glow), x, .09, .357));

  function line(group, points, material, radius = .017) {
    const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(path, 14, radius, 6), material));
  }
  line(head, [[-.15,-.39,.3],[0,-.435,.3],[.15,-.39,.3]], glow, .013);
  put(head, new THREE.Mesh(new THREE.CylinderGeometry(.023,.029,.26,10), rim), 0,.83,0);
  put(head, new THREE.Mesh(new THREE.SphereGeometry(.067,16,12), glow), 0,.98,0);
  put(body, rounded(1.1,.57,.35,.20,shell), 0,-.66,0);
  const z = .217;
  line(body, [[-.18,-.59,z],[-.31,-.66,z],[-.18,-.73,z]], glow);
  line(body, [[.055,-.56,z],[-.055,-.76,z]], glow);
  line(body, [[.18,-.59,z],[.31,-.66,z],[.18,-.73,z]], glow);
  const arm = new THREE.Group();
  arm.position.set(.62,-.53,0);
  body.add(arm);
  put(arm, rounded(.38,.11,.14,.055,rim), .20,0,.02);

  const clothMaterial = new THREE.MeshStandardMaterial({ color: 0xc4f4ff, roughness: .85, side: THREE.DoubleSide });
  const cloth = put(arm, rounded(.24, .16, .025, .04, clothMaterial), .40, .05, .08);
  cloth.rotation.z = .28;
  cloth.visible = false;
  const glass = new THREE.Mesh(new THREE.TorusGeometry(.105, .023, 8, 18), glow);
  put(arm, glass, .46, .11, .10);
  glass.visible = false;

  let frame = 0, time = 0, last = 0, x = 0, y = 0;
  let visible = true, lost = false, disposed = false;
  let gesture = null;
  function react(event) {
    if (motion.matches) return;
    gesture = { ...event.detail, started: performance.now() };
    resume();
  }
  function draw(now) {
    frame = 0;
    const still = motion.matches;
    time += last && !still ? Math.min((now - last) / 1000, .05) : 0;
    last = now;
    const wiping = actor && host.classList.contains('is-wiping');
    const inspecting = actor && host.classList.contains('is-inspecting');
    const resting = actor && host.classList.contains('is-resting');
    const reaching = actor && (host.classList.contains('is-reaching') || wiping || inspecting);
    cloth.visible = wiping;
    glass.visible = inspecting;
    body.position.y = still || actor ? 0 : Math.sin(time * 1.8) * .055;
    body.rotation.y = actor ? -.22 : .13 + (still ? 0 : Math.sin(time) * .09);
    const elapsed = gesture ? (now - gesture.started) / 1000 : 0;
    if (gesture && elapsed > 1.65) gesture = null;
    const focus = !still && gesture;
    const bounds = focus?.target?.getBoundingClientRect();
    const own = bounds && host.getBoundingClientRect();
    const direction = bounds ? THREE.MathUtils.clamp((bounds.left + bounds.width * .5 - own.left - own.width * .5) / 130, -1, 1) : 0;
    const nod = focus?.kind === 'download' ? Math.sin(elapsed * 12) * Math.max(0, 1 - elapsed / 1.25) * .34 : 0;
    const point = focus?.kind === 'point';
    const lookY = point && bounds ? (bounds.top >= own.top ? .22 : -.12) : nod;
    const desiredYaw = still ? 0 : point ? direction * .45 : actor ? reaching ? .22 : .12 : x * .30;
    const desiredPitch = still ? 0 : focus ? lookY : actor ? reaching ? .13 : 0 : y * .16;
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, desiredYaw, .15);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, desiredPitch, .17);
    const wave = !still && !actor && time < 1.8 ? Math.sin(time * 13) * .34 * Math.sin(time * Math.PI / 1.8) : 0;
    arm.rotation.z = wiping ? .48 + Math.sin(time * 15) * .35 : reaching ? .64 : point ? -.42 : .35 + wave;
    arm.rotation.y = reaching ? -.5 : point ? direction < -.2 ? -2.25 : -.25 : 0;
    eyes.forEach(eye => { eye.scale.y = resting || (!still && time % 5.3 > 5.13) ? .13 : 1; });
    renderer.render(scene, camera);
    if (!still) frame = requestAnimationFrame(draw);
  }
  function resume() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!disposed && !lost && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function pointer(event) {
    if (!visible || motion.matches || event.pointerType !== 'mouse') return;
    const rect = host.getBoundingClientRect();
    x = THREE.MathUtils.clamp((event.clientX - rect.left - rect.width / 2) / 210, -1, 1);
    y = THREE.MathUtils.clamp((event.clientY - rect.top - rect.height / 2) / 210, -1, 1);
  }
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; resume(); });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    host.classList.remove('has-3d');
    resume();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    host.classList.add('has-3d');
    resume();
  });
  renderer.render(scene, camera);
  host.append(canvas);
  host.classList.add('has-3d');
  observer.observe(host);
  host.addEventListener('byte:gesture', react);
  if (!actor) window.addEventListener('pointermove', pointer, { passive: true });
  motion.addEventListener('change', resume);
  document.addEventListener('visibilitychange', resume);
  resume();
  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    host.removeEventListener('byte:gesture', react);
    window.removeEventListener('pointermove', pointer);
    motion.removeEventListener('change', resume);
    document.removeEventListener('visibilitychange', resume);
    scene.traverse(child => child.geometry?.dispose());
    [shell, rim, visor, glow, clothMaterial].forEach(material => material.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    host.classList.remove('has-3d');
  };
}
