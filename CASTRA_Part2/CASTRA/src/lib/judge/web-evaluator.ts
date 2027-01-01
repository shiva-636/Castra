import { JSDOM } from "jsdom";
import postcss from "postcss";
import type { JudgeExecutionRequest, JudgeExecutionResponse, JudgeTestResult } from "./types";

interface HtmlAssertion {
  selector: string;
  exists?: boolean;
  minLength?: number;
  textIncludes?: string;
  label?: string;
}

interface CssAssertion {
  selector?: string;
  prop?: string;
  valueIncludes?: string;
  exists?: boolean;
  atRule?: string;
  label?: string;
}

export async function evaluateWebChallenge(req: JudgeExecutionRequest): Promise<JudgeExecutionResponse> {
  const started = Date.now();
  const cfg = (req.evalConfig || {}) as {
    type?: string;
    assertions?: Array<HtmlAssertion | CssAssertion>;
  };
  const assertions = cfg.assertions ?? [];

  if (req.languageSlug === "html") {
    const dom = new JSDOM(`<!doctype html><html><body>${req.sourceCode}</body></html>`);
    const doc = dom.window.document;
    const testResults: JudgeTestResult[] = [];
    let passed = 0;

    assertions.forEach((raw, idx) => {
      const a = raw as HtmlAssertion;
      const el = a.selector ? doc.querySelector(a.selector) : null;
      let ok = Boolean(el);
      let err: string | undefined;

      if (!el) {
        err = `Missing element matching selector: ${a.selector}`;
      } else {
        const text = (el.textContent || "").trim();
        if (typeof a.minLength === "number" && text.length < a.minLength) {
          ok = false;
          err = `Element text too short (${text.length} < ${a.minLength})`;
        }
        if (a.textIncludes && !text.toLowerCase().includes(a.textIncludes.toLowerCase())) {
          ok = false;
          err = `Expected text containing "${a.textIncludes}"`;
        }
      }

      if (ok) passed++;
      testResults.push({
        testCaseId: `html-${idx + 1}`,
        index: idx + 1,
        passed: ok,
        isHidden: false,
        status: ok ? "ACCEPTED" : "WRONG_ANSWER",
        executionTimeMs: 2,
        memoryUsedKb: 4096,
        description: a.label || a.selector,
        expectedPreview: a.label || `Match ${a.selector}`,
        actualPreview: ok ? "Passed" : err,
        error: err,
      });
    });

    const total = Math.max(testResults.length, 1);
    const allPass = testResults.length > 0 ? passed === testResults.length : req.sourceCode.trim().length > 0;
    const execMs = Math.max(1, Date.now() - started);

    return {
      status: allPass ? "ACCEPTED" : "WRONG_ANSWER",
      passedTests: testResults.length > 0 ? passed : allPass ? 1 : 0,
      totalTests: total,
      executionTimeMs: execMs,
      memoryUsedKb: 4096,
      stdout: `${passed}/${testResults.length} semantic DOM checks passed.`,
      stderr: "",
      compileOutput: "",
      testResults,
      engineUsed: "jsdom-html-evaluator",
    };
  }

  // CSS evaluation via PostCSS AST
  try {
    const root = postcss.parse(req.sourceCode);
    const testResults: JudgeTestResult[] = [];
    let passed = 0;

    assertions.forEach((raw, idx) => {
      const a = raw as CssAssertion;
      let ok = false;
      let err: string | undefined;

      if (a.atRule) {
        root.walkAtRules(a.atRule, () => {
          ok = true;
        });
        if (!ok) err = `Missing @${a.atRule} rule`;
      } else if (a.selector) {
        const target = a.selector.replace(/\s+/g, "").toLowerCase();
        root.walkRules((rule) => {
          const selectors = rule.selectors.map((s) => s.replace(/\s+/g, "").toLowerCase());
          if (!selectors.includes(target)) return;
          if (!a.prop) {
            ok = true;
            return;
          }
          rule.walkDecls(a.prop, (decl) => {
            if (!a.valueIncludes) {
              ok = true;
            } else if (decl.value.replace(/\s+/g, "").toLowerCase().includes(a.valueIncludes.replace(/\s+/g, "").toLowerCase())) {
              ok = true;
            }
          });
        });
        if (!ok) {
          err = a.prop
            ? `Selector ${a.selector} missing ${a.prop}${a.valueIncludes ? ` containing ${a.valueIncludes}` : ""}`
            : `Missing CSS rule for ${a.selector}`;
        }
      }

      if (ok) passed++;
      testResults.push({
        testCaseId: `css-${idx + 1}`,
        index: idx + 1,
        passed: ok,
        isHidden: false,
        status: ok ? "ACCEPTED" : "WRONG_ANSWER",
        executionTimeMs: 2,
        memoryUsedKb: 2048,
        description: a.label || a.selector || `@${a.atRule}`,
        expectedPreview: a.label || a.prop || a.selector,
        actualPreview: ok ? "Passed" : err,
        error: err,
      });
    });

    const total = Math.max(testResults.length, 1);
    const allPass = testResults.length > 0 ? passed === testResults.length : req.sourceCode.trim().length > 0;
    const execMs = Math.max(1, Date.now() - started);

    return {
      status: allPass ? "ACCEPTED" : "WRONG_ANSWER",
      passedTests: testResults.length > 0 ? passed : allPass ? 1 : 0,
      totalTests: total,
      executionTimeMs: execMs,
      memoryUsedKb: 2048,
      stdout: `${passed}/${testResults.length} CSS AST rule checks passed.`,
      stderr: "",
      compileOutput: "",
      testResults,
      engineUsed: "postcss-css-evaluator",
    };
  } catch (err: any) {
    const msg = err?.message || "Invalid CSS syntax";
    return {
      status: "COMPILATION_ERROR",
      passedTests: 0,
      totalTests: assertions.length,
      executionTimeMs: Date.now() - started,
      memoryUsedKb: 0,
      stdout: "",
      stderr: msg,
      compileOutput: msg,
      testResults: [],
      engineUsed: "postcss-css-evaluator",
    };
  }
}
