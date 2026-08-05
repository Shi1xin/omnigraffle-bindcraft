import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  appleScriptActivateLine,
  parseActivateMode,
  shouldActivate,
  wrapJxaWithFocusPolicy,
} from "./focus.js";

describe("parseActivateMode", () => {
  it("defaults unset and falsey values to never", () => {
    assert.equal(parseActivateMode(undefined), "never");
    assert.equal(parseActivateMode(""), "never");
    assert.equal(parseActivateMode("0"), "never");
    assert.equal(parseActivateMode("false"), "never");
    assert.equal(parseActivateMode("never"), "never");
    assert.equal(parseActivateMode("NO"), "never");
  });

  it("accepts always aliases", () => {
    assert.equal(parseActivateMode("1"), "always");
    assert.equal(parseActivateMode("true"), "always");
    assert.equal(parseActivateMode("always"), "always");
    assert.equal(parseActivateMode("YES"), "always");
  });

  it("accepts export/auto mode", () => {
    assert.equal(parseActivateMode("export"), "export");
    assert.equal(parseActivateMode("auto"), "export");
  });

  it("falls back to never for unknown values", () => {
    assert.equal(parseActivateMode("sometimes"), "never");
  });
});

describe("shouldActivate", () => {
  it("never mode blocks every purpose", () => {
    for (const purpose of ["eval", "export", "document", "select"] as const) {
      assert.equal(shouldActivate(purpose, "never"), false);
    }
  });

  it("always mode activates every purpose", () => {
    for (const purpose of ["eval", "export", "document", "select"] as const) {
      assert.equal(shouldActivate(purpose, "always"), true);
    }
  });

  it("export mode only activates export", () => {
    assert.equal(shouldActivate("export", "export"), true);
    assert.equal(shouldActivate("eval", "export"), false);
    assert.equal(shouldActivate("document", "export"), false);
    assert.equal(shouldActivate("select", "export"), false);
  });
});

describe("wrapJxaWithFocusPolicy", () => {
  it("omits activate under never mode and keeps try/finally", () => {
    const code = wrapJxaWithFocusPolicy("var x = 1;\nx;", "eval", "never");
    assert.match(code, /Application\("OmniGraffle"\)/);
    assert.doesNotMatch(code, /app\.activate\(\)/);
    assert.match(code, /try \{/);
    assert.match(code, /finally \{/);
    assert.doesNotMatch(code, /Application\(__focusPrev\)\.activate\(\)/);
  });

  it("activates and restores under always mode", () => {
    const code = wrapJxaWithFocusPolicy('"ok";', "eval", "always");
    assert.match(code, /app\.activate\(\)/);
    assert.match(code, /__focusPrev/);
    assert.match(code, /Application\(__focusPrev\)\.activate\(\)/);
    assert.match(code, /try \{/);
    assert.match(code, /finally \{/);
  });

  it("activates export purpose under export mode", () => {
    const exportCode = wrapJxaWithFocusPolicy('exportWork();', "export", "export");
    const evalCode = wrapJxaWithFocusPolicy('evalWork();', "eval", "export");
    assert.match(exportCode, /app\.activate\(\)/);
    assert.doesNotMatch(evalCode, /app\.activate\(\)/);
  });
});

describe("appleScriptActivateLine", () => {
  it("emits activate only when requested", () => {
    assert.equal(appleScriptActivateLine(true), "  activate\n");
    assert.equal(appleScriptActivateLine(false), "");
  });
});
