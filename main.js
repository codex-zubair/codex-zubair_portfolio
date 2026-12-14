(function () {
  "use strict";

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  /* ---------- Preloader ---------- */
  var preloader = document.getElementById("preloader");
  function hidePreloader() {
    if (!preloader) return;
    preloader.classList.add("done");
    setTimeout(function () { if (preloader && preloader.parentNode) preloader.parentNode.removeChild(preloader); }, 700);
  }
  if (prefersReduced) hidePreloader();
  else window.addEventListener("load", function () { setTimeout(hidePreloader, 350); });

  /* ---------- Custom cursor ---------- */
  var dot = document.querySelector(".cursor-dot");
  var ring = document.querySelector(".cursor-ring");
  if (dot && ring && finePointer && !prefersReduced) {
    var mx = window.innerWidth / 2, my = window.innerHeight / 2;
    var rx = mx, ry = my;
    var cursorShown = false;
    window.addEventListener("mousemove", function (e) {
      if (!cursorShown) { cursorShown = true; document.body.classList.add("cursor-ready"); }
      mx = e.clientX; my = e.clientY;
      dot.style.transform = "translate(" + mx + "px, " + my + "px) translate(-50%, -50%)";
    });
    (function loop() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = "translate(" + rx + "px, " + ry + "px) translate(-50%, -50%)";
      requestAnimationFrame(loop);
    })();
    document.querySelectorAll("a, button, .filter, .work-card, .app-card, .post-card, .research-card").forEach(function (el) {
      el.addEventListener("mouseenter", function () { ring.classList.add("hover"); });
      el.addEventListener("mouseleave", function () { ring.classList.remove("hover"); });
    });
  } else {
    if (dot && dot.parentNode) dot.parentNode.removeChild(dot);
    if (ring && ring.parentNode) ring.parentNode.removeChild(ring);
  }

  /* ---------- Cosmic space background ---------- */
  (function initSpace() {
    if (document.querySelector(".space-bg")) return;

    var canvas = document.createElement("canvas");
    canvas.className = "space-bg";
    canvas.setAttribute("aria-hidden", "true");
    document.body.insertBefore(canvas, document.body.firstChild);

    if (!document.querySelector(".aurora")) {
      var aurora = document.createElement("div");
      aurora.className = "aurora";
      aurora.setAttribute("aria-hidden", "true");
      aurora.innerHTML = '<span class="aurora-a"></span><span class="aurora-b"></span><span class="aurora-c"></span>';
      document.body.insertBefore(aurora, canvas.nextSibling);
    }

    var ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) { canvas.style.display = "none"; return; }

    var MOBILE = window.matchMedia("(max-width: 760px)").matches;
    var cores = navigator.hardwareConcurrency || 8;
    var saveData = navigator.connection && navigator.connection.saveData;
    var lowPerf = saveData || cores <= 4;
    var DPR_CAP = MOBILE ? 1.3 : 1.6;

    var W = 0, H = 0, dpr = 1;
    var stars = [];
    var shooting = [];
    var lastShot = 0;
    var nextShot = 3000 + Math.random() * 4000;
    var px = 0, py = 0, tx = 0, ty = 0;
    var raf = 0, lastFrame = 0, frameSkip = 0;
    var scrollY = window.scrollY || 0;

    var PALETTE = [
      "220,238,255", // white-blue
      "220,238,255",
      "220,238,255",
      "120,228,255", // cyan
      "160,145,255", // violet
      "255,150,240"  // magenta
    ];

    function buildStars() {
      var area = W * H;
      var target = Math.round(area / (MOBILE ? 9000 : 7000));
      var max = MOBILE ? 130 : 260;
      var min = MOBILE ? 60 : 100;
      var count = Math.max(min, Math.min(max, target));
      if (lowPerf) count = Math.round(count * 0.6);
      stars = [];
      for (var i = 0; i < count; i++) {
        var z = 0.18 + Math.random() * 0.82;
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          z: z,
          r: 0.35 + z * 1.35,
          c: PALETTE[(Math.random() * PALETTE.length) | 0],
          a: 0.35 + Math.random() * 0.55,
          ph: Math.random() * Math.PI * 2,
          tw: 0.0004 + Math.random() * 0.0014,
          vx: (Math.random() - 0.5) * 0.006 * z,
          vy: (0.004 + Math.random() * 0.012) * z
        });
      }
    }

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars();
      shooting.length = 0;
      if (prefersReduced) drawStatic();
    }

    function starPos(s) {
      var ox = px * 2.2 * s.z;
      var oy = (py * 2.2 + scrollY * 0.02) * s.z;
      return { x: s.x + ox, y: s.y + oy };
    }

    function drawStars(now) {
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var p = starPos(s);
        var x = p.x, y = p.y;
        if (x < -4) x += W; else if (x > W + 4) x -= W;
        if (y < -4) y += H; else if (y > H + 4) y -= H;
        var tw = 0.55 + 0.45 * Math.sin(now * s.tw + s.ph);
        var alpha = s.a * tw;
        if (s.r > 1.15) {
          ctx.fillStyle = "rgba(" + s.c + "," + (alpha * 0.12).toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(x, y, s.r * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "rgba(" + s.c + "," + alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function spawnShot(now) {
      if (prefersReduced || lowPerf) return;
      if (now - lastShot < nextShot) return;
      lastShot = now;
      nextShot = 6000 + Math.random() * 8000;
      var fromLeft = Math.random() > 0.35;
      var speed = 0.34 + Math.random() * 0.3;
      shooting.push({
        x: fromLeft ? -60 : W * (0.4 + Math.random() * 0.5),
        y: -40 + Math.random() * H * 0.45,
        vx: speed * (fromLeft ? 1 : -1),
        vy: speed * 0.5,
        life: 0,
        max: 900 + Math.random() * 700,
        len: 110 + Math.random() * 90,
        hue: Math.random() > 0.5 ? "120,228,255" : "255,150,240"
      });
    }

    function drawShots(dt, now) {
      for (var i = shooting.length - 1; i >= 0; i--) {
        var s = shooting[i];
        s.life += dt;
        if (s.life > s.max) { shooting.splice(i, 1); continue; }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        var fade = 1 - s.life / s.max;
        var mag = Math.hypot(s.vx, s.vy) || 1;
        var tailX = s.x - (s.vx / mag) * s.len;
        var tailY = s.y - (s.vy / mag) * s.len;
        var g = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
        g.addColorStop(0, "rgba(255,255,255," + (0.9 * fade).toFixed(3) + ")");
        g.addColorStop(0.35, "rgba(" + s.hue + "," + (0.6 * fade).toFixed(3) + ")");
        g.addColorStop(1, "rgba(" + s.hue + ",0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255," + (0.95 * fade).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function step(now) {
      raf = requestAnimationFrame(step);
      var dt = Math.min(48, now - lastFrame || 16);
      lastFrame = now;
      if (lowPerf) {
        frameSkip = (frameSkip + 1) % 2;
        if (frameSkip) return;
      }
      px += (tx - px) * 0.045;
      py += (ty - py) * 0.045;
      ctx.clearRect(0, 0, W, H);
      drawStars(now);
      spawnShot(now);
      drawShots(dt, now);
    }

    function drawStatic() {
      ctx.clearRect(0, 0, W, H);
      drawStars(1200);
    }

    function start() {
      if (prefersReduced) { drawStatic(); return; }
      if (raf) return;
      lastFrame = 0;
      raf = requestAnimationFrame(step);
    }

    function stop() {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }

    resize();
    start();

    var resizeTimer = 0;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 180);
    }, { passive: true });

    window.addEventListener("scroll", function () {
      scrollY = window.scrollY || window.pageYOffset;
    }, { passive: true });

    if (finePointer && !prefersReduced) {
      window.addEventListener("mousemove", function (e) {
        tx = (e.clientX / window.innerWidth - 0.5) * 22;
        ty = (e.clientY / window.innerHeight - 0.5) * 22;
      }, { passive: true });
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else start();
    });
  })();

  /* ---------- Mobile nav ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var links = document.querySelector(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    links.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && links.classList.contains("open")) {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- Year ---------- */
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Scroll progress + nav + to-top ---------- */
  var nav = document.getElementById("nav");
  var progress = document.querySelector(".page-progress i");
  var toTop = document.querySelector(".to-top");

  var onScroll = function () {
    var y = window.scrollY || window.pageYOffset;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    if (nav) nav.classList.toggle("scrolled", y > 24);
    if (progress) {
      progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
      progress.style.opacity = y > 4 ? "1" : "0";
    }
    if (toTop) toTop.hidden = y < 600;
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });

  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
    });
  }

  /* ---------- Work filters ---------- */
  var filters = document.querySelectorAll(".filter");
  var workCards = document.querySelectorAll(".work-card");
  if (filters.length && workCards.length) {
    filters.forEach(function (btn) {
      btn.addEventListener("click", function () {
        filters.forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        var f = btn.getAttribute("data-filter");
        workCards.forEach(function (card) {
          var cats = (card.getAttribute("data-cat") || "").split(" ");
          var show = f === "all" || cats.indexOf(f) !== -1;
          card.classList.toggle("hidden", !show);
        });
      });
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealTargets = document.querySelectorAll(
    ".section-head, .work-card, .bento-card, .research-card, .post-card, .app-card, .about-copy, .about-left, .contact-card, .stats"
  );
  revealTargets.forEach(function (el, i) {
    el.classList.add("reveal");
    el.style.transitionDelay = prefersReduced ? "0ms" : (Math.min(i % 6, 5) * 45) + "ms";
  });

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });
    revealTargets.forEach(function (el) { io.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Hero parallax ---------- */
  var visual = document.querySelector(".hero-visual");
  if (visual && finePointer && !prefersReduced) {
    window.addEventListener("mousemove", function (e) {
      var x = (e.clientX / window.innerWidth - 0.5) * 14;
      var y = (e.clientY / window.innerHeight - 0.5) * 14;
      visual.style.transform = "translate(" + x + "px, " + y + "px)";
    }, { passive: true });
  }

  /* ---------- Active nav link ---------- */
  var sections = document.querySelectorAll("main section[id]");
  var navAnchors = document.querySelectorAll(".nav-links a");
  if ("IntersectionObserver" in window && sections.length && navAnchors.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.getAttribute("id");
        navAnchors.forEach(function (a) {
          var href = a.getAttribute("href") || "";
          a.classList.toggle("active", href === "#" + id);
        });
      });
    }, { threshold: 0.25, rootMargin: "-80px 0px -55% 0px" });
    sections.forEach(function (s) { spy.observe(s); });
  }
})();
