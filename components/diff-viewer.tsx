"use client"

import { useMemo } from "react"
import { cn } from "@/lib/utils"

interface DiffChange {
  type: "addition" | "deletion" | "unchanged"
  text: string
  lineNumber?: number
}

interface DiffViewerProps {
  originalText: string
  rewrittenText: string
  className?: string
}

export function DiffViewer({ originalText, rewrittenText, className }: DiffViewerProps) {
  const diffChanges = useMemo(() => {
    return generateInlineDiff(originalText, rewrittenText)
  }, [originalText, rewrittenText])

  return (
    <div className={cn("rounded-md border bg-background overflow-auto", className)}>
      <div className="p-4">
        <pre className="whitespace-pre-wrap font-mono text-sm leading-relaxed">
          {diffChanges.map((change, index) => (
            <span
              key={index}
              className={cn(
                "inline",
                change.type === "addition" && "bg-green-100 text-green-800 font-mono",
                change.type === "deletion" && "bg-red-100 text-red-800 line-through font-mono",
                change.type === "unchanged" && "text-foreground",
              )}
            >
              {change.text}
            </span>
          ))}
        </pre>
      </div>
    </div>
  )
}

function generateInlineDiff(original: string, rewritten: string): DiffChange[] {
  const originalWords = original.split(/(\s+)/)
  const rewrittenWords = rewritten.split(/(\s+)/)

  const changes: DiffChange[] = []
  let originalIndex = 0
  let rewrittenIndex = 0

  while (originalIndex < originalWords.length || rewrittenIndex < rewrittenWords.length) {
    const originalWord = originalWords[originalIndex]
    const rewrittenWord = rewrittenWords[rewrittenIndex]

    if (originalWord === rewrittenWord) {
      // Words match - unchanged
      changes.push({ type: "unchanged", text: originalWord })
      originalIndex++
      rewrittenIndex++
    } else {
      // Look ahead to find matching words
      const originalLookAhead = findNextMatch(originalWords, originalIndex, rewrittenWord)
      const rewrittenLookAhead = findNextMatch(rewrittenWords, rewrittenIndex, originalWord)

      if (originalLookAhead !== -1 && (rewrittenLookAhead === -1 || originalLookAhead <= rewrittenLookAhead)) {
        // Found rewritten word in original - mark as deletion
        for (let i = originalIndex; i < originalLookAhead; i++) {
          changes.push({ type: "deletion", text: originalWords[i] })
        }
        originalIndex = originalLookAhead
      } else if (rewrittenLookAhead !== -1) {
        // Found original word in rewritten - mark as addition
        for (let i = rewrittenIndex; i < rewrittenLookAhead; i++) {
          changes.push({ type: "addition", text: rewrittenWords[i] })
        }
        rewrittenIndex = rewrittenLookAhead
      } else {
        // No match found - treat as replacement (show deletion then addition)
        if (originalWord) {
          changes.push({ type: "deletion", text: originalWord })
          originalIndex++
        }
        if (rewrittenWord) {
          changes.push({ type: "addition", text: rewrittenWord })
          rewrittenIndex++
        }
      }
    }
  }

  return changes
}

function findNextMatch(words: string[], startIndex: number, target: string): number {
  for (let i = startIndex; i < words.length; i++) {
    if (words[i] === target) {
      return i
    }
  }
  return -1
}