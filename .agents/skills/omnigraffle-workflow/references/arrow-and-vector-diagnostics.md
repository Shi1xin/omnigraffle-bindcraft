# Arrow and vector diagnostics

Use inspected node bounds and line points to identify the responsible model item before editing.

## Arrow decision sequence

1. Establish the intended row, column, or parent-child relation from the diagram structure.
2. Compare source and target box centers and bounds with their peers.
3. Compare the line endpoints with the requested sides of those bounds.
4. Compare interior line points with the intended branch or orthogonal path.
5. Change the first incorrect semantic layer found below.

| Evidence | Responsible change |
|---|---|
| Target box alone is off the row or column | Move or resize the target node. |
| Both boxes are correctly placed; endpoint lands off-center or on the wrong side | Correct `source_magnet` or `target_magnet`. |
| Endpoints are correct; bend or shared branch is malformed | Correct routing mode or explicit `points`. |
| Arrow crosses section boundaries without node attachment semantics | Use `free_lines`. |
| Semicircular bridge appears at a crossing | Ensure the generated line uses `HopType.None`, reapply, and inspect the crossing. |

Moving a correctly positioned target can align one endpoint while breaking the grid and sibling spacing. Adjust the path anchor when path geometry is responsible.

## Hierarchical routing

- Use top and bottom magnets for vertical parent-child relationships.
- Prefer `routing_mode: "auto"` for geometry-driven trees and flowcharts.
- Vertically stacked one-to-one nodes should share a center axis when the visual design calls for a straight connector.
- Sibling edges from one parent should share a branch level when the siblings share a row.
- Use `explicit` only when exact branch points are part of the authored design.
- Use `preserve_manual` when an editor will own later path bends in OmniGraffle.
- Inspect after every repair; a logically valid orthogonal path can still overlap a border, title, or adjacent node.

## Line hops

A half-circle on a line usually represents a crossing hop. Workflow edges and free lines should use `HopType.None` unless the user explicitly requests bridge notation. Confirm the final rendering because crossings can be created or removed as nodes move.

## Tall side braces and other SVG assets

Use a sourced, slender SVG brace through `vectors`. This keeps the result as editable OmniGraffle Bezier paths.

- Reference the external SVG with the supported `asset_path` field in a `vectors` item. Do not write a brace path by hand in model JSON.
- Prefer the repository asset `assets/curly-brace-right.svg` when it fits the diagram. Reuse it for the opposite side with rotation when needed; do not generate a substitute brace SVG during the task.
- Declare `fill_color`, `stroke_color`, and `stroke_thickness` explicitly because SVG source styling is not carried into the workflow model automatically.
- For an open centerline brace, use `fill_color: null` with a visible thin stroke. For the repository's `assets/curly-brace-right.svg`, which contains thin closed silhouettes, use a dark grayscale fill with `stroke_color: null` and `stroke_thickness: 0`.
- Keep the SVG source or its durable repository path available.
- Record source and license when the asset comes from an external library.
- Fit the vector with model `x`, `y`, `width`, and `height`; preserve a visually slender aspect ratio.
- Use `images` only when a bitmap is explicitly acceptable.
- Never claim vector fidelity from a raster preview or from an SVG embedded as an image object.

The current SVG path parser handles `M`, `L`, `H`, `V`, `C`, `S`, `Q`, `T`, `Z`, and transforms. Convert unsupported arc commands such as `A` into cubic paths before import.

## Vector verification

1. Inspect the OmniGraffle object type and confirm it is a native path/Bezier object.
2. Export SVG.
3. Confirm the brace or ornament appears as `<path>` content.
4. Confirm a vector-only diagram contains no unexpected `<image>` elements.
5. Confirm the snapshot style matches the SVG topology and the raster preview shows a continuous slender brace rather than a heavy filled wedge or an invisible path.
6. Zoom in and visually inspect stroke continuity, joins, clipping, and scale.
