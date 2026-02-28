import { z } from "zod";

// Shared types for LeetCode functionality
// Import with `import type` to keep bundles clean

export const LEETCODE_STATUSES = ["not-started", "completed"] as const;
export const LEETCODE_DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;

export const LeetcodeStatusSchema = z.enum(LEETCODE_STATUSES);
export const LeetcodeDifficultySchema = z.enum(LEETCODE_DIFFICULTIES);

export type LeetcodeStatus = z.infer<typeof LeetcodeStatusSchema>;
export type LeetcodeDifficulty = z.infer<typeof LeetcodeDifficultySchema>;

// Type guards for runtime validation
export function isLeetcodeStatus(status: string): status is LeetcodeStatus {
  return (LEETCODE_STATUSES as readonly string[]).includes(status);
}

export function isLeetcodeDifficulty(
  difficulty: string
): difficulty is LeetcodeDifficulty {
  return (LEETCODE_DIFFICULTIES as readonly string[]).includes(difficulty);
}

export const LeetcodeProblemSchema = z.object({
  _id: z.string(),
  _creationTime: z.number(),
  id: z.string(),
  number: z.number().optional(),
  title: z.string(),
  difficulty: LeetcodeDifficultySchema,
  category: z.string(),
  leetcodeUrl: z.string(),
  status: LeetcodeStatusSchema,
  completedAt: z.string().optional(),
  lastAttemptedAt: z.string().optional(),
  nextReviewDate: z.string().optional(),
  notes: z.string().optional(),
  solution: z.string().optional(),
  reviewCount: z.number(),
  userId: z.string(),
});

export type LeetcodeProblem = z.infer<typeof LeetcodeProblemSchema>;

export interface StudyPlan {
  id: string;
  name: string;
  url?: string;
  importedAt: string;
  totalProblems: number;
  completedProblems: number;
  problemIds: string[];
}

export interface ParsedProblem {
  title: string;
  number?: number;
  difficulty?: string;
  category?: string;
  leetcodeUrl?: string;
  id?: string;
}

export interface ReviewItem {
  problemId: string;
  reviewDate: string;
  daysSinceCompletion: number;
}

export interface UserStats {
  totalProblems: number;
  completed: number;
  notStarted: number;
  reviewQueue: number;
  byDifficulty: {
    easy: { total: number; completed: number };
    medium: { total: number; completed: number };
    hard: { total: number; completed: number };
  };
  byCategory: {
    [category: string]: { total: number; completed: number };
  };
}
