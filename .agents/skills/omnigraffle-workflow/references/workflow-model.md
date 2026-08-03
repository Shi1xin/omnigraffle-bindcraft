# Semantic workflow model

Use `src/workflow/model.ts` as the final schema authority. This reference is the canonical documentation for model collections, identity, ownership modes, routing modes, and human-edit persistence.

Every executable or representative model must parse against that schema. Supported top-level keys are `version`, `name`, `canvas_size`, `groups`, `nodes`, `edges`, `free_lines`, `images`, and `vectors`. Keep styling inside the supported item fields. Do not invent `document`, `styles`, `containers`, `annotations`, `vector_assets`, `semantic_id`, `parent_id`, `style_ref`, or `initial_points` fields.

## Ownership and identity

Every group, node, edge, free line, image, and vector needs a stable non-empty `id`. OmniGraffle stores the ID in `userData` as `bindcraft.diagramId` and its semantic class as `bindcraft.workflowRole`. Use stable IDs to match revisions; never persist session-local graphic IDs in source models.

`apply_workflow` modes:

- `upsert`: create missing items and update matching stable IDs while preserving unrelated and manually created graphics.
- `replace_owned`: perform the same update and remove stale workflow-owned items omitted from the submitted model.

Choose `replace_owned` only when the model has complete ownership coverage.

## Item selection

| Intent | Model collection | Notes |
|---|---|---|
| Dashed section or background region | `groups` | Keep its heading in a separate node when exact title placement matters. |
| Titled or text-bearing box | `nodes` | Geometry is explicit in canvas coordinates. |
| Relationship attached to two nodes | `edges` | References `source_id` and `target_id`. |
| Boundary transition, bracket, brace, aggregation line, or partly attached annotation | `free_lines` | Uses exact canvas points; either endpoint may optionally anchor to a shape with `source_id` / `target_id` and magnets. Straight polylines may set `corner_radius`. |
| Raster art | `images` | Produces a bitmap-backed object. |
| SVG path art | `vectors` | Produces editable native Bezier shapes. |

## Coordinates and magnets

Node and group geometry uses `x`, `y`, `width`, and `height` in canvas coordinates.

Magnets use normalized coordinates relative to the shape center:

```json
[
  { "x": 0, "y": -0.5 },
  { "x": 0, "y": 0.5 }
]
```

This declares a top-center magnet followed by a bottom-center magnet. Edge magnet fields use 1-based indices. `0` delegates endpoint selection to OmniGraffle.

For a top-to-bottom hierarchy, place source and target boxes on the intended grid, then normally use the source bottom magnet and target top magnet.

An anchored `free_line` supports relationships in which one endpoint belongs to a node while the other endpoint terminates at an exact bus or boundary point. Use the same 1-based magnet indices as edges:

```json
{
  "id": "node-to-convergence-bus",
  "source_id": "result-node",
  "source_magnet": 2,
  "points": [
    { "x": 285, "y": 1387 },
    { "x": 285, "y": 1405 }
  ],
  "head_type": "",
  "tail_type": "",
  "line_type": "straight"
}
```

`source_magnet` requires `source_id`; `target_magnet` requires `target_id`. Omit an attachment ID when that endpoint must remain at its exact canvas point.

## Attachment validation

Schema validation rejects an orphaned `source_magnet` or `target_magnet`. Live application resolves attachment IDs against the current canvas and validates each requested magnet against the resolved shape. A missing shape produces `source_not_found` or `target_not_found`; an unavailable index produces `magnet_not_found` with the requested and available counts.

Treat any entry in the `errors` array returned by `apply_workflow` as a failed application, including when the command itself exits successfully. Correct the semantic ID or magnet index, then reapply and inspect the retained line before saving the document.

## Routing modes

| Mode | Model contract | Use when |
|---|---|---|
| `auto` | Recomputes the route on every apply; omit `points`. | The edge should follow current node geometry and magnets. |
| `explicit` | Requires `points` and reapplies them every time. | Exact line segments are model-owned. |
| `preserve_manual` | May use initial points, then preserves later canvas path edits. | Human-adjusted routing should survive model updates. |

Legacy omission remains supported: an edge with points behaves explicitly; an edge without points preserves its existing route on update. New or repaired models should state the routing mode explicitly.

## Minimal connected example

```json
{
  "version": 1,
  "nodes": [
    {
      "id": "parent",
      "text": "Parent",
      "x": 100,
      "y": 40,
      "width": 120,
      "height": 50,
      "magnets": [{ "x": 0, "y": 0.5 }]
    },
    {
      "id": "child",
      "text": "Child",
      "x": 100,
      "y": 180,
      "width": 120,
      "height": 50,
      "magnets": [{ "x": 0, "y": -0.5 }]
    }
  ],
  "edges": [
    {
      "id": "parent-child",
      "source_id": "parent",
      "target_id": "child",
      "line_type": "orthogonal",
      "routing_mode": "auto",
      "source_magnet": 1,
      "target_magnet": 1,
      "head_type": "FilledArrow"
    }
  ]
}
```

## Human edit policy

Decide which representation owns each change:

- Node moved as a durable layout change: inspect and update node geometry in JSON.
- Auto-routed edge adjusted only because nodes moved: keep `auto` and update nodes.
- Human-authored edge path should persist independently: switch or retain `preserve_manual`.
- Exact publication path belongs in source control: use `explicit` and copy verified points into JSON.
- Human-snapped free-line endpoint belongs to a node: copy the inspected stable ID and magnet into `source_id` / `target_id` plus `source_magnet` / `target_magnet`, while retaining the verified polyline points.

For a text-only update on an existing node, an `upsert` model can contain only that one node, including all node fields required by the schema and the intended new text. Omit unchanged `preserve_manual` edges so their current canvas points remain untouched. Use the inspected snapshot for comparison and diagnosis; copying snapshot points into every update increases the overwrite surface.

This policy keeps the canvas editable while preventing a later apply from silently undoing intentional work.
