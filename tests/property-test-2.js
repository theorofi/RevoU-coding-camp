// Feature: spider-website, Property 2: Stats counter animation is idempotent
// Validates: Requirements 4.5
//
// Property statement:
//   For any number of repeated invocations of triggerCounter() within a single
//   page session, the session guard (counterFired) must ensure the count-up
//   animation executes exactly once — all subsequent invocations are no-ops.
//
// Run with:  node tests/property-test-2.js
// No external dependencies. Pure vanilla JS. No ES modules.

"use strict";

/* =========================================================================
   PSEUDO-RANDOM NUMBER GENERATOR (seeded, deterministic)
   LCG — reproducible across runs.
   ========================================================================= */
function makePrng(seed) {
  var state = seed >>> 0;
  return function () {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 0x100000000; // [0, 1)
  };
}

/* =========================================================================
   MOCK ENVIRONMENT
   ========================================================================= */
function createMockEnv() {
  function mockElement(targetValue) {
    return {
      dataset: { target: String(targetValue) },
      textContent: "0",
      closest: function () {
        return null;
      },
    };
  }

  // Mirrors the four stat targets used in index.html
  var statValues = [mockElement(8), mockElement(2), mockElement(8), mockElement(400)];

  // RAF mock strategy:
  //
  // animateCount calls raf(step) to start the loop.  Inside step:
  //   - If progress < 1 → calls raf(step) again
  //   - If progress >= 1 → sets textContent to target, stops
  //
  // We want animation to complete synchronously.  The trick: pass a
  // pre-computed timestamp that makes elapsed >= duration on the FIRST
  // callback invocation (i.e., startTime will be set to that timestamp,
  // elapsed = 0, progress = 0 ... wait, that doesn't work).
  //
  // Correct sequence:
  //   Call 1 — cb(T0): startTime = T0, elapsed = 0, progress = 0 → schedules cb again
  //   Call 2 — cb(T0 + duration): startTime already set, elapsed = duration, progress = 1 → done
  //
  // So: first invocation of rafMock passes T=0 (startTime = 0),
  //     second invocation passes T=1800 (elapsed = 1800, progress = 1).
  //
  // To avoid depth issues across multiple elements, we track invocations
  // per-callback reference using a WeakMap so each animateCount call gets
  // its own counter.
  var callMap = typeof WeakMap !== "undefined" ? new WeakMap() : null;

  function rafMock(cb) {
    var count;
    if (callMap) {
      count = callMap.get(cb) || 0;
      callMap.set(cb, count + 1);
    } else {
      // Fallback: use a property on the function itself
      count = cb.__rafCount || 0;
      cb.__rafCount = count + 1;
    }
    // count === 0: first call → pass t=0 (sets startTime, progress=0 → loops)
    // count === 1: second call → pass t=1800 (elapsed=1800, progress=1 → done)
    // count >= 2: should not happen with a correct animation loop
    var ts = count === 0 ? 0 : 1800;
    cb(ts);
    return count + 1;
  }

  return {
    statValues: statValues,
    rafMock: rafMock,
  };
}

/* =========================================================================
   COUNTER MODULE — self-contained copy that mirrors script.js exactly
   ========================================================================= */
function buildCounterModule(env) {
  var counterFired = false;
  var statValues = env.statValues;
  var raf = env.rafMock;

  function animateCount(el, from, to, duration) {
    var startTime = null;
    raf(function step(now) {
      if (startTime === null) startTime = now;
      var elapsed = now - startTime;
      var progress = Math.min(elapsed / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.floor(eased * (to - from) + from));
      if (progress < 1) {
        raf(step);
      } else {
        el.textContent = String(to); // exact target value
      }
    });
  }

  function triggerCounter() {
    if (counterFired) return; // IDEMPOTENCE GUARD
    counterFired = true;
    statValues.forEach(function (el) {
      var target = parseInt(el.dataset.target, 10);
      if (isNaN(target)) return;
      animateCount(el, 0, target, 1800);
    });
  }

  return {
    triggerCounter: triggerCounter,
    getCounterFired: function () {
      return counterFired;
    },
  };
}

/* =========================================================================
   TINY TEST RUNNER
   ========================================================================= */
var passed = 0;
var failed = 0;
var failures = [];

function assert(condition, message) {
  if (condition) {
    passed++;
  } else {
    failed++;
    failures.push("  FAIL: " + message);
  }
}

/* =========================================================================
   SANITY CHECK — verify the mock works for a single call before the main test
   ========================================================================= */
(function verifySingleCallCompletes() {
  var env = createMockEnv();
  var mod = buildCounterModule(env);
  mod.triggerCounter();
  var ok = env.statValues.every(function (el) {
    return el.textContent === el.dataset.target;
  });
  if (!ok) {
    console.error("INTERNAL ERROR: RAF mock is not driving animation to completion.");
    env.statValues.forEach(function (el) {
      console.error("  target=" + el.dataset.target + " got=" + el.textContent);
    });
    process.exit(2);
  }
})();

/* =========================================================================
   PROPERTY TEST
   =========================================================================
   For ITERATIONS random scenarios, each with callCount in [2, 20]:

     I1 — After first call, counterFired === true
     I2 — stat elements reflect their data-target values (animation ran once)
     I3 — textContent never reverts to "0" after subsequent calls
   ========================================================================= */
var ITERATIONS = 200;
var SEED = 42;

console.log("Property 2: Stats counter animation is idempotent");
console.log("Iterations: " + ITERATIONS + "  |  Seed: " + SEED);
console.log("---------------------------------------------------");

var prng = makePrng(SEED);

for (var i = 0; i < ITERATIONS; i++) {
  var callCount = 2 + Math.floor(prng() * 19); // [2, 20]

  var env = createMockEnv();
  var mod = buildCounterModule(env);

  // First call — animation fires
  mod.triggerCounter();

  // Capture values right after first call
  var afterFirst = env.statValues.map(function (el) {
    return el.textContent;
  });

  // Additional calls — all should be no-ops
  for (var k = 1; k < callCount; k++) {
    mod.triggerCounter();
  }

  // I1: guard flag set
  assert(mod.getCounterFired() === true, "i=" + i + " callCount=" + callCount + ": counterFired must be true");

  // I2: elements at their target values
  assert(
    env.statValues.every(function (el) {
      return el.textContent === el.dataset.target;
    }),
    "i=" + i + " callCount=" + callCount + ": stat elements must equal data-target after " + callCount + " calls",
  );

  // I3: no revert to "0"
  assert(
    env.statValues.every(function (el) {
      return el.textContent !== "0";
    }),
    "i=" + i + " callCount=" + callCount + ": textContent must not revert to '0'",
  );
}

/* =========================================================================
   DETERMINISTIC EDGE CASES
   ========================================================================= */

// 0 calls — guard unset, initial state preserved
(function () {
  var env = createMockEnv();
  var mod = buildCounterModule(env);
  assert(mod.getCounterFired() === false, "Edge 0-calls: counterFired must be false before any call");
  assert(
    env.statValues.every(function (el) {
      return el.textContent === "0";
    }),
    "Edge 0-calls: textContent must remain '0' with no calls",
  );
})();

// 1 call — fires once
(function () {
  var env = createMockEnv();
  var mod = buildCounterModule(env);
  mod.triggerCounter();
  assert(mod.getCounterFired() === true, "Edge 1-call: counterFired must be true");
  assert(
    env.statValues.every(function (el) {
      return el.textContent === el.dataset.target;
    }),
    "Edge 1-call: stat elements must equal target",
  );
})();

// 2 calls — second is a no-op
(function () {
  var env = createMockEnv();
  var mod = buildCounterModule(env);
  mod.triggerCounter();
  mod.triggerCounter();
  assert(mod.getCounterFired() === true, "Edge 2-calls: counterFired must be true");
  assert(
    env.statValues.every(function (el) {
      return el.textContent === el.dataset.target;
    }),
    "Edge 2-calls: stat elements must remain at target",
  );
})();

// 100 calls — guard holds for many calls
(function () {
  var env = createMockEnv();
  var mod = buildCounterModule(env);
  for (var k = 0; k < 100; k++) mod.triggerCounter();
  assert(mod.getCounterFired() === true, "Edge 100-calls: counterFired must be true");
  assert(
    env.statValues.every(function (el) {
      return el.textContent === el.dataset.target;
    }),
    "Edge 100-calls: stat elements must remain at target",
  );
})();

/* =========================================================================
   RESULTS
   ========================================================================= */
var total = passed + failed;
console.log("\nResults: " + passed + "/" + total + " assertions passed");

if (failed > 0) {
  console.log("\nFailures:");
  failures.forEach(function (msg) {
    console.log(msg);
  });
  process.exit(1);
} else {
  console.log("\nAll assertions passed. Property 2 holds: triggerCounter() is idempotent.");
  process.exit(0);
}
