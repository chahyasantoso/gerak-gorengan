# Web techniques from the Nano Banana 3 use-case library

Source: https://github.com/EvoLinkAI/Awesome-Nano-Banana-3-usecases-library, category "Web Design"
(`nano-banana-3/data/content-layout.json`; case files in `nano-banana-3/usecases/`). Read on 2026-12-14: 107 cases
in the index (25 parallax, 82 interactive; the README says 114). Each case is a one-line summary plus demo videos;
the videos were not watched, and only six cases (#23, #511, #856, #860, #988, #1097) publish their prompts.

## Making the layers

1. **Split one photo into registered layers**: the same canvas size for every layer, listed back to front, hidden
   parts painted in. #511 ("split into sky, mountains, forest and lake, pier, person, foreground branches; fill what
   was hidden"), #1097 ("keep every element at its EXACT original pixel coordinates and scale, do not re-center,
   enlarge, or crop"); also #94, #316, #557, #672, #867.
2. **Generate each layer separately with a transparent background**, the scene image as the reference (the
   nano-banana-parallax skill's method): #96, #176, #211, #265, #510 (six layers), #698 (fifteen 4K layers), #558,
   #718.
3. **Sticker sheets**: many transparent objects in one image, cut apart afterwards: #567, #282, #347.

## Scrolling with layers

4. **Layers at different speeds**: far moves slowly, near moves fast: #510, #316, #699.
5. **Headline tucked between layers** (in front of the mountains, behind the forest or the model): #511, #717, #554.
6. **CSS 3D stage**: layers at different depths, the camera moves through them: #553.
7. **Foreground slides away to reveal** something hidden behind it: #699.
8. **Exploded view**: parts separate on scroll, the camera zooms into one, then they reassemble: #858, #312; an
   X-ray slider: #862.
9. **Day and night versions of the same layered scene**: #334, #987.

## Video frames scrubbed by scroll

10. **Locked-camera keyframes plus video in between**: a few stills with the camera fixed, a video model makes each
    transition from one still to the next, and the extracted frames are drawn on a canvas as the page scrolls.
    #474 (noodle recipe: 6 stills, 5 transitions, 476 frames), #561 (pizza, Veo fills the motion), #780 (tea brand:
    5 stills, 4 Veo transitions), #828 (outfits morph on scroll).

## Depth maps and lighting (WebGL)

11. **Pixel-aligned maps of the same image** (depth, surface direction "normal", plain color "albedo", shininess
    "roughness") drive a light that follows the cursor, fog, tilt and focus. #23 publishes all five prompts ("Using
    the attached image as exact 1-to-1 pixel reference, ..."); also #101, #207, #556, #618, #866.
12. **Light switch layers**: one edit per lamp turned off, each made from the original and never from a previous
    edit; subtracting each edit from the original gives every light its own layer. #795, #860, #988 (full method,
    including "Turn off only [LIGHT]. It should be completely dark, including its glow and its reflections. Change
    nothing else.").
13. **Click to refocus** at an object's depth: #563.
14. **Rain and snow inside the depth**, passing behind nearer objects: #726, #866, #988.

## Interaction

15. Drag cut-outs with their shadows following: #808; with physics: #245.
16. **Configurators**: one fixed base image plus aligned variants to swap parts, finishes or lighting: #993, #995,
    #672 (sandwich layers), #859 (shop window), #732 (fixed-frame product lighting).
17. **Tilt with the pointer** or react to touch: #697, #207, #863.

## Other

18. **Design first**: generate the whole page as an image, then the agent builds it, sometimes after splitting the
    mockup into layers: #95, #179, #811, #992, #868.
19. **SVG parts animated in code**, fully editable: #555 (isometric town).
20. Sprite frames: #620 (eight-frame fox); shadow-puppet stage from three cut-outs: #680; ink-drop reveal: #991.

## What this means for the gorengan site

- **Opening zoom and ending zoom**: two proven routes, layers (2, 4, 6) or keyframes plus video (10). Three of the
  route-10 examples are food sites. The trick is to generate the locked-camera keyframes first and let the video
  only fill the motion between them; Flow does first-frame and last-frame video.
- **Fry scene** (raw to golden, the strainer lifts the pieces): fits route 10 with locked top-down keyframes, or
  cut-outs moved in code.
- **Opening title**: tucked between layers, behind the stall's awning (5).
- **Night ending**: the same street in a night version (9), lamps switching on one by one (12).
- **Yellow doodles and the penjual**: SVG parts animated in code (19).
