import { describe, it, expect } from "vitest";
import { executeSubmission } from "@/lib/judge";

describe("CASTRA Multi-Language Judge Engine", () => {
  it("evaluates Python solution accurately (accepted & wrong answer)", async () => {
    const passRes = await executeSubmission({
      languageSlug: "python",
      sourceCode: `import sys\nd = list(map(int, sys.stdin.read().split()))\nprint(sum(x for x in d[1:] if x % 2 == 0))`,
      testCases: [
        { id: "1", input: "5\n1 2 3 4 5\n", expectedOutput: "6", isHidden: false },
        { id: "2", input: "4\n-2 -4 3 10\n", expectedOutput: "4", isHidden: true },
      ],
      timeLimitMs: 2000,
      memoryLimitMb: 256,
      mode: "SUBMIT",
    });
    expect(passRes.status).toBe("ACCEPTED");
    expect(passRes.passedTests).toBe(2);

    const failRes = await executeSubmission({
      languageSlug: "python",
      sourceCode: `print(999)`,
      testCases: [{ id: "1", input: "1\n2\n", expectedOutput: "2", isHidden: false }],
      timeLimitMs: 2000,
      memoryLimitMb: 256,
      mode: "SUBMIT",
    });
    expect(failRes.status).toBe("WRONG_ANSWER");
  });

  it("evaluates JavaScript solution accurately", async () => {
    const res = await executeSubmission({
      languageSlug: "javascript",
      sourceCode: `const fs = require('fs'); const s = fs.readFileSync(0,'utf8').trim().toLowerCase().replace(/[^a-z0-9]/g,''); console.log(s === s.split('').reverse().join('') ? 'YES' : 'NO');`,
      testCases: [
        { id: "1", input: "A man, a plan, a canal: Panama\n", expectedOutput: "YES", isHidden: false },
        { id: "2", input: "hello\n", expectedOutput: "NO", isHidden: true },
      ],
      timeLimitMs: 2000,
      memoryLimitMb: 256,
      mode: "SUBMIT",
    });
    expect(res.status).toBe("ACCEPTED");
    expect(res.passedTests).toBe(2);
  });

  it("compiles and executes C solution", async () => {
    const res = await executeSubmission({
      languageSlug: "c",
      sourceCode: `#include <stdio.h>\nint main(){int n; scanf("%d",&n); unsigned long long r=1; for(int i=2;i<=n;i++) r*=i; printf("%llu\\n",r); return 0;}`,
      testCases: [
        { id: "1", input: "5\n", expectedOutput: "120", isHidden: false },
        { id: "2", input: "0\n", expectedOutput: "1", isHidden: false },
      ],
      timeLimitMs: 2000,
      memoryLimitMb: 256,
      mode: "SUBMIT",
    });
    expect(res.status).toBe("ACCEPTED");
    expect(res.passedTests).toBe(2);
  });

  it("compiles and executes C++ solution", async () => {
    const res = await executeSubmission({
      languageSlug: "cpp",
      sourceCode: `#include <iostream>\nusing namespace std;\nint main(){int a,b; cin>>a>>b; cout<<a+b<<endl; return 0;}`,
      testCases: [{ id: "1", input: "19 23\n", expectedOutput: "42", isHidden: false }],
      timeLimitMs: 2000,
      memoryLimitMb: 256,
      mode: "SUBMIT",
    });
    expect(res.status).toBe("ACCEPTED");
  });

  it("compiles and executes Java solution", async () => {
    const res = await executeSubmission({
      languageSlug: "java",
      sourceCode: `import java.util.*; public class Main { public static void main(String[] a){ Scanner s=new Scanner(System.in); int n=s.nextInt(); long fb=n/15; System.out.println((n/3-fb)+" "+(n/5-fb)+" "+fb); } }`,
      testCases: [{ id: "1", input: "15\n", expectedOutput: "4 2 1", isHidden: false }],
      timeLimitMs: 3000,
      memoryLimitMb: 256,
      mode: "SUBMIT",
    });
    expect(res.status).toBe("ACCEPTED");
  });

  it("evaluates SQL queries in isolated SQLite WASM and blocks destructive SQL", async () => {
    const setupSql = `CREATE TABLE t (id INTEGER, name TEXT, score INTEGER); INSERT INTO t VALUES (1,'Ada',100),(2,'Bob',50);`;
    const ok = await executeSubmission({
      languageSlug: "sql",
      sourceCode: `SELECT name, score FROM t WHERE score >= 80;`,
      setupSql,
      testCases: [{ id: "1", input: "", expectedOutput: JSON.stringify([{ name: "Ada", score: 100 }]), isHidden: false }],
      timeLimitMs: 2000,
      memoryLimitMb: 256,
      mode: "SUBMIT",
    });
    expect(ok.status).toBe("ACCEPTED");

    const blocked = await executeSubmission({
      languageSlug: "sql",
      sourceCode: `DROP TABLE t;`,
      setupSql,
      testCases: [{ id: "1", input: "", expectedOutput: "[]", isHidden: false }],
      timeLimitMs: 2000,
      memoryLimitMb: 256,
      mode: "SUBMIT",
    });
    expect(blocked.status).toBe("RUNTIME_ERROR");
  });

  it("evaluates semantic HTML and CSS AST rules", async () => {
    const htmlRes = await executeSubmission({
      languageSlug: "html",
      sourceCode: `<article class="feature-card"><header><h2>Title</h2></header><p>A detailed description exceeding 15 characters.</p><footer><a href="/go" aria-label="Go">Go</a></footer></article>`,
      evalConfig: {
        type: "html",
        assertions: [
          { selector: "article.feature-card", exists: true },
          { selector: "article.feature-card footer a[href][aria-label]", exists: true },
        ],
      },
      testCases: [],
      timeLimitMs: 2000,
      memoryLimitMb: 256,
      mode: "SUBMIT",
    });
    expect(htmlRes.status).toBe("ACCEPTED");

    const cssRes = await executeSubmission({
      languageSlug: "css",
      sourceCode: `.castra-btn { background-color: #c96442; color: #fff; border-radius: 10px; padding: 12px 24px; } .castra-btn:hover { background-color: #b55434; }`,
      evalConfig: {
        type: "css",
        assertions: [
          { selector: ".castra-btn", prop: "background-color", valueIncludes: "#c96442" },
          { selector: ".castra-btn:hover", exists: true },
        ],
      },
      testCases: [],
      timeLimitMs: 2000,
      memoryLimitMb: 256,
      mode: "SUBMIT",
    });
    expect(cssRes.status).toBe("ACCEPTED");
  });
});
