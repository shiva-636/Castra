import type { SubmissionStatus } from "@prisma/client";

export interface JudgeTestCaseInput {
  id: string;
  input: string;
  expectedOutput: string;
  isHidden: boolean;
  description?: string | null;
}

export interface JudgeTestResult {
  testCaseId: string;
  index: number;
  passed: boolean;
  isHidden: boolean;
  status: SubmissionStatus;
  executionTimeMs: number;
  memoryUsedKb: number;
  inputPreview?: string;
  expectedPreview?: string;
  actualPreview?: string;
  error?: string;
  description?: string | null;
}

export interface JudgeExecutionRequest {
  languageSlug: string;
  sourceCode: string;
  testCases: JudgeTestCaseInput[];
  timeLimitMs: number;
  memoryLimitMb: number;
  setupSql?: string | null;
  evalConfig?: Record<string, unknown> | null;
  customInput?: string | null;
  mode: "RUN" | "SUBMIT";
}

export interface JudgeExecutionResponse {
  status: SubmissionStatus;
  passedTests: number;
  totalTests: number;
  executionTimeMs: number;
  memoryUsedKb: number;
  stdout: string;
  stderr: string;
  compileOutput: string;
  testResults: JudgeTestResult[];
  engineUsed: string;
}
