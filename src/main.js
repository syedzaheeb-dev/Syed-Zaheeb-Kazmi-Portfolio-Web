import * as THREE from "three";
import "./style.css";

// Three.js scene: a custom abstract "digital architecture" sculpture.
// Pointer movement changes the camera and drag rotates the object.
const canvas = document.querySelector("#heroScene");
let renderer, scene, camera, sculpture, outerGroup, particles;
let frameId = 0;
let pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
let dragging = false;
let previousPointer = { x: 0, y: 0 };
let dragRotation = { x: 0, y: 0 };
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function makeWireShape(geometry, color, opacity = 0.65) {
  const edges = new THREE.EdgesGeometry(geometry);
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  return new THREE.LineSegments(edges, material);
}

function initThreeScene() {
  if (!canvas) return;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(37, 1, 0.1, 100);
  camera.position.set(0, 0, 8.7);

  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene.add(new THREE.AmbientLight(0xc6e4b7, 1.25));
  const key = new THREE.PointLight(0xc3f78d, 55, 22);
  key.position.set(3.5, 3, 4);
  scene.add(key);
  const rim = new THREE.PointLight(0x478f72, 40, 18);
  rim.position.set(-4, -2, -1);
  scene.add(rim);

  outerGroup = new THREE.Group();
  sculpture = new THREE.Group();
  outerGroup.add(sculpture);
  scene.add(outerGroup);

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x284b34, metalness: 0.82, roughness: 0.22,
    emissive: 0x142719, emissiveIntensity: 0.65, flatShading: true
  });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), coreMat);
  sculpture.add(core);
  sculpture.add(makeWireShape(new THREE.IcosahedronGeometry(1.28, 1), 0xc1f28d, 0.85));

  // A second geometric shell gives the object a layered, engineered look.
  const shell = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.75, 0),
    new THREE.MeshBasicMaterial({ color: 0x9acb7b, wireframe: true, transparent: true, opacity: 0.26 })
  );
  shell.rotation.set(0.4, 0.2, 0.3);
  sculpture.add(shell);

  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xb7f27b, transparent: true, opacity: 0.72 });
  const ringSpecs = [
    [2.15, 0.012, 0.8, 0.2, 0.15],
    [2.55, 0.008, 1.25, -0.45, 0.5],
    [1.85, 0.01, 0.25, 1.1, -0.2]
  ];
  ringSpecs.forEach(([radius, tube, rx, ry, rz]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 180), ringMaterial.clone());
    ring.rotation.set(rx, ry, rz);
    outerGroup.add(ring);
  });

  // Floating small cubes orbit the centre, like data nodes.
  const nodeMat = new THREE.MeshStandardMaterial({
    color: 0xc0f18d, emissive: 0x36552a, emissiveIntensity: 1.1, metalness: 0.7, roughness: 0.2
  });
  for (let i = 0; i < 12; i++) {
    const size = i % 4 === 0 ? 0.12 : 0.065;
    const node = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), nodeMat.clone());
    node.userData = { angle: (i / 12) * Math.PI * 2, radius: 2.25 + (i % 3) * 0.25, speed: 0.12 + (i % 4) * 0.025, offset: i * 0.8 };
    outerGroup.add(node);
  }

  // A subtle particle field adds depth without using a background image.
  const positions = [];
  for (let i = 0; i < 520; i++) {
    positions.push((Math.random() - 0.5) * 11, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 6);
  }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  particles = new THREE.Points(particleGeometry, new THREE.PointsMaterial({
    color: 0xd2efc1, size: 0.012, transparent: true, opacity: 0.68
  }));
  scene.add(particles);

  resizeScene();
  window.addEventListener("resize", resizeScene);
  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerup", () => { dragging = false; });
  if (!reducedMotion) animate();
  else renderer.render(scene, camera);
}

function resizeScene() {
  if (!renderer || !canvas) return;
  const width = canvas.clientWidth || 600;
  const height = canvas.clientHeight || 500;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.position.z = width < 500 ? 9.4 : 8.7;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}

function onPointerDown(event) {
  dragging = true;
  previousPointer.x = event.clientX;
  previousPointer.y = event.clientY;
  canvas.setPointerCapture?.(event.pointerId);
}
function onPointerMove(event) {
  pointer.targetX = (event.clientX / window.innerWidth - 0.5) * 0.5;
  pointer.targetY = (event.clientY / window.innerHeight - 0.5) * 0.3;
  if (dragging) {
    dragRotation.y += (event.clientX - previousPointer.x) * 0.006;
    dragRotation.x += (event.clientY - previousPointer.y) * 0.006;
    previousPointer.x = event.clientX;
    previousPointer.y = event.clientY;
  }
}

function animate() {
  frameId = requestAnimationFrame(animate);
  const t = performance.now() * 0.00035;
  pointer.x += (pointer.targetX - pointer.x) * 0.025;
  pointer.y += (pointer.targetY - pointer.y) * 0.025;

  sculpture.rotation.x += (0.002 + pointer.y * 0.0008);
  sculpture.rotation.y += 0.003;
  outerGroup.rotation.x = dragRotation.x + pointer.y * 0.4;
  outerGroup.rotation.y = dragRotation.y + pointer.x * 0.5;
  outerGroup.children.forEach((child) => {
    if (child.userData?.angle !== undefined) {
      const d = child.userData;
      const angle = d.angle + t * d.speed * 8;
      child.position.set(Math.cos(angle) * d.radius, Math.sin(angle * 1.3 + d.offset) * 0.52, Math.sin(angle) * d.radius * 0.36);
      child.rotation.x += 0.008;
      child.rotation.y += 0.012;
    }
  });
  camera.position.x += (pointer.x * 0.6 - camera.position.x) * 0.02;
  camera.position.y += (-pointer.y * 0.4 - camera.position.y) * 0.02;
  camera.lookAt(0, 0, 0);
  particles.rotation.y = t * 0.07;
  renderer.render(scene, camera);
}
initThreeScene();

// Mobile navigation
const menuButton = document.querySelector("#menuButton");
const navigation = document.querySelector("#navigation");
menuButton?.addEventListener("click", () => navigation.classList.toggle("open"));
navigation?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => navigation.classList.remove("open")));

// Scroll progress and current section state
const progressLine = document.querySelector("#progressLine");
window.addEventListener("scroll", () => {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  progressLine.style.width = `${maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0}%`;
}, { passive: true });

const navLinks = [...document.querySelectorAll("#navigation a")];
const observedSections = [...document.querySelectorAll("main section[id]")];
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      navLinks.forEach((link) => link.classList.toggle("active", link.hash === `#${entry.target.id}`));
    }
  });
}, { rootMargin: "-35% 0px -55% 0px" });
observedSections.forEach((section) => sectionObserver.observe(section));

// Subtle tilt on project cards using pointer position
document.querySelectorAll(".feature-project, .current-project, .stack-card").forEach((card) => {
  card.addEventListener("pointermove", (event) => {
    if (window.innerWidth < 760) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty("--pointer-x", `${x * 8}deg`);
    card.style.setProperty("--pointer-y", `${-y * 5}deg`);
  });
  card.addEventListener("pointerleave", () => {
    card.style.removeProperty("--pointer-x");
    card.style.removeProperty("--pointer-y");
  });
});

// Copy contact details
const toast = document.querySelector("#toast");
let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2000);
}
document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      showToast("Copied to clipboard");
    } catch {
      showToast("Clipboard unavailable — copy the text manually");
    }
  });
});
document.querySelector("#year").textContent = new Date().getFullYear();

window.addEventListener("pagehide", () => {
  if (frameId) cancelAnimationFrame(frameId);
  renderer?.dispose();
});