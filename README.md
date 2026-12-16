# CoMoRe

**Structure-Preserving Fusion for Sparse-Sensor Whole-Body Motion Reconstruction**

Junjie Zhang · Liyun Li · Xuanyi Li

Static project page. Open [index.html](index.html) locally or serve this folder with a static HTTP server. GitHub Pages serves a prebuilt HTML file without server-side code or third-party analytics. The site uses relative paths throughout. Keep the capitalization of the media paths unchanged.

## Updating the page

Edit `src/page.html`, `style.css`, `site.js` and the data files, not the generated output. Run `node build.mjs` from the repository root and commit the resulting `index.html` and `assets/previews/*.js` with the sources. Run `node build.mjs --check` to verify they agree. No npm packages are required.

The HTML includes styles, controls, the video index, scores, the complete first skeleton loop and stills for all other clips. On opening the page, the gallery requests stereo images and nearby skeletons. Two low-priority queues warm the remaining previews, one skeleton and one compact stereo request at a time. Background skeleton scripts wait for the page load event; the first clips in each synthetic tab get priority after nearby rows. Visible clips can bypass either queue.

Each preview loops over its entire released action clip at normal speed. Poses and both eyes share a 15 Hz sample index, with loop boundaries on the original 30 Hz clock to keep odd frame counts accurate. All loaded timelines advance, even when the entire gallery is below or above the viewport. Far-away rows in the selected collection repaint in staggered batches using compact stereo atlases. As rows approach the viewport, they repaint at full cadence and load detailed stereo sheets for the current and next part of the clip.

Playback and background preloading pause when the user pauses previews, a dialog is open or the browser tab is hidden. Reduced motion starts paused. Browsers reporting Save-Data or a 2G connection load on demand instead. The 3D viewer and full MP4s load only on request. Without scripts the page still offers 51 MP4 links and the real-world comparison table.

## How the demonstrations work

- The five photo panels are time composites, not synchronized third-person footage.
- Each gallery row shows the reference, six dataset-specific baselines and CoMoRe with the same camera, scale and times. The loops include every retained interval in video order, starting at frame zero. Select a baseline to view its full-resolution comparison.
- `assets/loops/*.js` contains the projected 15 Hz loops, grouped by section. Each clip stores a poster index and base64 bytes ordered by frame, method (same as video), joint. Each joint has unsigned x/y on a 192 × 240 display and a little-endian 16-bit world-space error in tenths of a millimeter. Missing joints use x = 255 and are not drawn. Frames without a reference display “No GT”.
- The builder splits those source bundles into individual previews. For each byte it stores the difference from the previous frame modulo 256 (the first frame is unchanged), then groups x, y, low error and high error bytes into four planes before base64 encoding. This improves gzip compression without dropping frames or changing poses. `setLoop` in `site.js` reverses the transform.
- Colors use the same 0–500 mm scale as the videos. Bones use the mean of both endpoints before clipping. Reference poses and ghosts are gray. The 3D strips also show error, not time; positions are pelvis-centered horizontally and spaced for readability. Errors come from the original 3D comparison before projection and centering.
- The real clips in `assets/eyes/` repack the two redacted 448 × 336 crops from the released MP4s. Detailed sheets hold up to 60 pairs (192 × 144 per eye, six pairs per row); `-mini.webp` contains the full timeline (32 × 24 per eye, 24 pairs per row). During loading a first-frame pair per clip is labeled "Still" (embedded `posters.webp`, one row per real clip in library order). No raw camera or sensor files are served.
- The library contains an overview, 31 edited real-world clips, 10 BEAT2 gesture clips and 10 AMASS motion clips. `assets/library.js` indexes the clips and overview chapters and contains the values from the corresponding comparison tables of the paper.
- Compare mode draws the reference, CoMoRe, an optional baseline and (on real clips) both PICO views from one decoded frame. Full grid shows the original video, including the frame metrics omitted from narrow-screen crops. Update crop coordinates and baseline order in `site.js` if this layout changes. The real clips omit intervals with unavailable predictions. Evaluation tables are not calculated from edited video.
- `assets/CoMoRe.pdf` is the paper including its supplement. The two method illustrations are from the paper. Space Grotesk and Inter are self-hosted; their respective license texts are in `assets/` alongside the fonts.

The website presents visualizations and reported comparisons, not training code, a sensor dataset, or a live motion-capture service.
