import { Difficulty } from "@prisma/client";

export interface SeedTestCase {
  input: string;
  expectedOutput: string;
  isHidden: boolean;
  description?: string;
}

export interface SeedChallenge {
  code: string;
  slug: string;
  languageSlug: string;
  title: string;
  difficulty: Difficulty;
  topic: string;
  descriptionMarkdown: string;
  inputFormat?: string;
  outputFormat?: string;
  constraints?: string;
  examples: Array<{ input: string; output: string; explanation?: string }>;
  starterCode: string;
  solutionCode: string;
  solutionExplanation: string;
  setupSql?: string;
  evalConfig?: Record<string, unknown>;
  timeLimitMs?: number;
  memoryLimitMb?: number;
  isDaily?: boolean;
  testCases: SeedTestCase[];
}

export const SEED_CHALLENGES: SeedChallenge[] = [
  // ── PYTHON ─────────────────────────────────────────────────────────────────
  {
    code: "CH-PY-001",
    slug: "sum-of-even-numbers",
    languageSlug: "python",
    title: "Sum of Even Numbers",
    difficulty: "EASY",
    topic: "Arrays & Loops",
    isDaily: true,
    descriptionMarkdown:
      "Given an integer `n` followed by `n` space-separated integers, compute and print the sum of all **even** numbers in the list.\n\nIf there are no even numbers, print `0`.",
    inputFormat: "First line: integer `n`.\nSecond line: `n` space-separated integers.",
    outputFormat: "A single integer representing the sum of all even integers.",
    constraints: "1 <= n <= 10^5\n-10^6 <= a[i] <= 10^6",
    examples: [
      { input: "5\n1 2 3 4 5", output: "6", explanation: "Even numbers are 2 and 4. 2 + 4 = 6." },
      { input: "3\n1 3 5", output: "0", explanation: "No even numbers exist." },
    ],
    starterCode: `import sys

def solve():
    data = list(map(int, sys.stdin.read().split()))
    if not data:
        return
    n = data[0]
    nums = data[1:n+1]
    # Write your solution here
    print(0)

if __name__ == "__main__":
    solve()
`,
    solutionCode: `import sys

def solve():
    data = list(map(int, sys.stdin.read().split()))
    if not data:
        return
    n = data[0]
    nums = data[1:n+1]
    print(sum(x for x in nums if x % 2 == 0))

if __name__ == "__main__":
    solve()
`,
    solutionExplanation:
      "Iterate through the `n` integers and accumulate every integer where `x % 2 == 0`. This runs in **O(n)** time and **O(1)** extra space beyond reading input.",
    testCases: [
      { input: "5\n1 2 3 4 5\n", expectedOutput: "6", isHidden: false, description: "Mixed odd and even" },
      { input: "3\n1 3 5\n", expectedOutput: "0", isHidden: false, description: "All odd" },
      { input: "4\n-2 -4 3 10\n", expectedOutput: "4", isHidden: true, description: "Includes negatives" },
      { input: "6\n0 0 2 8 100 -10\n", expectedOutput: "100", isHidden: true, description: "Zeros and negatives" },
    ],
  },
  {
    code: "CH-PY-002",
    slug: "valid-anagram-groups",
    languageSlug: "python",
    title: "Count Anagram Groups",
    difficulty: "MEDIUM",
    topic: "Hash Maps & Strings",
    descriptionMarkdown:
      "Given `n` lowercase words, group them such that all words in a group are **anagrams** of each other.\n\nOutput two space-separated integers: the total number of distinct groups and the size of the largest group.",
    inputFormat: "First line: integer `n`.\nSecond line: `n` space-separated lowercase words.",
    outputFormat: "Two integers: `num_groups largest_group_size`.",
    constraints: "1 <= n <= 10^4\n1 <= length(word) <= 30",
    examples: [
      { input: "6\neat tea tan ate nat bat", output: "3 3", explanation: "Groups: {eat,tea,ate} (3), {tan,nat} (2), {bat} (1)." },
    ],
    starterCode: `import sys
from collections import defaultdict

def solve():
    tokens = sys.stdin.read().split()
    if not tokens:
        return
    n = int(tokens[0])
    words = tokens[1:n+1]
    # Group anagrams by canonical signature
    print("0 0")

if __name__ == "__main__":
    solve()
`,
    solutionCode: `import sys
from collections import Counter

def solve():
    tokens = sys.stdin.read().split()
    if not tokens:
        return
    n = int(tokens[0])
    words = tokens[1:n+1]
    groups = Counter("".join(sorted(w)) for w in words)
    print(len(groups), max(groups.values()))

if __name__ == "__main__":
    solve()
`,
    solutionExplanation:
      "Two strings are anagrams if and only if their sorted character sequences match. Using `collections.Counter`, we count occurrences of each canonical key and output the number of keys and the maximum count.",
    testCases: [
      { input: "6\neat tea tan ate nat bat\n", expectedOutput: "3 3", isHidden: false },
      { input: "3\nabc bca cab\n", expectedOutput: "1 3", isHidden: false },
      { input: "4\na b c d\n", expectedOutput: "4 1", isHidden: true },
      { input: "5\nlisten silent enlist inlets stone\n", expectedOutput: "2 4", isHidden: true },
    ],
  },
  {
    code: "CH-PY-003",
    slug: "longest-increasing-subsequence-length",
    languageSlug: "python",
    title: "Longest Increasing Subsequence",
    difficulty: "HARD",
    topic: "Dynamic Programming",
    descriptionMarkdown:
      "Given an array of `n` integers, find the length of the **longest strictly increasing subsequence**.\n\nA subsequence is derived by deleting zero or more elements without changing the order of the remaining elements.",
    inputFormat: "First line: integer `n`.\nSecond line: `n` space-separated integers.",
    outputFormat: "A single integer: the length of the LIS.",
    constraints: "1 <= n <= 10^5\n-10^9 <= a[i] <= 10^9",
    examples: [
      { input: "8\n10 9 2 5 3 7 101 18", output: "4", explanation: "LIS is [2, 3, 7, 101]." },
    ],
    starterCode: `import sys
import bisect

def solve():
    data = list(map(int, sys.stdin.read().split()))
    if not data:
        return
    n = data[0]
    nums = data[1:n+1]
    # Aim for O(n log n) using patience sorting
    print(0)

if __name__ == "__main__":
    solve()
`,
    solutionCode: `import sys
import bisect

def solve():
    data = list(map(int, sys.stdin.read().split()))
    if not data:
        return
    n = data[0]
    nums = data[1:n+1]
    tails = []
    for x in nums:
        idx = bisect.bisect_left(tails, x)
        if idx == len(tails):
            tails.append(x)
        else:
            tails[idx] = x
    print(len(tails))

if __name__ == "__main__":
    solve()
`,
    solutionExplanation:
      "Maintain an array `tails` where `tails[i]` stores the smallest possible ending value of an increasing subsequence of length `i + 1`. Binary search with `bisect_left` yields **O(n log n)** time.",
    testCases: [
      { input: "8\n10 9 2 5 3 7 101 18\n", expectedOutput: "4", isHidden: false },
      { input: "6\n0 1 0 3 2 3\n", expectedOutput: "4", isHidden: false },
      { input: "4\n7 7 7 7\n", expectedOutput: "1", isHidden: true },
      { input: "10\n1 3 6 7 9 4 10 5 6 12\n", expectedOutput: "7", isHidden: true },
    ],
  },
  {
    code: "CH-PY-004",
    slug: "sliding-window-maximum",
    languageSlug: "python",
    title: "Sliding Window Maximum",
    difficulty: "EXPERT",
    topic: "Monotonic Queue",
    descriptionMarkdown:
      "Given an array of `n` integers and a window size `k`, print the maximum value in every contiguous subarray of length `k` from left to right.",
    inputFormat: "First line: two integers `n` and `k`.\nSecond line: `n` space-separated integers.",
    outputFormat: "`n - k + 1` space-separated integers.",
    constraints: "1 <= k <= n <= 10^5",
    examples: [
      { input: "8 3\n1 3 -1 -3 5 3 6 7", output: "3 3 5 5 6 7" },
    ],
    starterCode: `import sys
from collections import deque

def solve():
    data = list(map(int, sys.stdin.read().split()))
    if not data:
        return
    n, k = data[0], data[1]
    nums = data[2:2+n]
    # Use a monotonic decreasing deque for O(n)
    print("")

if __name__ == "__main__":
    solve()
`,
    solutionCode: `import sys
from collections import deque

def solve():
    data = list(map(int, sys.stdin.read().split()))
    if not data:
        return
    n, k = data[0], data[1]
    nums = data[2:2+n]
    dq = deque()
    out = []
    for i, x in enumerate(nums):
        while dq and dq[0] <= i - k:
            dq.popleft()
        while dq and nums[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if i >= k - 1:
            out.append(str(nums[dq[0]]))
    print(" ".join(out))

if __name__ == "__main__":
    solve()
`,
    solutionExplanation:
      "A monotonic decreasing deque of indices guarantees the front always holds the maximum element in the current window of size `k`. Every index enters and leaves the deque at most once, achieving **O(n)** total time.",
    testCases: [
      { input: "8 3\n1 3 -1 -3 5 3 6 7\n", expectedOutput: "3 3 5 5 6 7", isHidden: false },
      { input: "5 2\n4 2 1 5 3\n", expectedOutput: "4 2 5 5", isHidden: false },
      { input: "4 4\n9 1 2 3\n", expectedOutput: "9", isHidden: true },
      { input: "6 1\n-1 -5 0 2 8 3\n", expectedOutput: "-1 -5 0 2 8 3", isHidden: true },
    ],
  },

  // ── JAVASCRIPT ─────────────────────────────────────────────────────────────
  {
    code: "CH-JS-001",
    slug: "palindrome-checker-js",
    languageSlug: "javascript",
    title: "Clean Palindrome Check",
    difficulty: "EASY",
    topic: "Strings",
    descriptionMarkdown:
      "Given a single line of text, determine whether it is a **palindrome** after converting all letters to lowercase and removing all non-alphanumeric characters.\n\nPrint `YES` if it is a palindrome, otherwise `NO`.",
    inputFormat: "A single line string `s`.",
    outputFormat: "`YES` or `NO`.",
    constraints: "1 <= length(s) <= 10^5",
    examples: [
      { input: "A man, a plan, a canal: Panama", output: "YES" },
      { input: "race a car", output: "NO" },
    ],
    starterCode: `const fs = require('fs');
const input = fs.readFileSync(0, 'utf8').trim();

// Write your solution here
console.log('NO');
`,
    solutionCode: `const fs = require('fs');
const input = fs.readFileSync(0, 'utf8').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
const rev = input.split('').reverse().join('');
console.log(input === rev ? 'YES' : 'NO');
`,
    solutionExplanation:
      "Strip non-alphanumeric characters with `/[^a-z0-9]/g`, normalize to lowercase, and compare with its reversal (or use two pointers for **O(1)** extra memory).",
    testCases: [
      { input: "A man, a plan, a canal: Panama\n", expectedOutput: "YES", isHidden: false },
      { input: "race a car\n", expectedOutput: "NO", isHidden: false },
      { input: "No 'x' in Nixon\n", expectedOutput: "YES", isHidden: true },
      { input: "123210\n", expectedOutput: "NO", isHidden: true },
    ],
  },
  {
    code: "CH-JS-002",
    slug: "balanced-brackets-js",
    languageSlug: "javascript",
    title: "Balanced Brackets",
    difficulty: "MEDIUM",
    topic: "Stacks",
    descriptionMarkdown:
      "Given a string consisting of brackets `()`, `[]`, `{}`, determine if the brackets are properly nested and balanced.\n\nPrint `VALID` or `INVALID`.",
    inputFormat: "A single line bracket string.",
    outputFormat: "`VALID` or `INVALID`.",
    constraints: "1 <= length(s) <= 10^5",
    examples: [
      { input: "({[]})", output: "VALID" },
      { input: "([)]", output: "INVALID" },
    ],
    starterCode: `const fs = require('fs');
const s = fs.readFileSync(0, 'utf8').trim();

// Use a stack to verify matching brackets
console.log('INVALID');
`,
    solutionCode: `const fs = require('fs');
const s = fs.readFileSync(0, 'utf8').trim();
const map = { ')': '(', ']': '[', '}': '{' };
const stack = [];
let valid = true;
for (const ch of s) {
  if (ch === '(' || ch === '[' || ch === '{') {
    stack.push(ch);
  } else if (map[ch]) {
    if (stack.pop() !== map[ch]) {
      valid = false;
      break;
    }
  }
}
console.log(valid && stack.length === 0 ? 'VALID' : 'INVALID');
`,
    solutionExplanation:
      "Push every opening bracket onto a stack. Whenever a closing bracket arrives, confirm the top of the stack holds its matching opener. Finally ensure the stack is empty.",
    testCases: [
      { input: "({[]})\n", expectedOutput: "VALID", isHidden: false },
      { input: "([)]\n", expectedOutput: "INVALID", isHidden: false },
      { input: "(((())))\n", expectedOutput: "VALID", isHidden: true },
      { input: "{[()]}()\n", expectedOutput: "VALID", isHidden: true },
      { input: "(((\n", expectedOutput: "INVALID", isHidden: true },
    ],
  },
  {
    code: "CH-JS-003",
    slug: "merge-overlapping-intervals-js",
    languageSlug: "javascript",
    title: "Merge Overlapping Intervals",
    difficulty: "HARD",
    topic: "Sorting & Intervals",
    descriptionMarkdown:
      "Given `n` closed intervals `[start, end]`, merge all overlapping intervals and print the resulting non-overlapping intervals sorted by start time, one per line as `start end`.",
    inputFormat: "First line: `n`.\nNext `n` lines: two integers `start end`.",
    outputFormat: "Merged intervals, each on its own line as `start end`.",
    constraints: "1 <= n <= 10^5",
    examples: [
      { input: "4\n1 3\n2 6\n8 10\n15 18", output: "1 6\n8 10\n15 18" },
    ],
    starterCode: `const fs = require('fs');
const data = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
const n = data[0];
const intervals = [];
for (let i = 0; i < n; i++) intervals.push([data[1 + i * 2], data[2 + i * 2]]);

// Merge overlapping intervals
`,
    solutionCode: `const fs = require('fs');
const data = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);
const n = data[0];
const intervals = [];
for (let i = 0; i < n; i++) intervals.push([data[1 + i * 2], data[2 + i * 2]]);
intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const merged = [intervals[0]];
for (let i = 1; i < intervals.length; i++) {
  const last = merged[merged.length - 1];
  if (intervals[i][0] <= last[1]) {
    last[1] = Math.max(last[1], intervals[i][1]);
  } else {
    merged.push(intervals[i]);
  }
}
console.log(merged.map(([a, b]) => \`\${a} \${b}\`).join('\\n'));
`,
    solutionExplanation:
      "Sorting by start time ensures overlapping intervals are adjacent. Walk through linearly and extend the current end whenever `next.start <= current.end`.",
    testCases: [
      { input: "4\n1 3\n2 6\n8 10\n15 18\n", expectedOutput: "1 6\n8 10\n15 18", isHidden: false },
      { input: "2\n1 4\n4 5\n", expectedOutput: "1 5", isHidden: false },
      { input: "3\n5 7\n1 3\n2 6\n", expectedOutput: "1 7", isHidden: true },
    ],
  },

  // ── C ──────────────────────────────────────────────────────────────────────
  {
    code: "CH-C-001",
    slug: "factorial-iterative-c",
    languageSlug: "c",
    title: "Iterative Factorial",
    difficulty: "EASY",
    topic: "Loops & Arithmetic",
    descriptionMarkdown:
      "Given a non-negative integer `n` (`0 <= n <= 20`), compute and print `n!` (factorial of `n`). Remember `0! = 1`.",
    inputFormat: "A single integer `n`.",
    outputFormat: "A single 64-bit integer `n!`.",
    constraints: "0 <= n <= 20",
    examples: [
      { input: "5", output: "120" },
      { input: "0", output: "1" },
    ],
    starterCode: `#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    // Compute factorial using unsigned long long
    printf("1\\n");
    return 0;
}
`,
    solutionCode: `#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    unsigned long long res = 1;
    for (int i = 2; i <= n; i++) {
        res *= (unsigned long long)i;
    }
    printf("%llu\\n", res);
    return 0;
}
`,
    solutionExplanation:
      "Since `20! = 2,432,902,008,176,640,000` fits in an `unsigned long long` (max ~1.84 × 10^19), a simple loop computes the exact result in **O(n)**.",
    testCases: [
      { input: "5\n", expectedOutput: "120", isHidden: false },
      { input: "0\n", expectedOutput: "1", isHidden: false },
      { input: "10\n", expectedOutput: "3628800", isHidden: true },
      { input: "20\n", expectedOutput: "2432902008176640000", isHidden: true },
    ],
  },
  {
    code: "CH-C-002",
    slug: "binary-search-c",
    languageSlug: "c",
    title: "Exact Binary Search",
    difficulty: "MEDIUM",
    topic: "Searching",
    descriptionMarkdown:
      "Given a sorted array of `n` distinct integers and a target `t`, print the **0-based index** of `t` if found, or `-1` otherwise.",
    inputFormat: "Line 1: `n t`\nLine 2: `n` sorted integers.",
    outputFormat: "Index or `-1`.",
    constraints: "1 <= n <= 10^5",
    examples: [
      { input: "5 9\n-1 0 3 5 9", output: "4" },
    ],
    starterCode: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n, t;
    if (scanf("%d %d", &n, &t) != 2) return 0;
    int *a = (int *)malloc(sizeof(int) * (size_t)n);
    for (int i = 0; i < n; i++) scanf("%d", &a[i]);
    // Write binary search here
    printf("-1\\n");
    free(a);
    return 0;
}
`,
    solutionCode: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n, t;
    if (scanf("%d %d", &n, &t) != 2) return 0;
    int *a = (int *)malloc(sizeof(int) * (size_t)n);
    for (int i = 0; i < n; i++) scanf("%d", &a[i]);
    int lo = 0, hi = n - 1, ans = -1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == t) { ans = mid; break; }
        if (a[mid] < t) lo = mid + 1;
        else hi = mid - 1;
    }
    printf("%d\\n", ans);
    free(a);
    return 0;
}
`,
    solutionExplanation:
      "Using `mid = lo + (hi - lo) / 2` avoids signed integer overflow and locates the target in **O(log n)** time.",
    testCases: [
      { input: "5 9\n-1 0 3 5 9\n", expectedOutput: "4", isHidden: false },
      { input: "5 2\n-1 0 3 5 9\n", expectedOutput: "-1", isHidden: false },
      { input: "1 42\n42\n", expectedOutput: "0", isHidden: true },
      { input: "6 -5\n-10 -5 0 4 8 12\n", expectedOutput: "1", isHidden: true },
    ],
  },
  {
    code: "CH-C-003",
    slug: "kadane-max-subarray-c",
    languageSlug: "c",
    title: "Maximum Subarray Sum",
    difficulty: "HARD",
    topic: "Dynamic Programming",
    descriptionMarkdown:
      "Given `n` integers (which may all be negative), find the largest possible sum of any non-empty contiguous subarray.",
    inputFormat: "Line 1: `n`\nLine 2: `n` integers.",
    outputFormat: "A single 64-bit integer representing the maximum subarray sum.",
    constraints: "1 <= n <= 10^5\n-10^9 <= a[i] <= 10^9",
    examples: [
      { input: "9\n-2 1 -3 4 -1 2 1 -5 4", output: "6", explanation: "Subarray [4, -1, 2, 1] has sum 6." },
    ],
    starterCode: `#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    // Implement Kadane's algorithm using long long
    return 0;
}
`,
    solutionCode: `#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    long long x, cur = 0, best = 0;
    for (int i = 0; i < n; i++) {
        scanf("%lld", &x);
        if (i == 0) {
            cur = x;
            best = x;
        } else {
            cur = (cur + x > x) ? (cur + x) : x;
            if (cur > best) best = cur;
        }
    }
    printf("%lld\\n", best);
    return 0;
}
`,
    solutionExplanation:
      "Kadane's algorithm tracks the maximum subarray ending at the current index: either extend the previous subarray (`cur + x`) or start fresh at `x`. Initializing with the first element handles all-negative arrays correctly.",
    testCases: [
      { input: "9\n-2 1 -3 4 -1 2 1 -5 4\n", expectedOutput: "6", isHidden: false },
      { input: "3\n-5 -2 -9\n", expectedOutput: "-2", isHidden: false },
      { input: "5\n1 2 3 4 5\n", expectedOutput: "15", isHidden: true },
    ],
  },

  // ── C++ ────────────────────────────────────────────────────────────────────
  {
    code: "CH-CPP-001",
    slug: "two-sum-sorted-cpp",
    languageSlug: "cpp",
    title: "Pair Sum Exists",
    difficulty: "EASY",
    topic: "Two Pointers",
    descriptionMarkdown:
      "Given `n` integers and a target `k`, determine whether there exist two distinct indices `i < j` such that `a[i] + a[j] == k`.\n\nPrint `YES` or `NO`.",
    inputFormat: "Line 1: `n k`\nLine 2: `n` integers.",
    outputFormat: "`YES` or `NO`.",
    constraints: "2 <= n <= 10^5",
    examples: [
      { input: "4 9\n2 7 11 15", output: "YES" },
      { input: "3 10\n1 2 4", output: "NO" },
    ],
    starterCode: `#include <iostream>
#include <unordered_set>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long k;
    if (!(cin >> n >> k)) return 0;
    // Write your solution here
    cout << "NO\\n";
    return 0;
}
`,
    solutionCode: `#include <iostream>
#include <unordered_set>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long k;
    if (!(cin >> n >> k)) return 0;
    unordered_set<long long> seen;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        if (seen.count(k - x)) {
            cout << "YES\\n";
            return 0;
        }
        seen.insert(x);
    }
    cout << "NO\\n";
    return 0;
}
`,
    solutionExplanation:
      "Store visited values in an `unordered_set`. For each element `x`, check if `k - x` has already been seen. Expected time complexity is **O(n)**.",
    testCases: [
      { input: "4 9\n2 7 11 15\n", expectedOutput: "YES", isHidden: false },
      { input: "3 10\n1 2 4\n", expectedOutput: "NO", isHidden: false },
      { input: "5 0\n-3 1 2 3 9\n", expectedOutput: "YES", isHidden: true },
      { input: "4 8\n4 1 2 3\n", expectedOutput: "NO", isHidden: true },
    ],
  },
  {
    code: "CH-CPP-002",
    slug: "connected-components-cpp",
    languageSlug: "cpp",
    title: "Count Connected Components",
    difficulty: "MEDIUM",
    topic: "Graphs & DSU",
    descriptionMarkdown:
      "Given an undirected graph with `n` vertices (numbered `1` to `n`) and `m` edges, print the number of connected components.",
    inputFormat: "Line 1: `n m`\nNext `m` lines: `u v` edges.",
    outputFormat: "A single integer: number of connected components.",
    constraints: "1 <= n <= 10^5\n0 <= m <= 2*10^5",
    examples: [
      { input: "5 3\n1 2\n2 3\n4 5", output: "2" },
    ],
    starterCode: `#include <iostream>
#include <vector>
#include <numeric>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    if (!(cin >> n >> m)) return 0;
    // Use Disjoint Set Union (Union-Find) or BFS/DFS
    cout << n << "\\n";
    return 0;
}
`,
    solutionCode: `#include <iostream>
#include <vector>
#include <numeric>
using namespace std;

struct DSU {
    vector<int> p, r;
    int comps;
    DSU(int n) : p(n + 1), r(n + 1, 0), comps(n) { iota(p.begin(), p.end(), 0); }
    int find(int x) { return p[x] == x ? x : p[x] = find(p[x]); }
    void unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return;
        if (r[a] < r[b]) swap(a, b);
        p[b] = a;
        if (r[a] == r[b]) r[a]++;
        comps--;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    if (!(cin >> n >> m)) return 0;
    DSU dsu(n);
    for (int i = 0; i < m; i++) {
        int u, v;
        cin >> u >> v;
        dsu.unite(u, v);
    }
    cout << dsu.comps << "\\n";
    return 0;
}
`,
    solutionExplanation:
      "Disjoint Set Union with path compression and union by rank decrements the component count on every successful merge in nearly constant amortized time **O(α(n))**.",
    testCases: [
      { input: "5 3\n1 2\n2 3\n4 5\n", expectedOutput: "2", isHidden: false },
      { input: "4 0\n", expectedOutput: "4", isHidden: false },
      { input: "6 5\n1 2\n2 3\n3 4\n4 5\n5 6\n", expectedOutput: "1", isHidden: true },
    ],
  },
  {
    code: "CH-CPP-003",
    slug: "dijkstra-shortest-path-cpp",
    languageSlug: "cpp",
    title: "Shortest Path in Weighted Graph",
    difficulty: "EXPERT",
    topic: "Graphs & Shortest Path",
    descriptionMarkdown:
      "Given a directed graph with `n` vertices (`1..n`), `m` edges with **non-negative** weights, output the shortest distance from vertex `1` to vertex `n`, or `-1` if unreachable.",
    inputFormat: "Line 1: `n m`\nNext `m` lines: `u v w`.",
    outputFormat: "Shortest distance or `-1`.",
    constraints: "1 <= n <= 10^5\n0 <= w <= 10^6",
    examples: [
      { input: "4 4\n1 2 4\n1 3 1\n3 2 2\n2 4 5", output: "8", explanation: "1 -> 3 -> 2 -> 4 costs 1 + 2 + 5 = 8." },
    ],
    starterCode: `#include <iostream>
#include <vector>
#include <queue>
#include <limits>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    if (!(cin >> n >> m)) return 0;
    // Implement Dijkstra's algorithm
    cout << -1 << "\\n";
    return 0;
}
`,
    solutionCode: `#include <iostream>
#include <vector>
#include <queue>
#include <limits>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<vector<pair<int, long long>>> adj(n + 1);
    for (int i = 0; i < m; i++) {
        int u, v; long long w;
        cin >> u >> v >> w;
        adj[u].push_back({v, w});
    }
    const long long INF = numeric_limits<long long>::max() / 4;
    vector<long long> dist(n + 1, INF);
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;
    dist[1] = 0;
    pq.push({0, 1});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
    cout << (dist[n] >= INF ? -1 : dist[n]) << "\\n";
    return 0;
}
`,
    solutionExplanation:
      "Classic Dijkstra's algorithm with a min-heap priority queue computes shortest paths with non-negative weights in **O((n + m) log n)**.",
    testCases: [
      { input: "4 4\n1 2 4\n1 3 1\n3 2 2\n2 4 5\n", expectedOutput: "8", isHidden: false },
      { input: "3 1\n1 2 10\n", expectedOutput: "-1", isHidden: false },
      { input: "5 6\n1 2 2\n1 3 5\n2 3 1\n2 4 7\n3 5 3\n4 5 1\n", expectedOutput: "6", isHidden: true },
    ],
  },

  // ── JAVA ───────────────────────────────────────────────────────────────────
  {
    code: "CH-JV-001",
    slug: "fizzbuzz-count-java",
    languageSlug: "java",
    title: "FizzBuzz Summary Count",
    difficulty: "EASY",
    topic: "Conditionals & Loops",
    descriptionMarkdown:
      "For integers from `1` to `n` inclusive, count how many are:\n- divisible by **both** 3 and 5 (`FizzBuzz`)\n- divisible by **only** 3 (`Fizz`)\n- divisible by **only** 5 (`Buzz`)\n\nPrint the three counts separated by single spaces: `fizz fizzbuzz buzz` -> **exact order:** `fizz buzz fizzbuzz`.",
    inputFormat: "A single integer `n`.",
    outputFormat: "Three space-separated integers: `fizz buzz fizzbuzz`.",
    constraints: "1 <= n <= 10^6",
    examples: [
      { input: "15", output: "4 2 1", explanation: "Fizz: 3,6,9,12 (4). Buzz: 5,10 (2). FizzBuzz: 15 (1)." },
    ],
    starterCode: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        // Print: fizz buzz fizzbuzz
        System.out.println("0 0 0");
    }
}
`,
    solutionCode: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        long n = sc.nextLong();
        long fb = n / 15;
        long fizz = n / 3 - fb;
        long buzz = n / 5 - fb;
        System.out.println(fizz + " " + buzz + " " + fb);
    }
}
`,
    solutionExplanation:
      "Using inclusion–exclusion directly computes the answer in **O(1)** time: `fb = n / 15`, `fizz = n / 3 - fb`, and `buzz = n / 5 - fb`.",
    testCases: [
      { input: "15\n", expectedOutput: "4 2 1", isHidden: false },
      { input: "30\n", expectedOutput: "8 4 2", isHidden: false },
      { input: "2\n", expectedOutput: "0 0 0", isHidden: true },
      { input: "100\n", expectedOutput: "27 14 6", isHidden: true },
    ],
  },
  {
    code: "CH-JV-002",
    slug: "frequency-leader-java",
    languageSlug: "java",
    title: "Most Frequent Token",
    difficulty: "MEDIUM",
    topic: "Collections & Hashing",
    descriptionMarkdown:
      "Given `n` space-separated strings, print the string that occurs most frequently. If there is a tie, print the **lexicographically smallest** string among the tied winners.",
    inputFormat: "Line 1: `n`\nLine 2: `n` words.",
    outputFormat: "A single word.",
    constraints: "1 <= n <= 10^4",
    examples: [
      { input: "6\ncode build code test build code", output: "code" },
      { input: "4\nbeta alpha beta alpha", output: "alpha" },
    ],
    starterCode: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        // Count frequencies using HashMap
    }
}
`,
    solutionCode: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        Map<String, Integer> freq = new HashMap<>();
        for (int i = 0; i < n; i++) {
            String w = sc.next();
            freq.put(w, freq.getOrDefault(w, 0) + 1);
        }
        String best = null;
        int bestCount = -1;
        for (Map.Entry<String, Integer> e : freq.entrySet()) {
            String k = e.getKey();
            int c = e.getValue();
            if (c > bestCount || (c == bestCount && k.compareTo(best) < 0)) {
                bestCount = c;
                best = k;
            }
        }
        System.out.println(best);
    }
}
`,
    solutionExplanation:
      "Tally frequencies in a `HashMap`, then scan entries while breaking ties lexicographically via `compareTo`.",
    testCases: [
      { input: "6\ncode build code test build code\n", expectedOutput: "code", isHidden: false },
      { input: "4\nbeta alpha beta alpha\n", expectedOutput: "alpha", isHidden: false },
      { input: "5\nzebra apple mango apple zebra\n", expectedOutput: "apple", isHidden: true },
    ],
  },

  // ── SQL ────────────────────────────────────────────────────────────────────
  {
    code: "CH-SQL-001",
    slug: "active-engineering-employees",
    languageSlug: "sql",
    title: "Engineering Salaries Above 80k",
    difficulty: "EASY",
    topic: "SELECT & Filtering",
    descriptionMarkdown:
      "Query the `employees` table to return the `name` and `salary` of all active employees in the `'Engineering'` department earning strictly more than `80000`.\n\nSort the results by `salary` descending, then `name` ascending.",
    constraints: "Read-only SQL SELECT query evaluated against an isolated SQLite database.",
    examples: [
      {
        input: "employees(id, name, department, salary, is_active)",
        output: "name | salary\nElena | 125000\nMarcus | 96000",
      },
    ],
    setupSql: `
CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  department TEXT NOT NULL,
  salary INTEGER NOT NULL,
  is_active INTEGER NOT NULL
);
INSERT INTO employees VALUES
  (1, 'Elena', 'Engineering', 125000, 1),
  (2, 'Marcus', 'Engineering', 96000, 1),
  (3, 'Priya', 'Engineering', 78000, 1),
  (4, 'Devon', 'Engineering', 140000, 0),
  (5, 'Sofia', 'Design', 110000, 1),
  (6, 'Liam', 'Engineering', 96000, 1);
`,
    starterCode: `-- Return name and salary for active Engineering employees earning > 80000
SELECT name, salary
FROM employees
WHERE 1 = 0;
`,
    solutionCode: `SELECT name, salary
FROM employees
WHERE department = 'Engineering'
  AND is_active = 1
  AND salary > 80000
ORDER BY salary DESC, name ASC;
`,
    solutionExplanation:
      "Filter on all three predicates (`department = 'Engineering'`, `is_active = 1`, `salary > 80000`) and apply deterministic ordering `salary DESC, name ASC`.",
    testCases: [
      {
        input: "",
        expectedOutput: JSON.stringify([
          { name: "Elena", salary: 125000 },
          { name: "Liam", salary: 96000 },
          { name: "Marcus", salary: 96000 },
        ]),
        isHidden: false,
        description: "Verify filtered employee rows and sort order",
      },
    ],
  },
  {
    code: "CH-SQL-002",
    slug: "department-average-revenue",
    languageSlug: "sql",
    title: "Top Customers by Total Spend",
    difficulty: "MEDIUM",
    topic: "JOINs & Aggregation",
    descriptionMarkdown:
      "Using `customers(id, name)` and `orders(id, customer_id, amount, status)`, return the `name` and `total_spend` (sum of `amount` for orders with `status = 'PAID'`) for customers whose total spend is at least `500`.\n\nOrder by `total_spend` descending, then `name` ascending.",
    constraints: "Only include orders with status = 'PAID'.",
    examples: [
      { input: "customers + orders tables", output: "name | total_spend" },
    ],
    setupSql: `
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL, amount INTEGER NOT NULL, status TEXT NOT NULL);
INSERT INTO customers VALUES (1, 'Aarav'), (2, 'Clara'), (3, 'Mateo'), (4, 'Nadia');
INSERT INTO orders VALUES
  (1, 1, 300, 'PAID'),
  (2, 1, 250, 'PAID'),
  (3, 1, 900, 'CANCELLED'),
  (4, 2, 420, 'PAID'),
  (5, 3, 700, 'PAID'),
  (6, 4, 250, 'PAID'),
  (7, 4, 250, 'PAID'),
  (8, 2, 300, 'REFUNDED');
`,
    starterCode: `-- Return name, total_spend for customers with >= 500 in PAID orders
SELECT c.name, SUM(o.amount) AS total_spend
FROM customers c
JOIN orders o ON o.customer_id = c.id
GROUP BY c.id, c.name;
`,
    solutionCode: `SELECT c.name, SUM(o.amount) AS total_spend
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE o.status = 'PAID'
GROUP BY c.id, c.name
HAVING SUM(o.amount) >= 500
ORDER BY total_spend DESC, c.name ASC;
`,
    solutionExplanation:
      "Filter `WHERE o.status = 'PAID'` *before* aggregation, group by customer, apply `HAVING SUM(o.amount) >= 500`, and sort by `total_spend DESC, c.name ASC`.",
    testCases: [
      {
        input: "",
        expectedOutput: JSON.stringify([
          { name: "Mateo", total_spend: 700 },
          { name: "Aarav", total_spend: 550 },
          { name: "Nadia", total_spend: 500 },
        ]),
        isHidden: false,
      },
    ],
  },
  {
    code: "CH-SQL-003",
    slug: "second-highest-score-per-track",
    languageSlug: "sql",
    title: "Rank Players Within Each Track",
    difficulty: "HARD",
    topic: "Window Functions",
    descriptionMarkdown:
      "Using `scores(player, track, points)`, return each player's `track`, `player`, `points`, and their `track_rank` computed using `RANK()` ordered by `points` descending within each track. Include only players ranked **1 or 2**.\n\nSort final output by `track ASC, track_rank ASC, player ASC`.",
    constraints: "Must use window ranking semantics.",
    examples: [{ input: "scores(player, track, points)", output: "track | player | points | track_rank" }],
    setupSql: `
CREATE TABLE scores (id INTEGER PRIMARY KEY, player TEXT NOT NULL, track TEXT NOT NULL, points INTEGER NOT NULL);
INSERT INTO scores VALUES
  (1, 'Ada', 'Algorithms', 980),
  (2, 'Grace', 'Algorithms', 950),
  (3, 'Alan', 'Algorithms', 910),
  (4, 'Linus', 'Systems', 920),
  (5, 'Ken', 'Systems', 920),
  (6, 'Dennis', 'Systems', 890);
`,
    starterCode: `-- Use a CTE with RANK() OVER (PARTITION BY track ORDER BY points DESC)
SELECT track, player, points, 1 AS track_rank
FROM scores;
`,
    solutionCode: `WITH ranked AS (
  SELECT
    track,
    player,
    points,
    RANK() OVER (PARTITION BY track ORDER BY points DESC) AS track_rank
  FROM scores
)
SELECT track, player, points, track_rank
FROM ranked
WHERE track_rank <= 2
ORDER BY track ASC, track_rank ASC, player ASC;
`,
    solutionExplanation:
      "`RANK()` assigns ties the same rank (both Ken and Linus receive rank 1 in Systems, and the next rank skips to 3 so Dennis is excluded).",
    testCases: [
      {
        input: "",
        expectedOutput: JSON.stringify([
          { track: "Algorithms", player: "Ada", points: 980, track_rank: 1 },
          { track: "Algorithms", player: "Grace", points: 950, track_rank: 2 },
          { track: "Systems", player: "Ken", points: 920, track_rank: 1 },
          { track: "Systems", player: "Linus", points: 920, track_rank: 1 },
        ]),
        isHidden: false,
      },
    ],
  },

  // ── HTML ───────────────────────────────────────────────────────────────────
  {
    code: "CH-HTML-001",
    slug: "semantic-article-card",
    languageSlug: "html",
    title: "Semantic Feature Card",
    difficulty: "EASY",
    topic: "Semantic HTML5",
    descriptionMarkdown:
      "Build a semantic HTML5 article card with:\n- An `<article>` container with class `feature-card`\n- A `<header>` containing an `<h2>` title (non-empty)\n- A `<p>` description containing at least 15 characters\n- A `<footer>` containing an `<a>` link with a valid `href` and an `aria-label`",
    examples: [
      { input: "HTML markup", output: "Rendered card passes semantic DOM checks" },
    ],
    evalConfig: {
      type: "html",
      assertions: [
        { selector: "article.feature-card", exists: true, label: "Has <article class=\"feature-card\">" },
        { selector: "article.feature-card header h2", exists: true, minLength: 3, label: "Header contains non-empty <h2>" },
        { selector: "article.feature-card p", exists: true, minLength: 15, label: "Description <p> has at least 15 chars" },
        { selector: "article.feature-card footer a[href][aria-label]", exists: true, label: "Footer link has href and aria-label" },
      ],
    },
    starterCode: `<article class="feature-card">
  <!-- Add header with h2, paragraph description, and footer with accessible link -->
</article>
`,
    solutionCode: `<article class="feature-card">
  <header>
    <h2>Master Systems Thinking</h2>
  </header>
  <p>Learn algorithmic problem solving across eight modern programming languages with live judging.</p>
  <footer>
    <a href="/learn" aria-label="Explore learning paths">Explore paths</a>
  </footer>
</article>
`,
    solutionExplanation:
      "Semantic landmarks (`<article>`, `<header>`, `<footer>`) paired with descriptive `aria-label` attributes improve accessibility and SEO.",
    testCases: [
      { input: "DOM assertions", expectedOutput: "4 semantic HTML checks pass", isHidden: false },
    ],
  },
  {
    code: "CH-HTML-002",
    slug: "accessible-registration-form",
    languageSlug: "html",
    title: "Accessible Signup Form",
    difficulty: "MEDIUM",
    topic: "Forms & Accessibility",
    descriptionMarkdown:
      "Create an accessible `<form>` containing:\n- `<label for=\"username\">` linked to `<input id=\"username\" name=\"username\" required>`\n- `<label for=\"email\">` linked to `<input id=\"email\" type=\"email\" name=\"email\" required>`\n- `<label for=\"password\">` linked to `<input id=\"password\" type=\"password\" minlength=\"8\" required>`\n- A `<button type=\"submit\">` with visible text",
    examples: [{ input: "HTML form", output: "Passes accessibility label & validation checks" }],
    evalConfig: {
      type: "html",
      assertions: [
        { selector: "form", exists: true, label: "Contains <form>" },
        { selector: "label[for='username']", exists: true, label: "Label linked to #username" },
        { selector: "input#username[required]", exists: true, label: "Required #username input" },
        { selector: "label[for='email']", exists: true, label: "Label linked to #email" },
        { selector: "input#email[type='email'][required]", exists: true, label: "Required email input" },
        { selector: "input#password[type='password'][minlength][required]", exists: true, label: "Required password input with minlength" },
        { selector: "form button[type='submit']", exists: true, minLength: 2, label: "Submit button with text" },
      ],
    },
    starterCode: `<form>
  <!-- Build accessible labeled fields for username, email, and password -->
</form>
`,
    solutionCode: `<form action="/register" method="post">
  <div>
    <label for="username">Username</label>
    <input id="username" name="username" type="text" required />
  </div>
  <div>
    <label for="email">Email</label>
    <input id="email" name="email" type="email" required />
  </div>
  <div>
    <label for="password">Password</label>
    <input id="password" name="password" type="password" minlength="8" required />
  </div>
  <button type="submit">Create Account</button>
</form>
`,
    solutionExplanation:
      "Every input must have a matching `<label for=\"...\">` and native HTML constraint attributes (`type=\"email\"`, `required`, `minlength`) for baseline accessibility and validation.",
    testCases: [
      { input: "DOM accessibility checks", expectedOutput: "7 form assertions pass", isHidden: false },
    ],
  },

  // ── CSS ────────────────────────────────────────────────────────────────────
  {
    code: "CH-CSS-001",
    slug: "warm-editorial-button",
    languageSlug: "css",
    title: "Warm Minimalist Button",
    difficulty: "EASY",
    topic: "Box Model & Styling",
    descriptionMarkdown:
      "Style the `.castra-btn` class with:\n- `background-color` set to `#c96442`\n- `color` set to `#ffffff` (or `white`)\n- `border-radius` (any rounded value)\n- `padding` (explicit spacing)\n- A `:hover` state rule for `.castra-btn:hover`",
    examples: [{ input: "CSS stylesheet", output: "Visual preview & PostCSS rule checks pass" }],
    evalConfig: {
      type: "css",
      previewHtml: `<div style="display:flex;align-items:center;justify-content:center;min-height:140px;font-family:system-ui,sans-serif;background:#faf9f6;"><button class="castra-btn">Enter the Arena</button></div>`,
      assertions: [
        { selector: ".castra-btn", prop: "background-color", valueIncludes: "#c96442", label: "Warm terracotta background (#c96442)" },
        { selector: ".castra-btn", prop: "color", label: "Defines text color" },
        { selector: ".castra-btn", prop: "border-radius", label: "Rounded corners via border-radius" },
        { selector: ".castra-btn", prop: "padding", label: "Comfortable padding defined" },
        { selector: ".castra-btn:hover", exists: true, label: "Includes .castra-btn:hover state" },
      ],
    },
    starterCode: `.castra-btn {
  /* Style the warm minimalist CASTRA button */
}
`,
    solutionCode: `.castra-btn {
  background-color: #c96442;
  color: #ffffff;
  border: none;
  border-radius: 10px;
  padding: 12px 24px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 150ms ease, transform 150ms ease;
}

.castra-btn:hover {
  background-color: #b55434;
  transform: translateY(-1px);
}
`,
    solutionExplanation:
      "Using consistent border-radius, balanced horizontal/vertical padding, and a gentle hover transition delivers a calm, high-craft interactive control.",
    testCases: [
      { input: "CSS AST rule verification", expectedOutput: "5 style assertions pass", isHidden: false },
    ],
  },
  {
    code: "CH-CSS-002",
    slug: "responsive-css-grid-layout",
    languageSlug: "css",
    title: "Responsive Three-Column Grid",
    difficulty: "MEDIUM",
    topic: "CSS Grid & Responsive",
    descriptionMarkdown:
      "Create a responsive card layout for `.card-grid` using CSS Grid:\n- `display: grid`\n- `grid-template-columns` with `repeat` and `minmax` (or 3 columns)\n- `gap` defined\n- A `.card` rule with `border-radius` and `padding`\n- A `@media` query adapting layout for smaller viewports",
    examples: [{ input: "CSS rules", output: "Responsive grid renders and passes AST assertions" }],
    evalConfig: {
      type: "css",
      previewHtml: `<div class="card-grid" style="font-family:system-ui,sans-serif;padding:16px;background:#faf9f6;"><div class="card">Python</div><div class="card">C++</div><div class="card">SQL</div></div>`,
      assertions: [
        { selector: ".card-grid", prop: "display", valueIncludes: "grid", label: ".card-grid uses display: grid" },
        { selector: ".card-grid", prop: "grid-template-columns", label: "Defines grid-template-columns" },
        { selector: ".card-grid", prop: "gap", label: "Defines grid gap" },
        { selector: ".card", prop: "border-radius", label: ".card has border-radius" },
        { selector: ".card", prop: "padding", label: ".card has padding" },
        { atRule: "media", exists: true, label: "Includes responsive @media query" },
      ],
    },
    starterCode: `.card-grid {
  /* Build a responsive grid */
}

.card {
  background: #ffffff;
  border: 1px solid #e5e1d8;
}
`,
    solutionCode: `.card-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.card {
  background: #ffffff;
  border: 1px solid #e5e1d8;
  border-radius: 12px;
  padding: 20px;
}

@media (max-width: 768px) {
  .card-grid {
    grid-template-columns: 1fr;
  }
}
`,
    solutionExplanation:
      "`grid-template-columns: repeat(3, minmax(0, 1fr))` prevents grid tracks from overflowing while collapsing gracefully to a single column inside `@media (max-width: 768px)`.",
    testCases: [
      { input: "CSS Grid & media query checks", expectedOutput: "6 style assertions pass", isHidden: false },
    ],
  },
];
