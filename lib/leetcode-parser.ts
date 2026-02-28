import type { LeetcodeProblem, ParsedProblem } from './leetcode-types';

// Parse markdown table format (like dsa.md)
export function parseMarkdownTable(content: string): ParsedProblem[] {
  const problems: ParsedProblem[] = [];
  const lines = content.split('\n');
  
  let currentCategory = '';
  
  for (const line of lines) {
    const trimmedLine = line.trim();
    
    // Skip empty lines and table headers
    if (!trimmedLine || trimmedLine.startsWith('| :---') || trimmedLine === '| Question | Category | Difficulty | LeetCode Link |') {
      continue;
    }
    
    // Check if this is a category header (bold text in first column)
    if (trimmedLine.includes('**') && trimmedLine.split('|').length >= 2) {
      const parts = trimmedLine.split('|').map(p => p.trim());
      const firstCol = parts[1] || '';
      if (firstCol.includes('**')) {
        currentCategory = firstCol.replace(/\*\*/g, '').trim();
        continue;
      }
    }
    
    // Parse problem row
    if (trimmedLine.startsWith('|')) {
      const parts = trimmedLine.split('|').map(p => p.trim()).filter(p => p);
      
      if (parts.length >= 4) {
        const title = parts[0];
        const category = parts[1] || currentCategory;
        const difficulty = parts[2] as 'Easy' | 'Medium' | 'Hard';
        // Match any URL, not just leetcode.com
        const linkMatch = parts[3].match(/\[Link\]\((https?:\/\/[^)]+)\)/);
        
        if (linkMatch && ['Easy', 'Medium', 'Hard'].includes(difficulty)) {
          const url = linkMatch[1];
          const numberMatch = title.match(/^(\d+)\./); // Extract number from title if present
          const slugMatch = url.match(/\/([^/]+)\/?$/); // Get the last part of URL as slug
          
          problems.push({
            title,
            category: category || currentCategory,
            difficulty,
            leetcodeUrl: url,
            number: numberMatch ? parseInt(numberMatch[1]) : undefined
          });
        }
      }
    }
  }
  
  return problems;
}

// Parse plain text list format
export function parseTextList(content: string): ParsedProblem[] {
  const problems: ParsedProblem[] = [];
  const lines = content.split('\n');
  
  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine) continue;
    
    // Try to match patterns like:
    // 1. Two Sum - Easy
    // Two Sum (Easy)
    // #1 Two Sum [Easy]
    const patterns = [
      /^#?(\d+)\.?\s+(.+?)\s*[-–]\s*(Easy|Medium|Hard)$/i,
      /^#?(\d+)\.?\s+(.+?)\s*\((Easy|Medium|Hard)\)$/i,
      /^#?(\d+)\.?\s+(.+?)\s*\[(Easy|Medium|Hard)\]$/i,
      /^(.+?)\s*[-–]\s*(Easy|Medium|Hard)$/i,
      /^(.+?)\s*\((Easy|Medium|Hard)\)$/i,
      /^(.+?)\s*\[(Easy|Medium|Hard)\]$/i
    ];
    
    for (const pattern of patterns) {
      const match = trimmedLine.match(pattern);
      if (match) {
        let number: number | undefined;
        let title: string;
        let difficulty: string;
        
        if (match.length === 4) {
          // Pattern with number
          number = parseInt(match[1]);
          title = match[2].trim();
          difficulty = match[3];
        } else {
          // Pattern without number
          title = match[1].trim();
          difficulty = match[2];
        }
        
        // Normalize difficulty
        difficulty = difficulty.charAt(0).toUpperCase() + difficulty.slice(1).toLowerCase();
        
        if (['Easy', 'Medium', 'Hard'].includes(difficulty)) {
          // Generate URL from title
          const slug = title.toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-');
          
          problems.push({
            title,
            category: 'Imported',
            difficulty: difficulty as 'Easy' | 'Medium' | 'Hard',
            leetcodeUrl: `https://leetcode.com/problems/${slug}/`,
            number
          });
        }
        break;
      }
    }
  }
  
  return problems;
}

// Parse CSV format
export function parseCSV(content: string): ParsedProblem[] {
  const problems: ParsedProblem[] = [];
  const lines = content.split('\n');
  
  // Skip header if present
  const firstLine = lines[0]?.toLowerCase();
  const hasHeader = firstLine?.includes('title') || firstLine?.includes('problem') || firstLine?.includes('name');
  const startIndex = hasHeader ? 1 : 0;
  
  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    // Simple CSV parsing (handles quoted values)
    const parts: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let j = 0; j < line.length; j++) {
      const char = line[j];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        parts.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    parts.push(current.trim());
    
    // Try to identify columns
    if (parts.length >= 2) {
      let title = '';
      let difficulty: 'Easy' | 'Medium' | 'Hard' = 'Medium';
      let category = 'Imported';
      let number: number | undefined;
      
      // Common formats:
      // number, title, difficulty, category
      // title, difficulty
      // number, title, difficulty
      
      if (parts.length >= 3 && /^\d+$/.test(parts[0])) {
        // Starts with number
        number = parseInt(parts[0]);
        title = parts[1];
        const diffCandidate = parts[2];
        if (['Easy', 'Medium', 'Hard'].includes(diffCandidate)) {
          difficulty = diffCandidate as 'Easy' | 'Medium' | 'Hard';
        }
        if (parts[3]) {
          category = parts[3];
        }
      } else {
        // No number or number not first
        title = parts[0];
        const diffCandidate = parts[1];
        if (['Easy', 'Medium', 'Hard'].includes(diffCandidate)) {
          difficulty = diffCandidate as 'Easy' | 'Medium' | 'Hard';
        }
        if (parts[2]) {
          category = parts[2];
        }
      }
      
      if (title) {
        const slug = title.toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-');
        
        problems.push({
          title,
          category,
          difficulty,
          leetcodeUrl: `https://leetcode.com/problems/${slug}/`,
          number
        });
      }
    }
  }
  
  return problems;
}

// Main parser function
export function parseLeetcodeList(content: string, format: 'markdown' | 'text' | 'csv' | 'auto' = 'auto'): ParsedProblem[] {
  if (format === 'auto') {
    // Try to detect format
    if (content.includes('| Question') || content.includes('|---|') || content.includes('| :---')) {
      format = 'markdown';
    } else if (content.includes(',') && (content.match(/,/g) || []).length > content.split('\n').length) {
      format = 'csv';
    } else {
      format = 'text';
    }
  }
  
  switch (format) {
    case 'markdown':
      return parseMarkdownTable(content);
    case 'csv':
      return parseCSV(content);
    case 'text':
    default:
      return parseTextList(content);
  }
}

// Convert parsed problems to LeetcodeProblem format
export function convertToLeetcodeProblems(parsed: ParsedProblem[]): Partial<LeetcodeProblem>[] {
  return parsed.map(p => {
    // Extract stable slug from leetcodeUrl when present
    let id: string;
    if (p.leetcodeUrl) {
      const urlPath = new URL(p.leetcodeUrl).pathname;
      const segments = urlPath.split('/').filter(segment => segment.length > 0);
      const lastSegment = segments[segments.length - 1];
      if (lastSegment) {
        id = lastSegment.toLowerCase()
          .replace(/[^a-z0-9-]/g, '')
          .replace(/--+/g, '-')
          .replace(/^-|-$/g, '');
      } else {
        // Fallback to title slug
        id = p.title.toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-');
      }
    } else {
      // Fallback to title slug when no URL
      id = p.title.toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-');
    }
    
    const result: Partial<LeetcodeProblem> = {
      id,
      title: p.title,
      difficulty: p.difficulty as 'Easy' | 'Medium' | 'Hard',
      category: p.category,
      leetcodeUrl: p.leetcodeUrl,
      status: 'not-started'
    };
    
    // Only include number when defined
    if (p.number !== undefined) {
      result.number = p.number;
    }
    
    return result;
  });
}

// Import from file content
export async function importFromFile(
  content: string,
  format: 'markdown' | 'text' | 'csv' | 'auto' = 'auto'
): Promise<{ problems: Partial<LeetcodeProblem>[]; errors: string[] }> {
  const errors: string[] = [];
  
  try {
    const parsed = parseLeetcodeList(content, format);
    
    if (parsed.length === 0) {
      errors.push('No problems could be parsed from the provided content');
      return { problems: [], errors };
    }
    
    const problems = convertToLeetcodeProblems(parsed);
    
    return { problems, errors };
  } catch (error) {
    errors.push(`Failed to parse content: ${error}`);
    return { problems: [], errors };
  }
}

// Known study plan mappings
export const KNOWN_STUDY_PLANS: Record<string, { name: string; id: string }> = {
  'leetcode-75': { name: 'LeetCode 75', id: 'leetcode-75' },
  'top-interview-150': { name: 'Top Interview 150', id: 'top-150' },
  '30-days-of-javascript': { name: '30 Days of JavaScript', id: '30-days-js' },
  'neetcode-150': { name: 'NeetCode 150', id: 'neetcode-150' },
  'blind-75': { name: 'Blind 75', id: 'blind-75' }
};

// Extract study plan from URL
export function extractStudyPlanFromUrl(url: string): { id: string; name: string } | null {
  const patterns = [
    /leetcode\.com\/studyplan\/([^/]+)/,
    /leetcode\.com\/explore\/([^/]+)/,
    /leetcode\.com\/list\/([^/]+)/
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      const planId = match[1];
      const known = KNOWN_STUDY_PLANS[planId];
      if (known) {
        return known;
      }
      
      // Generate name from ID
      const name = planId
        .replace(/-/g, ' ')
        .replace(/\b\w/g, c => c.toUpperCase());
      
      return { id: planId, name };
    }
  }
  
  return null;
}