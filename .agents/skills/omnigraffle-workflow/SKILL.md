---
name: omnigraffle-workflow
description: Create and refine editable monochrome academic diagrams in OmniGraffle using semantic workflows. Use for thesis figures, research frameworks, technology roadmaps, reference reproduction, arrow repair, and verified .graffle exports.
---

# OmniGraffle Workflow

Build and repair diagrams through a semantic model, then verify the rendered OmniGraffle document. Treat editability as part of the result and keep correcting defects until the requested visual relationship is correct.

For thesis figures, research frameworks, technology roadmaps, or reference-image reproduction, read [references/academic-style.md](references/academic-style.md) before building the model. For reproduction, also read [references/reference-layout-calibration.md](references/reference-layout-calibration.md) before choosing canvas or group geometry.

## Choose the representation

- Use semantic workflow JSON for diagrams that will receive agent revisions, human edits, or reproducible exports.
- Use direct shape and connection tools only for isolated one-off canvas operations.
- Put dashed containers and other background regions in `groups`.
- Put titled boxes and content blocks in `nodes`.
- Put relationships attached to two nodes in `edges`.
- Put section-boundary arrows, native side braces, and unattached annotations in `free_lines`.
- Put raster artwork in `images` and SVG path artwork in `vectors`.

## Apply academic defaults

- Use a white background, black or neutral-gray strokes and text, rectangular boxes, restrained line weights, and no shadows.
- Omit icons, decorative illustrations, gradients, and color palettes unless the user explicitly requests them.
- Preserve the reference image's hierarchy, alignment, section-level whitespace distribution, typography relationships, dashed containers, and connector geometry without copying a private reference into the repository.
- Keep reproduction artifacts outside the repository unless the user confirms they may be published.
- Prefer a clean printable result that remains legible in grayscale and at thesis page size.

Read [references/workflow-model.md](references/workflow-model.md) before authoring or substantially restructuring a workflow model.

## Run the workflow

1. Inspect the repository, source outline, reference image, existing model, and current canvas as applicable. Never infer existing geometry when `inspect_workflow` can read it.
   - Confirm `apply_workflow` and `inspect_workflow` are available before starting a long run.
   - When the current session has not loaded the MCP tools, build the repository and use `node dist/workflow/cli.js`; run `--help` for `create`, `apply`, `inspect`, `save`, and `export` commands.
   - Report a concrete tool or application blocker promptly. Never wait silently or claim application verification from JSON alone.
2. Translate the content into stable semantic IDs and explicit geometry. Keep IDs stable across revisions.
   - Emit only fields accepted by `src/workflow/model.ts`.
   - Validate representative JSON against the current schema; never invent wrapper collections, style-reference systems, parent fields, or alternate point field names.
3. Select ownership mode:
   - Use `upsert` for normal mixed agent-and-human editing.
   - Use `replace_owned` only when the submitted model completely covers all workflow-owned items that should remain.
4. Apply the model to OmniGraffle.
5. Inspect the resulting canvas by stable ID and compare geometry, line endpoints, magnets, and routing modes.
6. Save, reopen, and export the document when the task changes a real `.graffle` artifact.
7. Review both the full diagram and close crops at junctions, crossings, dense text, braces, and section boundaries.
8. When a reference image exists, complete the mandatory calibration record in [references/reference-layout-calibration.md](references/reference-layout-calibration.md) after the first export and after the final correction. Measure each comparable section's normalized height, four-side padding, row and column gaps, content occupancy, and node-area ratio. Include the compact record in the final response or link its saved artifact. Whole-figure averages, a visual claim, or matching node count cannot replace this section-level record.
9. Patch the smallest semantic item responsible for each defect, reapply, and repeat verification until the requested result is reached.

The standard editing loop is:

```text
source or user instruction
  -> semantic workflow JSON
  -> apply_workflow(upsert)
  -> human or agent canvas edits
  -> inspect_workflow
  -> targeted model patch
  -> apply and verify again
```

## Diagnose before changing geometry

Classify each visual defect from inspected geometry:

- A box violates the intended row, column, spacing, or center axis: repair the node geometry.
- Box geometry is correct and an attached endpoint lands on the wrong side or position: repair the edge magnet.
- Endpoints are correct and the bend, branch, or segment is wrong: repair edge routing or explicit points.
- The line represents a boundary transition without two node attachments: model it as a `free_line`.
- A line shows an unexplained semicircle: disable line hops and verify crossings after reapplication.

Use the smallest responsible change. Moving a target box is valid only when its own placement is wrong. Read [references/arrow-and-vector-diagnostics.md](references/arrow-and-vector-diagnostics.md) for routing, magnet, brace, and SVG rules.

## Preserve editability

- Store stable semantic IDs in the model; runtime OmniGraffle graphic IDs are session-local.
- Prefer native shapes, native lines, and native Bezier paths.
- Build tall grouping braces as one native `free_line` with eight ordered points, `line_type: "straight"`, blank arrowheads, and `corner_radius: 20`. Change height by extending the straight arm intervals while retaining the end and center offsets.
- Import other required vector ornaments through `vectors`; never satisfy a vector requirement through `images` or a rasterized SVG preview.
- Preserve unrelated and manually created graphics with `upsert`.
- For a targeted content/style change, submit the smallest workflow subset containing the changed stable IDs. Do not resend unchanged edges or snapshot points merely to preserve them.
- Use `preserve_manual` for an edge whose later canvas path edits are authoritative.
- Use `auto` for geometry-driven hierarchical connections and `explicit` for exact model-owned paths.
- After a human edit that should become durable, inspect the canvas and write the intended state back into the semantic model when the selected routing mode requires it.

## Verification gates

The work remains incomplete until the model passes repository checks, applies to the real OmniGraffle document, survives save/reopen, and passes live inspection plus visual export review. When external vectors are involved, also inspect SVG structure. When a reference image exists, the work remains incomplete until the final calibration record shows no unexplained sparse-layout failure.

Read [references/verification.md](references/verification.md) before declaring a real diagram complete.

## Repository discipline

- Treat `src/workflow/model.ts` as the workflow schema authority.
- Treat `inspect_workflow` output as current-canvas evidence.
- Keep reusable fixtures under `examples/` and tests under `src/workflow/`.
- Make minimal bug fixes; keep unrelated repository edits intact.
- Commit completed repository changes locally after validation. Push only when the user explicitly requests it.
