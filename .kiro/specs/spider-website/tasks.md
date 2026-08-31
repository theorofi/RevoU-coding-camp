# Implementation Plan: Spider Website

## Overview

Build three static files (`index.html`, `style.css`, `script.js`) placed at the workspace root (`c:\Users\rofi\RevoU-coding-camp\`). The site runs directly from `file://` with no build step, no external dependencies, and no ES modules. Implementation proceeds in four ordered phases: CSS foundation → HTML structure → JavaScript behaviour → final polish and verification.

---

## Tasks

- [ ] 1. CSS foundation — `style.css`
  - [x] 1.1 Create `style.css` with CSS custom properties, reset, and base styles
    - Create the file at `c:\Users\rofi\RevoU-coding-camp\style.css`
    - Define all `:root` custom properties from the design: color palette (`--color-bg`, `--color-accent`, `--color-danger`, etc.), typography scale (`--text-xs` … `--text-hero` using `clamp()`), spacing scale (`--space-1` … `--space-32`), glassmorphism tokens (`--glass-bg`, `--glass-border`, `--glass-blur`, `--glass-shadow`), animation timing tokens, z-index layers, and `--container-max`
    - Apply a CSS reset (`*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }`)
    - Set base `body` styles: `background: var(--color-bg)`, `color: var(--color-text-primary)`, `font-family: var(--font-body)`, `line-height: 1.6`
    - _Requirements: 1.6, 13.1, 13.4_

  - [x] 1.2 Add glassmorphism card pattern and shared layout utilities
    - Implement `.glass-card` rule with `background`, `border`, `backdrop-filter`, `-webkit-backdrop-filter`, `box-shadow`, `border-radius`, `padding`, and hover `transform: translateY(-6px)` transition
    - Add `.container` utility with `max-width: var(--container-max); margin-inline: auto; padding-inline: var(--space-6)`
    - Add responsive grid helpers for spider/habitat cards (`minmax(260px, 1fr)`), fact cards (`minmax(200px, 1fr)`), and stats (`minmax(140px, 1fr)`)
    - _Requirements: 5.3, 5.5, 7.3, 13.3_

  - [x] 1.3 Add all CSS keyframe animations
    - `floatSpider` (4s infinite, hero spider)
    - `webGlow` (web strand highlight on hover)
    - `fadeIn`, `slideUp` (scroll-reveal base transitions)
    - `counterPop` (scale bounce at count completion)
    - `reactionAppear` (slide + fade, 0.4s)
    - `spiderWiggle` (reaction spider wiggle, 0.6s)
    - `navbarFade` (navbar bg transition, 0.3s)
    - `tooltipFadeIn` (anatomy tooltip, 0.2s)
    - `heroTextReveal` (staggered h1/subtitle entrance on load)
    - _Requirements: 13.2, 14.1_

  - [-] 1.4 Add scroll-reveal base styles and `.revealed` transition rules
    - Default `[data-reveal]`: `opacity: 0; transform: translateY(30px); transition: opacity 0.6s ease, transform 0.6s ease`
    - `[data-reveal].revealed`: `opacity: 1; transform: translateY(0)`
    - `[data-reveal="left"]`: initial `translateX(-40px)`
    - `[data-reveal="right"]`: initial `translateX(40px)`
    - `[data-reveal="fade"]`: opacity-only (no transform)
    - `[data-reveal="counter"]`: initial `translateY(20px)`
    - _Requirements: 8.3, 14.1, 14.3_

  - [-] 1.5 Add `prefers-reduced-motion` media query and all section-specific styles
    - Reduced-motion block: `animation-duration: 0.01ms !important; transition-duration: 0.01ms !important` for all elements; `[data-reveal]` immediately revealed; `.floating-spider` animation disabled
    - Navbar styles: `position: fixed; top: 0; width: 100%; z-index: var(--z-navbar)`; `.scrolled` class rule with dark semi-transparent bg + `backdrop-filter`
    - Hero section: full viewport height, dark radial-gradient background, positioning for corner SVG webs
    - Stats grid, anatomy wrapper, web SVG container, hunt cards, fact grid, reaction widget, closing section, footer
    - Responsive breakpoints: `480px`, `768px`, `1024px`, `1440px` as specified in design
    - _Requirements: 2.4, 2.7, 3.1, 3.5, 3.7, 5.5, 7.3, 9.2, 10.3, 13.1_

- [ ] 2. HTML structure — `index.html`
  - [~] 2.1 Create `index.html` scaffold with `<head>`, Navbar, and Hero section
    - Create the file at `c:\Users\rofi\RevoU-coding-camp\index.html`
    - `<head>`: charset UTF-8, viewport meta, title "Spider — Eight Legs. Endless Stories.", `<link rel="stylesheet" href="style.css">`
    - Navbar `<header id="navbar">` with exact link structure from design (HOME, ABOUT, TYPES, ANATOMY, HABITATS, FACTS), hamburger `<button>` with three `<span>` children and `aria-label`/`aria-expanded`
    - Hero `<section id="hero">`: two inline SVG corner web decorations, floating spider inline SVG with class `.floating-spider`, `<h1>SPIDER</h1>`, subtitle paragraph "Eight legs. Endless stories.", intro text, CTA `<button>` "EXPLORE SPIDERS" with `data-scroll-target="intro"`
    - _Requirements: 1.5, 2.1, 2.2, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [~] 2.2 Add Introduction section with stats and Spider Types section
    - Introduction `<section id="intro">`: `<h2>THE WORLD OF SPIDERS</h2>`, explanatory paragraph, stats grid `[data-reveal="counter"]` — four `<div class="stat">` items each containing `<span class="stat-value" data-target="N">` and a label; targets: `8` (LEGS), `2` (BODY SEGMENTS), `8` (EYES), `400` (YEARS — suffix "M+" via CSS `::after`)
    - Spider Types `<section id="types">`: `<h2>`, grid of 6 `.spider-card.glass-card [data-reveal="up"]` — Jumping Spider, Orb-Weaver, Wolf Spider, Tarantula, Huntsman Spider, Black Widow — each with name, family, habitat, description, characteristic, and a decorative emoji/SVG icon
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4_

  - [~] 2.3 Add Anatomy section with inline SVG diagram and label buttons
    - Anatomy `<section id="anatomy">`: `<h2>`, `.anatomy-wrapper` (position relative) containing the inline SVG spider diagram (viewBox `0 0 400 300`, cephalothorax ellipse, abdomen ellipse, 8 eyes, chelicerae paths, pedipalp lines, 8 leg paths, spinnerets — all stroked with `var(--color-accent-light)`)
    - Seven `<button class="anatomy-label">` elements each with `data-part` and `data-desc` attributes and inline `style="top:…; left:…"` positions per the design table
    - Single `<div id="anatomy-tooltip">` with `.tooltip-title` and `.tooltip-desc` child elements (hidden by default)
    - _Requirements: 6.1, 6.2, 6.3, 6.5_

  - [~] 2.4 Add Habitats, How Spiders Hunt, and Spider Web sections
    - Habitats `<section id="habitats">`: `<h2>`, grid of 6 `.habitat-card.glass-card [data-reveal="up"]` — Forests, Deserts, Grasslands, Caves, Wetlands, Urban Environments — each with environment name and description
    - Hunt `<section id="hunt">`: `<h2>`, 3 `.hunt-card.glass-card` — Web Building `[data-reveal="left"]`, Ambush `[data-reveal="up"]`, Active Hunting `[data-reveal="right"]` — each with title, icon, and descriptive paragraph
    - Web `<section id="web">`: `<h2>`, inline SVG `#spider-web-svg` (viewBox `0 0 500 500`, 8 radial spokes as `<line>` elements each with `data-strand`, `data-cx`, `data-cy`, 6 concentric rings built from 8 `<line>` segments each), small spider SVG at center, informational text about spider silk
    - _Requirements: 7.1, 7.2, 7.4, 8.1, 8.2, 9.1, 9.2, 9.4_

  - [~] 2.5 Add Facts, Reaction, Closing sections, and Footer; wire `<script>` tag
    - Facts `<section id="facts">`: `<h2>INTERESTING FACTS</h2>`, grid of 8+ `.fact-card [data-reveal="up"]` each with an emoji icon and a factual statement
    - Reaction `<section id="reaction">`: `<h2>WHAT DOES THE SPIDER THINK?</h2>`, `.reaction-widget` containing `<button id="ask-spider-btn">ASK THE SPIDER</button>`, `.reaction-spider` CSS/SVG spider element, `<p id="spider-reaction-output">`
    - Closing `<section id="closing">`: `<h2>SMALL CREATURE. BIG WORLD.</h2>`, closing paragraph, `<button id="back-to-top">BACK TO TOP</button>`
    - `<footer>` with minimal copyright text
    - `<script src="script.js"></script>` as last child of `<body>`
    - _Requirements: 10.1, 10.2, 11.1, 11.2, 12.1, 12.2, 12.3_

- [~] 3. Checkpoint — HTML and CSS review
  - Open `index.html` in a browser via `file://` and confirm the page renders with no console errors, all sections are visible, glassmorphism cards display correctly, and the responsive grid collapses at 480px. Fix any structural or styling issues before proceeding to JavaScript.

- [ ] 4. JavaScript behaviour — `script.js`
  - [~] 4.1 Create `script.js` IIFE scaffold with DOM references and utility helpers
    - Create the file at `c:\Users\rofi\RevoU-coding-camp\script.js`
    - Wrap everything in `(function () { … })();` to avoid global scope pollution
    - Declare DOM reference variables for: `#navbar`, `.hamburger`, `.nav-links`, `#hero`, `.stat-value[data-target]`, `.anatomy-label`, `#anatomy-tooltip`, `#spider-web-svg`, `#ask-spider-btn`, `#spider-reaction-output`, `.reaction-spider`, `#back-to-top`
    - Implement `smoothScrollTo(targetId)` utility using `scrollIntoView({ behavior: 'smooth' })`
    - _Requirements: 1.4, 2.3_

  - [~] 4.2 Implement `initNavbar()`
    - On `scroll`: toggle class `.scrolled` on `#navbar` when `window.scrollY > 50`
    - On hamburger `click`: toggle `.nav-open` on `.nav-links`, toggle `aria-expanded` attribute between `"true"` / `"false"`
    - On each `.nav-links a` click: call `event.preventDefault()`, call `smoothScrollTo()` with the link's hash target, close mobile menu (remove `.nav-open`, set `aria-expanded="false"`)
    - On `#back-to-top` click: call `smoothScrollTo('hero')`
    - On Hero CTA button click: call `smoothScrollTo('intro')`
    - Add `passive: true` to all scroll listeners
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 12.3_

  - [~] 4.3 Implement `initScrollReveal()` and `initParallax()`
    - `initScrollReveal()`: Create a **single shared** `IntersectionObserver` (threshold `0.15`); for each intersecting entry add class `revealed` then call `observer.unobserve(entry.target)`; if `entry.target.dataset.reveal === 'counter'` call `triggerCounter()`; provide `IntersectionObserver` unavailability fallback (immediately add `revealed` to all `[data-reveal]` elements and call `triggerCounter()`)
    - `initParallax()`: Only runs if `window.matchMedia('(prefers-reduced-motion: no-preference)').matches`; on `scroll` event set `hero.style.backgroundPositionY` to `${scrollY * 0.4}px`
    - _Requirements: 3.7, 8.3, 8.4, 14.1, 14.2, 14.3, 14.4_

  - [~] 4.4 Implement `triggerCounter()` and `animateCount()`
    - `triggerCounter()`: guarded by `let counterFired = false`; on first call set `counterFired = true` and call `animateCount()` for each `.stat-value[data-target]` element; subsequent calls are no-ops
    - `animateCount(el, from, to, duration)`: uses `requestAnimationFrame`; on each frame compute progress via `performance.now()`; set `el.textContent = Math.floor(progress * (to - from) + from)`; on completion set `el.textContent = to` and apply `.counterPop` CSS class; falls back to `setTimeout` if `requestAnimationFrame` unavailable
    - The `400M+` stat: `data-target="400"` with `M+` suffix provided by CSS `::after` (no JS change needed)
    - _Requirements: 4.3, 4.4, 4.5_

  - [~] 4.5 Write property test for Stats counter idempotence (Property 2)
    - **Property 2: Stats counter animation is idempotent**
    - **Validates: Requirements 4.5**
    - Using fast-check (loaded as a local script in the test environment only): generate arbitrary call counts ≥ 2; assert that after the first `triggerCounter()` call `counterFired === true` and that subsequent calls do not modify `el.textContent` back to `"0"` or restart animation

  - [~] 4.6 Implement `initAnatomyTooltips()`
    - Attach `mouseenter` / `focus` → `showTooltip` and `mouseleave` / `blur` → `hideTooltip` on every `.anatomy-label`
    - `showTooltip(e)`: set `tooltip.querySelector('.tooltip-title').textContent` and `.tooltip-desc.textContent` from `label.dataset.part` / `label.dataset.desc`; add class `visible`; call `positionTooltip()`
    - `hideTooltip()`: remove class `visible`
    - `positionTooltip(tooltip, anchor)`: compute `top = rect.bottom + 8 + scrollY`, `left = rect.left + scrollX`; clamp `left` to `[8, window.innerWidth − tRect.width − 8]`; set `tooltip.style.top` and `tooltip.style.left`
    - Global `document` `click` listener: if click target is not inside `.anatomy-label`, call `hideTooltip()`
    - _Requirements: 6.3, 6.4, 6.5, 6.6_

  - [~] 4.7 Write property test for anatomy tooltip round-trip (Property 4) and viewport clamping (Property 7)
    - **Property 4: Anatomy tooltip show/hide round-trip**
    - **Validates: Requirements 6.3, 6.4**
    - For any label, calling `showTooltip` then `hideTooltip` must leave `tooltip.classList.contains('visible') === false`
    - **Property 7: Tooltip position clamped to viewport**
    - **Validates: Requirements 6.6**
    - Using fast-check: generate arbitrary anchor `(x, y)` and viewport widths in [320, 1440]; assert computed `left` satisfies `8 ≤ left ≤ viewportWidth − tooltipWidth − 8`

  - [~] 4.8 Implement `initWebInteraction()`
    - Guard with null check on `#spider-web-svg`
    - `mousemove` on SVG: for each `[data-strand]` compute `dist = Math.hypot(mx − cx, my − cy)`; toggle class `.web-highlight` when `dist < 80`
    - `mouseleave` on SVG: remove `.web-highlight` from all strands
    - _Requirements: 9.3_

  - [~] 4.9 Implement `initReactionWidget()`
    - Define `REACTIONS` array with ≥ 8 humorous strings (use exact values from design)
    - Assert `REACTIONS.length >= 2` at init; throw descriptive error if not
    - `let lastIndex = -1`
    - On `#ask-spider-btn` click: `do { idx = Math.floor(Math.random() * REACTIONS.length) } while (idx === lastIndex)`; set `lastIndex = idx`; set `output.textContent = REACTIONS[idx]`; force reflow (`void output.offsetWidth`); toggle `reaction-animate` class; toggle `reaction-active` class on `.reaction-spider` (same reflow trick)
    - _Requirements: 11.2, 11.3, 11.4, 11.5, 11.6_

  - [~] 4.10 Write property tests for reaction widget (Properties 5 and 6)
    - **Property 5: Reaction never repeats consecutively**
    - **Validates: Requirements 11.5**
    - For any starting `lastIndex` in `[0, REACTIONS.length − 1]`, the selection loop must return an index `≠ lastIndex`
    - **Property 6: Reaction output is always a member of the predefined set**
    - **Validates: Requirements 11.3**
    - For any sequence of N clicks, every `output.textContent` value must be a non-empty string present in `REACTIONS`

  - [~] 4.11 Boot all init functions on `DOMContentLoaded`
    - Call `initNavbar()`, `initScrollReveal()`, `initParallax()`, `initAnatomyTooltips()`, `initWebInteraction()`, `initReactionWidget()` inside a single `DOMContentLoaded` listener
    - Wrap each call in a `try/catch` so a failure in one module does not break the others
    - _Requirements: 1.4_

- [~] 5. Checkpoint — JavaScript integration
  - Open `index.html` via `file://`. Verify: zero console errors, navbar sticky + mobile hamburger works, smooth scroll on all links, scroll-reveal fires once per element, stats counter fires once on scroll, anatomy tooltips appear/dismiss correctly, web strands highlight on hover, reaction widget never repeats consecutively. Fix any issues before final polish.

- [ ] 6. Final polish and verification
  - [~] 6.1 Verify zero external resource references
    - Audit all `src`, `href` (`<link>`, `<script>`, `<img>`, `<a>`), and `action` attributes in `index.html` — none may reference an external domain or CDN
    - Verify `style.css` and `script.js` contain no `@import url(...)` or `fetch()` calls pointing to external hosts
    - _Requirements: 1.3_

  - [~] 6.2 Write property test for no external resource references (Property 1)
    - **Property 1: No external resource references**
    - **Validates: Requirements 1.3**
    - Parse the rendered DOM with JavaScript; for every element attribute whose name is `src`, `href`, or `action`, assert the value does not match `/^https?:\/\//` or `//`

  - [~] 6.3 Cross-browser and responsive smoke test
    - Confirm the page renders without console errors in Chrome and Firefox at 375px, 768px, and 1280px viewports
    - Confirm the hamburger menu opens and closes at 375px
    - Confirm stats counter fires on scroll to Introduction section and does not re-fire
    - Confirm all six navbar links scroll to their correct sections
    - Confirm spider web hover interaction highlights strands
    - _Requirements: 1.2, 1.4, 1.7, 2.3, 2.5, 4.4, 4.5, 9.3_

  - [~] 6.4 Accessibility and semantic markup audit
    - Verify all interactive elements (`<button>`, anatomy label buttons, hamburger) have accessible labels or visible text
    - Verify hamburger `aria-expanded` toggles correctly between `"true"` and `"false"`
    - Verify anatomy labels are `<button>` elements (keyboard focusable) and tooltip is triggered on `focus` as well as `mouseenter`
    - Verify `prefers-reduced-motion` styles disable all animations when the media query matches
    - _Requirements: 1.5, 2.4, 2.5, 6.5_

- [~] 7. Final checkpoint — all tests pass
  - Ensure all property-based tests pass (Properties 1–7), all example-based unit checks pass, zero console errors on `file://` open, and the three output files are the only files added to the workspace root.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests (4.5, 4.7, 4.10, 6.2) use **fast-check** loaded as a local-only script — it is never referenced from `index.html`
- `script.js` must be a single file with a top-level IIFE — no ES `import`/`export` (blocked on `file://`)
- All three deliverable files go to `c:\Users\rofi\RevoU-coding-camp\` (workspace root)

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3"] },
    { "id": 2, "tasks": ["1.4", "1.5"] },
    { "id": 3, "tasks": ["2.1"] },
    { "id": 4, "tasks": ["2.2", "2.3"] },
    { "id": 5, "tasks": ["2.4", "2.5"] },
    { "id": 6, "tasks": ["4.1"] },
    { "id": 7, "tasks": ["4.2", "4.3"] },
    { "id": 8, "tasks": ["4.4"] },
    { "id": 9, "tasks": ["4.5", "4.6"] },
    { "id": 10, "tasks": ["4.7", "4.8", "4.9"] },
    { "id": 11, "tasks": ["4.10", "4.11"] },
    { "id": 12, "tasks": ["6.1"] },
    { "id": 13, "tasks": ["6.2", "6.3", "6.4"] }
  ]
}
```
