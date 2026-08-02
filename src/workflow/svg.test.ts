import assert from "node:assert/strict";
import test from "node:test";
import { parseSvgVector } from "./svg.js";

test("SVG parser preserves open path topology", () => {
  const asset = parseSvgVector('<svg viewBox="0 0 10 10"><path d="M1 1 C2 1 3 2 4 3"/></svg>');

  assert.equal(asset.paths.length, 1);
  assert.equal(asset.paths[0].closed, false);
  assert.equal(asset.paths[0].segments.length, 1);
});

test("SVG parser marks paths closed only when Z is present", () => {
  const asset = parseSvgVector('<svg viewBox="0 0 10 10"><path d="M1 1 L9 1 L9 9 Z"/></svg>');

  assert.equal(asset.paths.length, 1);
  assert.equal(asset.paths[0].closed, true);
  assert.equal(asset.paths[0].segments.length, 3);
});

test("SVG parser does not confuse id with path data", () => {
  const asset = parseSvgVector('<svg viewBox="0 0 10 10"><path id="path-1" d="M1 1 L9 9"/></svg>');

  assert.equal(asset.paths[0].segments.length, 1);
  assert.equal(asset.paths[0].segments[0].end.x, 9);
});
