import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  problems: defineTable({
    // Problem identification
    id: v.string(),
    number: v.optional(v.number()),
    title: v.string(),
    difficulty: v.union(v.literal("Easy"), v.literal("Medium"), v.literal("Hard")),
    category: v.string(),
    leetcodeUrl: v.string(),

    // Problem set associations (populated from study plans)
    problemSets: v.optional(v.array(v.string())), // Array of study plan names/IDs

    // User-specific data
    userId: v.string(),
    status: v.union(v.literal("not-started"), v.literal("completed")), // Only two states
    completedAt: v.optional(v.string()),
    lastAttemptedAt: v.optional(v.string()),
    nextReviewDate: v.optional(v.string()),
    notes: v.optional(v.string()),
    solution: v.optional(v.string()),
    reviewCount: v.number(),
  })
    .index("by_problem_id", ["id"])
    .index("by_status", ["status"])
    .index("by_difficulty", ["difficulty"])
    .index("by_category", ["category"])
    .index("by_status_difficulty", ["status", "difficulty"])
    .index("by_next_review_date", ["nextReviewDate"])
    .index("by_completed_at", ["completedAt"])
    .index("by_status_completed", ["status", "completedAt"])
    .index("by_status_difficulty_completed", ["status", "difficulty", "completedAt"])
    .searchIndex("by_notes_search", { searchField: "notes" }),

  studyPlans: defineTable({
    id: v.string(),
    name: v.string(),
    url: v.optional(v.string()),
    userId: v.string(),
    importedAt: v.string(),
    totalProblems: v.number(),
    completedProblems: v.number(),
    problemIds: v.array(v.string()),
  })
    .index("by_plan_id", ["id"]),

  reviewQueue: defineTable({
    userId: v.string(),
    problemId: v.string(),
    reviewDate: v.string(),
    daysSinceCompletion: v.number(),
  })
    .index("by_review_date", ["reviewDate"])
    .index("by_problem_id", ["problemId"]),

  courses: defineTable({
    // Course identification
    title: v.string(), // Course title
    url: v.string(), // Original course URL
    platform: v.optional(v.string()), // "Udemy", "Coursera", "Frontend Masters", etc.

    // Progress tracking
    lastProgressAt: v.optional(v.string()), // When user last made progress
    progressDates: v.optional(v.array(v.string())), // Array of dates when progress was made
    totalSessions: v.optional(v.number()), // Total number of progress sessions
    isCompleted: v.optional(v.boolean()), // Whether course is completed
    completedAt: v.optional(v.string()), // When course was completed
    currentLesson: v.optional(v.string()), // Current lesson/module user is on

    // Organization
    tags: v.optional(v.array(v.string())), // User-defined tags
    notes: v.optional(v.string()), // User notes
    priority: v.optional(v.string()), // 'high' | 'medium' | 'low'

    // Metadata
    createdAt: v.string(), // When course was added
    updatedAt: v.string(), // When course was last modified
  })
    .index("by_last_progress", ["lastProgressAt"])
    .index("by_platform", ["platform"])
    .index("by_created_at", ["createdAt"])
    .index("by_completed", ["isCompleted"])
    .index("by_completed_platform", ["isCompleted", "platform"])
    .index("by_priority", ["priority"]),

  learningNotes: defineTable({
    // Problem identification
    problemId: v.string(), // LeetCode problem ID or frontend problem ID
    problemTitle: v.string(), // Problem title for display
    problemType: v.string(), // 'leetcode' | 'frontend'

    // Problem metadata (stored when note is created)
    difficulty: v.optional(v.string()), // 'Easy' | 'Medium' | 'Hard' | 'Beginner' | 'Intermediate' | 'Advanced'
    category: v.optional(v.string()), // Problem category (Array, Tree, etc.)
    problemSets: v.optional(v.array(v.string())), // Array of study plan IDs
    problemSetNames: v.optional(v.array(v.string())), // Array of study plan names for easy access

    // Note content
    content: v.string(), // The actual learning note content
    tags: v.optional(v.array(v.string())), // Optional tags for organization

    // Metadata
    createdAt: v.string(), // When note was created
    updatedAt: v.string(), // When note was last updated
  })
    .index("by_problem_id", ["problemId"])
    .index("by_problem_type", ["problemType"])
    .index("by_difficulty", ["difficulty"])
    .index("by_category", ["category"])
    .index("by_created_at", ["createdAt"])
    .index("by_type_created", ["problemType", "createdAt"])
    .index("by_type_difficulty", ["problemType", "difficulty"]),
});
