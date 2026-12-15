# CoMoRe

**Structure-Preserving Fusion for Sparse-Sensor Whole-Body Motion Reconstruction**

Junjie Zhang · Liyun Li · Xuanyi Li

Static project page. Open [index.html](index.html) locally or serve this folder with a static HTTP server. GitHub Pages serves a prebuilt HTML file without server-side code or third-party analytics. The site uses relative paths throughout. Keep the capitalization of the media paths unchanged.

## Updating the page

Edit `src/page.html`, `style.css`, `site.js` and the data files, not the generated root HTML. Run `node build.mjs` from the repository root and commit the resulting `index.html` with the sources. Run `node build.mjs --check` to verify they agree. No npm packages are required.

The initial HTML includes the styles, player, video index, scores and a paired still for every clip. Optional animation data loads independently with a content version; the 3D viewer loads only when requested. With scripting disabled, the page still offers the 51 original MP4 links and the real-world comparison table.

## How the demonstrations work

- The five photo panels are time composites, not synchronized third-person footage of the comparisons.
- The gallery presents all 51 clips together. Each preview pairs the reference (left) and CoMoRe (right) in a shared projected view. The loops cover up to four continuous seconds with complete joint support, chosen by reference endpoint motion within the retained video intervals, not by prediction accuracy. Only visible previews animate; full videos load on demand.
- `assets/gallery.js` stores paired 2D previews at 15 Hz. Each entry holds a poster index and base64 bytes ordered by frame, method (reference, CoMoRe), joint and x/y on a 192 × 224 display. Colors identify methods, not errors.
- The interactive 3D time strips under Method use short samples of real-recording CoMoRe predictions, displayed at reduced speed. Poses are horizontally pelvis-centered, quantized to millimeters and separated for readability; horizontal spacing and colors are not distance or error measurements.
- The library contains an overview, 31 edited real-world clips, 10 BEAT2 gesture clips and 10 AMASS motion clips. `assets/library.js` indexes the clips and overview chapters and contains the values from the corresponding comparison tables of the paper.
- Compare mode displays the reference and CoMoRe with an optional baseline from one video frame; Full grid shows the original video. If the video layout changes, update the crop coordinates and baseline order in `site.js`. The real clips omit intervals with unavailable predictions. The evaluation tables are not calculated from edited video.
- `assets/CoMoRe.pdf` is the paper including its supplement. The two method illustrations are from the paper. Space Grotesk and Inter are self-hosted; their respective license texts are in `assets/` alongside the fonts.

The website presents visualizations and reported comparisons, not training code, a sensor dataset, or a live motion-capture service.
