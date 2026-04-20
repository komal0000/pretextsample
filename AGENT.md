# AGENT.md

## Project
Recreate the uploaded reference animation as a portrait web experience with high visual fidelity.

The experience should begin as a refined editorial print-like typographic composition and transition into a dark corrupted state where a glowing crawling dragon/smoke form moves through the layout.

This is not a normal website section.
It should feel like an experimental motion poster.

---

## Primary Objective
Build a visually convincing editorial-to-broken animation with these priorities:

1. **Typographic composition fidelity**
2. **Cinematic transition quality**
3. **Organic crawling creature motion**
4. **Overall mood and resemblance to the reference**
5. **Performance and code clarity**

Do not optimize for feature count.
Optimize for visual fidelity and composition quality.

---

## Non-Negotiables

### Typography
- Do **not** use standard browser paragraph flow for the main body composition.
- The body text must be measured and laid out line-by-line using Pretext or a Pretext-style manual line layout system.
- The text must wrap intentionally around exclusion shapes.
- The composition should feel art-directed, dense, and editorial.

### Composition
- The scene must be portrait-oriented.
- The first frame should look like a designed printed page or poster.
- The editorial layout must feel credible even when paused as a still image.

### Transition
- The transition into the broken state must feel cinematic.
- Do **not** use a simple fade as the main transformation.
- Preserve the original typographic structure as ghosted texture in the broken state.

### Creature
- The glowing crawling form must feel elegant, eerie, premium, and alive.
- Do **not** make it cartoonish.
- Use Canvas for the creature rendering.

### Visual Tone
- No modern app UI.
- No controls, buttons, cards, or dashboard styling.
- No generic web-section look.
- No clip-art feeling shapes.

---

## Technical Direction

### Stack
- Plain HTML
- CSS
- JavaScript
- SVG where appropriate
- Canvas for the crawling creature

### Layout Strategy
Use Pretext if practical.

If direct Pretext integration is difficult:
- implement manual line measurement
- compute line widths per y-slice / per line
- support exclusion-aware layout
- render text line-by-line manually
- preserve justified dense editorial texture

Fallback is allowed only if it preserves the same layout philosophy.
Fallback must **not** revert to normal paragraph flow.

---

## Required Visual Structure

### Opening Editorial State
Must include:
- warm paper-like background
- bold black editorial headline at top-left
- dense justified serif body text
- illuminated manuscript-like drop cap
- central black dragon/smoke silhouette intruding into text block
- lower-right black wing/web/bat-like ornament
- tight text wrapping around all exclusions

### Broken State
Must include:
- dark corrupted mood
- headline changes to: `has been broken`
- dim bluish-gray body text
- ghosted remaining typographic structure
- subtle bloom / glow / decay feeling
- visual continuity from the editorial state

### Crawling Form
Must include:
- segmented or particle-based luminous body
- brighter head/core
- elegant downward crawling path
- S-curve movement
- subtle turbulence / breathing / flicker
- premium glow treatment

---

## Implementation Priorities

Work in this order:

### Milestone 1 — Editorial Composition
- Set portrait stage
- Build headline hierarchy
- Build manual body text layout
- Add drop cap
- Add exclusion shapes
- Refine spacing, density, and wrap behavior

### Milestone 2 — Dark/Broken Transformation
- Preserve composition structure
- Transition from print state to corrupted state
- Refine timing and continuity
- Make the broken state feel atmospheric, not abrupt

### Milestone 3 — Crawling Creature
- Build spline/path motion
- Add segmented glowing body
- Add animated head behavior
- Tune trail, blur, and deformation

### Milestone 4 — Polish
- typography density
- line breaks
- shape silhouette integration
- transition timing
- glow intensity
- paper texture
- overall resemblance to reference

Do not jump into polish before the editorial composition is convincing.

---

## File Expectations

Expected deliverables:
- `index.html`
- `styles.css`
- `main.js`
- any SVG assets needed

Keep the code modular enough that:
- layout logic is not mixed with rendering noise
- creature animation logic is separated from typographic layout logic
- transition timing is easy to tune

---

## Code Organization Guidance

### `index.html`
Should contain:
- minimal stage/container structure
- layered composition containers
- SVG defs or linked assets if needed
- no unnecessary markup

### `styles.css`
Should contain:
- portrait layout framing
- editorial typography styling
- paper texture treatment
- dark-state styling
- layer stacking and blending setup
- subtle visual polish only

### `main.js`
Should contain clearly separated systems for:
1. text measurement and line layout
2. exclusion shape geometry
3. editorial line rendering
4. transition orchestration
5. crawling creature animation
6. render loop / timing

Avoid putting all logic into one giant script block.

---

## Layout Rules

### Body Text
- Render line-by-line
- Manual placement is required
- Justify where appropriate
- Maintain dense page texture
- Avoid loose web-like spacing

### Exclusions
Support wrap logic around:
1. illuminated drop cap
2. central black dragon/smoke silhouette
3. lower-right ornament

Exclusions must visibly influence line width and line placement.
Do not fake the effect with simple margins alone.

### Headline
- Large and bold
- Strong editorial hierarchy
- Must feel integrated into the page, not added later

---

## Animation Rules

### Transition Behavior
The transition should feel like:
- corruption
- inversion
- possession
- decay
- takeover

It should not feel like:
- a simple fade
- a generic glitch preset
- a sudden hard cut without continuity

### Creature Motion
The creature should feel:
- smooth
- premium
- alive
- eerie
- slightly threatening

The creature should not feel:
- playful
- cute
- mechanical in a rigid way
- random and chaotic

---

## Performance Rules
- Keep animation smooth on a modern desktop browser
- Avoid unnecessarily expensive blur stacks
- Avoid excessive full-canvas redraw work if it can be optimized cleanly
- Preserve fidelity, but do not destroy frame rate for minor visual gains
- Prefer deterministic procedural motion over messy randomness

---

## Visual Quality Checks
Before considering the work acceptable, verify:

### Still-frame test
Pause on the opening frame:
- Does it look like a designed editorial page?
- Does the text feel composed rather than browser-flowed?
- Do the shapes genuinely affect the text block?

### Transition test
Watch the state change:
- Does the layout feel corrupted rather than replaced?
- Is the timing cinematic?
- Does the headline change feel deliberate?

### Creature test
Watch only the glowing form:
- Does it feel organic?
- Is the head more alive than the body?
- Does the motion feel elegant rather than noisy?

### Overall mood test
- Does the whole piece feel like an experimental motion poster?
- Does it feel premium?
- Does it resemble the uploaded reference in spirit and pacing?

---

## Forbidden Shortcuts
Do not:
- fall back to normal paragraph flow for the main composition
- make the decorative shapes feel like stock SVG clip art
- use cartoon glow effects
- replace careful composition with random particles
- overcomplicate the stack with frameworks unless absolutely necessary
- add UI controls unless explicitly requested
- ship a version where the first frame looks like plain HTML text

---

## Iteration Behavior
After each major milestone:
1. run a local preview
2. inspect visually
3. refine layout and timing before moving on

When quality conflicts happen, prioritize in this order:
1. composition fidelity
2. transition quality
3. creature quality
4. code elegance
5. micro-optimizations

Do not treat the first working version as final.
Refinement is expected.

---

## Definition of Done
The task is done only when:
- the opening frame looks like an art-directed editorial print page
- the body text is manually composed with Pretext-style layout logic
- the text wraps convincingly around the decorative shapes
- the broken state preserves the original typographic structure as texture
- the transition feels cinematic
- the crawling luminous form feels organic and premium
- the final result resembles an experimental motion-poster interpretation of the uploaded reference
