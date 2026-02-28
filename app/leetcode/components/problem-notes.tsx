"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NotebookIcon, FloppyDiskIcon, Cancel01Icon, Add01Icon } from "hugeicons-react";
import { toast } from "sonner";

interface ProblemNotesProps {
  problemId: string;
  initialNotes?: string;
  className?: string;
}

export function ProblemNotes({ problemId, initialNotes = "", className = "" }: ProblemNotesProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [notes, setNotes] = useState(initialNotes);
  const [isSaving, setIsSaving] = useState(false);
  
  const updateNotes = useMutation(api.problems.updateNotes);
  
  const handleSave = async () => {
    if (notes.trim() === initialNotes.trim()) {
      setIsEditing(false);
      return;
    }
    
    setIsSaving(true);
    try {
      await updateNotes({
        userId: "global",
        problemId,
        notes: notes.trim(),
      });
      
      toast.success("Notes saved successfully!");
      setIsEditing(false);
    } catch (error) {
      console.error("Failed to save notes:", error);
      toast.error("Failed to save notes");
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleCancel = () => {
    setNotes(initialNotes);
    setIsEditing(false);
  };
  
  const hasNotes = initialNotes && initialNotes.trim().length > 0;
  
  if (!isEditing && !hasNotes) {
    return (
      <button
        onClick={() => setIsEditing(true)}
        className={`flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors ${className}`}
      >
        <Add01Icon className="w-3 h-3" />
        Add learning notes
      </button>
    );
  }
  
  if (!isEditing) {
    return (
      <div className={`space-y-2 ${className}`}>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            <NotebookIcon className="w-3 h-3 mr-1" />
            Learning Notes
          </Badge>
          <button
            onClick={() => setIsEditing(true)}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Edit
          </button>
        </div>
        <div className="text-sm bg-muted/50 rounded-lg p-3 border border-border">
          <div className="whitespace-pre-wrap">{initialNotes}</div>
        </div>
      </div>
    );
  }
  
  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center justify-between">
        <Badge variant="outline" className="text-xs">
          <NotebookIcon className="w-3 h-3 mr-1" />
          Learning Notes
        </Badge>
        <div className="flex items-center gap-1">
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="btn-primary btn-xs"
            size="sm"
          >
            <FloppyDiskIcon className="w-3 h-3 mr-1" />
            {isSaving ? "Saving..." : "Save"}
          </Button>
          <Button
            onClick={handleCancel}
            disabled={isSaving}
            className="btn-ghost btn-xs"
            size="sm"
          >
            <Cancel01Icon className="w-3 h-3" />
          </Button>
        </div>
      </div>
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="What did you learn from solving this problem? Key insights, patterns, edge cases, etc..."
        className="w-full p-3 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent resize-vertical"
        rows={4}
      />
    </div>
  );
}