/* ============================================================
   SPIDER WEBSITE — script.js
   Single IIFE — no ES modules (file:// compatible)
   ============================================================ */
(function () {
  "use strict";

  /* ----------------------------------------------------------
     1. DOM REFERENCES
     ---------------------------------------------------------- */
  var navbar = document.getElementById("navbar");
  var hamburger = document.getElementById("hamburger");
  var navLinks = document.getElementById("nav-links");
  var hero = document.getElementById("hero");
  var heroCTA = document.querySelector(".hero-cta");
  var backToTop = document.getElementById("back-to-top");
  var statValues = document.querySelectorAll(".stat-value[data-target]");
  var anatLabels = document.querySelectorAll(".anatomy-label");
  var anatTooltip = document.getElementById("anatomy-tooltip");
  var webSVG = document.getElementById("spider-web-svg");
  var askBtn = document.getElementById("ask-spider-btn");
  var reactionOut = document.getElementById("spider-reaction-output");
  var reactionSpider = document.querySelector(".reaction-spider");

  /* ----------------------------------------------------------
     2. UTILITY — SMOOTH SCROLL
     ---------------------------------------------------------- */
  function smoothScrollTo(targetId) {
    var el = document.getElementById(targetId);
    if (!el) return;
    try {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) {
      // Fallback for browsers that don't support smooth scrollIntoView
      el.scrollIntoView();
    }
  }

  /* ----------------------------------------------------------
     3. NAVBAR
        - Sticky background on scroll (.scrolled class)
        - Hamburger toggle
        - Nav link smooth scroll + close mobile menu
        - Back-to-top button
        - Hero CTA button
     ---------------------------------------------------------- */
  function initNavbar() {
    if (!navbar) return;

    /* Sticky navbar background */
    function handleNavScroll() {
      if (window.scrollY > 50) {
        navbar.classList.add("scrolled");
      } else {
        navbar.classList.remove("scrolled");
      }
    }

    window.addEventListener("scroll", handleNavScroll, { passive: true });
    handleNavScroll(); // run once on init

    /* Hamburger menu toggle */
    if (hamburger && navLinks) {
      hamburger.addEventListener("click", function () {
        var isOpen = navLinks.classList.toggle("nav-open");
        hamburger.classList.toggle("open", isOpen);
        hamburger.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });
    }

    /* Nav link clicks — smooth scroll + close mobile menu */
    if (navLinks) {
      navLinks.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function (e) {
          e.preventDefault();
          var href = link.getAttribute("href");
          if (!href || href.charAt(0) !== "#") return;
          var targetId = href.slice(1);
          closeMobileMenu();
          smoothScrollTo(targetId);
        });
      });
    }

    /* Nav logo click */
    var navLogo = document.querySelector(".nav-logo");
    if (navLogo) {
      navLogo.addEventListener("click", function (e) {
        e.preventDefault();
        closeMobileMenu();
        smoothScrollTo("hero");
      });
    }

    /* Back-to-top */
    if (backToTop) {
      backToTop.addEventListener("click", function () {
        smoothScrollTo("hero");
      });
    }

    /* Hero CTA */
    if (heroCTA) {
      heroCTA.addEventListener("click", function () {
        smoothScrollTo("intro");
      });
    }

    /* Close mobile menu when clicking outside */
    document.addEventListener("click", function (e) {
      if (!navbar.contains(e.target) && navLinks && navLinks.classList.contains("nav-open")) {
        closeMobileMenu();
      }
    });
  }

  function closeMobileMenu() {
    if (navLinks) navLinks.classList.remove("nav-open");
    if (hamburger) {
      hamburger.classList.remove("open");
      hamburger.setAttribute("aria-expanded", "false");
    }
  }

  /* ----------------------------------------------------------
     4. SCROLL REVEAL (IntersectionObserver)
        - Single shared observer
        - One-shot: unobserve after reveal
        - Triggers counter when data-reveal="counter" intersects
        - Fallback for browsers without IntersectionObserver
     ---------------------------------------------------------- */
  function initScrollReveal() {
    var revealEls = document.querySelectorAll("[data-reveal]");

    /* Fallback — no IntersectionObserver support */
    if (!("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) {
        el.classList.add("revealed");
      });
      triggerCounter();
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            observer.unobserve(entry.target); // one-shot
            if (entry.target.dataset.reveal === "counter") {
              triggerCounter();
            }
          }
        });
      },
      { threshold: 0.15 },
    );

    revealEls.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ----------------------------------------------------------
     5. PARALLAX (Hero section)
        - Only when prefers-reduced-motion is not set
        - Moves hero background on scroll
     ---------------------------------------------------------- */
  function initParallax() {
    if (!hero) return;
    /* Only run when the user has not requested reduced motion */
    var noPreference = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: no-preference)").matches : false;
    if (!noPreference) return;

    window.addEventListener(
      "scroll",
      function () {
        hero.style.backgroundPositionY = window.scrollY * 0.4 + "px";
      },
      { passive: true },
    );
  }

  /* ----------------------------------------------------------
     6. STATS COUNTER ANIMATION
        - triggerCounter() is guarded — fires only once per session
        - animateCount() uses requestAnimationFrame
     ---------------------------------------------------------- */
  var counterFired = false;

  function triggerCounter() {
    if (counterFired) return;
    counterFired = true;

    statValues.forEach(function (el) {
      var target = parseInt(el.dataset.target, 10);
      if (isNaN(target)) return;
      animateCount(el, 0, target, 1800);
    });
  }

  function animateCount(el, from, to, duration) {
    var startTime = null;
    var stat = el.closest(".stat");

    if (typeof requestAnimationFrame !== "undefined") {
      function step(now) {
        if (!startTime) startTime = now;
        var elapsed = now - startTime;
        var progress = Math.min(elapsed / duration, 1);
        // Ease-out cubic
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.floor(eased * (to - from) + from);

        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = to;
          // Pop animation
          if (stat) {
            stat.classList.add("counter-popped");
            setTimeout(function () {
              stat.classList.remove("counter-popped");
            }, 500);
          }
        }
      }
      requestAnimationFrame(step);
    } else {
      // setTimeout fallback
      var steps = 30;
      var delay = duration / steps;
      var current = from;
      var increment = (to - from) / steps;
      var timer = setInterval(function () {
        current += increment;
        if (current >= to) {
          clearInterval(timer);
          el.textContent = to;
        } else {
          el.textContent = Math.floor(current);
        }
      }, delay);
    }
  }

  /* ----------------------------------------------------------
     7. ANATOMY TOOLTIPS
        - mouseenter/focus → show tooltip
        - mouseleave/blur → hide tooltip
        - Global click outside → hide
        - positionTooltip() clamps to viewport (Req 6.6)
     ---------------------------------------------------------- */
  function initAnatomyTooltips() {
    if (!anatTooltip || !anatLabels.length) return;

    anatLabels.forEach(function (label) {
      label.addEventListener("mouseenter", showTooltip);
      label.addEventListener("focus", showTooltip);
      label.addEventListener("mouseleave", hideTooltip);
      label.addEventListener("blur", hideTooltip);
    });

    /* Click outside → hide tooltip */
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".anatomy-label")) {
        hideTooltip();
      }
    });
  }

  function showTooltip(e) {
    var label = e.currentTarget;
    var titleEl = anatTooltip.querySelector(".tooltip-title");
    var descEl = anatTooltip.querySelector(".tooltip-desc");
    if (titleEl) titleEl.textContent = label.dataset.part || "";
    if (descEl) descEl.textContent = label.dataset.desc || "";
    anatTooltip.classList.add("visible");
    positionTooltip(anatTooltip, label);
  }

  function hideTooltip() {
    if (anatTooltip) anatTooltip.classList.remove("visible");
  }

  function positionTooltip(tooltip, anchor) {
    /* Place tooltip below the anchor, clamped inside viewport */
    var rect = anchor.getBoundingClientRect();
    var tRect = tooltip.getBoundingClientRect();
    var scrollY = window.scrollY || window.pageYOffset || 0;
    var scrollX = window.scrollX || window.pageXOffset || 0;

    var top = rect.bottom + 10 + scrollY;
    var left = rect.left + scrollX;

    /* Clamp left so tooltip stays within viewport */
    var maxLeft = window.innerWidth - tRect.width - 8;
    left = Math.max(8, Math.min(left, maxLeft));

    /* Clamp top — if below viewport, show above anchor */
    var maxTop = window.innerHeight + scrollY - tRect.height - 8;
    if (top > maxTop) {
      top = rect.top + scrollY - tRect.height - 10;
    }

    tooltip.style.top = top + "px";
    tooltip.style.left = left + "px";
  }

  /* ----------------------------------------------------------
     8. SPIDER WEB MOUSE INTERACTION
        - mousemove: highlight strands within proximity radius
        - mouseleave: remove all highlights
     ---------------------------------------------------------- */
  function initWebInteraction() {
    if (!webSVG) return;

    var strands = webSVG.querySelectorAll("[data-strand]");

    webSVG.addEventListener("mousemove", function (e) {
      var rect = webSVG.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;

      /* Scale mouse coords to SVG viewBox (500x500) */
      var scaleX = 500 / rect.width;
      var scaleY = 500 / rect.height;
      var svgX = mx * scaleX;
      var svgY = my * scaleY;

      strands.forEach(function (strand) {
        var cx = parseFloat(strand.dataset.cx);
        var cy = parseFloat(strand.dataset.cy);
        var dist = Math.hypot(svgX - cx, svgY - cy);
        strand.classList.toggle("web-highlight", dist < 80);
      });
    });

    webSVG.addEventListener("mouseleave", function () {
      strands.forEach(function (s) {
        s.classList.remove("web-highlight");
      });
    });

    /* Touch support */
    webSVG.addEventListener(
      "touchmove",
      function (e) {
        e.preventDefault();
        var touch = e.touches[0];
        var rect = webSVG.getBoundingClientRect();
        var mx = touch.clientX - rect.left;
        var my = touch.clientY - rect.top;
        var scaleX = 500 / rect.width;
        var scaleY = 500 / rect.height;
        var svgX = mx * scaleX;
        var svgY = my * scaleY;

        strands.forEach(function (strand) {
          var cx = parseFloat(strand.dataset.cx);
          var cy = parseFloat(strand.dataset.cy);
          var dist = Math.hypot(svgX - cx, svgY - cy);
          strand.classList.toggle("web-highlight", dist < 80);
        });
      },
      { passive: false },
    );

    webSVG.addEventListener("touchend", function () {
      strands.forEach(function (s) {
        s.classList.remove("web-highlight");
      });
    });
  }

  /* ----------------------------------------------------------
     9. REACTION WIDGET
        - 12 humorous reactions
        - No-consecutive-repeat via do-while
        - Triggers CSS animation on reaction text + spider
     ---------------------------------------------------------- */
  var REACTIONS = [
    "Eight eyes and I still didn't see that coming.",
    "I've been doing this for 400 million years. I'm fine.",
    "Web's down for maintenance. Please try again in 30 seconds.",
    "My silk has tensile strength greater than steel. Your move.",
    "I eat mosquitoes for you and THIS is the thanks I get?",
    "According to my eight eyes, you look nervous.",
    "I am literally everywhere. Statistically speaking.",
    "Spinning. Always spinning. It's not a phase.",
    "The fly came willingly. I'm choosing to believe that.",
    "Size is irrelevant when you have venom.",
    "Why are you staring at me?",
    "Please respect my personal web.",
  ];

  function initReactionWidget() {
    if (!askBtn || !reactionOut) return;

    /* Guard: need at least 2 reactions to allow non-repeating selection */
    if (REACTIONS.length < 2) {
      console.error("Spider reactions: array must have at least 2 entries.");
      return;
    }

    var lastIndex = -1;

    askBtn.addEventListener("click", function () {
      /* Select random index ≠ lastIndex */
      var idx;
      do {
        idx = Math.floor(Math.random() * REACTIONS.length);
      } while (idx === lastIndex);
      lastIndex = idx;

      /* Update text */
      reactionOut.textContent = REACTIONS[idx];
      reactionOut.classList.add("has-content");

      /* Restart text animation */
      reactionOut.classList.remove("reaction-animate");
      void reactionOut.offsetWidth; // force reflow to restart animation
      reactionOut.classList.add("reaction-animate");

      /* Spider wiggle */
      if (reactionSpider) {
        reactionSpider.classList.remove("reaction-active");
        void reactionSpider.offsetWidth; // force reflow
        reactionSpider.classList.add("reaction-active");
      }
    });
  }

  /* ----------------------------------------------------------
     10. BOOT — DOMContentLoaded
         All init functions called here, each in try/catch
         so a single failure doesn't break the rest.
     ---------------------------------------------------------- */
  function boot() {
    try {
      initNavbar();
    } catch (e) {
      console.error("initNavbar:", e);
    }
    try {
      initScrollReveal();
    } catch (e) {
      console.error("initScrollReveal:", e);
    }
    try {
      initParallax();
    } catch (e) {
      console.error("initParallax:", e);
    }
    try {
      initAnatomyTooltips();
    } catch (e) {
      console.error("initAnatomyTooltips:", e);
    }
    try {
      initWebInteraction();
    } catch (e) {
      console.error("initWebInteraction:", e);
    }
    try {
      initReactionWidget();
    } catch (e) {
      console.error("initReactionWidget:", e);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    // DOM already ready (script deferred / at bottom of body)
    boot();
  }
})();
