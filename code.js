/**
 * Personal Website - Source code of caledrosforge.com
 * Copyright (C) 2026  David Arnado
 *
 * This file is part of Personal Website.
 *
 * Personal Website is free software; you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation; either version 2 of the License, or
 * (at your option) any later version.

 * Personal Website is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.

 * You should have received a copy of the GNU General Public License along
 * with Personal Website; if not, see <https://www.gnu.org/licenses/>.
 */

import * as THREE from "three";
/* ===== Theme switch + typewriter ===== */
(function () {
  var root = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Theme switch */
  var btn = document.getElementById("theme");
  function label() {
    btn.setAttribute(
      "aria-label",
      root.dataset.theme === "dark"
        ? "Switch to light theme"
        : "Switch to dark theme",
    );
  }
  function apply(t) {
    root.dataset.theme = t;
    try {
      localStorage.setItem("theme", t);
    } catch (e) {}
    label();
  }
  label();
  btn.addEventListener("click", function (e) {
    var next = root.dataset.theme === "dark" ? "light" : "dark";
    if (!document.startViewTransition || reduce) {
      apply(next);
      return;
    }
    var r = btn.getBoundingClientRect(),
      x = r.left + r.width / 2,
      y = r.top + r.height / 2;
    var rad = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y),
    );
    var vt = document.startViewTransition(function () {
      apply(next);
    });
    vt.ready.then(function () {
      root.animate(
        {
          clipPath: [
            "circle(0px at " + x + "px " + y + "px)",
            "circle(" + rad + "px at " + x + "px " + y + "px)",
          ],
        },
        {
          duration: 650,
          easing: "cubic-bezier(.4,0,.2,1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    });
  });

  /* Typewriter in the hero */
  var phrases = [
    "custom Gutenberg blocks.",
    "WordPress plugins.",
    "animated text.",
    "3D elements inside the editor.",
    "tools for designers.",
  ];
  var el = document.getElementById("type");
  if (reduce) {
    el.textContent = phrases[0];
    return;
  }
  var p = 0,
    i = 0,
    del = false;
  function tick() {
    var s = phrases[p],
      wait = del ? 35 : 70;
    el.textContent = s.slice(0, i);
    if (!del && i === s.length) {
      del = true;
      wait = 1700;
    } else if (del && i === 0) {
      del = false;
      p = (p + 1) % phrases.length;
      wait = 350;
    } else {
      i += del ? -1 : 1;
    }
    setTimeout(tick, wait);
  }
  setTimeout(tick, 500);
})();

/* Hero 3D: blocks assemble into a frame, then drift and follow the pointer */
(function () {
  var host = document.getElementById("scene");
  if (!host) return;
  var root = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.z = 12;
  var group = new THREE.Group();
  scene.add(group);

  var box = new THREE.BoxGeometry(1, 1, 1),
    edges = new THREE.EdgesGeometry(box);
  var accentLine = new THREE.LineBasicMaterial({
    transparent: true,
    opacity: 0.95,
  });
  var mutedLine = new THREE.LineBasicMaterial({
    transparent: true,
    opacity: 0.7,
  });
  var accentFill = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  var mutedFill = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.06,
    depthWrite: false,
  });

  var cubes = [],
    n = 0;
  for (var x = -1; x <= 1; x++)
    for (var y = -1; y <= 1; y++)
      for (var z = -1; z <= 1; z++) {
        var k = Math.abs(x) + Math.abs(y) + Math.abs(z);
        if (k < 2) continue; /* corners (3) and edge midpoints (2) */
        var corner = k === 3;
        var m = new THREE.Mesh(box, corner ? accentFill : mutedFill);
        m.add(new THREE.LineSegments(edges, corner ? accentLine : mutedLine));
        m.scale.setScalar(corner ? 0.9 : 0.7);
        var a = n * 2.399963; /* golden angle: stable pseudo-random spread */
        var from = new THREE.Vector3(0, Math.sin(a * 1.7) * 7, Math.sin(a) * 9);
        cubes.push({
          u: Math.cos(a),
          mesh: m,
          base: new THREE.Vector3(x, y, z).multiplyScalar(1.75),
          from: from,
          phase: n * 0.7,
          spin: (n % 2 ? 1 : -1) * (0.2 + (n % 5) * 0.05),
        });
        group.add(m);
        n++;
      }

  function colors() {
    var cs = getComputedStyle(root);
    var acc = cs.getPropertyValue("--accent").trim(),
      mut = cs.getPropertyValue("--muted").trim();
    accentLine.color.set(acc);
    accentFill.color.set(acc);
    mutedLine.color.set(mut);
    mutedFill.color.set(mut);
  }
  function resize() {
    var w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    var sc = Math.min(1.15, Math.max(0.7, Math.min(w / 520, h / 480)));
    group.scale.setScalar(sc);
    /* world width visible at z=0, used to span the whole container */
    var visW =
      2 *
      Math.tan((camera.fov * Math.PI) / 360) *
      camera.position.z *
      camera.aspect;
    var wide = w > 900;
    group.position.x = wide
      ? visW * 0.27
      : 0; /* frame rests on the right on large screens */
    for (var i = 0; i < cubes.length; i++) {
      /* start scattered across the full width */
      cubes[i].from.x = (cubes[i].u * visW * 0.5 - group.position.x) / sc;
    }
  }

  var mx = 0,
    my = 0,
    tx = 0,
    ty = 0,
    start = performance.now(),
    running = false,
    raf = 0;
  function ease(t) {
    return 1 - Math.pow(1 - t, 3);
  }
  function frame(now) {
    var t = reduce ? 1e5 : now - start;
    var p = ease(Math.min(t / 2400, 1));
    tx += (mx - tx) * 0.05;
    ty += (my - ty) * 0.05;
    group.rotation.y = t * 0.00018 + tx * 0.5;
    group.rotation.x = 0.45 + ty * 0.35;
    for (var i = 0; i < cubes.length; i++) {
      var c = cubes[i],
        breathe = 1 + 0.07 * Math.sin(t * 0.0012 + c.phase) * p;
      c.mesh.position
        .copy(c.from)
        .lerp(c.base, p)
        .multiplyScalar(1)
        .addScaledVector(c.base, breathe - 1);
      c.mesh.rotation.set(0, 0, 0);
      c.mesh.rotation.y =
        (1 - p) * c.spin * 6 + Math.sin(t * 0.0008 + c.phase) * 0.12;
      c.mesh.rotation.x = (1 - p) * c.spin * 4;
    }
    renderer.render(scene, camera);
  }
  function loop(now) {
    if (!running) return;
    frame(now);
    raf = requestAnimationFrame(loop);
  }
  function play() {
    if (running || reduce) return;
    running = true;
    raf = requestAnimationFrame(loop);
  }
  function pause() {
    running = false;
    cancelAnimationFrame(raf);
  }

  colors();
  resize();
  frame(performance.now());
  if ("ResizeObserver" in window)
    new ResizeObserver(function () {
      resize();
      if (reduce) frame(0);
    }).observe(host);
  else addEventListener("resize", resize);
  new MutationObserver(function () {
    colors();
    if (reduce) frame(0);
  }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  addEventListener(
    "pointermove",
    function (e) {
      mx = (e.clientX / innerWidth - 0.5) * 2;
      my = (e.clientY / innerHeight - 0.5) * 2;
    },
    { passive: true },
  );
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      en[0].isIntersecting ? play() : pause();
    }).observe(host);
  } else play();
  document.addEventListener("visibilitychange", function () {
    document.hidden ? pause() : play();
  });
})();
