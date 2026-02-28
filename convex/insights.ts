import { v } from "convex/values";
import { query } from "./_generated/server";

// Fast basic stats for dashboard - optimized for speed
export const getBasicStats = query({
  args: {},
  handler: async (ctx) => {
    const problems = await ctx.db
      .query("problems")
      .collect();

    const now = new Date();
    const weekStart = new Date(now);
    const dayOfWeek = weekStart.getDay();
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    weekStart.setDate(weekStart.getDate() - daysToMonday);
    weekStart.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Initialize daily activity for last 14 days with difficulty breakdown
    const dailyActivity: Record<string, number> = {};
    const dailyActivityByDifficulty: Record<
      string,
      { easy: number; medium: number; hard: number }
    > = {};
    const toLocalDateString = (date: Date): string => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    for (let i = 0; i < 14; i++) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const dateStr = toLocalDateString(date);
      dailyActivity[dateStr] = 0;
      dailyActivityByDifficulty[dateStr] = { easy: 0, medium: 0, hard: 0 };
    }

    // Single pass through problems
    let totalCompleted = 0;
    let thisWeek = 0;
    let last7Days = 0;
    let last30Days = 0;
    let easyTotal = 0,
      easyCompleted = 0;
    let mediumTotal = 0,
      mediumCompleted = 0;
    let hardTotal = 0,
      hardCompleted = 0;

    problems.forEach((p) => {
      // Difficulty counts
      if (p.difficulty === "Easy") {
        easyTotal++;
        if (p.status === "completed") easyCompleted++;
      } else if (p.difficulty === "Medium") {
        mediumTotal++;
        if (p.status === "completed") mediumCompleted++;
      } else if (p.difficulty === "Hard") {
        hardTotal++;
        if (p.status === "completed") hardCompleted++;
      }

      if (p.status === "completed") {
        totalCompleted++;

        if (p.completedAt) {
          const completedDate = new Date(p.completedAt);

          if (completedDate >= weekStart) {
            thisWeek++;
          }

          if (completedDate >= sevenDaysAgo) {
            last7Days++;
          }

          if (completedDate >= thirtyDaysAgo) {
            last30Days++;
          }

          // Track daily activity for last 14 days with difficulty breakdown
          const fourteenDaysAgo = new Date(now);
          fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
          if (completedDate >= fourteenDaysAgo) {
            const dateStr = toLocalDateString(completedDate);
            if (dateStr in dailyActivity) {
              dailyActivity[dateStr]++;

              // Track by difficulty
              if (p.difficulty === "Easy") {
                dailyActivityByDifficulty[dateStr].easy++;
              } else if (p.difficulty === "Medium") {
                dailyActivityByDifficulty[dateStr].medium++;
              } else if (p.difficulty === "Hard") {
                dailyActivityByDifficulty[dateStr].hard++;
              }
            }
          }
        }
      }
    });

    return {
      totalCompleted,
      thisWeek,
      last7Days,
      last30Days,
      easyTotal,
      easyCompleted,
      mediumTotal,
      mediumCompleted,
      hardTotal,
      hardCompleted,
      dailyActivity,
      dailyActivityByDifficulty,
    };
  },
});

// Get insights and statistics about problem-solving progress
export const getInsights = query({
  args: {},
  handler: async (ctx) => {
    const problems = await ctx.db
      .query("problems")
      .collect();

    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);

    // Helper function to check if a date is within a range
    const isWithinDays = (dateStr: string | undefined, days: number) => {
      if (!dateStr) return false;
      const date = new Date(dateStr);
      const cutoff = new Date(now);
      cutoff.setDate(cutoff.getDate() - days);
      return date >= cutoff;
    };

    // Helper to get start of week (Monday at 00:00:00)
    const getWeekStart = (date: Date): Date => {
      const weekStart = new Date(date);
      const dayOfWeek = weekStart.getDay();
      const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      weekStart.setDate(weekStart.getDate() - daysToMonday);
      weekStart.setHours(0, 0, 0, 0);
      return weekStart;
    };

    // Helper function to check if date is in current week (Monday-Sunday)
    const isThisWeek = (dateStr: string | undefined) => {
      if (!dateStr) return false;
      const date = new Date(dateStr);
      const weekStart = getWeekStart(now);
      return date >= weekStart;
    };

    // Helper function to check if date is in previous week (Monday-Sunday)
    const isPreviousWeek = (dateStr: string | undefined) => {
      if (!dateStr) return false;
      const date = new Date(dateStr);

      const currentWeekStart = getWeekStart(now);

      // Get start of previous week (7 days before current week start)
      const previousWeekStart = new Date(currentWeekStart);
      previousWeekStart.setDate(previousWeekStart.getDate() - 7);

      // Date should be >= previous week start and < current week start
      return date >= previousWeekStart && date < currentWeekStart;
    };

    // Helper function to check if date is in current month
    const isThisMonth = (dateStr: string | undefined) => {
      if (!dateStr) return false;
      const date = new Date(dateStr);
      return (
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()
      );
    };

    // Calculate completion stats
    const completedProblems = problems.filter((p) => p.status === "completed");

    // Time-based completion stats
    const completedToday = completedProblems.filter(
      (p) => p.completedAt && new Date(p.completedAt) >= todayStart
    ).length;

    const completedThisWeek = completedProblems.filter((p) =>
      isThisWeek(p.completedAt)
    ).length;

    const completedPreviousWeek = completedProblems.filter((p) =>
      isPreviousWeek(p.completedAt)
    ).length;

    const completedThisMonth = completedProblems.filter((p) =>
      isThisMonth(p.completedAt)
    ).length;

    const completedLast7Days = completedProblems.filter((p) =>
      isWithinDays(p.completedAt, 7)
    ).length;

    const completedLast30Days = completedProblems.filter((p) =>
      isWithinDays(p.completedAt, 30)
    ).length;

    const completedLast90Days = completedProblems.filter((p) =>
      isWithinDays(p.completedAt, 90)
    ).length;

    // Difficulty breakdown - single pass optimization
    const difficultyStats: Record<
      "Easy" | "Medium" | "Hard",
      {
        total: number;
        completed: number;
        completedThisWeek: number;
        completedThisMonth: number;
      }
    > = {
      Easy: {
        total: 0,
        completed: 0,
        completedThisWeek: 0,
        completedThisMonth: 0,
      },
      Medium: {
        total: 0,
        completed: 0,
        completedThisWeek: 0,
        completedThisMonth: 0,
      },
      Hard: {
        total: 0,
        completed: 0,
        completedThisWeek: 0,
        completedThisMonth: 0,
      },
    };

    // Single pass through problems for difficulty stats
    for (const p of problems) {
      const key = p.difficulty as "Easy" | "Medium" | "Hard";
      if (!difficultyStats[key]) continue;

      difficultyStats[key].total++;

      if (p.status === "completed") {
        difficultyStats[key].completed++;
        if (isThisWeek(p.completedAt)) {
          difficultyStats[key].completedThisWeek++;
        }
        if (isThisMonth(p.completedAt)) {
          difficultyStats[key].completedThisMonth++;
        }
      }
    }

    // Category breakdown with safe handling
    const categoryBreakdown: Record<
      string,
      { total: number; completed: number }
    > = {};
    problems.forEach((p) => {
      const category = p.category ?? "Uncategorized";
      if (!categoryBreakdown[category]) {
        categoryBreakdown[category] = { total: 0, completed: 0 };
      }
      categoryBreakdown[category].total++;
      if (p.status === "completed") {
        categoryBreakdown[category].completed++;
      }
    });

    // Sort categories by total problems with safe percentage calculation
    const topCategories = Object.entries(categoryBreakdown)
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 10)
      .map(([category, stats]) => ({
        category,
        ...stats,
        percentage:
          stats.total > 0
            ? Math.round((stats.completed / stats.total) * 100)
            : 0,
      }));

    // Helper to format date as YYYY-MM-DD in local time
    const toLocalDateString = (date: Date): string => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    // Calculate daily activity for the last 30 days
    const dailyActivity: Record<string, number> = {};
    for (let i = 0; i < 30; i++) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const dateStr = toLocalDateString(date);
      dailyActivity[dateStr] = 0;
    }

    completedProblems.forEach((p) => {
      if (p.completedAt && isWithinDays(p.completedAt, 30)) {
        const completedDate = new Date(p.completedAt);
        const dateStr = toLocalDateString(completedDate);
        if (dateStr in dailyActivity) {
          dailyActivity[dateStr]++;
        }
      }
    });

    // Simplified streak computation
    const todayForStreak = new Date();
    todayForStreak.setHours(0, 0, 0, 0);

    // Current streak: count consecutive days backwards from today (or yesterday if today is empty)
    let currentStreak = 0;
    let checkDate = new Date(todayForStreak);

    // If today has no activity, start from yesterday
    if ((dailyActivity[toLocalDateString(checkDate)] || 0) === 0) {
      checkDate.setDate(checkDate.getDate() - 1);
    }

    // Count consecutive active days
    while (
      (dailyActivity[toLocalDateString(checkDate)] || 0) > 0 &&
      currentStreak < 30
    ) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    }

    // Max streak: single forward pass through the last 30 days
    let maxStreak = 0;
    let tempStreak = 0;

    for (let i = 29; i >= 0; i--) {
      const date = new Date(todayForStreak);
      date.setDate(date.getDate() - i);
      const dateStr = toLocalDateString(date);

      if ((dailyActivity[dateStr] || 0) > 0) {
        tempStreak++;
        maxStreak = Math.max(maxStreak, tempStreak);
      } else {
        tempStreak = 0;
      }
    }

    // Review stats
    const totalReviews = problems.reduce(
      (sum, p) => sum + (p.reviewCount || 0),
      0
    );
    const problemsWithReviews = problems.filter(
      (p) => (p.reviewCount || 0) > 0
    ).length;
    const averageReviewsPerProblem =
      problemsWithReviews > 0
        ? (totalReviews / problemsWithReviews).toFixed(1)
        : "0";

    // Problems needing review
    const todayForReview = new Date();
    todayForReview.setHours(0, 0, 0, 0);
    const problemsNeedingReview = problems.filter((problem) => {
      if (!problem.nextReviewDate) return false;
      const reviewDate = new Date(problem.nextReviewDate);
      reviewDate.setHours(0, 0, 0, 0);
      return reviewDate <= todayForReview;
    }).length;

    return {
      // Overall stats
      totalProblems: problems.length,
      completedProblems: completedProblems.length,
      notStartedProblems: problems.filter((p) => p.status === "not-started")
        .length,
      completionRate: problems.length === 0 
        ? 0 
        : Math.round((completedProblems.length / problems.length) * 100),

      // Time-based stats
      completedToday,
      completedThisWeek,
      completedPreviousWeek,
      completedThisMonth,
      completedLast7Days,
      completedLast30Days,
      completedLast90Days,

      // Difficulty breakdown
      difficultyStats,

      // Category breakdown (top 10)
      topCategories,

      // Daily activity (last 30 days)
      dailyActivity,

      // Streak information
      currentStreak,
      maxStreak,

      // Review stats
      totalReviews,
      averageReviewsPerProblem,
      problemsNeedingReview,
    };
  },
});

// Helper function to categorize problem types
function categorizeProblemType(problem: { category: string; leetcodeUrl: string }) {
  const { category, leetcodeUrl } = problem;
  
  // Check if it's NOT from leetcode.com (frontend problems)
  if (!leetcodeUrl.includes('leetcode.com')) {
    return 'frontend';
  }
  
  // Check for system design categories
  if (category.toLowerCase().includes('system') || 
      category.toLowerCase().includes('design') ||
      category.toLowerCase().includes('architecture')) {
    return 'system-design';
  }
  
  // Check for frontend/JavaScript categories
  if (category.toLowerCase().includes('javascript') ||
      category.toLowerCase().includes('frontend') ||
      category.toLowerCase().includes('user interface') ||
      category.toLowerCase().includes('ui') ||
      category.toLowerCase().includes('dom') ||
      category.toLowerCase().includes('web')) {
    return 'frontend';
  }
  
  // Default to leetcode for problems from leetcode.com
  return 'leetcode';
}

// Separate stats by problem type (leetcode, frontend, system-design)
export const getStatsByProblemType = query({
  args: {},
  handler: async (ctx) => {
    const problems = await ctx.db
      .query("problems")
      .collect();

    const now = new Date();
    const weekStart = new Date(now);
    const dayOfWeek = weekStart.getDay();
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    weekStart.setDate(weekStart.getDate() - daysToMonday);
    weekStart.setHours(0, 0, 0, 0);

    // Initialize stats for each problem type
    const stats = {
      leetcode: {
        totalCompleted: 0,
        thisWeek: 0,
        easyTotal: 0, easyCompleted: 0,
        mediumTotal: 0, mediumCompleted: 0,
        hardTotal: 0, hardCompleted: 0,
      },
      frontend: {
        totalCompleted: 0,
        thisWeek: 0,
        easyTotal: 0, easyCompleted: 0,
        mediumTotal: 0, mediumCompleted: 0,
        hardTotal: 0, hardCompleted: 0,
      },
      'system-design': {
        totalCompleted: 0,
        thisWeek: 0,
        easyTotal: 0, easyCompleted: 0,
        mediumTotal: 0, mediumCompleted: 0,
        hardTotal: 0, hardCompleted: 0,
      }
    };

    // Process each problem
    problems.forEach((p) => {
      const problemType = categorizeProblemType({ category: p.category, leetcodeUrl: p.leetcodeUrl });
      const typeStats = stats[problemType as keyof typeof stats];
      
      if (!typeStats) return; // Skip unknown types
      
      // Difficulty counts (normalize different difficulty naming)
      const difficulty = p.difficulty as string;
      if (difficulty === "Easy" || difficulty === "Beginner") {
        typeStats.easyTotal++;
        if (p.status === "completed") typeStats.easyCompleted++;
      } else if (difficulty === "Medium" || difficulty === "Intermediate") {
        typeStats.mediumTotal++;
        if (p.status === "completed") typeStats.mediumCompleted++;
      } else if (difficulty === "Hard" || difficulty === "Advanced") {
        typeStats.hardTotal++;
        if (p.status === "completed") typeStats.hardCompleted++;
      }

      if (p.status === "completed") {
        typeStats.totalCompleted++;

        if (p.completedAt) {
          const completedDate = new Date(p.completedAt);
          if (completedDate >= weekStart) {
            typeStats.thisWeek++;
          }
        }
      }
    });

    return stats;
  },
});
