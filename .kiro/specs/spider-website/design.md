# Design Document: Spider Website

## Overview

A single-page informational website about spiders, delivered as three static files (`index.html`, `style.css`, `script.js`) that run directly from the `file://` protocol with no build step, no server, and no external dependencies. The aesthetic is a dark, wildlife-documentary-style experience inspired by a forest at night, using glassmorphism cards, CSS/SVG illustrations, and scroll-driven animations throughout.

**Technology constraints:**

- HTML5, CSS3, Vanilla JavaScript (ES6+) only
- Zero external libraries, CDNs, or frameworks
- All illustrations are inline SVG or CSS art — no image files
- Single JavaScript file; no ES modules (avoids `file://` CORS restrictions on `import`)

---

## Architecture

### File Layout

```
/
├── index.html      ← semantic HTML structure, inline SVG illustrations
├── style.css       ← all visual styling, CSS custom properties, keyframes
└── script.js       ← all interactive behavior (single IIFE, no modules)
```

Because the site uses `file://`, ES module `import` statements are blocked by the browser's same-origin policy. All JavaScript is authored in a single file wrapped in an IIFE (Immediately Invoked Function Expression) to avoid polluting the global scope while still keeping code organized into logical sections.

### JavaScript Organizational Sections (within `script.js`)

```
(function () {
  // 1. DOM references
  // 2. Utility helpers
  // 3. Navbar (sticky background, hamburger menu)
  // 4. Smooth scroll (anchor links)
  // 5. Scroll reveal (IntersectionObserver — single shared instance)
  // 6. Parallax (Hero section)
  // 7. Stats counter animation
  // 8. Anatomy tooltips
  // 9. Spider web mouse interaction
  // 10. Reaction widget
})();
```

### Rendering Pipeline

```
Browser opens index.html
  └── Parses HTML (semantic sections, inline SVGs, data-* attributes)
  └── Loads style.css (custom properties, base styles, keyframes)
  └── Loads script.js (deferred — placed at end of <body>)
       └── DOMContentLoaded fires
            ├── Register single IntersectionObserver (scroll reveals + counter trigger)
            ├── Bind scroll listener (navbar bg, parallax)
            ├── Bind hamburger click
            ├── Bind anatomy label events
            ├── Bind web mouse interaction
            └── Bind reaction button click
```

---

## Components and Interfaces

### 1. Navbar

**HTML structure:**

```html
<header id="navbar">
  <nav>
    <a class="nav-logo" href="#hero">🕷</a>
    <ul class="nav-links">
      <li><a href="#hero">HOME</a></li>
      <li><a href="#intro">ABOUT</a></li>
      <li><a href="#types">TYPES</a></li>
      <li><a href="#anatomy">ANATOMY</a></li>
      <li><a href="#habitats">HABITATS</a></li>
      <li><a href="#facts">FACTS</a></li>
    </ul>
    <button class="hamburger" aria-label="Toggle menu" aria-expanded="false"><span></span><span></span><span></span></button>
  </nav>
</header>
```

**CSS:** `position: fixed; top: 0; width: 100%; z-index: 1000`. Class `.scrolled` added by JS to apply `background: rgba(10,10,10,0.92); backdrop-filter: blur(8px)`.

**JS interface:**

```js
function initNavbar() {
  // On scroll: toggle .scrolled on #navbar when scrollY > 50
  // Hamburger click: toggle .nav-open on .nav-links and aria-expanded
  // Nav link clicks: close mobile menu, delegate to smoothScroll()
}
```

### 2. Smooth Scroll

All `<a href="#...">` elements use `behavior: 'smooth'` via `scrollIntoView`. Falls back gracefully if not supported.

```js
function smoothScrollTo(targetId) {
  const el = document.getElementById(targetId);
  if (el) el.scrollIntoView({ behavior: "smooth" });
}
```

Navigation links call `event.preventDefault()` then `smoothScrollTo()` so scroll works consistently regardless of browser default-scroll-behavior.

### 3. Scroll Reveal (IntersectionObserver)

A **single shared IntersectionObserver** watches all elements with `data-reveal` attribute. Once an element intersects, the `revealed` class is added and the element is **unobserved** (ensures one-shot behavior, Req 14.3, 8.4, 4.5).

```js
function initScrollReveal() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("revealed");
          observer.unobserve(entry.target); // one-shot
          if (entry.target.dataset.reveal === "counter") triggerCounter();
        }
      });
    },
    { threshold: 0.15 },
  );

  document.querySelectorAll("[data-reveal]").forEach((el) => observer.observe(el));
}
```

CSS for the reveal transitions uses `opacity` and `transform`, driven by the `revealed` class:

```css
[data-reveal] {
  opacity: 0;
  transform: translateY(30px);
  transition:
    opacity 0.6s ease,
    transform 0.6s ease;
}
[data-reveal].revealed {
  opacity: 1;
  transform: translateY(0);
}
[data-reveal="left"] {
  transform: translateX(-40px);
}
[data-reveal="right"] {
  transform: translateX(40px);
}
```

### 4. Parallax (Hero Section)

```js
function initParallax() {
  const hero = document.getElementById("hero");
  window.addEventListener("scroll", () => {
    const scrollY = window.scrollY;
    hero.style.backgroundPositionY = `${scrollY * 0.4}px`;
    // foreground (SVG webs, floating spider) move faster than bg
  });
}
```

The hero background uses a CSS radial gradient (no image file). SVG web decorations in corners are positioned absolutely and move at a different rate than the background gradient.

### 5. Stats Counter Animation

Target values are stored in `data-target` attributes on `<span>` elements. Counter runs via `requestAnimationFrame` for smooth animation.

```js
let counterFired = false; // session guard

function triggerCounter() {
  if (counterFired) return;
  counterFired = true;
  document.querySelectorAll(".stat-value[data-target]").forEach((el) => {
    animateCount(el, 0, parseInt(el.dataset.target, 10), 1800);
  });
}

function animateCount(el, from, to, duration) {
  const startTime = performance.now();
  function step(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    el.textContent = Math.floor(progress * (to - from) + from);
    if (progress < 1) requestAnimationFrame(step);
    else el.textContent = to;
  }
  requestAnimationFrame(step);
}
```

The `400M+` stat uses a special label approach: the `data-target` is `400` and a `+` suffix is appended in CSS via `::after { content: 'M+'; }`.

### 6. Anatomy Tooltips

Labels are positioned absolutely over the SVG diagram using a wrapper div. Each label has `data-part` and `data-desc` attributes.

```js
function initAnatomyTooltips() {
  const tooltip = document.getElementById("anatomy-tooltip");
  document.querySelectorAll(".anatomy-label").forEach((label) => {
    label.addEventListener("mouseenter", showTooltip);
    label.addEventListener("focus", showTooltip);
    label.addEventListener("mouseleave", hideTooltip);
    label.addEventListener("blur", hideTooltip);
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".anatomy-label")) hideTooltip();
  });

  function showTooltip(e) {
    const label = e.currentTarget;
    tooltip.querySelector(".tooltip-title").textContent = label.dataset.part;
    tooltip.querySelector(".tooltip-desc").textContent = label.dataset.desc;
    tooltip.classList.add("visible");
    positionTooltip(tooltip, label);
  }

  function hideTooltip() {
    tooltip.classList.remove("visible");
  }
}

function positionTooltip(tooltip, anchor) {
  const rect = anchor.getBoundingClientRect();
  const tRect = tooltip.getBoundingClientRect();
  let top = rect.bottom + 8 + window.scrollY;
  let left = rect.left + window.scrollX;
  // Clamp to viewport (Req 6.6)
  const maxLeft = window.innerWidth - tRect.width - 8;
  left = Math.max(8, Math.min(left, maxLeft));
  tooltip.style.top = `${top}px`;
  tooltip.style.left = `${left}px`;
}
```

### 7. Spider Web Mouse Interaction

The SVG web is built with `<line>` or `<path>` elements. Each strand has a CSS class that JS applies/removes on mouse proximity.

```js
function initWebInteraction() {
  const web = document.getElementById("spider-web-svg");
  if (!web) return;
  web.addEventListener("mousemove", (e) => {
    const rect = web.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    web.querySelectorAll("[data-strand]").forEach((strand) => {
      const cx = parseFloat(strand.dataset.cx);
      const cy = parseFloat(strand.dataset.cy);
      const dist = Math.hypot(mx - cx, my - cy);
      strand.classList.toggle("web-highlight", dist < 80);
    });
  });
  web.addEventListener("mouseleave", () => {
    web.querySelectorAll(".web-highlight").forEach((s) => s.classList.remove("web-highlight"));
  });
}
```

The `data-cx` / `data-cy` on each strand is the geometric midpoint of that strand, computed statically in the HTML.

### 8. Reaction Widget

```js
const REACTIONS = [
  "...eight eyes and I still didn't see that coming.",
  "I've been doing this for 400 million years. I'm fine.",
  "Web's down for maintenance. Please try again in 30 seconds.",
  "My silk has tensile strength greater than steel. Your move.",
  "I eat mosquitoes for you and THIS is the thanks I get?",
  "According to my eight eyes, you look nervous.",
  "I am literally everywhere. Statistically speaking.",
  "Spinning. Always spinning. It's not a phase.",
  "The fly came willingly. I'm choosing to believe that.",
  "Size is irrelevant when you have venom.",
];

function initReactionWidget() {
  const btn = document.getElementById("ask-spider-btn");
  const output = document.getElementById("spider-reaction-output");
  let lastIndex = -1;

  btn.addEventListener("click", () => {
    let idx;
    do {
      idx = Math.floor(Math.random() * REACTIONS.length);
    } while (idx === lastIndex);
    lastIndex = idx;
    output.textContent = REACTIONS[idx];
    output.classList.remove("reaction-animate");
    void output.offsetWidth; // force reflow to restart animation
    output.classList.add("reaction-animate");
    // Trigger spider animation
    document.querySelector(".reaction-spider").classList.remove("reaction-active");
    void document.querySelector(".reaction-spider").offsetWidth;
    document.querySelector(".reaction-spider").classList.add("reaction-active");
  });
}
```

### 9. Floating Spider (Hero)

Implemented as a small inline SVG inside the Hero section, animated via CSS keyframes:

```css
@keyframes floatSpider {
  0%,
  100% {
    transform: translateY(0) rotate(0deg);
  }
  25% {
    transform: translateY(-18px) rotate(-3deg);
  }
  75% {
    transform: translateY(10px) rotate(3deg);
  }
}
.floating-spider {
  animation: floatSpider 4s ease-in-out infinite;
}
```

---

## Data Models

### CSS Custom Properties System

All design tokens live in `:root` in `style.css`. No magic values are used elsewhere.

```css
:root {
  /* Color Palette — Dark Forest Theme */
  --color-bg: #0a0a0a;
  --color-bg-secondary: #111a11;
  --color-surface: rgba(255, 255, 255, 0.05);
  --color-surface-hover: rgba(255, 255, 255, 0.09);
  --color-border: rgba(255, 255, 255, 0.1);
  --color-accent: #4a7c4e; /* forest green */
  --color-accent-light: #78b87e;
  --color-danger: #8b1a1a; /* deep red — Black Widow nod */
  --color-text-primary: #e8e8e0;
  --color-text-secondary: #9a9a8a;
  --color-text-muted: #5a5a4a;

  /* Typography */
  --font-display: "Georgia", "Times New Roman", serif;
  --font-body: system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: "Courier New", monospace;

  /* Typographic Scale (fluid via clamp) */
  --text-xs: clamp(0.65rem, 1.5vw, 0.75rem);
  --text-sm: clamp(0.75rem, 1.8vw, 0.875rem);
  --text-base: clamp(0.875rem, 2vw, 1rem);
  --text-md: clamp(1rem, 2.5vw, 1.125rem);
  --text-lg: clamp(1.125rem, 3vw, 1.5rem);
  --text-xl: clamp(1.5rem, 4vw, 2rem);
  --text-2xl: clamp(2rem, 6vw, 3.5rem);
  --text-hero: clamp(3rem, 12vw, 8rem);

  /* Spacing Scale */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-12: 3rem;
  --space-16: 4rem;
  --space-24: 6rem;
  --space-32: 8rem;

  /* Glassmorphism */
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
  --glass-blur: blur(12px);
  --glass-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);

  /* Animation Timing */
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-snap: cubic-bezier(0.34, 1.56, 0.64, 1);
  --duration-fast: 150ms;
  --duration-normal: 300ms;
  --duration-slow: 600ms;

  /* Z-index layers */
  --z-base: 1;
  --z-card: 10;
  --z-tooltip: 100;
  --z-navbar: 1000;
  --z-overlay: 2000;

  /* Layout */
  --container-max: 1200px;
  --navbar-height: 64px;
}
```

### Anatomy Label Data Model

Each anatomy label is a `<button>` element with data attributes storing all display content:

```html
<button class="anatomy-label" data-part="Chelicerae" data-desc="Fang-like mouthparts used to inject venom and manipulate prey. Most spider chelicerae move vertically (like a bear trap)." style="top: 22%; left: 48%;">Chelicerae</button>
```

Labels for all seven body parts:

| Part          | Description                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------------- |
| Eyes          | Up to 8 simple eyes arranged in species-specific patterns; different rows serve distance vs. motion detection |
| Chelicerae    | Fang-like mouthparts used to inject venom and manipulate prey                                                 |
| Pedipalps     | Appendages flanking the mouth used for sensing, grooming, and in males, sperm transfer                        |
| Cephalothorax | The fused head-and-thorax unit bearing all legs and sensory organs                                            |
| Abdomen       | Soft hind segment containing the digestive system, silk glands, and reproductive organs                       |
| Legs          | Four pairs of articulated legs, each with claws; can detect vibration via slit sensilla                       |
| Spinnerets    | Rear silk-producing organs; spiders may have 2–8 spinnerets producing different silk types                    |

### Spider Species Data Model

Each Spider_Card is driven by a data object (defined as a JS constant array). The HTML is rendered either statically in `index.html` or could be templated — for simplicity, the cards are written directly in HTML with consistent structure.

```
SpiderCard {
  id:          string         // e.g. "jumping-spider"
  name:        string         // e.g. "Jumping Spider"
  family:      string         // e.g. "Salticidae"
  habitat:     string         // e.g. "Global — forests, meadows, urban"
  description: string         // short paragraph
  characteristic: string      // one interesting trait
  illustration: "css" | "svg" // approach used
}
```

Six species: Jumping Spider, Orb-Weaver, Wolf Spider, Tarantula, Huntsman Spider, Black Widow.

### Reaction Data Model

```js
const REACTIONS = string[];   // Array of >= 8 humorous string reactions
let lastReactionIndex = -1;   // Session state — prevents consecutive repeat
```

### Scroll Reveal Data Attributes

| `data-reveal` value | Initial transform   | Use                                          |
| ------------------- | ------------------- | -------------------------------------------- |
| `"up"`              | `translateY(30px)`  | Default for most sections                    |
| `"left"`            | `translateX(-40px)` | Hunt method cards (left entry)               |
| `"right"`           | `translateX(40px)`  | Hunt method cards (right entry)              |
| `"counter"`         | `translateY(20px)`  | Introduction section — also triggers counter |
| `"fade"`            | none (opacity only) | Subtle reveals                               |

---

## HTML Semantic Structure

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Spider — Eight Legs. Endless Stories.</title>
    <link rel="stylesheet" href="style.css" />
  </head>
  <body>
    <header id="navbar">…</header>

    <!-- 1. Hero -->
    <section id="hero">
      <!-- SVG web corners, floating spider SVG, h1, p, CTA button -->
    </section>

    <!-- 2. Introduction -->
    <section id="intro">
      <!-- h2, paragraph, stats grid [data-reveal="counter"] -->
    </section>

    <!-- 3. Spider Types -->
    <section id="types">
      <!-- h2, card grid: 6 × .spider-card [data-reveal="up"] -->
    </section>

    <!-- 4. Anatomy -->
    <section id="anatomy">
      <!-- h2, .anatomy-wrapper: SVG illustration + .anatomy-label buttons -->
      <!-- #anatomy-tooltip (shared, single instance) -->
    </section>

    <!-- 5. Habitats -->
    <section id="habitats">
      <!-- h2, card grid: 6 × .habitat-card [data-reveal="up"] -->
    </section>

    <!-- 6. How Spiders Hunt -->
    <section id="hunt">
      <!-- h2, 3 × .hunt-card [data-reveal="left/up/right"] -->
    </section>

    <!-- 7. Spider Web -->
    <section id="web">
      <!-- h2, #spider-web-svg (inline SVG), informational text -->
    </section>

    <!-- 8. Interesting Facts -->
    <section id="facts">
      <!-- h2, grid: 8+ × .fact-card [data-reveal="up"] -->
    </section>

    <!-- 9. Spider Reaction -->
    <section id="reaction">
      <!-- h2 "WHAT DOES THE SPIDER THINK?", .reaction-widget -->
      <!-- button#ask-spider-btn, .reaction-spider (SVG/CSS), #spider-reaction-output -->
    </section>

    <!-- 10. Closing -->
    <section id="closing">
      <!-- h2 "SMALL CREATURE. BIG WORLD.", p, button#back-to-top -->
    </section>

    <footer>…</footer>

    <script src="script.js"></script>
  </body>
</html>
```

---

## Responsive Breakpoints

```css
/* Mobile-first base styles target 320px */

@media (min-width: 480px) {
  /* Spider cards: 2-column grid */
  /* Fact cards: 2-column grid */
}

@media (min-width: 768px) {
  /* Navbar: hamburger → full link list */
  /* Spider cards: 3-column grid */
  /* Anatomy labels: larger hit areas */
}

@media (min-width: 1024px) {
  /* Spider cards: 3-column, wider gap */
  /* Hunt section: horizontal 3-card row */
  /* Web SVG: larger size */
}

@media (min-width: 1440px) {
  /* Container max-width applied: var(--container-max) */
  /* Hero text: maximum clamp size */
}
```

Grid system uses CSS Grid with `grid-template-columns: repeat(auto-fit, minmax(X, 1fr))` where X is:

- Spider/Habitat cards: `minmax(260px, 1fr)`
- Fact cards: `minmax(200px, 1fr)`
- Stats counter: `minmax(140px, 1fr)`

### Glassmorphism Card Pattern

```css
.glass-card {
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  backdrop-filter: var(--glass-blur);
  -webkit-backdrop-filter: var(--glass-blur);
  box-shadow: var(--glass-shadow);
  border-radius: 12px;
  padding: var(--space-6);
  transition:
    transform var(--duration-normal) var(--ease-snap),
    background var(--duration-normal) ease;
}

.glass-card:hover {
  transform: translateY(-6px);
  background: var(--color-surface-hover);
}
```

---

## SVG Illustrations

### Spider Anatomy Diagram

A simple but recognizable spider body drawn in inline SVG (approx 400×300px viewBox). Two ellipses for body segments, eight lines for legs, small circles for eyes:

```
viewBox="0 0 400 300"
- Cephalothorax: <ellipse cx="160" cy="150" rx="50" ry="40" />
- Abdomen:       <ellipse cx="260" cy="155" rx="65" ry="55" />
- Eyes:          8× <circle> clustered at front of cephalothorax
- Chelicerae:    2× <path> downward from front
- Pedipalps:     2× <line> beside chelicerae
- Legs:          8× <path> with 2-segment bend, 4 each side
- Spinnerets:    2× <circle> at rear of abdomen
```

All SVG path `stroke` colors use `var(--color-accent-light)`, fill uses `var(--color-surface)` with `opacity: 0.8`.

Label hotspot buttons are overlaid using `position: absolute` within a `position: relative` wrapper div sized to match the SVG aspect ratio.

### Spider Web SVG

Geometric orb-web with 8 radial spokes and 6 concentric rings, rendered in inline SVG:

```
viewBox="0 0 500 500" (center at 250,250)
- 8 spokes: <line> from center to edge, each tagged with data-strand and geometric midpoint data-cx/data-cy
- 6 rings: each ring is 8 <line> segments connecting spoke intersections
  (not full circles — mimics real orb web construction)
- All strands: stroke="rgba(120,184,126,0.4)" stroke-width="1"
- .web-highlight: stroke="rgba(120,184,126,0.9)" stroke-width="2" with glow filter
```

A spider figure (small inline SVG) is positioned at the web center.

### Spider Card Illustrations

Each card uses a small emoji + CSS background pattern, or a micro inline SVG (under 1KB each). No external images. The SVG is decorative and coded directly in the HTML.

Example CSS art approach for the jumping spider card:

```css
.spider-icon-jumping::before {
  content: "🕷";
  font-size: var(--text-2xl);
  filter: drop-shadow(0 0 8px var(--color-accent));
}
```

---

## Animation Strategy

### CSS Keyframes (defined in `style.css`)

| Animation name   | Use                                                 |
| ---------------- | --------------------------------------------------- |
| `floatSpider`    | Hero floating spider — infinite, 4s ease-in-out     |
| `webGlow`        | Spider web strands on hover — 0.3s ease             |
| `fadeIn`         | Scroll-reveal base — triggered by `.revealed` class |
| `slideUp`        | Scroll-reveal upward variant                        |
| `counterPop`     | Stats number at completion — brief scale bounce     |
| `reactionAppear` | Reaction text entrance — slide + fade, 0.4s         |
| `spiderWiggle`   | Reaction spider — brief wiggle on click, 0.6s       |
| `navbarFade`     | Navbar background fade on scroll — 0.3s ease        |
| `tooltipFadeIn`  | Anatomy tooltip appearance — 0.2s ease              |
| `heroTextReveal` | Hero h1/subtitle staggered entrance on load         |

### Animation Performance Rules

- Use only `transform` and `opacity` for scroll reveals and hover transitions (GPU-composited, no layout thrashing)
- `backdrop-filter` is applied only to card elements (limited count)
- `IntersectionObserver` threshold of `0.15` prevents triggering too early on mobile
- `will-change: transform` applied only to actively animating elements, removed after animation completes
- Parallax only runs if `window.matchMedia('(prefers-reduced-motion: no-preference)').matches` — respects accessibility

### Reduced Motion Support

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
  [data-reveal] {
    opacity: 1;
    transform: none;
  }
  .floating-spider {
    animation: none;
  }
}
```

---

## Error Handling

**No external dependencies → no network failure scenarios.** Error handling focuses on defensive JS:

1. **Missing DOM elements:** All `getElementById` / `querySelector` calls are guarded with null checks before attaching listeners. If a section is missing, that feature silently no-ops rather than throwing.

2. **IntersectionObserver unavailability:** If `IntersectionObserver` is not supported (legacy browser), fall back to revealing all `[data-reveal]` elements immediately:

   ```js
   if (!("IntersectionObserver" in window)) {
     document.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("revealed"));
     triggerCounter();
     return;
   }
   ```

3. **requestAnimationFrame unavailability:** Counter animation falls back to `setTimeout`-based counting.

4. **Tooltip viewport overflow (Req 6.6):** `positionTooltip()` clamps left/top values to keep the tooltip within `window.innerWidth` and `window.innerHeight` bounds at all times.

5. **Reaction widget edge case:** The `do...while` loop for avoiding consecutive repeats assumes `REACTIONS.length >= 2`. A guard asserts this at initialization.

6. **Zero console errors:** All event listeners use `passive: true` flag where appropriate (scroll listeners) to avoid browser warnings.

---

## Testing Strategy

This feature is a front-end static site. PBT is applicable to specific logic modules (reaction engine, tooltip positioning clamping, scroll-reveal idempotence). UI rendering concerns use example-based tests.

### Unit / Example-Based Tests

- Verify all six navbar links have `href` values matching valid section IDs in the DOM
- Verify the stats section contains the four expected statistic values
- Verify anatomy tooltip appears/disappears on `mouseenter`/`mouseleave`
- Verify `positionTooltip` clamps left to `[8, window.innerWidth - tooltipWidth - 8]`
- Verify hamburger button toggles `aria-expanded` attribute correctly
- Verify `.nav-open` class is added/removed on hamburger toggle
- Verify reaction output element exists and `REACTIONS.length >= 8`
- Verify `BACK TO TOP` button scroll target is `#hero`
- Verify no `<script src>`, `<link href>`, or `<img src>` attributes reference external domains

### Property-Based Tests

The following properties are suitable for property-based testing (using a library such as [fast-check](https://github.com/dubzzz/fast-check) or [QuickCheck](https://github.com/mckeeman/QuickCheck) — whichever matches the testing runtime):

> _A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

#### Property 1: No external resource references

_For any_ HTML attribute value (`src`, `href`, `action`) in the document, the value must not be an absolute URL pointing to an external domain.

**Validates: Requirements 1.3**

#### Property 2: Stats counter animation is idempotent (fires only once)

_For any_ number of times the counter trigger function is called, the counter elements should reflect their final target values exactly once — subsequent calls must not reset or re-animate the counters.

**Validates: Requirements 4.5, 14.3**

#### Property 3: Scroll-reveal animation fires only once per element

_For any_ `[data-reveal]` element, once the `revealed` class has been added, calling the IntersectionObserver callback again for that element must not remove the class or re-trigger the animation.

**Validates: Requirements 8.4, 14.3**

#### Property 4: Anatomy tooltip show/hide round-trip

_For any_ anatomy label element, triggering `mouseenter` (show) then `mouseleave` (hide) must result in the tooltip element not having the `visible` class — the tooltip must be in the hidden state after dismissal regardless of initial state.

**Validates: Requirements 6.3, 6.4**

#### Property 5: Reaction never repeats consecutively

_For any_ current reaction index and any call to the reaction selection function, the returned index must not equal the current index (given `REACTIONS.length >= 2`).

**Validates: Requirements 11.5**

#### Property 6: Reaction output always from valid set

_For any_ sequence of button clicks, every displayed reaction text must be a member of the `REACTIONS` array and must not be an empty string.

**Validates: Requirements 11.3**

#### Property 7: Tooltip position stays within viewport

_For any_ anchor element position and any viewport width in the range 320px–1440px, the tooltip's computed `left` value after `positionTooltip()` must satisfy `8 ≤ left ≤ (viewportWidth − tooltipWidth − 8)`.

**Validates: Requirements 6.6**

### Property Test Configuration

- Use **fast-check** (can be loaded as a single CDN-free local script for test environment only — not shipped with the site)
- Minimum **100 iterations** per property test
- Each test tagged with: `// Feature: spider-website, Property N: <property_text>`

### Integration / Smoke Tests

- Opening `index.html` via `file://` in Chrome, Firefox, and Safari produces zero console errors
- All anchor links scroll to their target sections
- Mobile menu opens and closes at 375px viewport
- Stats counter fires on scroll to Introduction section and does not repeat
- Spider web highlights strands on mouse proximity

---

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: No external resource references

_For any_ resource reference attribute (`src`, `href` on `<link>/<script>/<img>/<a>`) in the HTML document, the value must not point to an external domain or CDN host.

**Validates: Requirements 1.3**

### Property 2: Stats counter animation is idempotent

_For any_ number of repeated invocations of the `triggerCounter()` function within a single page session, the session guard (`counterFired`) must ensure the count-up animation executes exactly once — all subsequent invocations are no-ops.

**Validates: Requirements 4.5**

### Property 3: Scroll-reveal fires once and stays revealed

_For any_ element with a `[data-reveal]` attribute, once the `revealed` class has been added, the element must retain that class for the remainder of the page session regardless of further intersection events.

**Validates: Requirements 8.4, 14.3**

### Property 4: Anatomy tooltip show/hide round-trip

_For any_ anatomy label, invoking the show function then the hide function must leave the tooltip in the hidden (non-`visible`) state — the operation is a proper inverse pair.

**Validates: Requirements 6.3, 6.4**

### Property 5: Reaction selection never repeats consecutively

_For any_ current reaction index `i` and any call to the reaction selection logic, the newly selected index `j` must satisfy `j ≠ i`, assuming the reactions array has length ≥ 2.

**Validates: Requirements 11.5**

### Property 6: Reaction output is always a member of the predefined set

_For any_ sequence of clicks on the "ASK THE SPIDER" button, every string displayed in the reaction output element must be a non-empty member of the `REACTIONS` constant array.

**Validates: Requirements 11.3**

### Property 7: Tooltip position is clamped to viewport bounds

_For any_ anchor element position `(x, y)` and any viewport width `w` in the range [320, 1440], the result of `positionTooltip()` must produce a `left` value `l` such that `8 ≤ l ≤ w − tooltipWidth − 8`.

**Validates: Requirements 6.6**
