import { NextRequest, NextResponse } from 'next/server';
import { importFromFile } from '@/lib/leetcode-parser';
import { ConvexHttpClient } from "convex/browser";
import type { LeetcodeProblem, StudyPlan } from '@/lib/leetcode-types';
import { api } from "@/convex/_generated/api";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

// POST /api/leetcode/import-batch - Import problems in batches to avoid timeout
export async function POST(request: NextRequest) {
  try {
    const { type, content, listName, userId, batchIndex = 0, batchSize = 20, sessionId } = await request.json();
    
    if (!userId || !content) {
      return NextResponse.json(
        { error: 'userId and content are required' },
        { status: 400 }
      );
    }
    
    // Parse the content only on first batch
    let problems: any[] = [];
    let errors: string[] = [];
    
    if (batchIndex === 0) {
      console.log(`[Import-Batch] Starting new import session for ${listName}`);
      const format = type === 'markdown' ? 'markdown' : 
                     type === 'csv' ? 'csv' : 
                     type === 'text' ? 'text' : 'auto';
      
      const parseResult = await importFromFile(content, format);
      problems = parseResult.problems;
      errors = parseResult.errors;
      
      if (problems.length === 0) {
        return NextResponse.json(
          { error: 'No problems could be parsed', details: errors },
          { status: 400 }
        );
      }
    } else {
      // Re-parse for subsequent batches (lightweight since parsing is fast)
      const format = type === 'markdown' ? 'markdown' : 
                     type === 'csv' ? 'csv' : 
                     type === 'text' ? 'text' : 'auto';
      
      const parseResult = await importFromFile(content, format);
      problems = parseResult.problems;
      errors = parseResult.errors;
    }
    
    // Calculate batch
    const startIndex = batchIndex * batchSize;
    const endIndex = Math.min(startIndex + batchSize, problems.length);
    const batchProblems = problems.slice(startIndex, endIndex);
    const isLastBatch = endIndex >= problems.length;
    
    console.log(`[Import-Batch] Processing batch ${batchIndex}: problems ${startIndex}-${endIndex} of ${problems.length}`);
    
    // Process current batch with Convex
    const validProblems = [];
    const failedProblems: string[] = [];
    
    for (const problemData of batchProblems) {
      try {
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
        console.error(`Error processing problem ${problemData.title}:`, error);
        failedProblems.push(`Error processing: ${problemData.title} (id: ${problemData.id || 'unknown'})`);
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
        failedProblems.push(`Batch insert failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
    
    // If this is the last batch, create the study plan
    let studyPlanSaved = false;
    if (isLastBatch) {
      // Validate listName before using it
      if (!listName || typeof listName !== 'string' || listName.trim() === '') {
        console.error('[Import-Batch] Invalid listName:', listName);
        return NextResponse.json(
          { error: 'Invalid or missing list name' },
          { status: 400 }
        );
      }

      const normalizedListName = listName.trim();
      console.log(`[Import-Batch] Creating study plan for ${normalizedListName}`);
      
      const planId = normalizedListName.toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-') || 'untitled-plan';
      
      try {
        await convex.mutation(api.studyPlans.upsert, {
          userId,
          id: planId,
          name: normalizedListName,
          totalProblems: problems.length,
          problemIds: problems.map(p => p.id).filter(id => id), // All problem IDs from the import
        });
        studyPlanSaved = true;
      } catch (error) {
        console.error('Failed to save study plan:', error);
        studyPlanSaved = false;
      }
    }
    
    return NextResponse.json({
      batchIndex,
      batchSize: batchProblems.length,
      totalProblems: problems.length,
      processedSoFar: endIndex,
      savedInBatch: savedProblems.length,
      failedInBatch: failedProblems.length,
      isLastBatch,
      studyPlanSaved,
      hasMoreBatches: !isLastBatch,
      nextBatchIndex: isLastBatch ? null : batchIndex + 1,
      errors: failedProblems,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('[Import-Batch] Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Import failed' },
      { status: 500 }
    );
  }
}