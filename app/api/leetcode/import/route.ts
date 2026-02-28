import { NextRequest, NextResponse } from 'next/server';
import { importFromFile } from '@/lib/leetcode-parser';
import { ConvexHttpClient } from "convex/browser";
import type { LeetcodeProblem, StudyPlan } from '@/lib/leetcode-types';
import { api } from "@/convex/_generated/api";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function POST(request: NextRequest) {
  try {
    const { type, content, listName, userId } = await request.json();
    
    if (!userId || !content) {
      return NextResponse.json(
        { error: 'userId and content are required' },
        { status: 400 }
      );
    }
    
    // Parse the content
    const format = type === 'markdown' ? 'markdown' : 
                   type === 'csv' ? 'csv' : 
                   type === 'text' ? 'text' : 'auto';
    
    const { problems, errors } = await importFromFile(content, format);
    
    if (problems.length === 0) {
      return NextResponse.json(
        { error: 'No problems could be parsed', details: errors },
        { status: 400 }
      );
    }
    
    // Generate study plan ID
    const planId = listName.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-');
    
    // Prepare valid problems for Convex
    const validProblems = [];
    const failedProblems: string[] = [];
    
    for (const problemData of problems) {
      // Validate required fields
      const id = problemData.id;
      const title = problemData.title;
      const difficulty = problemData.difficulty;
      
      if (!id || typeof id !== 'string' || id.trim() === '') {
        failedProblems.push(`Skipped problem: missing or invalid id (title: ${title || 'Unknown'})`);
        continue;
      }
      
      if (!title || typeof title !== 'string' || title.trim() === '') {
        failedProblems.push(`Skipped problem: missing or invalid title (id: ${id})`);
        continue;
      }
      
      if (!difficulty || !['Easy', 'Medium', 'Hard'].includes(difficulty as string)) {
        failedProblems.push(`Skipped problem: missing or invalid difficulty (title: ${title})`);
        continue;
      }
      
      try {
        // Use safe defaults for optional fields
        const number = Number(problemData.number) || undefined;
        const category = problemData.category || 'Uncategorized';
        const leetcodeUrl = problemData.leetcodeUrl || `https://leetcode.com/problems/${id}/`;
        
        validProblems.push({
          id: id.trim(),
          number,
          title: title.trim(),
          difficulty: difficulty as 'Easy' | 'Medium' | 'Hard',
          category,
          leetcodeUrl,
        });
      } catch (error) {
        console.error(`Error processing problem ${title}:`, error);
        failedProblems.push(`Error processing: ${title} (id: ${id || 'unknown'})`);
      }
    }
    
    // Batch insert problems to Convex
    let savedProblems: string[] = [];
    if (validProblems.length > 0) {
      try {
        const insertedIds = await convex.mutation(api.problems.batchInsert, {
          userId,
          problems: validProblems
        });
        savedProblems = insertedIds;
      } catch (error) {
        console.error('Batch insert failed:', error);
        return NextResponse.json(
          { error: `Batch insert failed: ${error instanceof Error ? error.message : 'Unknown error'}` },
          { status: 500 }
        );
      }
    }
    
    // Create and save study plan
    let studyPlanSaved = false;
    try {
      await convex.mutation(api.studyPlans.upsert, {
        userId,
        id: planId,
        name: listName,
        totalProblems: problems.length,
        problemIds: problems.map(p => p.id).filter((id): id is string => !!id), // All problem IDs from the import
      });
      studyPlanSaved = true;
    } catch (error) {
      console.error('Failed to save study plan:', error);
      return NextResponse.json(
        { error: 'Failed to save study plan' },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: `Imported ${savedProblems.length} problems`,
      savedCount: savedProblems.length,
      failedCount: failedProblems.length,
      studyPlanSaved,
      failedProblems: failedProblems.length > 0 ? failedProblems : undefined
    });
    
  } catch (error) {
    console.error('Error importing problems:', error);
    return NextResponse.json(
      { error: 'Failed to import problems' },
      { status: 500 }
    );
  }
}