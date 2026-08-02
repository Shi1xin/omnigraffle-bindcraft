# Reference layout calibration

Use this procedure when reproducing an existing academic diagram. Preserve the source figure's use of space through measured geometry before refining individual arrows or text.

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
- side-label and brace corridors;
- gaps between adjacent sections.

Use these normalized values to choose the target canvas and initial model geometry. Absolute screenshot pixels are evidence for proportions, not final OmniGraffle units.

## Measure whitespace and occupancy

For each section, calculate:

- top padding: first content top minus section top;
- bottom padding: section bottom minus last content bottom;
- row gap: next row top minus previous row bottom;
- vertical occupancy: content bounds height divided by section height;
- horizontal occupancy: content bounds width divided by section width;
- node-area ratio: total node rectangle area divided by section area.

Also calculate every inter-section gap as a fraction of canvas height. A reproduction with the correct node count can still be too sparse when section padding or row gaps are inflated.

## Build a dense first pass

1. Fix readable typography and text wrapping first.
2. Give each node only the height required by its rendered lines plus restrained vertical padding.
3. Place peer nodes on measured row baselines.
4. Reproduce measured row gaps and section padding.
5. Size the dashed section around the content; do not enlarge the section to consume remaining canvas height.
6. Compress unused canvas height by reducing section gaps and excess padding before reducing text size.
7. Preserve the reference's side corridors for braces and phase labels.

## Compare and correct

Overlay or compare the reference and export at matched canvas scale. Check section boundaries before individual nodes.

Use normalized measurements to distinguish material layout drift from minor rendering variation. Correct differences that visibly change the reference's section proportions, whitespace distribution, density, or alignment.

Correct the responsible geometry in this order:

1. canvas and overall diagram bounds;
2. section heights and inter-section gaps;
3. section padding and row baselines;
4. node dimensions and peer gaps;
5. connector points and annotations.

Finish with a full-diagram review. The output should carry a similar amount of information per unit area and a similar whitespace pattern while remaining readable at thesis page size.
