import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Get all courses with optional filtering (optimized with indexes)
export const getAllCourses = query({
  args: {
    platform: v.optional(v.string()),
    tag: v.optional(v.string()),
    isCompleted: v.optional(v.boolean()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit || 100;

    // Use indexes when possible for better performance
    let courses;
    if (args.isCompleted !== undefined && args.platform) {
      // Use compound index for completion status + platform
      courses = await ctx.db
        .query("courses")
        .withIndex("by_completed_platform", (q) =>
          q.eq("isCompleted", args.isCompleted).eq("platform", args.platform)
        )
        .take(limit * 2); // Take extra to account for tag filtering
    } else if (args.isCompleted !== undefined) {
      // Use completion status index
      courses = await ctx.db
        .query("courses")
        .withIndex("by_completed", (q) => q.eq("isCompleted", args.isCompleted))
        .take(limit * 2);
    } else if (args.platform) {
      // Use platform index
      courses = await ctx.db
        .query("courses")
        .withIndex("by_platform", (q) => q.eq("platform", args.platform))
        .take(limit * 2);
    } else {
      // Fallback to created date index for general queries
      courses = await ctx.db
        .query("courses")
        .withIndex("by_created_at")
        .order("desc")
        .take(limit * 2);
    }

    // Apply tag filter if needed (minimal since we pre-filtered above)
    if (args.tag) {
      courses = courses.filter((course) => course.tags?.includes(args.tag!));
    }

    // Sort by last progress date (most recent first)
    courses.sort((a, b) => {
      const aDate = a.lastProgressAt || a.createdAt;
      const bDate = b.lastProgressAt || b.createdAt;
      return bDate.localeCompare(aDate);
    });

    return courses.slice(0, limit);
  },
});

// Get a single course by ID
export const getCourse = query({
  args: { courseId: v.id("courses") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.courseId);
  },
});

// Helper function to detect platform from URL
function detectPlatform(url: string): string {
  const hostname = new URL(url).hostname.toLowerCase();

  if (hostname.includes("udemy.com")) return "Udemy";
  if (hostname.includes("coursera.org")) return "Coursera";
  if (hostname.includes("frontendmasters.com")) return "Frontend Masters";
  if (hostname.includes("pluralsight.com")) return "Pluralsight";
  if (hostname.includes("egghead.io")) return "Egghead";
  if (hostname.includes("youtube.com") || hostname.includes("youtu.be"))
    return "YouTube";
  if (hostname.includes("linkedin.com")) return "LinkedIn Learning";
  if (hostname.includes("skillshare.com")) return "Skillshare";
  if (hostname.includes("masterclass.com")) return "MasterClass";
  if (hostname.includes("edx.org")) return "edX";
  if (hostname.includes("khanacademy.org")) return "Khan Academy";

  return "Other";
}

// Helper function to normalize URL
function normalizeUrl(urlString: string): string {
  try {
    const url = new URL(urlString);

    // Normalize scheme and host to lowercase
    url.protocol = url.protocol.toLowerCase();
    url.hostname = url.hostname.toLowerCase();

    // Remove default ports
    if (
      (url.protocol === "http:" && url.port === "80") ||
      (url.protocol === "https:" && url.port === "443")
    ) {
      url.port = "";
    }

    // Remove trailing slash from pathname if it's just "/"
    if (url.pathname === "/") {
      url.pathname = "";
    }

    return url.toString();
  } catch (error) {
    throw new Error(`Invalid URL: ${urlString}`);
  }
}

// Add a new course
export const addCourse = mutation({
  args: {
    title: v.string(),
    url: v.string(),
    platform: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
    notes: v.optional(v.string()),
    priority: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = new Date().toISOString();

    // Validate and normalize URL
    let normalizedUrl: string;
    try {
      normalizedUrl = normalizeUrl(args.url);
    } catch (error) {
      throw new Error(
        `Invalid URL provided: ${args.url}. Please enter a valid URL.`
      );
    }

    // Check for duplicate URL
    const existingCourse = await ctx.db
      .query("courses")
      .filter((q) => q.eq(q.field("url"), normalizedUrl))
      .first();

    if (existingCourse) {
      throw new Error(
        `A course with this URL already exists: "${existingCourse.title}". Please use a different URL or edit the existing course.`
      );
    }

    // Auto-detect platform if not provided
    let platform = args.platform;
    if (!platform) {
      try {
        platform = detectPlatform(normalizedUrl);
      } catch (error) {
        platform = "Other";
      }
    }

    return await ctx.db.insert("courses", {
      title: args.title,
      url: normalizedUrl,
      platform,
      tags: args.tags || [],
      notes: args.notes,
      priority: args.priority || "medium",
      isCompleted: false,
      totalSessions: 0,
      progressDates: [],
      createdAt: now,
      updatedAt: now,
    });
  },
});

// Update an existing course
export const updateCourse = mutation({
  args: {
    courseId: v.id("courses"),
    title: v.optional(v.string()),
    url: v.optional(v.string()),
    platform: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
    notes: v.optional(v.string()),
    priority: v.optional(v.string()),
    currentLesson: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { courseId, url, ...otherUpdates } = args;
    const now = new Date().toISOString();

    const updates: any = { ...otherUpdates, updatedAt: now };

    // If URL is being updated, validate and normalize it
    if (url !== undefined) {
      let normalizedUrl: string;
      try {
        normalizedUrl = normalizeUrl(url);
      } catch (error) {
        throw new Error(
          `Invalid URL provided: ${url}. Please enter a valid URL.`
        );
      }

      // Check for duplicate URL (excluding current course)
      const existingCourse = await ctx.db
        .query("courses")
        .filter((q) => q.eq(q.field("url"), normalizedUrl))
        .first();

      if (existingCourse && existingCourse._id !== courseId) {
        throw new Error(
          `A course with this URL already exists: "${existingCourse.title}". Please use a different URL.`
        );
      }

      updates.url = normalizedUrl;
    }

    return await ctx.db.patch(courseId, updates);
  },
});

// Mark progress for today
export const markProgress = mutation({
  args: {
    courseId: v.id("courses"),
    lesson: v.optional(v.string()), // Optional current lesson/module
  },
  handler: async (ctx, args) => {
    const now = new Date();
    const today = now.toISOString().split("T")[0]; // YYYY-MM-DD format
    const nowISO = now.toISOString();

    const course = await ctx.db.get(args.courseId);
    if (!course) throw new Error("Course not found");

    const progressDates = course.progressDates || [];

    // Only add today if not already tracked
    if (!progressDates.includes(today)) {
      progressDates.push(today);
    }

    const updates: any = {
      lastProgressAt: nowISO,
      progressDates,
      totalSessions: (course.totalSessions || 0) + 1,
      updatedAt: nowISO,
    };

    if (args.lesson) {
      updates.currentLesson = args.lesson;
    }

    return await ctx.db.patch(args.courseId, updates);
  },
});

// Mark course as completed
export const markCompleted = mutation({
  args: {
    courseId: v.id("courses"),
  },
  handler: async (ctx, args) => {
    const now = new Date().toISOString();

    return await ctx.db.patch(args.courseId, {
      isCompleted: true,
      completedAt: now,
      lastProgressAt: now,
      updatedAt: now,
    });
  },
});

// Mark course as not completed (reopen)
export const markIncomplete = mutation({
  args: {
    courseId: v.id("courses"),
  },
  handler: async (ctx, args) => {
    const now = new Date().toISOString();

    return await ctx.db.patch(args.courseId, {
      isCompleted: false,
      completedAt: undefined,
      updatedAt: now,
    });
  },
});

// Delete a course
export const deleteCourse = mutation({
  args: { courseId: v.id("courses") },
  handler: async (ctx, args) => {
    return await ctx.db.delete(args.courseId);
  },
});

// Get course statistics
export const getCourseStats = query({
  handler: async (ctx) => {
    const courses = await ctx.db.query("courses").collect();
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const stats = {
      total: courses.length,
      completed: courses.filter((c) => c.isCompleted).length,
      activeToday: courses.filter((c) => c.progressDates?.includes(todayStr))
        .length,
      activeThisWeek: courses.filter(
        (c) => c.lastProgressAt && new Date(c.lastProgressAt) > weekAgo
      ).length,
      activeThisMonth: courses.filter(
        (c) => c.lastProgressAt && new Date(c.lastProgressAt) > monthAgo
      ).length,
      inactive: courses.filter(
        (c) =>
          !c.isCompleted &&
          (!c.lastProgressAt || new Date(c.lastProgressAt) <= monthAgo)
      ).length,
      platforms: {} as Record<string, number>,
    };

    // Calculate platform distribution
    courses.forEach((course) => {
      const platform = course.platform || "Other";
      stats.platforms[platform] = (stats.platforms[platform] || 0) + 1;
    });

    return stats;
  },
});

// Get all unique tags
export const getAllTags = query({
  handler: async (ctx) => {
    const courses = await ctx.db.query("courses").collect();
    const tagSet = new Set<string>();

    courses.forEach((course) => {
      course.tags?.forEach((tag) => tagSet.add(tag));
    });

    return Array.from(tagSet).sort();
  },
});

// Get all unique platforms
export const getAllPlatforms = query({
  handler: async (ctx) => {
    const courses = await ctx.db.query("courses").collect();
    const platformSet = new Set<string>();

    courses.forEach((course) => {
      if (course.platform) {
        platformSet.add(course.platform);
      }
    });

    return Array.from(platformSet).sort();
  },
});
