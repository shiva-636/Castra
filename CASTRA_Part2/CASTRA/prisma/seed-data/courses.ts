import { CourseLevel, LessonKind } from "@prisma/client";

export interface SeedLesson {
  slug: string;
  title: string;
  kind: LessonKind;
  contentMarkdown: string;
  codeExample?: string;
  challengeCode?: string;
  quiz?: Array<{ question: string; options: string[]; answerIndex: number; explanation: string }>;
  xpReward: number;
}

export interface SeedCourse {
  slug: string;
  languageSlug: string;
  title: string;
  summary: string;
  difficulty: CourseLevel;
  estimatedMinutes: number;
  lessons: SeedLesson[];
}

export const SEED_COURSES: SeedCourse[] = [
  {
    slug: "python-foundations",
    languageSlug: "python",
    title: "Python Foundations & Problem Solving",
    summary: "Master Python syntax, collections, comprehensions, and algorithmic patterns for competitive coding.",
    difficulty: "BEGINNER",
    estimatedMinutes: 120,
    lessons: [
      {
        slug: "variables-and-input",
        title: "Fast I/O & Data Types",
        kind: "LESSON",
        xpReward: 10,
        contentMarkdown:
          "Python is ideal for rapid algorithmic problem solving. When solving competitive challenges, prefer `sys.stdin.read().split()` for fast input parsing over repeated `input()` calls.\n\n### Core Types\n- `int`: arbitrary-precision integers\n- `float`: IEEE 754 floating-point\n- `str`: immutable Unicode text\n- `list`, `tuple`, `set`, `dict`: essential built-in containers",
        codeExample: `import sys\n\ndata = list(map(int, sys.stdin.read().split()))\nprint("Count:", len(data), "Sum:", sum(data))`,
      },
      {
        slug: "list-comprehensions-practice",
        title: "Comprehensions & Filtering",
        kind: "PRACTICE",
        xpReward: 15,
        challengeCode: "CH-PY-001",
        contentMarkdown:
          "Generator expressions and list comprehensions express filtering and transformation cleanly without unnecessary boilerplate.\n\nTry applying this in the linked practice challenge **Sum of Even Numbers**.",
        codeExample: `evens_total = sum(x for x in nums if x % 2 == 0)`,
      },
      {
        slug: "python-foundations-quiz",
        title: "Foundations Assessment",
        kind: "ASSESSMENT",
        xpReward: 20,
        contentMarkdown: "Verify your understanding of Python complexity and built-in data structures.",
        quiz: [
          {
            question: "What is the average lookup complexity for a key in a Python `dict`?",
            options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
            answerIndex: 0,
            explanation: "Python dicts are implemented as open-addressing hash tables with O(1) average lookup.",
          },
          {
            question: "Which structure is best for canonical grouping of anagrams?",
            options: ["Sorted tuple/string key in a dict", "Nested lists", "Binary heap", "Single integer counter"],
            answerIndex: 0,
            explanation: "Sorting characters yields identical keys for all anagrams.",
          },
        ],
      },
    ],
  },
  {
    slug: "python-algorithms-mastery",
    languageSlug: "python",
    title: "Dynamic Programming & Monotonic Structures",
    summary: "Level up from O(n²) brute force to optimal O(n log n) and O(n) algorithms in Python.",
    difficulty: "ADVANCED",
    estimatedMinutes: 180,
    lessons: [
      {
        slug: "patience-sorting-lis",
        title: "O(n log n) Longest Increasing Subsequence",
        kind: "EXAMPLE",
        xpReward: 15,
        challengeCode: "CH-PY-003",
        contentMarkdown:
          "Using `bisect_left`, we maintain the smallest tail value for each increasing subsequence length. This dramatically outperforms the classic O(n²) DP recurrence on arrays of size 10⁵.",
        codeExample: `import bisect\ntails = []\nfor x in nums:\n    i = bisect.bisect_left(tails, x)\n    if i == len(tails): tails.append(x)\n    else: tails[i] = x`,
      },
      {
        slug: "monotonic-deque",
        title: "Sliding Window Maximum with Deque",
        kind: "MINI_PROJECT",
        xpReward: 25,
        challengeCode: "CH-PY-004",
        contentMarkdown:
          "Build a streaming maximum monitor using `collections.deque`. Maintain indices in strictly decreasing order of value and evict expired window indices from the front.",
      },
    ],
  },
  {
    slug: "c-systems-fundamentals",
    languageSlug: "c",
    title: "C Programming & Memory Discipline",
    summary: "Understand pointers, stack vs heap allocation, integer overflow safety, and fast low-level loops.",
    difficulty: "BEGINNER",
    estimatedMinutes: 150,
    lessons: [
      {
        slug: "integer-widths-and-loops",
        title: "Safe Integer Widths & Overflow",
        kind: "LESSON",
        xpReward: 10,
        challengeCode: "CH-C-001",
        contentMarkdown:
          "A standard 32-bit `int` overflows past `2,147,483,647`. Always evaluate upper bounds before choosing types:\n- `long long`: up to `9.22 × 10¹⁸`\n- `unsigned long long`: up to `1.84 × 10¹⁹`",
        codeExample: `unsigned long long fact = 1;\nfor (int i = 2; i <= n; i++) fact *= (unsigned long long)i;`,
      },
      {
        slug: "dynamic-arrays-binary-search",
        title: "Heap Allocation & Binary Search",
        kind: "PRACTICE",
        xpReward: 15,
        challengeCode: "CH-C-002",
        contentMarkdown:
          "Always pair `malloc` with `free` and compute midpoints via `lo + (hi - lo) / 2` to avoid signed overflow.",
      },
    ],
  },
  {
    slug: "cpp-competitive-stl",
    languageSlug: "cpp",
    title: "C++ STL & Graph Algorithms",
    summary: "Harness vectors, hash sets, Disjoint Set Union, and priority queues for high-speed contests.",
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 200,
    lessons: [
      {
        slug: "fast-io-and-hashing",
        title: "Fast I/O & Unordered Containers",
        kind: "LESSON",
        xpReward: 10,
        challengeCode: "CH-CPP-001",
        contentMarkdown:
          "Disable synchronization with C stdio (`ios::sync_with_stdio(false); cin.tie(nullptr);`) at the start of `main()` to unlock maximum C++ I/O throughput.",
        codeExample: `ios::sync_with_stdio(false);\ncin.tie(nullptr);`,
      },
      {
        slug: "dsu-and-dijkstra",
        title: "Union-Find & Shortest Paths",
        kind: "MINI_PROJECT",
        xpReward: 25,
        challengeCode: "CH-CPP-002",
        contentMarkdown:
          "Disjoint Set Union tracks connectivity in near-constant time. Follow up with Dijkstra's min-heap pattern for weighted directed graphs.",
      },
    ],
  },
  {
    slug: "java-collections-track",
    languageSlug: "java",
    title: "Java Essentials & Collections",
    summary: "Write crisp, idiomatic Java using `Scanner`, `HashMap`, `Comparator`, and clean OOP design.",
    difficulty: "BEGINNER",
    estimatedMinutes: 140,
    lessons: [
      {
        slug: "math-and-control-flow",
        title: "Control Flow & O(1) Counting",
        kind: "LESSON",
        xpReward: 10,
        challengeCode: "CH-JV-001",
        contentMarkdown:
          "Before looping to a million, check whether arithmetic inclusion–exclusion solves the task directly in constant time.",
      },
      {
        slug: "hashmaps-frequency-analysis",
        title: "Frequency Maps & Tie Breaking",
        kind: "PRACTICE",
        xpReward: 15,
        challengeCode: "CH-JV-002",
        contentMarkdown:
          "Use `map.getOrDefault(key, 0) + 1` to tally strings cleanly and `String.compareTo` for deterministic lexicographical tie breaks.",
      },
    ],
  },
  {
    slug: "javascript-algorithms-track",
    languageSlug: "javascript",
    title: "Modern JavaScript Problem Solving",
    summary: "Strings, stacks, interval sorting, and Node.js stdin handling for algorithmic coding.",
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 135,
    lessons: [
      {
        slug: "strings-and-regex",
        title: "Normalization & Palindromes",
        kind: "LESSON",
        xpReward: 10,
        challengeCode: "CH-JS-001",
        contentMarkdown:
          "Node.js reads stdin cleanly via `fs.readFileSync(0, 'utf8')`. Chain `.toLowerCase().replace(/[^a-z0-9]/g, '')` to normalize strings quickly.",
      },
      {
        slug: "stacks-and-intervals",
        title: "Stacks & Interval Merging",
        kind: "PRACTICE",
        xpReward: 15,
        challengeCode: "CH-JS-002",
        contentMarkdown:
          "JavaScript arrays provide `push()` and `pop()` in O(1), making stack-based bracket matching concise and readable.",
      },
    ],
  },
  {
    slug: "sql-query-mastery",
    languageSlug: "sql",
    title: "Relational SQL & Analytics",
    summary: "Progress from SELECT filters to JOINs, GROUP BY/HAVING, CTEs, and window functions.",
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 160,
    lessons: [
      {
        slug: "filtering-and-ordering",
        title: "Deterministic Filtering & Sorting",
        kind: "LESSON",
        xpReward: 10,
        challengeCode: "CH-SQL-001",
        contentMarkdown:
          "Always include secondary sort keys (like `name ASC`) when ties are possible so query outputs remain reproducible.",
      },
      {
        slug: "joins-and-window-functions",
        title: "Aggregations & Window Ranking",
        kind: "MINI_PROJECT",
        xpReward: 25,
        challengeCode: "CH-SQL-003",
        contentMarkdown:
          "Use CTEs (`WITH ranked AS (...)`) combined with `RANK() OVER (PARTITION BY ... ORDER BY ...)` to analyze partitioned leaderboards effortlessly.",
      },
    ],
  },
  {
    slug: "html-semantic-architecture",
    languageSlug: "html",
    title: "Semantic HTML5 & Accessibility",
    summary: "Craft structured, keyboard-friendly, screen-reader-ready web interfaces from first principles.",
    difficulty: "BEGINNER",
    estimatedMinutes: 90,
    lessons: [
      {
        slug: "landmarks-and-aria",
        title: "Document Landmarks & ARIA",
        kind: "LESSON",
        xpReward: 10,
        challengeCode: "CH-HTML-001",
        contentMarkdown:
          "Prefer `<article>`, `<header>`, `<main>`, `<nav>`, and `<footer>` over generic `<div>` soup so assistive technology understands your page structure.",
      },
      {
        slug: "accessible-forms-mini-project",
        title: "Accessible Form Construction",
        kind: "MINI_PROJECT",
        xpReward: 20,
        challengeCode: "CH-HTML-002",
        contentMarkdown:
          "Bind every form control to a visible `<label for=\"...\">` and leverage native HTML validation attributes.",
      },
    ],
  },
  {
    slug: "css-layout-craft",
    languageSlug: "css",
    title: "Modern CSS Design Systems",
    summary: "Build warm minimalist components, responsive CSS Grids, transitions, and fluid typography.",
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 110,
    lessons: [
      {
        slug: "tactile-components",
        title: "Buttons, Elevation & Hover States",
        kind: "LESSON",
        xpReward: 10,
        challengeCode: "CH-CSS-001",
        contentMarkdown:
          "Great interfaces rely on contrast, calm spacing, subtle transitions, and purposeful warmth rather than excessive neon gradients.",
      },
      {
        slug: "responsive-grid-systems",
        title: "Responsive Grid Layouts",
        kind: "PRACTICE",
        xpReward: 15,
        challengeCode: "CH-CSS-002",
        contentMarkdown:
          "Combine `grid-template-columns: repeat(3, minmax(0, 1fr))` with clean `@media` breakpoints to adapt effortlessly from desktop to mobile.",
      },
    ],
  },
];
