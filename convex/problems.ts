import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { LeetcodeProblem } from "../lib/leetcode-types";

// Maximum length for problem notes
const MAX_NOTES_LENGTH = 10000;

// Get all problems
export const getAll = query({
  handler: async (ctx): Promise<LeetcodeProblem[]> => {
    return ctx.db.query("problems").collect();
  },
});

// Get problems with notes for learnings display
export const getProblemsWithNotes = query({
  args: {},
  handler: async (ctx, args) => {
    const problems = await ctx.db.query("problems").collect();

    // Filter problems that have notes and are completed
    return problems
      .filter(
        (problem) =>
          problem.notes &&
          problem.notes.trim().length > 0 &&
          problem.status === "completed"
      )
      .sort((a, b) => {
        // Sort by completion date, most recent first
        if (!a.completedAt) return 1;
        if (!b.completedAt) return -1;
        return (
          new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
        );
      });
  },
});

// Optimized query for filtered learnings with server-side processing
export const getFilteredProblemsWithNotes = query({
  args: {
    searchQuery: v.optional(v.string()),
    difficulty: v.optional(v.string()),
    category: v.optional(v.string()),
    problemSetId: v.optional(v.string()),
    limit: v.optional(v.number()),
    cursor: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 50;

    // Use compound index for status+difficulty filter when possible
    let problems;
    if (args.difficulty) {
      problems = await ctx.db
        .query("problems")
        .withIndex("by_status_difficulty_completed", (q) =>
          q.eq("status", "completed").eq("difficulty", args.difficulty as any)
        )
        .collect();
    } else {
      problems = await ctx.db
        .query("problems")
        .withIndex("by_status_completed", (q) => q.eq("status", "completed"))
        .collect();
    }

    // Filter problems that have notes (this should be minimal after index filtering)
    problems = problems.filter(
      (problem) => problem.notes && problem.notes.trim().length > 0
    );

    // Apply category filter (indexed)
    if (args.category) {
      problems = problems.filter(
        (problem) => problem.category === args.category
      );
    }

    // Apply problem set filter
    if (args.problemSetId) {
      problems = problems.filter(
        (problem) =>
          problem.problemSets &&
          problem.problemSets.includes(args.problemSetId!)
      );
    }

    // Apply search filter (only for text searches that can't use indexes)
    if (args.searchQuery && args.searchQuery.trim()) {
      const searchLower = args.searchQuery.toLowerCase();
      problems = problems.filter(
        (problem) =>
          problem.title.toLowerCase().includes(searchLower) ||
          problem.category.toLowerCase().includes(searchLower) ||
          (problem.notes && problem.notes.toLowerCase().includes(searchLower))
      );
    }

    // Sort by completion date, most recent first (already mostly sorted from index)
    problems.sort((a, b) => {
      if (!a.completedAt) return 1;
      if (!b.completedAt) return -1;
      return (
        new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
      );
    });

    // Apply cursor-based pagination
    let startIndex = 0;
    if (args.cursor) {
      const cursorIndex = problems.findIndex((p) => p._id === args.cursor);
      if (cursorIndex !== -1) {
        startIndex = cursorIndex + 1;
      }
    }

    const paginatedProblems = problems.slice(startIndex, startIndex + limit);
    const hasMore = startIndex + limit < problems.length;
    const nextCursor = hasMore
      ? paginatedProblems[paginatedProblems.length - 1]._id
      : null;

    return {
      problems: paginatedProblems,
      hasMore,
      nextCursor,
      totalCount: problems.length,
    };
  },
});

// Get filter options for learnings page (optimized with caching logic)
export const getFilterOptions = query({
  args: {},
  handler: async (ctx, args) => {
    // Use indexed query for completed problems
    const problems = await ctx.db
      .query("problems")
      .withIndex("by_status", (q) => q.eq("status", "completed"))
      .collect();

    // Filter problems that have notes (minimal filtering after index usage)
    const problemsWithNotes = problems.filter(
      (problem) => problem.notes && problem.notes.trim().length > 0
    );

    // Get study plans for problem set names
    const studyPlans = await ctx.db.query("studyPlans").collect();
    const studyPlanMap = new Map(studyPlans.map((sp) => [sp.id, sp.name]));

    const difficulties = new Set<string>();
    const categories = new Set<string>();
    const problemSetIds = new Set<string>();

    problemsWithNotes.forEach((problem) => {
      if (problem.difficulty) difficulties.add(problem.difficulty);
      if (problem.category) categories.add(problem.category);
      if (problem.problemSets) {
        problem.problemSets.forEach((setId) => {
          if (studyPlanMap.has(setId)) {
            problemSetIds.add(setId);
          }
        });
      }
    });

    // Convert Set of IDs to array of {id, name} objects
    const problemSets = Array.from(problemSetIds)
      .map((setId) => ({
        id: setId,
        name: studyPlanMap.get(setId)!,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      difficulties: Array.from(difficulties).sort(),
      categories: Array.from(categories).sort(),
      problemSets,
    };
  },
});

// Get weekly stats for learnings
export const getWeeklyLearningStats = query({
  args: {},
  handler: async (ctx, args) => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoISO = weekAgo.toISOString();

    const problems = await ctx.db
      .query("problems")
      .withIndex("by_status_completed", (q) => q.eq("status", "completed"))
      .collect();

    const problemsWithNotes = problems.filter(
      (problem) => problem.notes && problem.notes.trim().length > 0
    );

    const thisWeekProblems = problemsWithNotes.filter(
      (problem) => problem.completedAt && problem.completedAt >= weekAgoISO
    );

    return {
      totalLearnings: problemsWithNotes.length,
      thisWeekLearnings: thisWeekProblems.length,
    };
  },
});

// Get completed problems categorized by completion date for review queue
export const getCompletedProblemsForReviewQueue = query({
  args: {},
  handler: async (ctx, args) => {
    // Use indexed query for completed problems only
    const completedProblems = await ctx.db
      .query("problems")
      .withIndex("by_status_completed", (q) => q.eq("status", "completed"))
      .collect();

    // Filter only problems with completion date (this should be minimal)
    const problemsWithCompletionDate = completedProblems
      .filter((problem) => problem.completedAt)
      .sort((a, b) => {
        // Sort by completion date, most recent first
        return (
          new Date(b.completedAt!).getTime() -
          new Date(a.completedAt!).getTime()
        );
      });

    // Categorize by days since completion
    const now = new Date();
    now.setHours(0, 0, 0, 0); // Start of today

    const categories = {
      recent: [] as typeof problemsWithCompletionDate, // 0-4 days ago
      fiveDays: [] as typeof problemsWithCompletionDate, // 5-9 days ago
      tenDays: [] as typeof problemsWithCompletionDate, // 10-19 days ago
      twentyDays: [] as typeof problemsWithCompletionDate, // 20+ days ago
    };

    for (const problem of problemsWithCompletionDate) {
      const completedDate = new Date(problem.completedAt!);
      completedDate.setHours(0, 0, 0, 0);

      const daysDiff = Math.floor(
        (now.getTime() - completedDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (daysDiff <= 4) {
        categories.recent.push(problem);
      } else if (daysDiff <= 9) {
        categories.fiveDays.push(problem);
      } else if (daysDiff <= 19) {
        categories.tenDays.push(problem);
      } else {
        categories.twentyDays.push(problem);
      }
    }

    return categories;
  },
});

// Get problems that need review (nextReviewDate is past or today)
export const getProblemsForReview = query({
  args: {},
  handler: async (ctx, args) => {
    // Normalize to UTC end of day to avoid timezone/DST skew
    const now = new Date();
    const utcEndOfDay = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
        23,
        59,
        59,
        999
      )
    );

    // Use a reasonable lower bound (e.g., 1 year ago) to avoid full index scans
    const oneYearAgo = new Date(
      Date.UTC(
        now.getUTCFullYear() - 1,
        now.getUTCMonth(),
        now.getUTCDate(),
        0,
        0,
        0,
        0
      )
    );

    // Get all problems with review dates between oneYearAgo and utcEndOfDay using indexed range
    const problemsForReview = await ctx.db
      .query("problems")
      .withIndex("by_next_review_date", (q) =>
        q
          .gte("nextReviewDate", oneYearAgo.toISOString())
          .lte("nextReviewDate", utcEndOfDay.toISOString())
      )
      .collect();

    // Sort by review date (oldest first) - already mostly sorted due to index
    problemsForReview.sort((a, b) => {
      const dateA = new Date(a.nextReviewDate!).getTime();
      const dateB = new Date(b.nextReviewDate!).getTime();
      return dateA - dateB;
    });

    return problemsForReview;
  },
});

// Legacy: Keep for backwards compatibility, but ignore userId
export const getByUser = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db.query("problems").collect();
  },
});

// Get problems by study plan (optimized with batch fetching)
export const getByStudyPlan = query({
  args: {
    userId: v.string(), // Keep for compatibility but ignore
    studyPlanId: v.string(),
  },
  handler: async (ctx, args) => {
    // First get the study plan to get problem IDs using indexed query
    const studyPlan = await ctx.db
      .query("studyPlans")
      .withIndex("by_plan_id", (q) => q.eq("id", args.studyPlanId))
      .first();

    if (!studyPlan) {
      return [];
    }

    // Batch fetch all problems and create a map for efficient lookup
    const allProblems = await ctx.db.query("problems").collect();
    const problemMap = new Map(allProblems.map((p) => [p.id, p]));

    // Map study plan problem IDs to actual problems, preserving order
    const studyPlanProblems = studyPlan.problemIds
      .map((id) => problemMap.get(id))
      .filter(Boolean); // Remove any undefined entries for missing problems

    return studyPlanProblems;
  },
});

// Create or update a problem
export const upsert = mutation({
  args: {
    userId: v.string(), // Keep for compatibility but ignore
    id: v.string(),
    number: v.optional(v.number()),
    title: v.string(),
    difficulty: v.string(),
    category: v.string(),
    leetcodeUrl: v.string(),
    status: v.optional(v.string()),
    completedAt: v.optional(v.string()),
    lastAttemptedAt: v.optional(v.string()),
    nextReviewDate: v.optional(v.string()),
    notes: v.optional(v.string()),
    solution: v.optional(v.string()),
    reviewCount: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // Check if problem exists by id only
    const existing = await ctx.db
      .query("problems")
      .filter((q) => q.eq(q.field("id"), args.id))
      .first();

    // Normalize and bound notes
    let normalizedNotes: string | undefined;
    if (args.notes !== undefined) {
      const trimmed = args.notes.trim();
      if (trimmed === "") {
        normalizedNotes = undefined; // Empty notes should unset the field
      } else {
        // Truncate if longer than max length
        normalizedNotes =
          trimmed.length > MAX_NOTES_LENGTH
            ? trimmed.substring(0, MAX_NOTES_LENGTH)
            : trimmed;
      }
    }

    const problemData = {
      userId: "global", // Use a fixed value for compatibility
      id: args.id,
      number: args.number,
      title: args.title,
      difficulty: args.difficulty as "Easy" | "Medium" | "Hard",
      category: args.category,
      leetcodeUrl: args.leetcodeUrl,
      status: (args.status || "not-started") as "not-started" | "completed",
      completedAt: args.completedAt,
      lastAttemptedAt: args.lastAttemptedAt,
      nextReviewDate: args.nextReviewDate,
      notes: normalizedNotes,
      solution: args.solution,
      reviewCount: args.reviewCount || 0,
    };

    if (existing) {
      // For patch, exclude fields that can't be updated
      const { userId, ...patchData } = problemData;
      await ctx.db.patch(existing._id, patchData);
      return existing._id;
    } else {
      return await ctx.db.insert("problems", problemData);
    }
  },
});

// Update problem notes
export const updateNotes = mutation({
  args: {
    userId: v.string(), // Keep for compatibility but ignore
    problemId: v.string(),
    notes: v.string(),
  },
  handler: async (ctx, args) => {
    const problem = await ctx.db
      .query("problems")
      .withIndex("by_problem_id", (q) => q.eq("id", args.problemId))
      .first();

    if (!problem) {
      throw new Error("Problem not found");
    }

    await ctx.db.patch(problem._id, {
      notes: args.notes,
    });

    return problem._id;
  },
});

// Update problem status
export const updateStatus = mutation({
  args: {
    userId: v.string(), // Keep for compatibility but ignore
    problemId: v.string(),
    status: v.string(),
    completedAt: v.optional(v.string()),
    lastAttemptedAt: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const problem = await ctx.db
      .query("problems")
      .withIndex("by_problem_id", (q) => q.eq("id", args.problemId))
      .first();

    if (!problem) {
      throw new Error("Problem not found");
    }

    const updateData: any = {
      status: args.status,
    };

    // If marking as completed, set the next review date to 5 days later
    if (args.status === "completed" && args.completedAt) {
      updateData.completedAt = args.completedAt;

      // Calculate next review date (5 days from completion)
      const completedDate = new Date(args.completedAt);
      const nextReviewDate = new Date(completedDate);
      nextReviewDate.setDate(nextReviewDate.getDate() + 5);
      updateData.nextReviewDate = nextReviewDate.toISOString();

      // Increment review count
      updateData.reviewCount = (problem.reviewCount || 0) + 1;
    } else if (args.status !== "completed") {
      // If unmarking as completed, clear the review date
      updateData.nextReviewDate = undefined;
      updateData.completedAt = undefined;
    }

    if (args.lastAttemptedAt) {
      updateData.lastAttemptedAt = args.lastAttemptedAt;
    }

    await ctx.db.patch(problem._id, updateData);
    return problem._id;
  },
});

// Update problem status specifically for Review Queue - resets completion date
export const updateStatusForReview = mutation({
  args: {
    userId: v.string(), // Keep for compatibility but ignore
    problemId: v.string(),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    const problem = await ctx.db
      .query("problems")
      .withIndex("by_problem_id", (q) => q.eq("id", args.problemId))
      .first();

    if (!problem) {
      throw new Error("Problem not found");
    }

    const now = new Date().toISOString();
    const updateData: any = {
      status: args.status,
      lastAttemptedAt: now,
    };

    // If marking as completed, always reset completion date to NOW
    if (args.status === "completed") {
      updateData.completedAt = now;

      // Calculate next review date (5 days from NOW, not original completion)
      const nextReviewDate = new Date();
      nextReviewDate.setDate(nextReviewDate.getDate() + 5);
      updateData.nextReviewDate = nextReviewDate.toISOString();

      // Increment review count
      updateData.reviewCount = (problem.reviewCount || 0) + 1;
    } else if (args.status === "not-started") {
      // If unmarking as completed, clear the review date but keep original completion date
      updateData.nextReviewDate = undefined;
      // Don't modify completedAt - keep the original completion date for Review Queue categorization
    }

    await ctx.db.patch(problem._id, updateData);
    return problem._id;
  },
});

// Batch insert problems (for imports)
export const batchInsert = mutation({
  args: {
    userId: v.string(), // Keep for compatibility but ignore
    problems: v.array(
      v.object({
        id: v.string(),
        number: v.optional(v.number()),
        title: v.string(),
        difficulty: v.string(),
        category: v.string(),
        leetcodeUrl: v.string(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const insertedIds = [];

    for (const problemData of args.problems) {
      // Check if problem already exists by id only
      const existing = await ctx.db
        .query("problems")
        .filter((q) => q.eq(q.field("id"), problemData.id))
        .first();

      if (!existing) {
        const id = await ctx.db.insert("problems", {
          userId: "global", // Use a fixed value for compatibility
          id: problemData.id,
          number: problemData.number,
          title: problemData.title,
          difficulty: problemData.difficulty as "Easy" | "Medium" | "Hard",
          category: problemData.category,
          leetcodeUrl: problemData.leetcodeUrl,
          status: "not-started",
          reviewCount: 0,
        });
        insertedIds.push(id);
      }
    }

    return insertedIds;
  },
});
