import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function mountMarketScene(host, { isPaused = () => false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  } catch {
    host.dataset.scene = "fallback";
    return { dispose() {} };
  }
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "market-canvas";
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5.5, 5.5, 2.25, -2.25, .1, 50);
  camera.position.set(0, 0, 14);
  const root = new THREE.Group();
  scene.add(root, new THREE.HemisphereLight(0xffffff, 0x3b6253, 2.8));
  const key = new THREE.DirectionalLight(0xfff7e5, 3);
  key.position.set(-5, 7, 9); scene.add(key);
  const rim = new THREE.DirectionalLight(0xb0f6de, 1.5);
  rim.position.set(6, -2, 4); scene.add(rim);
  const geometry = new RoundedBoxGeometry(1.94, 2.48, .14, 3, .1);
  const cards = [], textures = [], materials = [];
  for (const [index, [symbol, mark, color, ink]] of [
    ["BNB", "B", "#e9cb70", "#5b4b20"],
    ["USDT", "₮", "#85bba7", "#305f49"],
    ["USDC", "$", "#89c7d1", "#325e68"],
  ].entries()) {
    const group = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({ color, roughness: .35, metalness: .12 });
    materials.push(material);
    group.add(new THREE.Mesh(geometry, material));
    const label = document.createElement("canvas");
    label.width = 512; label.height = 640;
    const ctx = label.getContext("2d");
    ctx.fillStyle = color; ctx.fillRect(0, 0, 512, 640);
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 2;
    ctx.globalAlpha = .5; ctx.font = "20px monospace"; ctx.fillText(`0${index + 1}`, 40, 56);
    ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(256, 274, 111, 0, Math.PI * 2); ctx.stroke();
    ctx.textAlign = "center"; ctx.font = "500 148px Arial"; ctx.fillText(mark, 256, 323);
    ctx.font = "25px monospace"; ctx.fillText(symbol, 256, 462);
    ctx.globalAlpha = .35; ctx.font = "14px monospace"; ctx.fillText("PARLEY / EXCHANGE", 256, 560);
    const texture = new THREE.CanvasTexture(label);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    textures.push(texture);
    const labelMaterial = new THREE.MeshBasicMaterial({ map: texture });
    materials.push(labelMaterial);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.79, 2.3), labelMaterial);
    face.position.z = .077; group.add(face);
    group.position.set((index - 1) * 2.95, [0, .53, -.2][index], 0);
    group.rotation.set(-.08, -.2, [-.22, .12, .17][index]);
    group.userData = { baseY: group.position.y, baseZ: group.rotation.z, phase: index * 2.1 };
    cards.push(group); root.add(group);
  }
  host.append(canvas);
  let alive = true, visible = true, frame, last = 0, elapsed = 0, hoverX = 0, hoverY = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const resize = () => {
    if (!alive) return;
    const width = host.clientWidth, height = host.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const ratio = width / height;
    camera.left = -5.5; camera.right = 5.5;
    camera.top = 5.5 / ratio; camera.bottom = -5.5 / ratio;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  const onPointer = event => {
    const bounds = host.getBoundingClientRect();
    hoverX = (event.clientX - bounds.left) / bounds.width - .5;
    hoverY = (event.clientY - bounds.top) / bounds.height - .5;
  };
  const onLeave = () => { hoverX = 0; hoverY = 0; };
  function draw(now) {
    if (!alive) return;
    frame = requestAnimationFrame(draw);
    const delta = last ? Math.min(40, now - last) : 0; last = now;
    if (!visible || document.hidden || isPaused() || reduced.matches) return;
    elapsed += delta / 1000;
    for (const card of cards) {
      card.position.y = card.userData.baseY + Math.sin(elapsed * .85 + card.userData.phase) * .17;
      card.rotation.z = card.userData.baseZ + Math.sin(elapsed * .55 + card.userData.phase) * .035;
      card.rotation.y = -.2 + Math.sin(elapsed * .45 + card.userData.phase) * .06;
    }
    root.rotation.y += (hoverX * .12 - root.rotation.y) * .035;
    root.rotation.x += (-hoverY * .09 - root.rotation.x) * .035;
    renderer.render(scene, camera);
  }
  const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(host);
  const intersection = new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting; });
  intersection.observe(host);
  const lost = event => {
    event.preventDefault(); host.dataset.scene = "fallback";
  };
  const restored = () => { resize(); host.dataset.scene = "ready"; };
  host.addEventListener("pointermove", onPointer);
  host.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  resize(); host.dataset.scene = "ready"; frame = requestAnimationFrame(draw);
  return {
    dispose() {
      alive = false; cancelAnimationFrame(frame);
      resizeObserver.disconnect(); intersection.disconnect();
      host.removeEventListener("pointermove", onPointer); host.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", restored);
      scene.traverse(object => object.geometry?.dispose());
      for (const texture of textures) texture.dispose();
      for (const material of materials) material.dispose();
      renderer.dispose(); canvas.remove(); delete host.dataset.scene;
    },
  };
}
