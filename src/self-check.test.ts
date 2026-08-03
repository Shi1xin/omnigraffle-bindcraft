import assert from "node:assert/strict";
import test from "node:test";
import { parseSkillMetadata } from "./self-check.js";

test("parses canonical skill metadata", () => {
  assert.deepEqual(
    parseSkillMetadata("---\nname: omnigraffle-workflow\ndescription: Academic diagrams.\n---\n"),
    { name: "omnigraffle-workflow", description: "Academic diagrams." },
  );
});

test("rejects skill metadata without a description", () => {
  assert.throws(
    () => parseSkillMetadata("---\nname: omnigraffle-workflow\n---\n"),
    /requires non-empty name and description/,
  );
});

test("rejects malformed YAML frontmatter", () => {
  assert.throws(
    () => parseSkillMetadata("---\nname: [omnigraffle-workflow\ndescription: Academic diagrams.\n---\n"),
    /flow sequence|flow collection|unexpected end/i,
  );
});
