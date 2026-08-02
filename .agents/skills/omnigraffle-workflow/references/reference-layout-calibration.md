# Reference reproduction calibration

Use this procedure when reproducing an existing academic diagram. Calibrate typography and geometry as separate dimensions, then refine connectors and annotations.

## Normalize the reference

Let the visible reference canvas be `W × H`. Record each important rectangle as normalized coordinates:

```text
nx = x / W
ny = y / H
nw = width / W
nh = height / H
```

Measure at least:

- overall diagram bounds;
- every dashed section boundary;
- title and content rows inside each section;
- side-label and side-annotation corridors;
- gaps between adjacent sections.

Use these normalized values to choose the target canvas and initial model geometry. Absolute screenshot pixels are evidence for proportions, not final OmniGraffle units.

## Calibrate typography

Identify the text roles present in the reference, such as major section title, subsection title, body node, side label, and caption. For each comparable role, record:

- median rendered glyph height divided by canvas height;
- text-block height divided by its containing box height;
- line count and wrapping pattern;
- size ratio relative to the ordinary body-node role.

Use matched-scale raster crops to estimate rendered glyph height. Tune model `style.text_size`, font, wrapping, and node dimensions from the rendered comparison; screenshot pixels do not map directly to OmniGraffle points.

Treat a role as mismatched when its rendered text is consistently smaller or larger than the reference and a matched-scale crop confirms the hierarchy difference. Exact point-size equality is unnecessary. Re-run geometry calibration after any typography change that alters wrapping or node dimensions.

## Measure whitespace and occupancy

For each section, calculate:

- top padding: first content top minus section top;
- bottom padding: section bottom minus last content bottom;
- left padding: leftmost content edge minus section left;
- right padding: section right minus rightmost content edge;
- row gap: next row top minus previous row bottom;
- column gap: next column left minus previous column right;
- vertical occupancy: content bounds height divided by section height;
- horizontal occupancy: content bounds width divided by section width;
- node-area ratio: total node rectangle area divided by section area.

Also calculate every inter-section gap as a fraction of canvas height. A reproduction with the correct node count can still be too sparse when section padding or row gaps are inflated.

Here, density means section-level geometry and whitespace.

## Build the first pass

1. Calibrate text roles, hierarchy, and wrapping first.
2. Give each node only the height required by its rendered lines plus restrained vertical padding.
3. Place peer nodes on measured row baselines.
4. Reproduce measured row gaps and section padding.
5. Size the dashed section around the content; do not enlarge the section to consume remaining canvas height.
6. Compress unused canvas height by reducing section gaps and excess padding before reducing text size.
7. Preserve the reference's side corridors for braces and phase labels.

## Compare and correct

Overlay or compare the reference and export at matched canvas scale. Check typography roles and section boundaries before individual nodes.

### Required calibration record

Create compact typography and geometry tables before declaring the reproduction complete.

Typography record:

| Text role | Metric | Reference | First export | Final export | Action or reason |
|---|---:|---:|---:|---:|---|
| Each comparable role | glyph height / canvas height | measured | measured | measured | correction or reason |
| Each comparable role | text-block height / box height | measured | measured | measured | correction or reason |
| Each comparable role | line count and wrapping | observed | observed | observed | correction or reason |
| Each comparable role | size ratio to body-node text | measured | measured | measured | correction or reason |

Geometry record:

| Region | Metric | Reference | First export | Final export | Action or reason |
|---|---:|---:|---:|---:|---|
| Overall figure | content-bounds area / canvas area (context only) | measured | measured | measured | correction or reason |
| Each comparable section | vertical and horizontal occupancy | measured | measured | measured | correction or reason |
| Each comparable section | node-area ratio | measured | measured | measured | correction or reason |
| Each comparable section | top, bottom, left, and right padding | measured | measured | measured | correction or reason |
| Each comparable row pair | row gap | measured | measured | measured | correction or reason |
| Each comparable column pair | column gap | measured | measured | measured | correction or reason |

Use normalized values and retain enough precision to reveal the direction of a difference. Include both tables in the final response or save them as a reviewable artifact and link it. If image quality prevents reliable boundaries or glyph estimates, report the affected calibration as blocked; do not report the reproduction as verified.

### Sparse-layout failure

Evaluate every comparable section independently. A section requires correction when at least two local geometry indicators point toward excess whitespace—for example lower node-area ratio plus lower occupancy, or lower occupancy plus larger padding or peer gaps—and a matched-scale crop confirms the same local pattern. One affected section is sufficient; whole-figure averages cannot cancel a local failure.

Recheck a single indicator before changing geometry. Text length, connector clearance, and raster boundary uncertainty can justify a measured difference; identify the affected section and record the reason in the calibration table. Matching section height, node count, hierarchy, or readable text does not clear a confirmed multi-indicator local pattern.

The final export passes when no comparable section has a confirmed, unexplained excess-whitespace pattern and the matched-scale review preserves the reference's local whitespace distribution. Individual values do not need to equal the reference.

Use the reference's own measurements as the target. Avoid universal pixel or percentage tolerances; raster resolution and line weight determine measurement uncertainty for each comparison.

Correct the responsible layers in this order:

1. canvas and overall diagram bounds;
2. typography roles, hierarchy, and wrapping;
3. node dimensions and peer gaps;
4. section heights, padding, baselines, and inter-section gaps;
5. connector points and side annotations.

Finish with a full-diagram review after the typography roles and every section-level geometry record pass. The output should preserve the reference's text hierarchy and local whitespace pattern at thesis page size.
