"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import type { LeetcodeProblem, LeetcodeStatus } from "@/lib/leetcode-types";
import { isLeetcodeStatus } from "@/lib/leetcode-types";

interface SolutionModalProps {
  problem: LeetcodeProblem | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (problemId: string, updates: { notes?: string; status?: LeetcodeStatus }) => Promise<void>;
}

export const SolutionModal = ({ problem, isOpen, onClose, onSave }: SolutionModalProps) => {
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<LeetcodeStatus>('not-started');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (problem) {
      setNotes(problem.notes || "");
      setStatus(isLeetcodeStatus(problem.status) ? problem.status : 'not-started');
    }
  }, [problem]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleSave = async () => {
    if (!problem) return;
    
    setSaving(true);
    try {
      await onSave(problem.id, {
        notes,
        status
      });
      toast.success("Solution saved successfully!");
      onClose();
    } catch (error) {
      toast.error("Failed to save solution");
    } finally {
      setSaving(false);
    }
  };

  const getDifficultyColor = (difficulty: LeetcodeProblem['difficulty']) => {
    switch (difficulty) {
      case 'Easy': return 'text-green-600';
      case 'Medium': return 'text-yellow-600';
      case 'Hard': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  if (!isOpen || !problem) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="solution-modal-title"
    >
      <div className="bg-white rounded-lg w-full max-w-4xl h-[80vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b">
          <div className="flex justify-between items-start">
            <div>
              <h2 id="solution-modal-title" className="text-xl font-bold">{problem.title}</h2>
              <div className="flex items-center gap-4 mt-2 text-sm">
                <span>#{problem.number}</span>
                <span className={`font-medium ${getDifficultyColor(problem.difficulty)}`}>
                  {problem.difficulty}
                </span>
                <span className="text-gray-600">{problem.category}</span>
                <a 
                  href={problem.leetcodeUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  View on LeetCode →
                </a>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Select value={status} onValueChange={(value) => setStatus(isLeetcodeStatus(value) ? value : 'not-started')}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="not-started">Not Started</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </div>


        {/* Content */}
        <div className="flex-1 p-6">
          <div className="h-full">
            <label className="block text-sm font-medium mb-2">
              Notes & Approach
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe your approach, key insights, time/space complexity, edge cases, etc..."
              className="w-full h-full p-3 border rounded-md resize-none focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t bg-gray-50">
          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-600">
              {problem.completedAt && (
                <span>Completed: {new Date(problem.completedAt).toLocaleDateString()}</span>
              )}
              {problem.lastAttemptedAt && !problem.completedAt && (
                <span>Last attempted: {new Date(problem.lastAttemptedAt).toLocaleDateString()}</span>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};