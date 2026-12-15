# CoMoRe

**Structure-Preserving Fusion for Sparse-Sensor Whole-Body Motion Reconstruction**

Junjie Zhang · Liyun Li · Xuanyi Li

Static project page. Open [index.html](index.html) locally or serve this folder with a static HTTP server. There is no build step, server-side code or third-party analytics. The site uses relative paths throughout. Keep the capitalization of the media paths unchanged.

## How the demonstrations work

- The interactive header draws time-spaced views of the reconstructed 22-joint skeleton. These are short samples of the real-recording CoMoRe predictions used in the comparison videos, displayed at reduced playback speed. Poses are horizontally pelvis-centered, quantized to millimeters and separated for readability; the horizontal spacing and colors are not distance or error measurements.
- The library contains an overview, 31 edited real-world clips, 10 BEAT2 gesture clips and 10 AMASS motion clips. `assets/library.js` indexes the clips and overview chapters and contains the values from the corresponding comparison tables of the paper.
- Compare mode displays three panels from one video frame; Full grid shows the original video. If the video layout changes, update the crop coordinates and baseline order in `site.js`. The real clips omit intervals with unavailable predictions. The evaluation tables are not calculated from edited video.
- `assets/CoMoRe.pdf` is the paper including its supplement. The two method illustrations are from the paper. Space Grotesk and Inter are self-hosted; their respective license texts are in `assets/` alongside the fonts.

The website presents visualizations and reported comparisons, not training code, a sensor dataset, or a live motion-capture service.
