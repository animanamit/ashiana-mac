import { fetchQuery } from 'convex/nextjs';
import { api } from '../convex/_generated/api';

/**
 * Server-side data fetching utilities for Convex
 * Used by Server Components to fetch data during server rendering
 */

/**
 * Fetch basic LeetCode insights for server components
 */
export async function getBasicStats() {
  try {
    return await fetchQuery(api.insights.getBasicStats);
  } catch (error) {
    console.error('Failed to fetch basic stats:', error);
    return null;
  }
}

/**
 * Fetch all problems for server components
 */
export async function getAllProblems() {
  try {
    return await fetchQuery(api.problems.getAll);
  } catch (error) {
    console.error('Failed to fetch all problems:', error);
    return [];
  }
}

/**
 * Fetch stats by problem type for server components
 */
export async function getStatsByProblemType() {
  try {
    return await fetchQuery(api.insights.getStatsByProblemType);
  } catch (error) {
    console.error('Failed to fetch stats by problem type:', error);
    return null;
  }
}

/**
 * Combined data fetching for insights page
 * Optimizes server rendering by fetching all needed data in parallel
 */
export async function getInsightsData() {
  try {
    const [basicStats, allProblems, statsByType] = await Promise.all([
      getBasicStats(),
      getAllProblems(),
      getStatsByProblemType()
    ]);

    return {
      basicStats,
      allProblems,
      statsByType
    };
  } catch (error) {
    console.error('Failed to fetch insights data:', error);
    return {
      basicStats: null,
      allProblems: [],
      statsByType: null
    };
  }
}

/**
 * Fetch LeetCode page data for server components
 */
export async function getLeetCodePageData() {
  try {
    const problems = await getAllProblems();
    
    // Calculate overall stats
    const completedProblems = problems.filter((p: any) => p.status === "completed");
    const stats = {
      total: problems.length,
      completed: completedProblems.length,
      completedEasy: completedProblems.filter((p: any) => p.difficulty === "Easy").length,
      completedMedium: completedProblems.filter((p: any) => p.difficulty === "Medium").length,
      completedHard: completedProblems.filter((p: any) => p.difficulty === "Hard").length,
    };

    return {
      problems,
      stats
    };
  } catch (error) {
    console.error('Failed to fetch LeetCode page data:', error);
    return {
      problems: [],
      stats: {
        total: 0,
        completed: 0,
        completedEasy: 0,
        completedMedium: 0,
        completedHard: 0,
      }
    };
  }
}