"use strict";

// A denied GPU context leaves the photo, drawings and project index usable.
window.createWorkshopRenderer = function createWorkshopRenderer(settings) {
  if (!window.THREE) return null;
  const canvas = document.createElement("canvas");
  const options = {powerPreference: "low-power", ...settings};
  try {
    const context = canvas.getContext("webgl2", options) || canvas.getContext("webgl", options);
    return context ? new THREE.WebGLRenderer({...options, canvas, context}) : null;
  } catch {
    return null;
  }
};

window.createWorkshopRoom = function createWorkshopRoom(config, openProject) {
  const stage = document.querySelector("#room-stage");
  const photo = document.querySelector("#scene-image");
  const markers = document.querySelector("#hotspots");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const T = window.THREE;
  const cols = 84, rows = 48;
  const halfFov = Math.tan(47 * Math.PI / 360);
  let width = 1, height = 1, artW = 1, artH = 1, left = 0, top = 0;
  let renderer, camera, scene, surface, xyz, raycaster, projected;
  let raf = 0, drag = null, inView = true;
  const view = {x: 0, y: 0, targetX: 0, targetY: 0, pointerX: 0, pointerY: 0};
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const smooth = (a, b, n) => {
    const t = clamp((n - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const depthBox = (u, v, x1, x2, y1, y2, feather) =>
    smooth(x1 - feather, x1 + feather, u) * (1 - smooth(x2 - feather, x2 + feather, u)) *
    smooth(y1 - feather, y1 + feather, v) * (1 - smooth(y2 - feather, y2 + feather, v));

  // Distances are relative scene units. The camera projects each point back
  // to its original photograph coordinate when the view is centered.
  function depthAt(u, v) {
    let d = 8.6 - 4.9 * smooth(.52, 1.02, v);
    const shapes = [
      [depthBox(u, v, .515, .775, .218, .594, .025), 5.35],
      [depthBox(u, v, .452, .74, .570, .674, .018), 4.75],
      [depthBox(u, v, .12, .46, .505, .621, .021), 5.65],
      [depthBox(u, v, .768, .876, .05, .226, .023), 5.2]
    ];
    for (const [weight, distance] of shapes) d += weight * (Math.min(distance, d) - d);
    return d;
  }

  const pins = config.projects.map(project => {
    const link = document.createElement("a");
    link.className = "hotspot";
    link.href = "#project/" + project.id;
    link.dataset.projectLink = project.id;
    link.setAttribute("aria-label", "打开" + project.object + "，" + project.name);
    const label = document.createElement("span");
    label.className = "hotspot-label";
    label.textContent = project.object;
    const pin = document.createElement("span");
    pin.className = "hotspot-pin";
    pin.setAttribute("aria-hidden", "true");
    link.append(label, pin);
    markers.append(link);
    return {link, point: project.point, id: project.id};
  });

  function coords(u, v) {
    const z = depthAt(u, v);
    return [
      ((left + artW * u) / width * 2 - 1) * (width / height) * halfFov * z,
      (1 - (top + artH * v) / height * 2) * halfFov * z, -z
    ];
  }

  function compose() {
    const aspect = (photo.naturalWidth || 1672) / (photo.naturalHeight || 941);
    width = Math.max(1, stage.clientWidth);
    height = Math.max(1, stage.clientHeight);
    const mobile = matchMedia("(max-width:740px), (max-width:1000px) and (max-aspect-ratio:1/1)").matches;
    artH = Math.max(height, width / aspect) * (mobile ? 1.025 : 1.045);
    if (mobile) artH = Math.min(artH, width / (.49 * aspect));
    artW = artH * aspect;
    const subject = mobile ? .605 : .51;
    left = clamp(width / 2 - artW * subject, Math.min(0, width - artW), 0);
    top = (height - artH) * (mobile ? .42 : .53);
    stage.style.setProperty("--art-start", Math.max(0, top) + "px");
    stage.style.setProperty("--art-end", Math.min(height, top + artH) + "px");
    Object.assign(photo.style, {width: artW + "px", height: artH + "px", left: left + "px", top: top + "px", right: "auto", bottom: "auto", objectFit: "fill"});
    if (renderer) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      for (let y = 0; y <= rows; y++) {
        for (let x = 0; x <= cols; x++) xyz.setXYZ(y * (cols + 1) + x, ...coords(x / cols, y / rows));
      }
      xyz.needsUpdate = true;
      surface.geometry.computeBoundingSphere();
    }
    draw();
  }

  function draw() {
    let dx = view.x * 15, dy = -view.y * 10;
    if (renderer) {
      camera.position.set(view.x * .32, view.y * .18, 0);
      camera.lookAt(0, 0, -6.3);
      camera.updateMatrixWorld();
      renderer.render(scene, camera);
      dx = 0; dy = 0;
    }
    photo.style.transform = renderer ? "" : "translate(" + dx + "px," + dy + "px)";
    for (const pin of pins) {
      const [u, v] = pin.point;
      let x = left + artW * u + dx, y = top + artH * v + dy;
      if (renderer) {
        projected.set(...coords(u, v)).project(camera);
        x = (projected.x + 1) * width / 2;
        y = (1 - projected.y) * height / 2;
      }
      pin.link.style.left = x.toFixed(2) + "px";
      pin.link.style.top = y.toFixed(2) + "px";
    }
  }

  function frame() {
    raf = 0;
    const tx = clamp(view.targetX + view.pointerX, -1, 1);
    const ty = clamp(view.targetY + view.pointerY, -1, 1);
    const ease = reducedMotion.matches ? 1 : .23;
    view.x += (tx - view.x) * ease;
    view.y += (ty - view.y) * ease;
    draw();
    if (Math.abs(tx - view.x) + Math.abs(ty - view.y) > .003 && inView) schedule();
  }
  function schedule() { if (!raf && inView) raf = requestAnimationFrame(frame); }

  function enableRelief() {
    if (!T || location.protocol === "file:" || !photo.naturalWidth) return;
    let candidate;
    try {
      candidate = window.createWorkshopRenderer({alpha: false, antialias: false});
      if (!candidate) return;
      const geometry = new T.BufferGeometry();
      xyz = new T.BufferAttribute(new Float32Array((cols + 1) * (rows + 1) * 3), 3);
      const uv = [], indices = [];
      for (let y = 0; y <= rows; y++) {
        for (let x = 0; x <= cols; x++) {
          uv.push(x / cols, 1 - y / rows);
          if (x < cols && y < rows) {
            const a = y * (cols + 1) + x, b = a + cols + 1;
            indices.push(a, b, a + 1, a + 1, b, b + 1);
          }
        }
      }
      geometry.setAttribute("position", xyz);
      geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      geometry.setIndex(indices);
      // The displayed image is resized to cover the viewport. Give WebGL a
      // separate bitmap with intrinsic dimensions for its texture allocation.
      const bitmap = document.createElement("canvas");
      bitmap.width = photo.naturalWidth;
      bitmap.height = photo.naturalHeight;
      bitmap.getContext("2d").drawImage(photo, 0, 0);
      const texture = new T.CanvasTexture(bitmap);
      texture.colorSpace = T.SRGBColorSpace;
      texture.needsUpdate = true;
      surface = new T.Mesh(geometry, new T.MeshBasicMaterial({map: texture, toneMapped: false}));
      scene = new T.Scene();
      scene.add(surface);
      camera = new T.PerspectiveCamera(47, 1, .1, 20);
      projected = new T.Vector3();
      raycaster = new T.Raycaster();
      renderer = candidate;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
      renderer.setClearColor(0x101c20);
      const canvas = renderer.domElement;
      canvas.className = "room-canvas";
      canvas.setAttribute("aria-hidden", "true");
      canvas.addEventListener("webglcontextlost", event => {
        event.preventDefault(); renderer = null; canvas.remove(); stage.dataset.view = "image"; compose();
      });
      document.querySelector("#scene-art").append(canvas);
      stage.dataset.view = "depth";
      compose();
    } catch {
      if (candidate) { candidate.domElement.remove(); candidate.dispose(); }
      renderer = null; stage.dataset.view = "image"; compose();
    }
  }

  function hitObject(px, py) {
    let u = (px - left - (renderer ? 0 : view.x * 15)) / artW;
    let v = (py - top + (renderer ? 0 : view.y * 10)) / artH;
    if (renderer) {
      raycaster.setFromCamera({x: 2 * px / width - 1, y: 1 - 2 * py / height}, camera);
      const hit = raycaster.intersectObject(surface)[0];
      if (hit && hit.uv) { u = hit.uv.x; v = 1 - hit.uv.y; }
    }
    return objectAtUV(u, v);
  }
  function objectAtUV(u, v) {
    const found = config.projects.find(project => {
      if (!project.area) return false;
      const [x1, y1, x2, y2] = project.area;
      return u >= x1 && u <= x2 && v >= y1 && v <= y2;
    });
    return found ? found.id : null;
  }
  function hoverObject(id) {
    if ((stage.dataset.hover || "") === (id || "")) return;
    stage.dataset.hover = id || "";
    for (const pin of pins) pin.link.classList.toggle("object-hover", pin.id === id);
  }

  stage.tabIndex = 0;
  stage.setAttribute("role", "group");
  stage.setAttribute("aria-label", "工作台视角，可以用方向键环顾，用 Tab 选择项目");
  stage.dataset.view = "image";
  stage.addEventListener("pointerdown", event => {
    if (event.button !== 0 || event.target.closest("a,button") || drag) return;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, vx: view.targetX, vy: view.targetY, moved: false};
    if (event.pointerType === "mouse") stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener("pointermove", event => {
    const rect = stage.getBoundingClientRect();
    if (drag && event.pointerId === drag.id) {
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (Math.hypot(dx, dy) < 5 && !drag.moved) return;
      drag.moved = true;
      stage.classList.add("dragging");
      view.pointerX = 0; view.pointerY = 0;
      view.targetX = clamp(drag.vx - dx / (width * .22), -1, 1);
      view.targetY = clamp(drag.vy + dy / (height * .28), -1, 1);
      schedule();
    } else if (event.pointerType === "mouse") {
      hoverObject(objectAtUV((event.clientX - rect.left - left) / artW, (event.clientY - rect.top - top) / artH));
      if (reducedMotion.matches) return;
      view.pointerX = ((event.clientX - rect.left) / width - .5) * .24;
      view.pointerY = (.5 - (event.clientY - rect.top) / height) * .2;
      schedule();
    }
  });
  function endPointer(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const select = event.type === "pointerup" && !drag.moved;
    drag = null;
    stage.classList.remove("dragging");
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    if (select) {
      const box = stage.getBoundingClientRect();
      const id = hitObject(event.clientX - box.left, event.clientY - box.top);
      const pin = pins.find(item => item.id === id);
      if (pin) openProject(pin.id, pin.link);
    }
  }
  stage.addEventListener("pointerup", endPointer);
  stage.addEventListener("pointercancel", endPointer);
  stage.addEventListener("pointerleave", () => { hoverObject(null); view.pointerX = 0; view.pointerY = 0; schedule(); });
  stage.addEventListener("keydown", event => {
    const delta = {ArrowLeft: [-.4, 0], ArrowRight: [.4, 0], ArrowUp: [0, .4], ArrowDown: [0, -.4]}[event.key];
    if (!delta || event.target !== stage) return;
    event.preventDefault();
    view.targetX = clamp(view.targetX + delta[0], -1, 1);
    view.targetY = clamp(view.targetY + delta[1], -1, 1);
    schedule();
  });
  document.querySelector("#room-reset").addEventListener("click", () => {
    view.targetX = 0; view.targetY = 0; view.pointerX = 0; view.pointerY = 0; schedule();
  });
  new ResizeObserver(compose).observe(stage);
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; if (inView) schedule(); }).observe(stage);
  photo.addEventListener("load", () => { compose(); if (!renderer) enableRelief(); });
  if (photo.getAttribute("src") !== config.roomImage) photo.src = config.roomImage;
  compose();
  if (photo.complete && photo.naturalWidth) enableRelief();
};
