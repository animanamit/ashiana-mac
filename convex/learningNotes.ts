import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Get a learning note for a specific problem
export const getNote = query({
  args: {
    problemId: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("learningNotes")
      .filter((q) => q.eq(q.field("problemId"), args.problemId))
      .first();
  },
});

// Get all learning notes
export const getAllNotes = query({
  handler: async (ctx) => {
    return await ctx.db
      .query("learningNotes")
      .order("desc")
      .collect();
  },
});

// Create or update a learning note
export const saveNote = mutation({
  args: {
    problemId: v.string(),
    problemTitle: v.string(),
    problemType: v.string(),
    content: v.string(),
    tags: v.optional(v.array(v.string())),
    difficulty: v.optional(v.string()),
    category: v.optional(v.string()),
    problemSets: v.optional(v.array(v.string())),
    problemSetNames: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const now = new Date().toISOString();
    
    // Check if note already exists
    const existingNote = await ctx.db
      .query("learningNotes")
      .filter((q) => q.eq(q.field("problemId"), args.problemId))
      .first();
    
    if (existingNote) {
      // Update existing note with passed metadata
      const updateData = {
        content: args.content,
        tags: args.tags,
        updatedAt: now,
        // Update metadata if provided
        ...(args.difficulty && { difficulty: args.difficulty }),
        ...(args.category && { category: args.category }),
        ...(args.problemSets && { problemSets: args.problemSets }),
        ...(args.problemSetNames && { problemSetNames: args.problemSetNames }),
      };
      
      return await ctx.db.patch(existingNote._id, updateData);
    } else {
      // Create new note with provided metadata
      return await ctx.db.insert("learningNotes", {
        problemId: args.problemId,
        problemTitle: args.problemTitle,
        problemType: args.problemType,
        difficulty: args.difficulty,
        category: args.category,
        problemSets: args.problemSets,
        problemSetNames: args.problemSetNames,
        content: args.content,
        tags: args.tags,
        createdAt: now,
        updatedAt: now,
      });
    }
  },
});

// Delete a learning note
export const deleteNote = mutation({
  args: {
    problemId: v.string(),
  },
  handler: async (ctx, args) => {
    const note = await ctx.db
      .query("learningNotes")
      .filter((q) => q.eq(q.field("problemId"), args.problemId))
      .first();
    
    if (note) {
      await ctx.db.delete(note._id);
      return true;
    }
    return false;
  },
});

// Get notes by type (leetcode or frontend)
export const getNotesByType = query({
  args: {
    problemType: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("learningNotes")
      .filter((q) => q.eq(q.field("problemType"), args.problemType))
      .order("desc")
      .collect();
  },
});

