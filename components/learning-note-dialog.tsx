"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Cancel01Icon, FloppyDiskIcon, Delete02Icon, SourceCodeIcon } from "hugeicons-react";
import { toast } from "sonner";

interface LearningNoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  problemId: string;
  problemTitle: string;
  problemType: "leetcode" | "frontend";
  difficulty?: string;
  category?: string;
  problemSets?: string[];
  problemSetNames?: string[];
}

export function LearningNoteDialog({
  open,
  onOpenChange,
  problemId,
  problemTitle,
  problemType,
  difficulty,
  category,
  problemSets,
  problemSetNames,
}: LearningNoteDialogProps) {
  const [content, setContent] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [textareaRef, setTextareaRef] = useState<HTMLTextAreaElement | null>(null);

  // Get existing note
  const existingNote = useQuery(api.learningNotes.getNote, { problemId });
  
  // Mutations
  const saveNote = useMutation(api.learningNotes.saveNote);
  const deleteNote = useMutation(api.learningNotes.deleteNote);

  // Initialize form with existing note data
  useEffect(() => {
    if (existingNote) {
      setContent(existingNote.content);
      setTags(existingNote.tags || []);
    } else {
      setContent("");
      setTags([]);
    }
  }, [existingNote]);

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag();
    } else if (e.key === ',') {
      e.preventDefault();
      addTag();
    }
  };

  const handleSave = async () => {
    if (!content.trim()) {
      toast.error("Please add some content to your note");
      return;
    }

    try {
      setSaving(true);
      await saveNote({
        problemId,
        problemTitle,
        problemType,
        content: content.trim(),
        tags: tags.length > 0 ? tags : undefined,
        difficulty,
        category,
        problemSets,
        problemSetNames,
      });
      toast.success("Learning note saved!");
      onOpenChange(false);
    } catch (error) {
      toast.error("Failed to save note");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!existingNote) return;

    try {
      setDeleting(true);
      await deleteNote({ problemId });
      toast.success("Learning note deleted");
      onOpenChange(false);
    } catch (error) {
      toast.error("Failed to delete note");
    } finally {
      setDeleting(false);
    }
  };

  const handleClose = () => {
    setContent("");
    setTags([]);
    setTagInput("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Learning Note - {problemTitle}
            <Badge variant="outline" className="text-xs">
              {problemType === "leetcode" ? "LeetCode" : "Frontend"}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Content */}
          <div className="space-y-2">
            <Label htmlFor="content">Your Notes</Label>
            <Textarea
              id="content"
              placeholder="What did you learn? Key insights, approaches, patterns...

Use the buttons below to quickly insert code blocks, or write in Markdown:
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

          {/* Tags */}
          <div className="space-y-2">
            <Label htmlFor="tags">Tags (optional)</Label>
            <div className="flex gap-2">
              <Input
                id="tags"
                placeholder="Add tags (press Enter or comma to add)"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleKeyDown}
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addTag}
                disabled={!tagInput.trim()}
              >
                Add
              </Button>
            </div>
            
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                    {tag}
                    <Cancel01Icon 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => removeTag(tag)}
                    />
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-between">
            <div>
              {existingNote && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex items-center gap-2"
                >
                  <Delete02Icon className="h-4 w-4" />
                  {deleting ? "Deleting..." : "Delete Note"}
                </Button>
              )}
            </div>
            
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                <FloppyDiskIcon className="h-4 w-4 mr-2" />
                {saving ? "Saving..." : "Save Note"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}