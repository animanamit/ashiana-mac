"use client";

import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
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

interface AddCourseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Helper function to extract title from URL
function extractTitleFromUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();
    
    // Udemy: Extract from pathname
    if (hostname.includes('udemy.com')) {
      const match = urlObj.pathname.match(/\/course\/([^\/]+)/);
      if (match) {
        return match[1].split('-').map(word => 
          word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');
      }
    }
    
    // Coursera: Extract from pathname or search params
    if (hostname.includes('coursera.org')) {
      const match = urlObj.pathname.match(/\/learn\/([^\/]+)/);
      if (match) {
        return match[1].split('-').map(word => 
          word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');
      }
    }
    
    // Frontend Masters: Extract from pathname
    if (hostname.includes('frontendmasters.com')) {
      const match = urlObj.pathname.match(/\/courses\/([^\/]+)/);
      if (match) {
        return match[1].split('-').map(word => 
          word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');
      }
    }
    
    // YouTube: Try to extract from URL params or pathname
    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) {
      const title = urlObj.searchParams.get('v') ? 'YouTube Video' : 'YouTube Course';
      return title;
    }
    
    // Default: Use hostname
    return hostname.replace('www.', '').split('.')[0].charAt(0).toUpperCase() + 
           hostname.replace('www.', '').split('.')[0].slice(1) + ' Course';
  } catch {
    return 'New Course';
  }
}

export function AddCourseDialog({ open, onOpenChange }: AddCourseDialogProps) {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState("");
  const [priority, setPriority] = useState("medium");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredSuggestions, setFilteredSuggestions] = useState<string[]>([]);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);

  const addCourse = useMutation(api.courses.addCourse);
  const allTags = useQuery(api.courses.getAllTags);

  const handleUrlChange = (newUrl: string) => {
    setUrl(newUrl);
    if (newUrl && !title) {
      const extractedTitle = extractTitleFromUrl(newUrl);
      setTitle(extractedTitle);
    }
  };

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim() || !url.trim()) {
      toast.error("Please provide both a title and URL");
      return;
    }

    try {
      setLoading(true);
      await addCourse({
        title: title.trim(),
        url: url.trim(),
        platform: platform || undefined,
        priority,
        tags: tags.length > 0 ? tags : undefined,
        notes: notes.trim() || undefined,
      });

      toast.success("Course added successfully!");
      
      // Reset form
      setUrl("");
      setTitle("");
      setPlatform("");
      setPriority("medium");
      setTags([]);
      setTagInput("");
      setNotes("");
      setShowSuggestions(false);
      onOpenChange(false);
    } catch (error) {
      toast.error("Failed to add course. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add New Course</DialogTitle>
          <DialogDescription>
            Add a course to track your daily learning progress.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="url">Course URL *</Label>
            <Input
              id="url"
              placeholder="https://www.udemy.com/course/..."
              value={url}
              onChange={(e) => handleUrlChange(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">Course Title *</Label>
            <Input
              id="title"
              placeholder="React Complete Guide"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="platform">Platform</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger>
                  <SelectValue placeholder="Auto-detect" />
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

          <div className="rounded-lg bg-muted p-3 flex items-start gap-2">
            <AlertCircleIcon className="h-4 w-4 mt-0.5 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">
              You&apos;ll be able to mark daily progress on this course after adding it.
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Adding..." : "Add Course"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}