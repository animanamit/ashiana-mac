"use client";

import { useState, useEffect } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { FloppyDiskIcon, SourceCodeIcon } from "hugeicons-react";
import { toast } from "sonner";

const difficultyColors = {
  Easy: "badge-easy",
  Medium: "badge-medium", 
  Hard: "badge-hard",
};

interface SimpleNoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  problemId: string;
  problemTitle: string;
  problemType: "leetcode";
  difficulty?: string;
  category?: string;
  problemSets?: string[];
  problemSetNames?: string[];
  currentNotes?: string;
}

export function SimpleNoteDialog({
  open,
  onOpenChange,
  problemId,
  problemTitle,
  problemType,
  difficulty,
  category,
  problemSets,
  problemSetNames,
  currentNotes = "",
}: SimpleNoteDialogProps) {
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [textareaRef, setTextareaRef] = useState<HTMLTextAreaElement | null>(null);

  // Mutations
  const updateLeetcodeNotes = useMutation(api.problems.updateNotes);

  // Initialize form with current notes
  useEffect(() => {
    if (open) {
      setContent(currentNotes || "");
    }
  }, [open, currentNotes]);

  const handleSave = async () => {
    try {
      setSaving(true);
      
      await updateLeetcodeNotes({
        userId: "global", // Required for compatibility
        problemId,
        notes: content.trim(),
      });
      
      toast.success("Notes saved!");
      onOpenChange(false);
    } catch (error) {
      toast.error("Failed to save notes");
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setContent("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Learning Note - {problemTitle}
            <Badge variant="outline" className="text-xs">
              LeetCode
            </Badge>
            {difficulty && (
              <Badge 
                className={difficultyColors[difficulty as keyof typeof difficultyColors] || 'badge-default'}
              >
                {difficulty}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Problem Info */}
          {(category || (problemSetNames && problemSetNames.length > 0)) && (
            <div className="space-y-2">
              {category && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Category: </span>
                  <span>{category}</span>
                </div>
              )}
              {problemSetNames && problemSetNames.length > 0 && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Problem Sets: </span>
                  <span>{problemSetNames.join(", ")}</span>
                </div>
              )}
            </div>
          )}

          {/* Content */}
          <div className="space-y-2">
            <Textarea
              placeholder="What did you learn? Key insights, approaches, patterns...

Use Markdown for formatting:
- **bold text**, *italic text*
- `inline code`
- [links](https://example.com)
- Lists, headings, and more!"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={16}
              className="resize-none font-mono text-xs"
              ref={setTextareaRef}
            />
            
            {/* Quick Insert Buttons */}
            <div className="flex gap-2 mt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (textareaRef) {
                    const cursorPos = textareaRef.selectionStart;
                    const textBefore = content.substring(0, cursorPos);
                    const textAfter = content.substring(textareaRef.selectionEnd);
                    const jsSnippet = '```javascript\n\n```';
                    const newContent = textBefore + jsSnippet + textAfter;
                    setContent(newContent);
                    
                    // Focus and position cursor inside the code block
                    setTimeout(() => {
                      if (textareaRef) {
                        textareaRef.focus();
                        const newCursorPos = cursorPos + '```javascript\n'.length;
                        textareaRef.setSelectionRange(newCursorPos, newCursorPos);
                      }
                    }, 0);
                  }
                }}
                className="flex items-center gap-1 text-xs"
              >
                <SourceCodeIcon className="h-3 w-3" />
                Insert JavaScript
              </Button>
              
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (textareaRef) {
                    const cursorPos = textareaRef.selectionStart;
                    const textBefore = content.substring(0, cursorPos);
                    const textAfter = content.substring(textareaRef.selectionEnd);
                    const codeSnippet = '`inline code`';
                    const newContent = textBefore + codeSnippet + textAfter;
                    setContent(newContent);
                    
                    // Focus and select the "inline code" text
                    setTimeout(() => {
                      if (textareaRef) {
                        textareaRef.focus();
                        const startPos = cursorPos + 1; // After opening backtick
                        const endPos = startPos + 'inline code'.length;
                        textareaRef.setSelectionRange(startPos, endPos);
                      }
                    }, 0);
                  }
                }}
                className="text-xs"
              >
                Inline Code
              </Button>
              
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (textareaRef) {
                    const cursorPos = textareaRef.selectionStart;
                    const textBefore = content.substring(0, cursorPos);
                    const textAfter = content.substring(textareaRef.selectionEnd);
                    const boldText = '**bold text**';
                    const newContent = textBefore + boldText + textAfter;
                    setContent(newContent);
                    
                    // Focus and select the "bold text" text
                    setTimeout(() => {
                      if (textareaRef) {
                        textareaRef.focus();
                        const startPos = cursorPos + 2; // After opening **
                        const endPos = startPos + 'bold text'.length;
                        textareaRef.setSelectionRange(startPos, endPos);
                      }
                    }, 0);
                  }
                }}
                className="text-xs"
              >
                **Bold**
              </Button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              <FloppyDiskIcon className="h-4 w-4 mr-2" />
              {saving ? "Saving..." : "Save Notes"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}