import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const palette = {
  lilac: { core: 0xa566ff, loop: 0xf0e9ff, accent: 0xfff21a, metalness: 0.52, roughness: 0.19 },
  chrome: { core: 0xcad0d8, loop: 0xffffff, accent: 0x33323a, metalness: 0.94, roughness: 0.12 },
  citrus: { core: 0xfff21a, loop: 0xf04438, accent: 0x222018, metalness: 0.24, roughness: 0.22 },
};
const scenes = [];

function createSculpture() {
  const group = new THREE.Group();
  const geometry = new THREE.SphereGeometry(1, 64, 48);
  const position = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  for (let index = 0; index < position.count; index += 1) {
    vertex.fromBufferAttribute(position, index);
    const wobble = 1 + 0.085 * Math.sin(vertex.x * 2.4 + vertex.y * 2.1) * Math.cos(vertex.z * 2.6 - vertex.x * 1.4);
    vertex.multiplyScalar(wobble);
    position.setXYZ(index, vertex.x, vertex.y, vertex.z);
  }
  geometry.computeVertexNormals();

  const core = new THREE.MeshPhysicalMaterial({ color: palette.lilac.core, metalness: 0.52, roughness: 0.19, clearcoat: 1, clearcoatRoughness: 0.1, iridescence: 0.42, iridescenceIOR: 1.7, envMapIntensity: 1.55 });
  const loopMaterial = new THREE.MeshPhysicalMaterial({ color: palette.lilac.loop, metalness: 0.88, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.8 });
  const accentMaterial = new THREE.MeshStandardMaterial({ color: palette.lilac.accent, metalness: 0.45, roughness: 0.2, emissive: 0x282000, emissiveIntensity: 0.25 });

  const organic = new THREE.Mesh(geometry, core);
  organic.scale.set(1.15, 1.28, 0.92);
  group.add(organic);

  const knotGeometry = new THREE.TorusKnotGeometry(0.83, 0.115, 220, 24, 2, 3);
  const knot = new THREE.Mesh(knotGeometry, loopMaterial);
  knot.rotation.set(0.52, 0.26, -0.34);
  knot.scale.set(1.18, 1.18, 1.18);
  group.add(knot);

  const orbitGeometry = new THREE.TorusGeometry(1.62, 0.022, 10, 220);
  const orbit = new THREE.Mesh(orbitGeometry, accentMaterial);
  orbit.rotation.set(1.12, -0.38, 0.48);
  group.add(orbit);

  const pebble = new THREE.Mesh(new THREE.SphereGeometry(0.13, 28, 20), accentMaterial);
  pebble.position.set(1.56, 0.74, 0.18);
  group.add(pebble);

  return { group, core, loopMaterial, accentMaterial, geometry, knotGeometry, orbitGeometry, pebble };
}

function createScene(container, kind) {
  if (!container || !window.WebGLRenderingContext) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power", stencil: false });
  } catch (error) {
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0, kind === "hero" ? 6.5 : 6.4);
  const rendererDpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.25 : 1.65);
  renderer.setPixelRatio(rendererDpr);
  renderer.setSize(container.clientWidth, container.clientHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.domElement.setAttribute("aria-hidden", "true");
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xcac4ff, 0x17121f, 2.05));
  const key = new THREE.DirectionalLight(0xffffff, 3.8);
  key.position.set(-3.5, 4, 5);
  scene.add(key);
  const lavender = new THREE.PointLight(0xa566ff, 30, 12, 1.7);
  lavender.position.set(3, 1.6, -1.5);
  scene.add(lavender);
  const warm = new THREE.PointLight(0xfff2b8, 19, 11, 1.8);
  warm.position.set(-3.5, -2, 2.5);
  scene.add(warm);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = new RoomEnvironment();
  const envMap = pmrem.fromScene(environment, 0.04).texture;
  scene.environment = envMap;
  environment.dispose();
  pmrem.dispose();

  const sculpture = createSculpture();
  scene.add(sculpture.group);
  const clock = new THREE.Clock();
  const pointer = new THREE.Vector2(0, 0);
  const target = new THREE.Vector2(0, 0);
  let visible = false;
  let frame = 0;
  let disposed = false;
  let dragging = false;
  let activePointerId = null;
  let previousX = 0;
  let previousY = 0;
  let yaw = 0;
  let pitch = 0;
  let desiredYaw = 0;
  let desiredPitch = 0;
  const reducedScale = kind === "hero" ? 0.76 : 0.82;
  sculpture.group.scale.setScalar(reducedScale);

  const resizeObserver = new ResizeObserver(() => {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  });
  resizeObserver.observe(container);

  const intersectionObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) render();
  }, { threshold: 0.02 });
  intersectionObserver.observe(container);

  function onPointerMove(event) {
    if (dragging && event.pointerId !== activePointerId) return;
    const bounds = container.getBoundingClientRect();
    target.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    target.y = -(((event.clientY - bounds.top) / bounds.height) * 2 - 1);
    if (dragging && event.pointerId === activePointerId) {
      desiredYaw += (event.clientX - previousX) * 0.008;
      desiredPitch += (event.clientY - previousY) * 0.006;
      desiredPitch = THREE.MathUtils.clamp(desiredPitch, -0.8, 0.8);
      previousX = event.clientX;
      previousY = event.clientY;
    }
    if (kind === "hero") pointer.copy(target);
    if (kind === "playground" && dragging && reducedMotion) {
      sculpture.group.rotation.y = desiredYaw;
      sculpture.group.rotation.x = desiredPitch;
      render();
    }
  }

  function onPointerDown(event) {
    if (kind !== "playground" || event.target !== renderer.domElement || !event.isPrimary || event.button !== 0) return;
    dragging = true;
    activePointerId = event.pointerId;
    previousX = event.clientX;
    previousY = event.clientY;
    container.classList.add("is-dragging");
    container.closest(".play-stage")?.classList.add("has-interacted");
    if (renderer.domElement.setPointerCapture) {
      try {
        renderer.domElement.setPointerCapture(event.pointerId);
      } catch {
        // Dragging can still continue inside the scene without pointer capture.
      }
    }
  }

  function finishDrag(pointerId = activePointerId, releaseCapture = true) {
    if (activePointerId === null || pointerId !== activePointerId) return;
    const releasedPointerId = activePointerId;
    activePointerId = null;
    dragging = false;
    container.classList.remove("is-dragging");
    if (releaseCapture && renderer.domElement.hasPointerCapture?.(releasedPointerId)) {
      try {
        renderer.domElement.releasePointerCapture(releasedPointerId);
      } catch {
        // The browser may already have released capture during cancellation.
      }
    }
  }

  function onPointerUp(event) { finishDrag(event.pointerId); }
  function onLostPointerCapture(event) { finishDrag(event.pointerId, false); }
  function onDocumentPointerMove(event) {
    if (!dragging || event.pointerId !== activePointerId) return;
    const hitTarget = document.elementFromPoint(event.clientX, event.clientY);
    if (!container.contains(hitTarget)) finishDrag(event.pointerId);
  }
  function onWindowBlur() { finishDrag(); }
  function onVisibilityChange() {
    if (document.hidden) finishDrag();
    render();
  }

  function onMaterial(event) {
    if (kind !== "playground") return;
    const colors = palette[event.detail];
    if (!colors) return;
    sculpture.core.color.setHex(colors.core);
    sculpture.core.metalness = colors.metalness;
    sculpture.core.roughness = colors.roughness;
    sculpture.loopMaterial.color.setHex(colors.loop);
    sculpture.accentMaterial.color.setHex(colors.accent);
    sculpture.accentMaterial.emissive.setHex(event.detail === "citrus" ? 0x482005 : 0x282000);
    render();
  }

  container.addEventListener("pointermove", onPointerMove, { passive: true });
  container.addEventListener("pointerdown", onPointerDown, { passive: true });
  container.addEventListener("pointerup", onPointerUp, { passive: true });
  container.addEventListener("pointercancel", onPointerUp, { passive: true });
  container.addEventListener("pointerleave", onPointerUp, { passive: true });
  renderer.domElement.addEventListener("lostpointercapture", onLostPointerCapture);
  document.addEventListener("pointermove", onDocumentPointerMove, { passive: true });
  window.addEventListener("blur", onWindowBlur);
  window.addEventListener("deltax6:material", onMaterial);
  document.addEventListener("visibilitychange", onVisibilityChange);

  function render() {
    if (disposed || !visible || document.hidden) return;
    if (frame) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }

  function draw() {
    frame = 0;
    if (disposed || !visible || document.hidden) return;
    const elapsed = clock.getElapsedTime();
    if (!reducedMotion) {
      sculpture.group.rotation.y += (desiredYaw + Math.sin(elapsed * 0.28) * 0.08 - sculpture.group.rotation.y) * 0.045;
      sculpture.group.rotation.x += (desiredPitch + Math.sin(elapsed * 0.21) * 0.055 - sculpture.group.rotation.x) * 0.045;
      sculpture.group.rotation.z = Math.sin(elapsed * 0.18) * 0.065;
      if (kind === "hero") {
        sculpture.group.rotation.y += pointer.x * 0.0008;
        sculpture.group.rotation.x += pointer.y * 0.0005;
      }
      sculpture.pebble.position.x = 1.56 + Math.cos(elapsed * 0.58) * 0.1;
      sculpture.pebble.position.y = 0.74 + Math.sin(elapsed * 0.58) * 0.12;
    }
    sculpture.group.rotation.y += (target.x * 0.05 - sculpture.group.rotation.y) * (kind === "hero" ? 0.008 : 0.002);
    renderer.render(scene, camera);
    if (!reducedMotion) frame = requestAnimationFrame(draw);
  }

  render();
  scenes.push({ dispose() {
    disposed = true;
    if (frame) cancelAnimationFrame(frame);
    finishDrag();
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    container.removeEventListener("pointermove", onPointerMove);
    container.removeEventListener("pointerdown", onPointerDown);
    container.removeEventListener("pointerup", onPointerUp);
    container.removeEventListener("pointercancel", onPointerUp);
    container.removeEventListener("pointerleave", onPointerUp);
    renderer.domElement.removeEventListener("lostpointercapture", onLostPointerCapture);
    document.removeEventListener("pointermove", onDocumentPointerMove);
    window.removeEventListener("blur", onWindowBlur);
    window.removeEventListener("deltax6:material", onMaterial);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    scene.environment?.dispose?.();
    sculpture.geometry.dispose();
    sculpture.knotGeometry.dispose();
    sculpture.orbitGeometry.dispose();
    sculpture.group.traverse((object) => {
      if (object.isMesh) {
        object.geometry?.dispose?.();
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
        else object.material?.dispose?.();
      }
    });
    renderer.dispose();
    renderer.domElement.remove();
  } });
}

document.querySelectorAll("[data-three-scene]").forEach((container) => createScene(container, container.dataset.threeScene));
window.addEventListener("pagehide", () => scenes.forEach((instance) => instance.dispose()), { once: true });
