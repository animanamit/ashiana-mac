import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

// Get all study plans
export const getAll = query({
  args: {},
  handler: async (ctx, args) => {
    return await ctx.db
      .query("studyPlans")
      .collect();
  },
});

// Legacy: Keep for backwards compatibility but ignore userId
export const getByUser = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db.query("studyPlans").collect();
  },
});

// Get a specific study plan
export const getById = query({
  args: {
    userId: v.string(), // Keep for compatibility but ignore
    studyPlanId: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("studyPlans")
      .withIndex("by_plan_id", (q) => q.eq("id", args.studyPlanId))
      .first();
  },
});

// Create or update a study plan
export const upsert = mutation({
  args: {
    userId: v.string(), // Keep for compatibility but ignore
    id: v.string(),
    name: v.string(),
    url: v.optional(v.string()),
    totalProblems: v.number(),
    problemIds: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    // Check if study plan exists
    const existing = await ctx.db
      .query("studyPlans")
      .withIndex("by_plan_id", (q) => q.eq("id", args.id))
      .first();

    // Calculate completed problems
    const allProblems = await ctx.db
      .query("problems")
      .filter((q) => q.eq(q.field("status"), "completed"))
      .collect();

    const completedProblemIds = new Set(allProblems.map((p) => p.id));
    const completedProblems = args.problemIds.filter((id) =>
      completedProblemIds.has(id)
    ).length;

    const studyPlanData = {
      userId: "global", // Use a fixed value for compatibility
      id: args.id,
      name: args.name,
      url: args.url,
      importedAt: existing?.importedAt || new Date().toISOString(),
      totalProblems: args.totalProblems,
      completedProblems,
      problemIds: args.problemIds,
    };

    if (existing) {
      await ctx.db.patch(existing._id, studyPlanData);
      return existing._id;
    } else {
      return await ctx.db.insert("studyPlans", studyPlanData);
    }
  },
});

// Update study plan progress
export const updateProgress = mutation({
  args: {
    userId: v.string(), // Keep for compatibility but ignore
    studyPlanId: v.string(),
  },
  handler: async (ctx, args) => {
    const studyPlan = await ctx.db
      .query("studyPlans")
      .withIndex("by_plan_id", (q) => q.eq("id", args.studyPlanId))
      .first();

    if (!studyPlan) {
      throw new Error("Study plan not found");
    }

    // Get completed problems
    const completedProblems = await ctx.db
      .query("problems")
      .filter((q) => q.eq(q.field("status"), "completed"))
      .collect();

    const completedProblemIds = new Set(completedProblems.map((p) => p.id));
    const completedCount = studyPlan.problemIds.filter((id) =>
      completedProblemIds.has(id)
    ).length;

    await ctx.db.patch(studyPlan._id, {
      completedProblems: completedCount,
    });

    return studyPlan._id;
  },
});

// Get study plans with progress stats
export const getWithProgress = query({
  args: { userId: v.string() }, // Keep for compatibility but ignore
  handler: async (ctx, args) => {
    const studyPlans = await ctx.db
      .query("studyPlans")
      .collect();

    // Consider caching this data if it doesn't change often
    // const cachedStudyPlans = await cache.get('studyPlans');
    // if (cachedStudyPlans) return cachedStudyPlans;
    // const studyPlans = await ctx.db.query("studyPlans").collect();
    // await cache.set('studyPlans', studyPlans);

    // Get all completed problems
    const completedProblems = await ctx.db
      .query("problems")
      .filter((q) => q.eq(q.field("status"), "completed"))
      .collect();

    const completedProblemIds = new Set(completedProblems.map((p) => p.id));

    // Calculate progress for each study plan
    return studyPlans.map((plan) => ({
      ...plan,
      completedProblems: plan.problemIds.filter((id) =>
        completedProblemIds.has(id)
      ).length,
    }));
  },
});
