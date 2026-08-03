---
name: omnigraffle-workflow
description: Create and refine editable monochrome academic diagrams in OmniGraffle using semantic workflows. Use for thesis figures, research frameworks, technology roadmaps, reference reproduction, arrow repair, and verified .graffle exports.
---

# OmniGraffle Workflow

Build and repair diagrams through a semantic model, then verify the rendered OmniGraffle document. Treat editability as part of the result and keep correcting defects until the requested visual relationship is correct.

## Load the relevant references

- Read [references/workflow-model.md](references/workflow-model.md) before authoring or restructuring semantic workflow JSON. It owns the model contract, identity, ownership, routing, and edit-persistence rules.
- Read [references/academic-style.md](references/academic-style.md) for thesis figures, research frameworks, technology roadmaps, and other monochrome academic diagrams.
- Read [references/reference-layout-calibration.md](references/reference-layout-calibration.md) whenever a reference image defines the target appearance.
- Read [references/arrow-and-vector-diagnostics.md](references/arrow-and-vector-diagnostics.md) when repairing connectors, selecting side-annotation primitives, or importing vector artwork.
- Read [references/verification.md](references/verification.md) before declaring a real `.graffle` result complete.

## Run the workflow

1. Inspect the repository, source outline, reference image, existing model, and current canvas as applicable.
   - Confirm `apply_workflow` and `inspect_workflow` are available before starting a long run.
   - When the current session has not loaded the MCP tools, build the repository and use `node dist/workflow/cli.js`; run `--help` for `create`, `apply`, `inspect`, `save`, and `export` commands.
2. Identify the source diagram's visual primitives and hierarchy before choosing their OmniGraffle representation. Give a reference image priority when it distinguishes standalone labels, braces, brackets, aggregation lines, arrows, or other side annotations.
3. Build a schema-valid model according to [references/workflow-model.md](references/workflow-model.md), then apply it to OmniGraffle.
4. Inspect the live canvas and classify each defect before editing. Record intentional human endpoint snaps (`source_stable_id`, `target_stable_id`, and magnet indices) and encode them as anchored edges or free lines before the next broad apply. Use [references/arrow-and-vector-diagnostics.md](references/arrow-and-vector-diagnostics.md) for connector and side-annotation decisions.
5. For reference reproduction, complete the geometry and typography records in [references/reference-layout-calibration.md](references/reference-layout-calibration.md) after the first export and final correction.
6. Patch the smallest responsible semantic item, reapply, and repeat inspection until the requested visual relationship is correct.
7. Complete [references/verification.md](references/verification.md) and report concrete application and export evidence.

The standard editing loop is:

```text
source or user instruction
  -> semantic workflow JSON
  -> apply_workflow
  -> human or agent canvas edits
  -> inspect_workflow
  -> targeted model patch
  -> apply and verify again
```

The semantic model owns reproducibility; the inspected canvas provides current-rendering evidence. Preserve intentional human edits according to the ownership rules in [references/workflow-model.md](references/workflow-model.md).
