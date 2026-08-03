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
| One endpoint must follow a node while the other terminates on an exact bus or boundary | Use an anchored `free_line` with the corresponding endpoint ID and magnet. |
| Semicircular bridge appears at a crossing | Ensure the generated line uses `HopType.None`, reapply, and inspect the crossing. |

Moving a correctly positioned target can align one endpoint while breaking the grid and sibling spacing. Adjust the path anchor when path geometry is responsible.

## Hierarchical routing

- Use top and bottom magnets for vertical parent-child relationships.
- Select route ownership from the canonical routing table in [workflow-model.md](workflow-model.md).
- Vertically stacked one-to-one nodes should share a center axis when the visual design calls for a straight connector.
- Sibling edges from one parent should share a branch level when the siblings share a row.
- Attach a bus stem to its node-side magnet when later node movement should carry the endpoint; keep the bus-side point explicit.
- Inspect after every repair; a logically valid orthogonal path can still overlap a border, title, or adjacent node.

## Line hops

A half-circle on a line usually represents a crossing hop. Workflow edges and free lines should use `HopType.None` unless the user explicitly requests bridge notation. Confirm the final rendering because crossings can be created or removed as nodes move.

## Side-annotation selection

Classify the source primitive before constructing it. A line beside several sections may express grouping, aggregation, or a connection to an external label.

| Source primitive | Semantic role | Native construction |
|---|---|---|
| Standalone phase label | Names one phase without grouping or connection | One editable text node with no side line |
| Curly grouping brace | One label names a continuous span | One rounded polyline `free_line` with blank arrowheads |
| Square bracket | One label covers a bounded span | One orthogonal or straight-polyline `free_line` |
| Vertical aggregation bus with midpoint arrow | Several sections feed one external category | One unheaded bus/bracket `free_line` plus one horizontal arrow `free_line` |
| Plain side connector | A direct relation or annotation | One `free_line` with the required arrowhead |

Match the source silhouette and orientation when a reference exists. For an unreferenced grouping brace, place the center tip on the label side, away from the grouped content.

### Curly-brace construction

Use this recipe only after identifying a curly grouping brace:

- Use one native `free_line` with eight ordered points, `line_type: "straight"`, blank arrowheads, and `corner_radius: 20`.
- Extend the straight arm intervals to change height. Keep the end offsets and center indentation local so the long arms remain straight.
- For a left-side brace with its label on the left, use `center_tip_x < arm_x`; for the mirrored right-side case, use `center_tip_x > arm_x`.
- Inspect the live object and a publication-scale crop for overlaps, doubled strokes, discontinuities, and an incorrect silhouette.

## External SVG assets

- Reference a durable SVG file with `asset_path` in a `vectors` item and declare its fill, stroke, and thickness explicitly.
- Open SVG paths must become native OmniGraffle `Line` objects with Bezier control points. Closed paths may become Bezier `Shape` objects.
- Record source and license for third-party assets and keep their aspect ratio visually appropriate.
- Use `images` only when a bitmap is explicitly acceptable. A raster preview or an SVG embedded as an image object does not satisfy a vector requirement.

The current SVG path parser handles `M`, `L`, `H`, `V`, `C`, `S`, `Q`, `T`, `Z`, and transforms. Convert unsupported arc commands such as `A` into cubic paths before import.

## Vector verification

1. Inspect the OmniGraffle object type and confirm it is a native path/Bezier object.
   - Open source paths must inspect as `type: "Line"` and `line_type: "bezier"`.
   - Closed source paths may inspect as Bezier `Shape` objects.
2. Export SVG.
3. Confirm the ornament appears as `<path>` content.
4. Confirm a vector-only diagram contains no unexpected `<image>` elements.
5. Confirm the snapshot style matches the SVG topology and the raster preview matches the intended silhouette.
6. Zoom in and visually inspect stroke continuity, joins, clipping, and scale.
7. Trace both endpoints of an open source path in a close crop. Any extra segment joining them is a synthetic closure edge and fails verification.
