---
name: omnigraffle-workflow
description: Create and refine editable monochrome academic diagrams in OmniGraffle. Use for thesis figures, research frameworks, technology roadmaps, reference reproduction, arrow repair, and verified exports.
---

# OmniGraffle Academic Workflow

Build and repair publication-ready academic diagrams through the omnigraffle-bindcraft semantic workflow model. Keep every result editable in OmniGraffle and continue correcting visual defects until the requested relationship is accurate.

## Defaults

- Use a white canvas, black or neutral-gray lines and text, rectangular boxes, restrained line weights, and no shadows.
- Omit icons, decorative illustrations, gradients, and color palettes unless requested.
- Use dashed section containers, solid nodes and connectors, consistent peer dimensions, and readable thesis-scale text.
- Keep every declared RGB color grayscale with equal red, green, and blue components.
- Preserve private reference images and reproduction artifacts outside the repository unless publication is authorized.

## Workflow

1. Inspect the source outline, reference image, existing model, and current canvas as applicable.
   Confirm the semantic MCP tools before a long run. If they are unavailable, build the repository and use `node dist/workflow/cli.js` for `create`, `apply`, `inspect`, `save`, and `export`.
2. Build schema-valid workflow JSON with stable IDs:
   - containers in `groups`;
   - text boxes in `nodes`;
   - attached relationships in `edges`;
   - section transitions and native side braces in `free_lines`;
   - SVG path assets in `vectors`.
3. Use `upsert` for mixed agent-human editing. Use `replace_owned` only with complete ownership coverage.
4. Apply the model and call `inspect_workflow` on the same canvas.
5. Save, reopen, and export the real `.graffle` document.
6. Review the full diagram and close crops. When a reference exists, record normalized reference/export values for every comparable section's content occupancy, node-area ratio, four-side padding, and row and column gaps. Correct any section when at least two local indicators agree and its matched-scale crop confirms excess whitespace. Whole-figure averages, matching node count, or matching section height cannot clear that local failure.
7. Patch the smallest responsible semantic item, reapply, and repeat verification.

## Arrow diagnosis

- Move a box when its own row, column, spacing, or center axis is wrong.
- Repair magnets when boxes are correct and an endpoint attaches to the wrong position.
- Repair routing or explicit points when endpoints are correct and bends are wrong.
- Use top-center and bottom-center magnets for vertical parent-child edges.
- Use `routing_mode: "auto"` for geometry-driven trees, `explicit` for exact shared branches, and `preserve_manual` for editor-owned paths.
- Use `HopType.None` unless bridge notation is explicitly requested.

## Braces, vectors, and human edits

- Build tall side braces as one native eight-point `free_line` with `line_type: "straight"`, blank arrowheads, and `corner_radius: 20`. Point the center tip outward: on the left use `center_tip_x < arm_x`; on the right use `center_tip_x > arm_x`.
- Import external ornaments through `vectors` when native lines and shapes cannot represent them; keep vector requirements out of `images`.
- Preserve unrelated and manually created graphics with `upsert`.
- Submit the smallest workflow subset for targeted updates and omit unchanged `preserve_manual` edges.
- Read intentional human edits back with `inspect_workflow` before making them durable in the model.

## Completion gates

- Model validation and repository tests pass.
- The intended real OmniGraffle document receives the model.
- Inspected stable IDs, geometry, magnets, routing modes, and points match the intent.
- Save/reopen preserves the result.
- PNG or PDF review shows clean alignment, readable text, continuous braces, and correct layering.
- SVG vector requirements produce paths without unexpected `<image>` elements.
- Reference reproduction includes a numeric first/final section-level whitespace calibration record and has no confirmed unexplained sparse section.
