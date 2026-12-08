// Purpose — site behaviour: hero scroll sequence, count-up ticker, carousel, video modal.
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Nav solid-on-scroll ---------- */
  var nav = document.getElementById("nav");
  function updateNav() {
    var y = window.scrollY || window.pageYOffset;
    var heroH = document.getElementById("hero") ? document.getElementById("hero").offsetHeight : 800;
    if (y > heroH - window.innerHeight * 0.5) {
      nav.classList.add("solid");
      nav.classList.remove("on-dark");
    } else {
      nav.classList.remove("solid");
      nav.classList.add("on-dark");
    }
  }
  window.addEventListener("scroll", updateNav, { passive: true });
  updateNav();

  var navToggle = document.getElementById("navToggle");
  var navLinksList = document.querySelector(".nav-links");
  if (navToggle) {
    navToggle.addEventListener("click", function () {
      navLinksList.classList.toggle("mobile-open");
    });
    navLinksList.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { navLinksList.classList.remove("mobile-open"); });
    });
  }

  /* ---------- Hero pinned scroll sequence ---------- */
  // The hero is two illustrated plates (layerA -> layerB) that dissolve into
  // each other as the page scrolls, rather than spinning or crossfading: B is
  // masked by #pp-dissolve-mask (in index.html), a static grain texture whose
  // own brightness is nudged as you scroll, sweeping a threshold across that
  // grain so B appears over A in uneven patches at once, never a wipe or a
  // spin. Plus a floating can on top. To use a different pair of images,
  // change data-img (and data-label) on #layerA / #layerB in index.html —
  // this script and the CSS don't need to change.
  var heroPin = document.getElementById("hero");
  var layerA = document.getElementById("layerA");
  var layerB = document.getElementById("layerB");
  var heroCan = document.getElementById("heroCan");
  var heroDuality = document.getElementById("heroDuality");
  var dualityRule = document.getElementById("dualityRule");
  var dualityLeft = document.getElementById("dualityLeft");
  var dualityRight = document.getElementById("dualityRight");
  var dissolveImg = document.getElementById("ppDissolveImg");
  var dualityStackedMQ = window.matchMedia("(max-width: 720px)");

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  [layerA, layerB].forEach(function (layer) {
    if (!layer) return;
    var bg = layer.querySelector(".hero-layer-bg");
    if (bg && layer.dataset.img) {
      bg.style.backgroundImage = "url('" + layer.dataset.img + "')";
    }
  });
  if (dualityLeft) dualityLeft.textContent = (layerA && layerA.dataset.label) || "";
  if (dualityRight) dualityRight.textContent = (layerB && layerB.dataset.label) || "";

  // The can's own size/position (.hero-can in styles.css) is derived from
  // --hero-nav-h and --hero-tagline-block, so it always clears the real nav
  // and the real tagline — not a guessed nav height, which drifts a few
  // pixels depending on font metrics and breaks the "~24px breathing room"
  // requirement. Measured from the actual rendered boxes instead, and
  // re-measured on resize and once web fonts finish loading (which can
  // nudge the nav's height after the initial layout).
  var navEl = document.getElementById("nav");
  function setHeroVars() {
    if (!navEl || !heroDuality) return;
    var navH = navEl.getBoundingClientRect().height;
    var taglineBlock = window.innerHeight - heroDuality.getBoundingClientRect().top;
    var root = document.documentElement.style;
    root.setProperty("--hero-nav-h", navH + "px");
    root.setProperty("--hero-tagline-block", taglineBlock + "px");
  }
  setHeroVars();
  window.addEventListener("resize", setHeroVars);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(setHeroVars);

  function onHeroScroll() {
    if (!heroPin) return;
    var rect = heroPin.getBoundingClientRect();
    var total = heroPin.offsetHeight - window.innerHeight;
    var scrolled = clamp01(-rect.top / total);

    // Phase 1 (0 -> 0.2): hold on plate A, can floats, perfectly upright
    // Phase 2 (0.2 -> 0.8): a noise threshold sweeps B in over A in patches
    // Phase 3 (0.78 -> 1): settle on plate B, duality line draws below the can

    var blend = clamp01((scrolled - 0.2) / 0.6);
    // #pp-dissolve-mask's <image> is a static grain texture (values kept off
    // pure black/white on purpose — see assets/img/dissolve-noise.png's
    // generator script) whose own brightness sweeps a threshold across that
    // grain (contrast is fixed high, so each pixel flips quickly from hidden
    // to shown rather than fading uniformly) — B appears over A in uneven
    // patches that grow as blend increases. brightness() is multiplicative,
    // so the range has to run low enough to flatten the texture's brightest
    // pixels to black at blend 0 and high enough to blow its darkest pixels
    // to white at blend 1 — a narrower range leaves permanently-stuck
    // patches that never fully clear.
    if (dissolveImg) dissolveImg.style.filter = "brightness(" + (0.3 + blend * 3.9) + ") contrast(12)";

    // the can stays dead centre and upright the whole time — only floats, never tilts or spins
    var rise = -scrolled * 40;
    heroCan.style.transform = "translate(-50%, -50%) translateY(" + rise + "px)";

    // duality tagline: starts drawing in partway through the dissolve (well
    // before Amsterdam fully resolves at scrolled 0.8) so it reads early,
    // rather than waiting for the reveal to finish. Always below the can.
    var tagline = clamp01((scrolled - 0.45) / 0.25);
    heroDuality.style.opacity = tagline;
    heroDuality.style.transform = "translateY(" + (10 - tagline * 10) + "px)";
    dualityRule.style.transform = (dualityStackedMQ.matches ? "scaleY(" : "scaleX(") + tagline + ")";
  }

  if (!reduceMotion) {
    // rAF-batched: a style write made synchronously inside a passive scroll
    // listener can land in a frame that's already been composited, so defer
    // the actual DOM writes to the next animation frame instead.
    var heroScrollQueued = false;
    function queueHeroScroll() {
      if (heroScrollQueued) return;
      heroScrollQueued = true;
      requestAnimationFrame(function () {
        heroScrollQueued = false;
        onHeroScroll();
      });
    }
    window.addEventListener("scroll", queueHeroScroll, { passive: true });
    window.addEventListener("resize", queueHeroScroll);
    onHeroScroll();
  }

  /* idle float on the can so it reads as "floating" even at rest */
  if (!reduceMotion && heroCan) {
    var floatEl = document.createElement("style");
    floatEl.textContent =
      "@keyframes pp-float { 0%,100% { margin-top: 0; } 50% { margin-top: -14px; } }" +
      "#heroCan img { animation: pp-float 4.5s ease-in-out infinite; }";
    document.head.appendChild(floatEl);
  }

  /* ---------- Custom cursor (desktop / fine-pointer only) ---------- */
  var cursorDot = document.getElementById("cursorDot");
  if (cursorDot && !window.matchMedia("(hover: none), (pointer: coarse)").matches) {
    var hoverTargets = "a, button, .pwp-card, .specimen-card, .video-916:not(.placeholder), .tag-chip";
    window.addEventListener("mousemove", function (e) {
      cursorDot.style.left = e.clientX + "px";
      cursorDot.style.top = e.clientY + "px";
      cursorDot.classList.add("on");
    }, { passive: true });
    document.addEventListener("mouseover", function (e) {
      if (e.target.closest(hoverTargets)) cursorDot.classList.add("hover");
    });
    document.addEventListener("mouseout", function (e) {
      if (e.target.closest(hoverTargets)) cursorDot.classList.remove("hover");
    });
    document.addEventListener("mouseleave", function () { cursorDot.classList.remove("on"); });
  }

  /* ---------- Count-up numbers ---------- */
  var counters = document.querySelectorAll(".count-up");
  var counted = new WeakSet();
  function animateCounter(el) {
    if (counted.has(el)) return;
    counted.add(el);
    var target = parseFloat(el.getAttribute("data-target") || "0");
    var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var prefix = el.getAttribute("data-prefix") || "";
    var start = 0;
    var duration = 1200;
    var t0 = null;
    // toLocaleString adds thousands separators (2000000 -> "2,000,000"), which
    // matters once a counter's target is a figure this large rather than a
    // small stat like 0.10 or 420.
    function format(v) {
      return v.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    }
    function step(ts) {
      if (!t0) t0 = ts;
      var p = clamp01((ts - t0) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      var val = start + (target - start) * eased;
      el.textContent = prefix + format(val);
      if (p < 1) requestAnimationFrame(step);
    }
    if (reduceMotion) {
      el.textContent = prefix + format(target);
    } else {
      requestAnimationFrame(step);
    }
  }
  if ("IntersectionObserver" in window) {
    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) animateCounter(e.target); });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { countObserver.observe(c); });
  } else {
    counters.forEach(animateCounter);
  }

  /* ---------- Chapter readout: a fixed micro-label naming the section in view ---------- */
  var mgChapter = document.getElementById("mgChapter");
  var chapterSections = document.querySelectorAll("[data-chapter]");
  if (mgChapter && chapterSections.length && "IntersectionObserver" in window) {
    var chapterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          mgChapter.textContent = e.target.getAttribute("data-chapter");
          mgChapter.classList.add("on");
        }
      });
    }, { threshold: 0, rootMargin: "-48% 0px -48% 0px" });
    chapterSections.forEach(function (s) { chapterObserver.observe(s); });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); revealObserver.unobserve(e.target); }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Funds Raised: a slow parallax drift on the photo ---------- */
  // The photo is framed 16% taller than its box (see .raised-photo-frame img)
  // so this can shift it a few px without ever exposing an edge.
  var raisedImg = document.querySelector(".raised-photo-frame img");
  if (raisedImg && !reduceMotion) {
    var raisedFrame = raisedImg.parentElement;
    var raisedParallaxQueued = false;
    function onRaisedParallax() {
      raisedParallaxQueued = false;
      var rect = raisedFrame.getBoundingClientRect();
      var mid = rect.top + rect.height / 2;
      var progress = clamp01(1 - mid / window.innerHeight);
      var shift = (progress - 0.5) * 40; // -20px .. 20px as it crosses the viewport
      raisedImg.style.transform = "translateY(" + shift + "px)";
    }
    function queueRaisedParallax() {
      if (raisedParallaxQueued) return;
      raisedParallaxQueued = true;
      requestAnimationFrame(onRaisedParallax);
    }
    window.addEventListener("scroll", queueRaisedParallax, { passive: true });
    window.addEventListener("resize", queueRaisedParallax);
    onRaisedParallax();
  }

  /* ---------- Botanicals: pinned horizontal scroll-jack ---------- */
  // Vertical scroll "stops" while this section is pinned — the stage fills
  // the full viewport (100vh, like the hero and tree pins above, which is
  // why those never show a gap), and scrolling instead drives the strip
  // right to left via onSpecimenScroll, until the last card is reached and
  // the pin releases and normal vertical scrolling resumes.
  var specimenPin = document.getElementById("ingredients");
  var specimenStage = document.getElementById("specimenStage");
  var specimenTrack = document.getElementById("specimenTrack");
  if (specimenPin && specimenStage && specimenTrack && !reduceMotion) {
    var onSpecimenScroll = function () {
      var rect = specimenPin.getBoundingClientRect();
      var total = specimenPin.offsetHeight - specimenStage.offsetHeight;
      if (total <= 0) return; // mid-resize: dimensions not settled yet
      var progress = clamp01(-rect.top / total);
      var maxX = specimenTrack.scrollWidth - specimenStage.clientWidth;
      specimenTrack.style.transform = "translateX(" + (-progress * maxX) + "px)";
    };
    var specimenQueued = false;
    function queueSpecimenScroll() {
      if (specimenQueued) return;
      specimenQueued = true;
      requestAnimationFrame(function () { specimenQueued = false; onSpecimenScroll(); });
    }
    window.addEventListener("scroll", queueSpecimenScroll, { passive: true });
    window.addEventListener("resize", queueSpecimenScroll);
    onSpecimenScroll();
  } else if (specimenPin && reduceMotion) {
    // Adds the *shared* .no-scrolljack class — see the tree section above for
    // why that's fine here too (nothing else currently keys off this one
    // specifically being reduced-motion rather than genuinely mobile).
    document.documentElement.classList.add("no-scrolljack");
  }

  /* ---------- People with Purpose carousel ---------- */
  var track = document.getElementById("pwpTrack");
  var prevBtn = document.getElementById("pwpPrev");
  var nextBtn = document.getElementById("pwpNext");
  if (track && prevBtn && nextBtn) {
    function cardStep() {
      var card = track.querySelector(".pwp-card");
      return card ? card.offsetWidth + 24 : 300;
    }
    prevBtn.addEventListener("click", function () { track.scrollBy({ left: -cardStep(), behavior: "smooth" }); });
    nextBtn.addEventListener("click", function () { track.scrollBy({ left: cardStep(), behavior: "smooth" }); });
  }

  /* ---------- Interview reader: press a portrait to open that person's
     actual interview spreads (cover, quote, Q&A) as a scrollable column of
     images. Built from data-person/data-count on each card rather than
     listing every image path in the HTML — assets/img/pwp/<slug>/1.jpg,
     2.jpg, etc. Closing (the one button, or Escape) returns to this
     section; it never navigates the page anywhere. ---------- */
  var personCards = Array.prototype.slice.call(document.querySelectorAll(".pwp-card[data-person]"));
  var interviewModal = document.getElementById("interviewModal");
  if (personCards.length && interviewModal) {
    var interviewScroll = document.getElementById("interviewScroll");
    var interviewName = document.getElementById("interviewName");
    var interviewRole = document.getElementById("interviewRole");

    function openInterview(card) {
      var slug = card.getAttribute("data-person");
      var count = parseInt(card.getAttribute("data-count") || "0", 10);
      interviewName.textContent = card.getAttribute("data-name") || "";
      interviewRole.textContent = card.getAttribute("data-role") || "";
      interviewScroll.innerHTML = "";
      for (var i = 1; i <= count; i++) {
        var img = document.createElement("img");
        img.src = "assets/img/pwp/" + slug + "/" + i + ".jpg";
        img.alt = (card.getAttribute("data-name") || "") + " — interview page " + i;
        img.loading = "lazy";
        interviewScroll.appendChild(img);
      }
      interviewScroll.scrollTop = 0;
      interviewModal.classList.add("open");
    }
    function closeInterview() {
      interviewModal.classList.remove("open");
      interviewScroll.innerHTML = "";
    }
    personCards.forEach(function (card) {
      card.addEventListener("click", function () { openInterview(card); });
    });
    document.getElementById("interviewClose").addEventListener("click", closeInterview);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && interviewModal.classList.contains("open")) closeInterview();
    });
  }

  /* ---------- Events marquee: duplicate the strip once for a seamless loop ---------- */
  var eventsTrack = document.querySelector(".events-track");
  if (eventsTrack) {
    var originalEventImgs = Array.prototype.slice.call(eventsTrack.children);
    originalEventImgs.forEach(function (img) {
      var clone = img.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      eventsTrack.appendChild(clone);
    });
  }

  /* ---------- Partners ticker: same duplicate-once-for-a-seamless-loop trick ---------- */
  var partnersTrack = document.querySelector(".partners-track");
  if (partnersTrack) {
    var originalPartnerLogos = Array.prototype.slice.call(partnersTrack.children);
    originalPartnerLogos.forEach(function (li) {
      var clone = li.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      partnersTrack.appendChild(clone);
    });
  }

  /* ---------- Video modal ---------- */
  // Plays either a locally hosted file (data-video, via <video>) or a
  // YouTube clip (data-youtube, via a youtube-nocookie.com <iframe>) inside
  // this in-page modal — clicking a card never navigates the tab away to
  // youtube.com, including the Collaborators section's founder video.
  var modal = document.getElementById("videoModal");
  var modalVideo = document.getElementById("modalVideo");
  var modalYoutube = document.getElementById("modalYoutube");
  var modalClose = document.getElementById("modalClose");
  var modalName = document.getElementById("modalName");
  var modalRole = document.getElementById("modalRole");
  var modalPendingNote = document.getElementById("modalPendingNote");

  document.querySelectorAll(".video-916:not(.placeholder), .pwp-card[data-youtube]").forEach(function (card) {
    card.addEventListener("click", function () {
      var src = card.getAttribute("data-video");
      var youtubeId = card.getAttribute("data-youtube");
      var pending = card.getAttribute("data-pending") === "true";
      modalName.textContent = card.getAttribute("data-name") || "";
      modalRole.textContent = card.getAttribute("data-role") || "";
      modalVideo.style.display = "none";
      modalVideo.removeAttribute("src");
      modalYoutube.style.display = "none";
      modalYoutube.removeAttribute("src");
      modalPendingNote.style.display = "none";
      if (youtubeId) {
        modalYoutube.style.display = "block";
        modalYoutube.src = "https://www.youtube-nocookie.com/embed/" + youtubeId + "?autoplay=1&rel=0";
      } else if (pending || !src) {
        modalPendingNote.style.display = "block";
      } else {
        modalVideo.style.display = "block";
        modalVideo.src = src;
      }
      modal.classList.add("open");
    });
  });
  function closeModal() {
    modal.classList.remove("open");
    modalVideo.pause();
    modalVideo.removeAttribute("src");
    modalYoutube.removeAttribute("src");
  }
  modalClose.addEventListener("click", closeModal);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

  /* ---------- Footer year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
