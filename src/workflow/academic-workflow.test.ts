import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { WorkflowModelSchema, type WorkflowColor } from "./model.js";

const fixturePath = resolve(process.cwd(), "examples/academic_workflow_zh.json");
const fixture = WorkflowModelSchema.parse(JSON.parse(readFileSync(fixturePath, "utf8")));
const nodes = new Map(fixture.nodes.map((node) => [node.id, node]));

function isMonochrome(color: WorkflowColor | null | undefined): boolean {
  return color == null || (color.r === color.g && color.g === color.b);
}

test("academic workflow keeps every declared color monochrome", () => {
  for (const item of [...fixture.groups, ...fixture.nodes]) {
    assert.ok(isMonochrome(item.style?.fill_color), `${item.id} fill`);
    assert.ok(isMonochrome(item.style?.stroke_color), `${item.id} stroke`);
    assert.ok(isMonochrome(item.style?.text_color), `${item.id} text`);
    assert.equal(item.style?.shadow, false, `${item.id} shadow`);
  }
  for (const line of [...fixture.edges, ...fixture.free_lines]) {
    assert.ok(isMonochrome(line.stroke_color), `${line.id} stroke`);
  }
  assert.equal(fixture.images.length, 0);
});

test("academic workflow uses explicit top and bottom magnets", () => {
  for (const edge of fixture.edges) {
    const source = nodes.get(edge.source_id);
    const target = nodes.get(edge.target_id);
    assert.ok(source, `source ${edge.source_id}`);
    assert.ok(target, `target ${edge.target_id}`);
    assert.deepEqual(source.magnets, [{ x: 0, y: -0.5 }, { x: 0, y: 0.5 }]);
    assert.deepEqual(target.magnets, [{ x: 0, y: -0.5 }, { x: 0, y: 0.5 }]);
    assert.equal(edge.routing_mode, "auto", edge.id);
    assert.equal(edge.source_magnet, 2, edge.id);
    assert.equal(edge.target_magnet, 1, edge.id);
  }
});

test("section transitions and vector brace use publication-safe primitives", () => {
  for (const line of fixture.free_lines) {
    assert.equal(line.line_type, "straight", line.id);
    assert.equal(line.points.length, 2, line.id);
    assert.equal(line.points[0]?.x, 500, line.id);
    assert.equal(line.points[1]?.x, 500, line.id);
  }
  assert.equal(fixture.vectors.length, 1);
  assert.match(fixture.vectors[0]?.asset_path ?? "", /\.svg$/);
});
