"use strict";
// Feature: spider-website, Property 4: Anatomy tooltip show/hide round-trip
// Feature: spider-website, Property 7: Tooltip position clamped to viewport bounds

/* ============================================================
   Property tests for task 4.7 — Anatomy Tooltips
   Runs with: node tests/property-test-4-7.js

   Properties covered:
     Property 4 – show/hide round-trip leaves tooltip hidden
       Validates: Requirements 6.3, 6.4
     Property 7 – positionTooltip clamps left to [8, vw - tooltipW - 8]
       Validates: Requirements 6.6
   ============================================================ */

/* ----------------------------------------------------------
   SEEDED PRNG  (mulberry32 — deterministic, no external deps)
   ---------------------------------------------------------- */
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

var SEED = 0xdeadbeef;
var rand = mulberry32(SEED);

/* Helpers */
function randInt(min, max) {
  // inclusive on both ends
  return Math.floor(rand() * (max - min + 1)) + min;
}

function randFloat(min, max) {
  return rand() * (max - min) + min;
}

/* ----------------------------------------------------------
   MOCK DOM HELPERS
   ---------------------------------------------------------- */

/** Create a minimal classList mock */
function makeClassList(initial) {
  var classes = new Set(initial || []);
  return {
    add: function (cls) { classes.add(cls); },
    remove: function (cls) { classes.delete(cls); },
    contains: function (cls) { return classes.has(cls); },
    toggle: function (cls, force) {
      if (force === undefined) {
        if (classes.has(cls)) { classes.delete(cls); return false; }
        classes.add(cls); return true;
      }
      if (force) { classes.add(cls); } else { classes.delete(cls); }
      return force;
    },
  };
}

/** Create a mock tooltip element */
function makeTooltip(opts) {
  opts = opts || {};
  var style = { top: "", left: "" };
  var classList = makeClassList(opts.initialClasses || []);
  var children = {
    ".tooltip-title": { textContent: "" },
    ".tooltip-desc": { textContent: "" },
  };
  return {
    classList: classList,
    style: style,
    querySelector: function (sel) { return children[sel] || null; },
    _getBoundingClientRectImpl: opts.getBoundingClientRect || function () {
      return { width: 200, height: 80, top: 0, bottom: 80, left: 0, right: 200 };
    },
    getBoundingClientRect: function () { return this._getBoundingClientRectImpl(); },
  };
}

/** Create a mock anatomy label element */
function makeLabel(opts) {
  opts = opts || {};
  return {
    dataset: {
      part: opts.part || "Chelicerae",
      desc: opts.desc || "Fang-like mouthparts.",
    },
    getBoundingClientRect: opts.getBoundingClientRect || function () {
      return {
        top: opts.top !== undefined ? opts.top : 100,
        bottom: opts.bottom !== undefined ? opts.bottom : 130,
        left: opts.left !== undefined ? opts.left : 50,
        right: opts.right !== undefined ? opts.right : 150,
        width: 100,
        height: 30,
      };
    },
    classList: makeClassList(),
    textContent: opts.part || "Chelicerae",
  };
}

/* ----------------------------------------------------------
   LOGIC UNDER TEST  (extracted verbatim from script.js)
   These are pure functions that accept a mock "window" object
   so they remain testable without a real browser.
   ---------------------------------------------------------- */

/**
 * positionTooltip — mirrors script.js logic exactly,
 * but accepts an explicit `win` object instead of the global `window`
 * so viewport dimensions and scroll offsets are injectable.
 */
function positionTooltip(tooltip, anchor, win) {
  var rect = anchor.getBoundingClientRect();
  var tRect = tooltip.getBoundingClientRect();
  var scrollY = win.scrollY || win.pageYOffset || 0;
  var scrollX = win.scrollX || win.pageXOffset || 0;

  var top = rect.bottom + 10 + scrollY;
  var left = rect.left + scrollX;

  /* Clamp left so tooltip stays within viewport */
  var maxLeft = win.innerWidth - tRect.width - 8;
  left = Math.max(8, Math.min(left, maxLeft));

  /* Clamp top — if below viewport, show above anchor */
  var maxTop = win.innerHeight + scrollY - tRect.height - 8;
  if (top > maxTop) {
    top = rect.top + scrollY - tRect.height - 10;
  }

  tooltip.style.top = top + "px";
  tooltip.style.left = left + "px";
}

/**
 * showTooltip / hideTooltip — mirrors script.js logic,
 * operating on the passed-in tooltip and label mocks plus win.
 */
function showTooltip(tooltip, label, win) {
  var titleEl = tooltip.querySelector(".tooltip-title");
  var descEl = tooltip.querySelector(".tooltip-desc");
  if (titleEl) titleEl.textContent = label.dataset.part || "";
  if (descEl) descEl.textContent = label.dataset.desc || "";
  tooltip.classList.add("visible");
  positionTooltip(tooltip, label, win);
}

function hideTooltip(tooltip) {
  tooltip.classList.remove("visible");
}

/* ----------------------------------------------------------
   TEST RUNNER
   ---------------------------------------------------------- */
var PASS = 0;
var FAIL = 0;
var FAILURES = [];

function assert(condition, message) {
  if (!condition) {
    FAIL++;
    FAILURES.push("  FAIL: " + message);
    return false;
  }
  return true;
}

function runProperty(name, iterations, fn) {
  var localFail = 0;
  for (var i = 0; i < iterations; i++) {
    var result = fn(i);
    if (result !== true) {
      localFail++;
    }
  }
  if (localFail === 0) {
    PASS++;
    console.log("  PASS  " + name + " (" + iterations + " iterations)");
  } else {
    FAIL++;
    var msg = name + " — " + localFail + " of " + iterations + " iterations failed";
    FAILURES.push("  FAIL: " + msg);
    console.log("  FAIL  " + msg);
  }
}

/* ----------------------------------------------------------
   PROPERTY 4: Anatomy tooltip show/hide round-trip
   Feature: spider-website, Property 4: For any label, calling
   showTooltip then hideTooltip must leave tooltip.classList
   .contains('visible') === false
   Validates: Requirements 6.3, 6.4
   ---------------------------------------------------------- */
console.log("\nProperty 4: Anatomy tooltip show/hide round-trip");
console.log("  Validates: Requirements 6.3, 6.4");

runProperty(
  "show then hide leaves tooltip hidden",
  100,
  function (iteration) {
    /* Generate arbitrary label positions */
    var labelTop = randFloat(0, 800);
    var labelLeft = randFloat(0, 1200);
    var labelW = randFloat(60, 200);
    var labelH = randFloat(20, 60);

    var tooltipW = randFloat(80, 300);
    var tooltipH = randFloat(40, 120);

    var vw = randInt(320, 1440);
    var vh = randInt(400, 900);
    var scrollY = randFloat(0, 2000);
    var scrollX = randFloat(0, 400);

    /* Start tooltip in an arbitrary state (may already be visible) */
    var startVisible = rand() > 0.5;
    var tooltip = makeTooltip({
      initialClasses: startVisible ? ["visible"] : [],
      getBoundingClientRect: function () {
        return {
          top: 0, bottom: tooltipH, left: 0, right: tooltipW,
          width: tooltipW, height: tooltipH,
        };
      },
    });

    var label = makeLabel({
      top: labelTop,
      bottom: labelTop + labelH,
      left: labelLeft,
      right: labelLeft + labelW,
    });

    var win = {
      innerWidth: vw,
      innerHeight: vh,
      scrollY: scrollY,
      scrollX: scrollX,
      pageYOffset: scrollY,
      pageXOffset: scrollX,
    };

    /* Exercise: show then hide */
    showTooltip(tooltip, label, win);
    hideTooltip(tooltip);

    var hidden = !tooltip.classList.contains("visible");
    return assert(
      hidden,
      "iteration " + iteration + ": tooltip still has 'visible' after hideTooltip() " +
      "(startVisible=" + startVisible + ")"
    );
  }
);

/* Variant: hide without prior show — must also leave tooltip hidden */
runProperty(
  "hideTooltip on already-hidden tooltip keeps it hidden",
  100,
  function (iteration) {
    var tooltip = makeTooltip({ initialClasses: [] });
    hideTooltip(tooltip);
    return assert(
      !tooltip.classList.contains("visible"),
      "iteration " + iteration + ": tooltip acquired 'visible' after hideTooltip() on already-hidden tooltip"
    );
  }
);

/* Variant: multiple show/hide cycles all end hidden */
runProperty(
  "repeated show/hide cycles always end hidden",
  100,
  function (iteration) {
    var vw = randInt(320, 1440);
    var vh = randInt(400, 900);
    var win = { innerWidth: vw, innerHeight: vh, scrollY: 0, scrollX: 0, pageYOffset: 0, pageXOffset: 0 };

    var tooltip = makeTooltip({
      getBoundingClientRect: function () {
        return { top: 0, bottom: 80, left: 0, right: 200, width: 200, height: 80 };
      },
    });
    var label = makeLabel({ top: 100, bottom: 130, left: 50, right: 150 });

    var cycles = randInt(1, 5);
    for (var c = 0; c < cycles; c++) {
      showTooltip(tooltip, label, win);
      hideTooltip(tooltip);
    }

    return assert(
      !tooltip.classList.contains("visible"),
      "iteration " + iteration + ": tooltip has 'visible' after " + cycles + " show/hide cycles"
    );
  }
);

/* Variant: showTooltip leaves tooltip visible (positive check) */
runProperty(
  "showTooltip leaves tooltip visible",
  100,
  function (iteration) {
    var vw = randInt(320, 1440);
    var vh = randInt(400, 900);
    var win = { innerWidth: vw, innerHeight: vh, scrollY: 0, scrollX: 0, pageYOffset: 0, pageXOffset: 0 };

    var tooltip = makeTooltip({
      getBoundingClientRect: function () {
        return { top: 0, bottom: 80, left: 0, right: 200, width: 200, height: 80 };
      },
    });
    var label = makeLabel({ top: 100, bottom: 130, left: 50, right: 150 });

    showTooltip(tooltip, label, win);

    return assert(
      tooltip.classList.contains("visible"),
      "iteration " + iteration + ": tooltip does NOT have 'visible' after showTooltip()"
    );
  }
);

/* ----------------------------------------------------------
   PROPERTY 7: Tooltip position clamped to viewport bounds
   Feature: spider-website, Property 7: For any anchor position
   and viewport width in [320, 1440], positionTooltip() must
   produce left satisfying 8 ≤ left ≤ viewportWidth − tooltipWidth − 8
   Validates: Requirements 6.6
   ---------------------------------------------------------- */
console.log("\nProperty 7: Tooltip position clamped to viewport bounds");
console.log("  Validates: Requirements 6.6");

runProperty(
  "left is always >= 8 for any anchor position",
  150,
  function (iteration) {
    var vw = randInt(320, 1440);
    var vh = randInt(400, 900);
    var tooltipW = randFloat(80, 280);
    var tooltipH = randFloat(40, 120);
    var scrollY = randFloat(0, 3000);
    var scrollX = randFloat(0, 400);

    /* Anchor can be anywhere — including off the left edge (negative) */
    var anchorLeft = randFloat(-200, vw + 200);
    var anchorTop = randFloat(0, 1000);
    var anchorH = randFloat(20, 60);

    var tooltip = makeTooltip({
      getBoundingClientRect: function () {
        return {
          top: 0, bottom: tooltipH, left: 0, right: tooltipW,
          width: tooltipW, height: tooltipH,
        };
      },
    });

    var label = makeLabel({
      top: anchorTop,
      bottom: anchorTop + anchorH,
      left: anchorLeft,
      right: anchorLeft + 100,
    });

    var win = {
      innerWidth: vw,
      innerHeight: vh,
      scrollY: scrollY,
      scrollX: scrollX,
      pageYOffset: scrollY,
      pageXOffset: scrollX,
    };

    positionTooltip(tooltip, label, win);

    var left = parseFloat(tooltip.style.left);
    return assert(
      left >= 8,
      "iteration " + iteration + ": left=" + left.toFixed(2) + " < 8 " +
      "(vw=" + vw + ", anchorLeft=" + anchorLeft.toFixed(2) + ", scrollX=" + scrollX.toFixed(2) + ")"
    );
  }
);

runProperty(
  "left is always <= viewportWidth - tooltipWidth - 8",
  150,
  function (iteration) {
    var vw = randInt(320, 1440);
    var vh = randInt(400, 900);
    /* Ensure tooltip is narrower than viewport to keep maxLeft >= 8 */
    var tooltipW = randFloat(80, Math.min(280, vw - 20));
    var tooltipH = randFloat(40, 120);
    var scrollY = randFloat(0, 3000);
    var scrollX = randFloat(0, 400);

    /* Anchor can be far to the right */
    var anchorLeft = randFloat(0, vw + 400);
    var anchorTop = randFloat(0, 1000);
    var anchorH = randFloat(20, 60);

    var tooltip = makeTooltip({
      getBoundingClientRect: function () {
        return {
          top: 0, bottom: tooltipH, left: 0, right: tooltipW,
          width: tooltipW, height: tooltipH,
        };
      },
    });

    var label = makeLabel({
      top: anchorTop,
      bottom: anchorTop + anchorH,
      left: anchorLeft,
      right: anchorLeft + 100,
    });

    var win = {
      innerWidth: vw,
      innerHeight: vh,
      scrollY: scrollY,
      scrollX: scrollX,
      pageYOffset: scrollY,
      pageXOffset: scrollX,
    };

    positionTooltip(tooltip, label, win);

    var left = parseFloat(tooltip.style.left);
    var maxLeft = vw - tooltipW - 8;
    return assert(
      left <= maxLeft + Number.EPSILON,
      "iteration " + iteration + ": left=" + left.toFixed(2) + " > maxLeft=" + maxLeft.toFixed(2) +
      " (vw=" + vw + ", tooltipW=" + tooltipW.toFixed(2) + ", anchorLeft=" + anchorLeft.toFixed(2) + ")"
    );
  }
);

runProperty(
  "left satisfies full [8, vw-tooltipW-8] clamp for narrow viewports (320-480px)",
  150,
  function (iteration) {
    var vw = randInt(320, 480);
    var vh = randInt(400, 900);
    /* tooltip narrower than viewport */
    var tooltipW = randFloat(80, vw - 20);
    var tooltipH = randFloat(40, 100);
    var scrollY = randFloat(0, 2000);
    var scrollX = 0;

    var anchorLeft = randFloat(-50, vw + 50);
    var anchorTop = randFloat(0, 500);
    var anchorH = 30;

    var tooltip = makeTooltip({
      getBoundingClientRect: function () {
        return {
          top: 0, bottom: tooltipH, left: 0, right: tooltipW,
          width: tooltipW, height: tooltipH,
        };
      },
    });

    var label = makeLabel({
      top: anchorTop,
      bottom: anchorTop + anchorH,
      left: anchorLeft,
      right: anchorLeft + 80,
    });

    var win = {
      innerWidth: vw,
      innerHeight: vh,
      scrollY: scrollY,
      scrollX: scrollX,
      pageYOffset: scrollY,
      pageXOffset: scrollX,
    };

    positionTooltip(tooltip, label, win);

    var left = parseFloat(tooltip.style.left);
    var maxLeft = vw - tooltipW - 8;

    var ok = left >= 8 && left <= maxLeft + Number.EPSILON;
    return assert(
      ok,
      "iteration " + iteration + ": left=" + left.toFixed(2) +
      " not in [8, " + maxLeft.toFixed(2) + "] " +
      "(vw=" + vw + ", tooltipW=" + tooltipW.toFixed(2) + ", anchorLeft=" + anchorLeft.toFixed(2) + ")"
    );
  }
);

runProperty(
  "tooltip style.top is set to a finite numeric pixel value",
  100,
  function (iteration) {
    var vw = randInt(320, 1440);
    var vh = randInt(400, 900);
    var scrollY = randFloat(0, 2000);

    var tooltip = makeTooltip({
      getBoundingClientRect: function () {
        return { top: 0, bottom: 80, left: 0, right: 200, width: 200, height: 80 };
      },
    });
    var label = makeLabel({
      top: randFloat(0, 800),
      bottom: randFloat(100, 900),
      left: randFloat(0, vw),
      right: randFloat(50, vw),
    });

    var win = {
      innerWidth: vw, innerHeight: vh,
      scrollY: scrollY, scrollX: 0,
      pageYOffset: scrollY, pageXOffset: 0,
    };

    positionTooltip(tooltip, label, win);

    var top = parseFloat(tooltip.style.top);
    return assert(
      isFinite(top) && tooltip.style.top.indexOf("px") !== -1,
      "iteration " + iteration + ": tooltip.style.top is not a valid px value: '" + tooltip.style.top + "'"
    );
  }
);

/* ----------------------------------------------------------
   RESULTS SUMMARY
   ---------------------------------------------------------- */
console.log("\n================================================");
console.log("Results: " + (PASS + FAIL) + " suites, " + PASS + " passed, " + FAIL + " failed");

if (FAILURES.length > 0) {
  console.log("\nFailures:");
  FAILURES.forEach(function (msg) { console.log(msg); });
  console.log("");
  process.exit(1);
} else {
  console.log("All property tests passed.");
  process.exit(0);
}
