# Real OmniGraffle verification

Use this checklist for work that creates or modifies a `.graffle` document. JSON validation and unit tests cover model behavior; the real application check covers rendering and persistence.

## Before applying

- Build the repository with `npm run build` when TypeScript changed.
- Validate the model according to [workflow-model.md](workflow-model.md).
- Preserve a recoverable copy of a valuable existing `.graffle` document before broad updates.
- Activate OmniGraffle and bring the intended document window to the front.

If the current agent session has not loaded the MCP server, use the repository CLI after `npm run build`:

```bash
node dist/workflow/cli.js create --output /absolute/path/output.graffle
node dist/workflow/cli.js apply --document /absolute/path/output.graffle --model /absolute/path/model.json --mode replace_owned
node dist/workflow/cli.js inspect --document /absolute/path/output.graffle --output /absolute/path/snapshot.json
node dist/workflow/cli.js save --document /absolute/path/output.graffle
node dist/workflow/cli.js export --document /absolute/path/output.graffle --format png --output /absolute/path/output.png
```

Omni Automation JavaScript can report `document` as undefined when OmniGraffle or the target document is not frontmost. Activate the app and select the document window in the same JXA operation before evaluating document-dependent JavaScript.

## Apply and inspect

1. Call `apply_workflow` with the selected ownership mode.
2. Confirm the application response has an empty `errors` array. A missing shape or out-of-range magnet is reported in this array even when the CLI process exits successfully.
3. Call `inspect_workflow` on the same canvas.
4. Check counts and stable IDs.
5. Check changed node bounds.
6. Check edge `source_magnet`, `target_magnet`, `routing_mode`, `points`, and `bezier_points`.
7. Check anchored free lines for the expected `source_stable_id` / `target_stable_id`, magnet indices, and retained bus-side points.
8. Confirm free lines, vectors, and background groups remain on intended layers.
9. Confirm section groups have transparent fill and do not cover their child nodes after a second apply or a save/reopen cycle.
10. Confirm every group and node reports no shadow; SVG export must contain no generated shadow copies for a shadow-free academic figure.

Inspect the data after the application has rendered it. The submitted JSON alone does not prove the resulting path or attachment.

## Persistence

1. Save the document to its intended path.
2. Close and reopen it when persistence is part of the task or the change touches userData, paths, or imported vectors.
3. Inspect the reopened canvas and compare the critical stable IDs and geometry again.

## Visual exports

Export at least one full-diagram PNG or PDF for visual review. Create close crops for dense or previously defective areas.

When a reference image exists, compare the export at matched scale and complete both records defined in [reference-layout-calibration.md](reference-layout-calibration.md). Review typography roles and overall silhouette before close-detail inspection.

Check:

- node rows, columns, centers, and spacing;
- arrow attachment sides and center alignment;
- shared branch levels and orthogonal bends;
- absence of unexpected crossing hops;
- side-annotation primitive, topology, orientation, and arrow behavior match the reference or intended semantic role;
- curly braces selected by the source pass the conditional construction checks in [arrow-and-vector-diagnostics.md](arrow-and-vector-diagnostics.md);
- text scale by role, wrapping, clipping, and hierarchy;
- dashed container continuity and layer order;
- reference typography and geometry records are complete and their matched-scale crops support the result.

When external vectors are used, export SVG and inspect its structure. Required vector ornaments should produce paths. Unexpected `<image>` elements fail a vector-only requirement. For an open SVG source, inspect the live object as a Bezier `Line` and confirm the exported path has no close-path command or synthetic return segment.

## Repository checks

Run from the repository root:

```bash
npm test
```

The command builds TypeScript and runs workflow tests. Add or update a focused fixture test when a repaired routing or asset rule can regress deterministically.

Report concrete evidence: applied document path, inspected semantic properties, export paths or observations, and test result. A claim that the user can manually adjust the file does not substitute for fixing and verifying agent-generated defects.
