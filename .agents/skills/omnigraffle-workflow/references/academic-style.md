# Monochrome academic diagram style

Use these defaults for thesis figures, research frameworks, technology roadmaps, and reference-image reproduction. A user request can override any visual choice.

## Visual system

- Use a white canvas with black or neutral-gray lines and text.
- Use rectangles for section titles and content boxes; apply corner radius only when the reference uses it.
- Use no shadows, gradients, textures, icons, or decorative illustrations. Set `shadow: false` explicitly on every group and node; omission can inherit OmniGraffle's current tool style.
- Use 1.0–1.5 pt strokes for boxes and connectors; make title boxes slightly stronger only when hierarchy needs it.
- Use dashed strokes for section containers and solid strokes for nodes and connectors.
- Give section-container groups `fill_color: null`. Transparent containers preserve internal content across repeated upserts even when OmniGraffle changes stacking order.
- Use one text family per script when possible. For Chinese academic figures, prefer an installed Songti or another thesis-compatible serif; verify the actual rendered font.
- Use centered text for compact boxes. Increase box height or width before shrinking text below readable thesis size.
- Match the reference's rendered text scale and title-to-body hierarchy by text role. Compare glyph height and text-block occupancy at matched canvas scale instead of inferring point size from screenshot pixels.
- Keep all colors grayscale: each RGB color must satisfy `r = g = b`.

## Layout

- Establish the canvas, margins, section bands, and global center axis before placing nodes.
- Use repeated widths, heights, row baselines, and inter-column gaps for peer nodes.
- Keep major section transitions on one vertical axis unless the reference clearly uses another structure.
- Separate dashed group backgrounds from title nodes so headings can be positioned precisely.
- Reserve side margins for braces and phase labels before sizing the main content area.
- Match the reference's section-level whitespace distribution and hierarchy while keeping text readable.
- For reproduction, derive section heights, four-side padding, and row and column gaps from normalized reference measurements. Whole-figure averages cannot substitute for checking each comparable section.

## Connectors

- Use top-center and bottom-center magnets for vertical parent-child relationships.
- Use `free_lines` for arrows between dashed section boundaries.
- Disable crossing hops by default; unexplained semicircles fail visual verification.
- Inspect endpoints and bends after application. A valid model does not prove a visually aligned result.

## Side annotations

- Identify the reference primitive before choosing an implementation: standalone label, curly grouping brace, square bracket, aggregation bus with a midpoint arrow, or plain connector.
- Reproduce the reference primitive and orientation. When no reference exists, choose the primitive that most directly expresses the grouping or aggregation relation.
- Use native `free_lines` for editable line-based side annotations. See [arrow-and-vector-diagnostics.md](arrow-and-vector-diagnostics.md) for conditional construction recipes.
- Place phase labels as separate editable text nodes.
- Use `vectors` for external SVG ornaments when a native line or shape cannot represent them, then verify SVG export contains paths and no bitmap fallback.

## Reference-image reproduction

1. Inspect the complete reference and identify canvas ratio, group boundaries, title hierarchy, node rows, connector families, standalone labels, side-annotation primitives, and typography roles.
2. Measure rendered text scale, normalized section heights, content bounds, four-side padding, row and column gaps, inter-section gaps, and node-area ratios using [reference-layout-calibration.md](reference-layout-calibration.md). Record the values before choosing final geometry.
3. Reproduce the structural system in the semantic model with original working assets.
4. Apply and export a full-size PNG or PDF.
5. Complete typography and geometry calibration records at matched scale, then inspect close crops around dense branches, section transitions, text roles, and side annotations.
6. Correct text size, node geometry, magnets, line points, section padding, or side-annotation representation according to the responsible layer.
7. Repeat until the overall silhouette, hierarchy, local whitespace distribution, alignment, and visual rhythm are credible.

Keep private or permission-limited source images, transcriptions, and reproduction outputs in temporary or user-approved locations outside the public repository.
