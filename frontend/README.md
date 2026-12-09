# Athar — Small acts. Lasting impact.

Interactive humanitarian giving and volunteering platform across Morocco, built with **React, TypeScript, Vite, Three.js, React Three Fiber, GSAP + ScrollTrigger, Lenis, and Tailwind CSS**.

## Highlights

1. **Interactive Ripple Hero (`HeroRippleCanvas`)**
   - Full-viewport Three.js GLSL shader responding to cursor motion and click ripple waves alongside split-character GSAP headline choreography.
2. **Minimal Header & Right-Side Menu Drawer (`Header`)**
   - Clean Athar logo on the top-left and menu icon on the top-right that opens a GSAP-animated right-side drawer with links to all sections.
3. **Scroll-Reactive Ribbon & Manifesto (`Home`)**
   - Velocity-skewed coral ribbon and warm cream editorial manifesto with word-by-word `ScrollTrigger` scrub and floating blobs.
4. **3D Topographic Contour Map of Morocco (`MoroccoContourMap3D` & `MoroccoMapSection`)**
   - Marching-squares 3D elevation isolines with projected interactive pins for **Tangier**, **Fès**, **Marrakech**, **Agadir**, and **Dakhla**, hover preview thumbnails, and a crisp white floating campaign card displaying `public/images/` photography.

## Verification

```bash
cd frontend
npm run typecheck
npm run lint
npm run build
```
