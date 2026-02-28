"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Cancel01Icon, AlertCircleIcon } from "hugeicons-react";
import { toast } from "sonner";

type Course = {
  _id: Id<"courses">;
  title: string;
  url: string;
  platform?: string;
  lastProgressAt?: string;
  progressDates?: string[];
  totalSessions?: number;
  isCompleted?: boolean;
  completedAt?: string;
  currentLesson?: string;
  tags?: string[];
  notes?: string;
  priority?: string;
  createdAt: string;
  updatedAt: string;
};

interface EditCourseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  course: Course;
}

export function EditCourseDialog({ open, onOpenChange, course }: EditCourseDialogProps) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [platform, setPlatform] = useState("");
  const [priority, setPriority] = useState("medium");
  const [currentLesson, setCurrentLesson] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredSuggestions, setFilteredSuggestions] = useState<string[]>([]);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);

  const updateCourse = useMutation(api.courses.updateCourse);
  const markProgress = useMutation(api.courses.markProgress);
  const allTags = useQuery(api.courses.getAllTags);

  // Initialize form with course data
  useEffect(() => {
    if (course) {
      setTitle(course.title);
      setUrl(course.url);
      setPlatform(course.platform || "");
      setPriority(course.priority || "medium");
      setCurrentLesson(course.currentLesson || "");
      setTags(course.tags || []);
      setNotes(course.notes || "");
    }
  }, [course]);

  // Filter suggestions based on input
  useEffect(() => {
    if (tagInput && allTags) {
      const filtered = allTags
        .filter(tag => 
          tag.toLowerCase().includes(tagInput.toLowerCase()) && 
          !tags.includes(tag)
        )
        .slice(0, 5); // Show max 5 suggestions
      setFilteredSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
      setSelectedSuggestionIndex(-1); // Reset selection when suggestions change
    } else {
      setShowSuggestions(false);
      setFilteredSuggestions([]);
      setSelectedSuggestionIndex(-1);
    }
  }, [tagInput, allTags, tags]);

  const handleTagInputChange = (value: string) => {
    setTagInput(value);
  };

  const selectSuggestion = (suggestion: string) => {
    if (!tags.includes(suggestion)) {
      setTags([...tags, suggestion]);
    }
    setTagInput("");
    setShowSuggestions(false);
  };

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
      setShowSuggestions(false);
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (showSuggestions && selectedSuggestionIndex >= 0) {
        selectSuggestion(filteredSuggestions[selectedSuggestionIndex]);
      } else {
        addTag();
      }
    } else if (e.key === ',') {
      e.preventDefault();
      addTag();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (showSuggestions) {
        setSelectedSuggestionIndex(prev => 
          prev < filteredSuggestions.length - 1 ? prev + 1 : prev
        );
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (showSuggestions) {
        setSelectedSuggestionIndex(prev => prev > 0 ? prev - 1 : -1);
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setSelectedSuggestionIndex(-1);
    }
  };

  const handleMarkProgressWithLesson = async () => {
    try {
      await markProgress({
        courseId: course._id,
        lesson: currentLesson || undefined,
      });
      toast.success("Progress marked for today!");
    } catch (error) {
      toast.error("Failed to mark progress");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim() || !url.trim()) {
      toast.error("Please provide both a title and URL");
      return;
    }

    try {
      setLoading(true);
      
      await updateCourse({
        courseId: course._id,
        title: title.trim(),
        url: url.trim(),
        platform: platform || undefined,
        priority,
        currentLesson: currentLesson.trim() || undefined,
        tags: tags.length > 0 ? tags : undefined,
        notes: notes.trim() || undefined,
      });

      toast.success("Course updated successfully!");
      onOpenChange(false);
    } catch (error) {
      toast.error("Failed to update course. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Check if course was already marked today
  const isActiveToday = () => {
    if (!course.progressDates) return false;
    const today = new Date().toISOString().split('T')[0];
    return course.progressDates.includes(today);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Edit Course</DialogTitle>
          <DialogDescription>
            Update your course details and track your progress.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Course Title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="url">Course URL *</Label>
            <Input
              id="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="platform">Platform</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger>
                  <SelectValue placeholder="Select platform" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Udemy">Udemy</SelectItem>
                  <SelectItem value="Coursera">Coursera</SelectItem>
                  <SelectItem value="Frontend Masters">Frontend Masters</SelectItem>
                  <SelectItem value="Pluralsight">Pluralsight</SelectItem>
                  <SelectItem value="Egghead">Egghead</SelectItem>
                  <SelectItem value="YouTube">YouTube</SelectItem>
                  <SelectItem value="LinkedIn Learning">LinkedIn Learning</SelectItem>
                  <SelectItem value="Skillshare">Skillshare</SelectItem>
                  <SelectItem value="MasterClass">MasterClass</SelectItem>
                  <SelectItem value="edX">edX</SelectItem>
                  <SelectItem value="Khan Academy">Khan Academy</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="currentLesson">Current Lesson/Module</Label>
            <div className="flex gap-2">
              <Input
                id="currentLesson"
                placeholder="e.g., Section 3: React Hooks"
                value={currentLesson}
                onChange={(e) => setCurrentLesson(e.target.value)}
                className="flex-1"
              />
              {!course.isCompleted && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleMarkProgressWithLesson}
                  disabled={isActiveToday()}
                >
                  {isActiveToday() ? "Done Today" : "Mark Progress"}
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Optional: Track which lesson or module you&apos;re currently on
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="tags">Tags</Label>
            <div className="relative">
              <div className="flex gap-2">
                <Input
                  id="tags"
                  placeholder="Add tags (press Enter or comma to add)"
                  value={tagInput}
                  onChange={(e) => handleTagInputChange(e.target.value)}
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
              
              {/* Tag Suggestions Dropdown */}
              {showSuggestions && (
                <div className="absolute z-10 w-full mt-1 bg-background border border-border rounded-md shadow-lg max-h-48 overflow-y-auto">
                  {filteredSuggestions.map((suggestion, index) => (
                    <button
                      key={suggestion}
                      type="button"
                      className={`w-full px-3 py-2 text-left text-sm transition-colors ${
                        index === selectedSuggestionIndex 
                          ? 'bg-muted' 
                          : 'hover:bg-muted'
                      }`}
                      onClick={() => selectSuggestion(suggestion)}
                      onMouseEnter={() => setSelectedSuggestionIndex(index)}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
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

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Optional notes about this course..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          {course.lastProgressAt && (
            <div className="rounded-lg bg-muted p-3 flex items-start gap-2">
              <AlertCircleIcon className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <div className="text-xs text-muted-foreground space-y-1">
                <p>
                  Total sessions: <span className="font-medium">{course.totalSessions || 0}</span>
                </p>
                <p>
                  Last progress: <span className="font-medium">
                    {new Date(course.lastProgressAt).toLocaleDateString()}
                  </span>
                </p>
                {course.isCompleted && course.completedAt && (
                  <p>
                    Completed: <span className="font-medium">
                      {new Date(course.completedAt).toLocaleDateString()}
                    </span>
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Updating..." : "Update Course"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}