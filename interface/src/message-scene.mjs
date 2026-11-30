import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Decorative geometry only: this scene never receives private data.
export function mountMessageScene(host, { isPaused = () => false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  } catch {
    host.dataset.scene = "fallback";
    return { dispose() {} };
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = "message-canvas";
  canvas.setAttribute("aria-hidden", "true");
  host.append(canvas);
  const scene = new THREE.Scene(), group = new THREE.Group();
  const camera = new THREE.OrthographicCamera(-6, 6, 3.2, -3.2, .1, 40);
  camera.position.set(0, 0, 16);
  scene.add(group, new THREE.HemisphereLight(0xffffff, 0x3e6653, 2.5));
  const light = new THREE.DirectionalLight(0xfff8e8, 3);
  light.position.set(-4, 7, 10); scene.add(light);
  const rim = new THREE.DirectionalLight(0x97e4d2, 1.1);
  rim.position.set(5, -2, 5); scene.add(rim);
  const textures = [];
  const material = (color, roughness = .48, metalness = .08) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide });
  const mint = material("#8ebdad"), coral = material("#e68c78"), paper = material("#f4f1dc");
  const gold = material("#dce99c", .3, .35), seam = material("#427969");
  function box(parent, width, height, depth, mat, x = 0, y = 0, z = 0) {
    const object = new THREE.Mesh(new RoundedBoxGeometry(width, height, depth, 3, .04), mat);
    object.position.set(x, y, z); parent.add(object); return object;
  }
  function triangle(parent, points, mat, z) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]); points.slice(1).forEach(point => shape.lineTo(...point)); shape.closePath();
    const object = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat);
    object.position.z = z; parent.add(object); return object;
  }
  function label(parent, text, width, height, color, y, z) {
    const surface = document.createElement("canvas"); surface.width = 512; surface.height = 192;
    const ctx = surface.getContext("2d");
    ctx.fillStyle = color; ctx.font = `500 ${text.length === 1 ? 172 : 92}px Helvetica, Arial, sans-serif`; ctx.textAlign = "center";
    ctx.fillText(text, 256, text.length === 1 ? 150 : 122);
    const texture = new THREE.CanvasTexture(surface); texture.colorSpace = THREE.SRGBColorSpace; textures.push(texture);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
    face.position.set(0, y, z); parent.add(face);
  }
  const letters = [mint, coral].map((mat, index) => {
    const letter = new THREE.Group();
    const fold = mat.clone(); fold.color.multiplyScalar(.84);
    const lid = mat.clone(); lid.color.multiplyScalar(.94);
    box(letter, 2.65, 1.85, .14, mat);
    const insert = new THREE.Group();
    box(insert, 2.35, 1.5, .04, paper);
    label(insert, index ? "hello." : "parley.", 1.85, .7, "#4b7160", .18, .03);
    box(insert, 1.3, .015, .01, gold, 0, -.43, .04);
    insert.position.set(0, .25, .09); letter.add(insert);
    triangle(letter, [[-1.31, .89], [-1.31, -.89], [.2, -.2]], fold, .18);
    triangle(letter, [[1.31, .89], [-.2, -.2], [1.31, -.89]], mat, .19);
    triangle(letter, [[-1.31, -.89], [1.31, -.89], [0, .1]], mat, .2);
    const flap = new THREE.Group(); flap.position.set(0, .9, .22);
    triangle(flap, [[-1.31, 0], [0, -1.03], [1.31, 0]], lid, 0);
    const foldLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1.31, 0, .01), new THREE.Vector3(0, -1.03, .01), new THREE.Vector3(1.31, 0, .01),
    ]), new THREE.LineBasicMaterial({ color: index ? "#b67260" : "#659d86" }));
    flap.add(foldLine); letter.add(flap);
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(.21, .21, .04, 40), index ? paper : gold);
    seal.rotation.x = Math.PI / 2; seal.position.set(0, -.86, .04); flap.add(seal);
    label(letter, "PARLEY POST", 1.5, .25, index ? "#703b34" : "#294c3e", -.62, .23);
    const side = index ? 1 : -1;
    letter.position.set(side * 2.65, side * -.28, .4);
    letter.rotation.set(-.07, side * -.14, side * .17);
    group.add(letter);
    return { letter, insert, flap, side };
  });
  const paths = [
    new THREE.CatmullRomCurve3([new THREE.Vector3(-3, .7, -.4), new THREE.Vector3(-1.25, 2.1, -.3), new THREE.Vector3(1.4, 1.9, -.3), new THREE.Vector3(3, .4, -.4)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(3, -.6, -.4), new THREE.Vector3(1.1, -2, -.3), new THREE.Vector3(-1.3, -1.7, -.3), new THREE.Vector3(-3, -.4, -.4)]),
  ];
  const parcels = paths.map((path, index) => {
    group.add(new THREE.Mesh(new THREE.TubeGeometry(path, 70, .012, 5, false), seam));
    const courier = new THREE.Group();
    box(courier, .3, .22, .06, index ? coral : gold);
    courier.rotation.z = -.2; group.add(courier); return courier;
  });
  const stamp = new THREE.Group();
  box(stamp, .8, .8, .14, gold);
  label(stamp, "p", .55, .55, "#2b5544", .02, .09);
  stamp.rotation.z = -.12; stamp.position.set(0, .03, 1);
  group.add(stamp);
  let alive = true, available = true, visible = true, frame, last = performance.now(), elapsed = 0;
  let targetX = 0, targetY = 0, tiltX = 0, tiltY = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function pose(delta) {
    tiltX = THREE.MathUtils.damp(tiltX, targetX, 5, delta);
    tiltY = THREE.MathUtils.damp(tiltY, targetY, 5, delta);
    group.rotation.set(tiltY * .1, tiltX * .18, 0);
    letters.forEach(({ letter, insert, flap, side }, index) => {
      const open = THREE.MathUtils.smoothstep(Math.sin(elapsed * .9 + index * Math.PI), -.1, .8);
      flap.rotation.x = open * 2.8;
      insert.position.y = .15 + open * .8;
      letter.position.y = side * -.28 + Math.sin(elapsed + index * 2) * .1;
      letter.rotation.z = side * .17 + Math.sin(elapsed * .6 + index) * .025;
    });
    paths.forEach((path, index) => {
      const progress = (elapsed * .16 + index * .5) % 1;
      parcels[index].position.copy(path.getPoint(progress));
      const tangent = path.getTangent(progress); parcels[index].rotation.z = Math.atan2(tangent.y, tangent.x);
    });
    stamp.rotation.z = -.12 + Math.sin(elapsed * .8) * .08;
    stamp.position.y = Math.sin(elapsed * .7) * .1;
    host.dataset.tilt = tiltX.toFixed(3);
  }
  function resize() {
    if (!alive || !available || !host.clientWidth || !host.clientHeight) return;
    const width = host.clientWidth, height = host.clientHeight;
    renderer.setSize(width, height, false);
    const halfWidth = Math.max(5.4, 3 * width / height);
    camera.left = -halfWidth; camera.right = halfWidth;
    camera.top = halfWidth * height / width; camera.bottom = -camera.top;
    camera.updateProjectionMatrix(); renderer.render(scene, camera);
  }
  const pointer = event => {
    const bounds = host.getBoundingClientRect();
    targetX = ((event.clientX - bounds.left) / bounds.width - .5) * 2;
    targetY = ((event.clientY - bounds.top) / bounds.height - .5) * 2;
  };
  const leave = () => { targetX = 0; targetY = 0; };
  function draw(now) {
    if (!alive) return;
    frame = requestAnimationFrame(draw);
    const delta = Math.max(0, Math.min((now - last) / 1000, .05)); last = now;
    if (!available || !visible || document.hidden) return;
    const paused = isPaused() || reduced.matches;
    host.dataset.motion = paused ? "paused" : "playing";
    if (paused) return;
    elapsed += delta; pose(delta); renderer.render(scene, camera);
  }
  const lost = event => { event.preventDefault(); available = false; host.dataset.scene = "fallback"; };
  const restored = () => { available = true; resize(); host.dataset.scene = "ready"; };
  const observer = new ResizeObserver(resize); observer.observe(host);
  const intersection = new IntersectionObserver(entries => { visible = entries.at(-1)?.isIntersecting; }); intersection.observe(host);
  host.addEventListener("pointermove", pointer); host.addEventListener("pointerleave", leave);
  canvas.addEventListener("webglcontextlost", lost); canvas.addEventListener("webglcontextrestored", restored);
  pose(0); resize(); host.dataset.scene = "ready"; frame = requestAnimationFrame(draw);
  return {
    dispose() {
      alive = false; cancelAnimationFrame(frame); observer.disconnect(); intersection.disconnect();
      host.removeEventListener("pointermove", pointer); host.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", restored);
      const geometries = new Set(), materials = new Set();
      scene.traverse(object => { if (object.geometry) geometries.add(object.geometry); if (object.material) materials.add(object.material); });
      geometries.forEach(geometry => geometry.dispose()); materials.forEach(mat => mat.dispose());
      textures.forEach(texture => texture.dispose()); renderer.dispose(); canvas.remove(); delete host.dataset.scene;
    },
  };
}
