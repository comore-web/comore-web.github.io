# CoMoRe

**Structure-Preserving Fusion for Sparse-Sensor Whole-Body Motion Reconstruction**

Junjie Zhang · Liyun Li · Xuanyi Li (corresponding author and project lead) — [EngineAI](https://en.engineai.com.cn/about-us)

The shared affiliation uses the [EngineAI wordmark](https://en.engineai.com.cn/static/home/images/logofiamfz1-1.png), served locally as `assets/engineai.png`.

Static project page. Open [index.html](index.html) locally or serve this folder with a static HTTP server. GitHub Pages serves a prebuilt HTML file without server-side code or third-party analytics. The site uses relative paths throughout. Keep the capitalization of the media paths unchanged.

## Updating the page

Edit `src/page.html`, `style.css`, `site.js` and the data files, not the generated output. Run `node build.mjs` from the repository root and commit the resulting `index.html` and `assets/previews/*.js` with the sources. Run `node build.mjs --check` to verify they agree. No npm packages are required.

The HTML includes styles, controls, the video index, the complete first skeleton loop and stills for all other clips. On opening the page, the gallery requests stereo images and nearby skeletons. Two low-priority queues warm the remaining previews, one skeleton and one compact stereo request at a time. Background skeleton scripts wait for the page load event; the first clips in each synthetic tab get priority after nearby rows. Visible clips can bypass either queue.

Each preview loops over its entire released action clip at normal speed. Poses and both eyes share a 15 Hz sample index, with loop boundaries on the original 30 Hz clock to keep odd frame counts accurate. All loaded timelines advance, even when the entire gallery is below or above the viewport. Far-away rows in the selected collection repaint in staggered batches using compact stereo atlases. As rows approach the viewport, they repaint at full cadence and load detailed stereo sheets for the current and next part of the clip.

Playback and background preloading pause when the user pauses previews, a dialog is open or the browser tab is hidden. Reduced motion starts paused. Browsers reporting Save-Data or a 2G connection load on demand instead. Full MP4s load only on request. Without scripts the page still offers 51 MP4 links.

## How the demonstrations work

- The five photo panels are time composites, not synchronized third-person footage.
- Hardware, Calibration and Pipeline show the wearable setup, the static skeleton calibration example (supplementary Fig. S1, encoded as WebP) and the model diagram. Each image opens at a larger scale and links directly to the diagram without JavaScript. The price is for the five IMUs only. AprilTags provide a scale reference in the standing photo, not a dynamic input to reconstruction.
- The three cards share a row. On narrow screens, swipe or tab through them. Select the picture or Details to flip one card; the separate expand icon opens its full diagram. With scripts disabled the descriptions follow the pictures.
- Pipeline overlays a six-second SVG loop from `src/pipeline.mjs` on the original diagram. Its routes are in `pipeline_6.png` pixels; update them if that figure changes. Only inference connections animate. Timing is illustrative, not model latency. The animation stops on the card’s reverse side and respects reduced motion. The play/pause control appears only in the enlarged view and applies to the same animation on the card.
- Citation uses a provisional BibTeX entry for the project. Update `#bibtex` in `src/page.html` when publication metadata is available. The copy button reads the displayed text directly.
- Each gallery row shows the reference, six dataset-specific baselines and CoMoRe with the same camera, scale and times. The loops include every retained interval in video order, starting at frame zero. Select a baseline to view its full-resolution comparison.
- `assets/loops/*.js` contains the projected 15 Hz loops, grouped by section. Each clip stores a poster index and base64 bytes ordered by frame, method (same as video), joint. Each joint has unsigned x/y on a 192 × 240 display and a little-endian 16-bit world-space error in tenths of a millimeter. Missing joints use x = 255 and are not drawn. Frames without a reference display “No GT”.
- The builder splits those source bundles into individual previews. For each byte it stores the difference from the previous frame modulo 256 (the first frame is unchanged), then groups x, y, low error and high error bytes into four planes before base64 encoding. This improves gzip compression without dropping frames or changing poses. `setLoop` in `site.js` reverses the transform.
- Colors use the same 0–500 mm scale as the videos. Bones use the mean of both endpoints before clipping. Reference poses and ghosts are gray. Errors come from the original 3D comparison before projection and centering.
- The real clips in `assets/eyes/` repack the two redacted 448 × 336 crops from the released MP4s. Detailed sheets hold up to 60 pairs (192 × 144 per eye, six pairs per row); `-mini.webp` contains the full timeline (32 × 24 per eye, 24 pairs per row). During loading a first-frame pair per clip is labeled "Still" (embedded `posters.webp`, one row per real clip in library order). No raw camera or sensor files are served.
- Evaluation results reproduce Tables 1, 4 and 5 from the paper (world-frame MPJPE in mm). The build renders `assets/library.js` scores into three-rule tables via `src/results.mjs`. The three lowest errors per column use the paper's markings: bold on green, italic on yellow-green, and regular on pale yellow. Screen readers announce each rank. Real durations are in minutes; synthetic columns follow the original clip order. Keep the scores and headers together if updating the paper.
- The gallery contains 31 edited real-world clips, 10 BEAT2 gesture clips and 10 AMASS motion clips. Its dataset filter is independent of the evaluation tables. Only the clip list from `assets/library.js` is needed at runtime.
- Compare mode draws the reference, CoMoRe, an optional baseline and (on real clips) both PICO views from one decoded frame. Full grid shows the original video, including the frame metrics omitted from narrow-screen crops. Update crop coordinates and baseline order in `site.js` if this layout changes. The real clips omit intervals with unavailable predictions. Evaluation tables are not calculated from edited video.
- The PDF, overview video and 3D viewer assets remain in the repository but are not linked from the gallery. Space Grotesk and Inter are self-hosted; their respective license texts are in `assets/` alongside the fonts.

The website presents visualizations and reported comparisons, not training code, a sensor dataset, or a live motion-capture service.
