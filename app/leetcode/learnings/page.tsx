"use client";

import { useState, useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import dynamic from "next/dynamic";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  NotebookIcon,
  LinkSquare01Icon,
  Calendar01Icon,
  Edit01Icon,
  Search01Icon,
  Cancel01Icon,
} from "hugeicons-react";
import Link from "next/link";
import { SimpleNoteDialog } from "@/components/simple-note-dialog";

// Lazy load heavy components
const MarkdownRenderer = dynamic(
  () =>
    import("@/components/markdown-renderer").then((mod) => ({
      default: mod.MarkdownRenderer,
    })),
  {
    loading: () => <div className="animate-pulse bg-muted/30 rounded h-20" />,
    ssr: false,
  }
);

export default function LearningsPage() {
  // Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [filterByDifficulty, setFilterByDifficulty] = useState("");
  const [filterByCategory, setFilterByCategory] = useState("");
  const [filterByProblemSet, setFilterByProblemSet] = useState("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [allProblems, setAllProblems] = useState<any[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Edit dialog state
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedProblemForEdit, setSelectedProblemForEdit] = useState<{
    id: string;
    title: string;
    difficulty?: string;
    category?: string;
    problemSets?: string[];
    problemSetNames?: string[];
  } | null>(null);

  // Optimized server-side queries
  const filteredResult = useQuery(api.problems.getFilteredProblemsWithNotes, {
    searchQuery: searchQuery || undefined,
    difficulty: filterByDifficulty || undefined,
    category: filterByCategory || undefined,
    problemSetId: filterByProblemSet || undefined,
    limit: 20,
    cursor: cursor || undefined,
  });

  const filterOptions = useQuery(api.problems.getFilterOptions);
  const weeklyStats = useQuery(api.problems.getWeeklyLearningStats);
  const studyPlans = useQuery(api.studyPlans.getAll) || [];

  // Reset pagination when filters change
  useEffect(() => {
    setCursor(null);
    setAllProblems([]);
  }, [searchQuery, filterByDifficulty, filterByCategory, filterByProblemSet]);

  // Update problems list when new data arrives
  useEffect(() => {
    if (filteredResult) {
      if (cursor === null) {
        setAllProblems(filteredResult.problems);
        setIsLoadingMore(false);
        return;
      }

      let appended = false;
      setAllProblems((prev) => {
        const existingIds = new Set(prev.map((p) => p._id));
        const next = filteredResult.problems.filter(
          (problem) => !existingIds.has(problem._id)
        );

        if (next.length === 0) {
          return prev;
        }

        appended = true;
        return [...prev, ...next];
      });

      if (appended || filteredResult.hasMore === false) {
        setIsLoadingMore(false);
      }
    }
  }, [filteredResult, cursor]);

  // Helper function to get study plan names from problem sets
  const getStudyPlanNames = (problemSets: string[] | undefined) => {
    if (!problemSets || !studyPlans) return [];

    return problemSets
      .map((planId) => {
        const plan = studyPlans.find((sp) => sp.id === planId);
        return plan?.name;
      })
      .filter(Boolean) as string[];
  };

  // Load more function
  const loadMore = () => {
    if (
      filteredResult?.hasMore &&
      filteredResult?.nextCursor &&
      !isLoadingMore
    ) {
      setIsLoadingMore(true);
      setCursor(filteredResult.nextCursor);
    }
  };

  const handleEditNote = (problem: any) => {
    const planNames = getStudyPlanNames(problem.problemSets);
    setSelectedProblemForEdit({
      id: problem._id,
      title: problem.title,
      difficulty: problem.difficulty,
      category: problem.category,
      problemSets: problem.problemSets,
      problemSetNames: planNames,
    });
    setEditDialogOpen(true);
  };

  if (!filteredResult || !filterOptions) {
    return null;
  }
  // Optimized data access
  const filteredProblems = allProblems;
  const totalCount = filteredResult?.totalCount || 0;
  const hasMore = filteredResult?.hasMore || false;

  return (
    <div className="space-y-6">
      {/* Stats - Mobile optimized: 2 cols on phone, 4 on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            {searchQuery ||
            filterByDifficulty ||
            filterByCategory ||
            filterByProblemSet
              ? "Filtered Results"
              : "Total Learnings"}
          </p>
          <p className={`text-3xl font-light tracking-tight `}>
            {filteredProblems.length}
            {(searchQuery ||
              filterByDifficulty ||
              filterByCategory ||
              filterByProblemSet) && (
              <span className="text-sm text-muted-foreground">
                /{totalCount}
              </span>
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            {searchQuery ||
            filterByDifficulty ||
            filterByCategory ||
            filterByProblemSet
              ? "Matching notes"
              : "Learning notes saved"}
          </p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            This Week
          </p>
          <p className={`text-3xl font-light tracking-tight `}>
            {weeklyStats?.thisWeekLearnings || 0}
          </p>
          <p className="text-xs text-muted-foreground">Recent notes</p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Categories
          </p>
          <p className={`text-3xl font-light tracking-tight `}>
            {filterOptions.categories.length}
          </p>
          <p className="text-xs text-muted-foreground">Unique types</p>
        </div>

        <div className="space-y-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Difficulties
          </p>
          <p className={`text-3xl font-light tracking-tight `}>
            {filterOptions.difficulties.length}
          </p>
          <p className="text-xs text-muted-foreground">Unique levels</p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4">
        {/* Search Bar - Full width on mobile */}
        <div className="w-full">
          <div className="relative">
            <Search01Icon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search notes, problems, categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 text-base" // Larger text for mobile
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground hover:text-foreground"
              >
                <Cancel01Icon className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Filter Bar - Responsive grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Difficulty Filter */}
          <Select
            value={filterByDifficulty || "all"}
            onValueChange={(value) =>
              setFilterByDifficulty(value === "all" ? "" : value)
            }
          >
            <SelectTrigger className="text-sm">
              <SelectValue placeholder="Difficulty" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Levels</SelectItem>
              {filterOptions?.difficulties.map((difficulty) => (
                <SelectItem key={difficulty} value={difficulty}>
                  {difficulty}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Category Filter */}
          <Select
            value={filterByCategory || "all"}
            onValueChange={(value) =>
              setFilterByCategory(value === "all" ? "" : value)
            }
          >
            <SelectTrigger className="text-sm">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {filterOptions?.categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Problem Set Filter */}
          <Select
            value={filterByProblemSet || "all"}
            onValueChange={(value) =>
              setFilterByProblemSet(value === "all" ? "" : value)
            }
          >
            <SelectTrigger className="text-sm">
              <SelectValue placeholder="Problem Set" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sets</SelectItem>
              {filterOptions?.problemSets.map((problemSet) => (
                <SelectItem key={problemSet.id} value={problemSet.id}>
                  {problemSet.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Clear All Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery("");
              setFilterByDifficulty("");
              setFilterByCategory("");
              setFilterByProblemSet("");
            }}
            disabled={
              !(
                searchQuery ||
                filterByDifficulty ||
                filterByCategory ||
                filterByProblemSet
              )
            }
            className="text-sm"
          >
            Clear
          </Button>
        </div>

        {/* Active Filters Display */}
        {(searchQuery ||
          filterByDifficulty ||
          filterByCategory ||
          filterByProblemSet) && (
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span className="text-muted-foreground">Active filters:</span>
            {searchQuery && (
              <Badge variant="secondary" className="flex items-center gap-1">
                Search: &quot;{searchQuery}&quot;
                <Cancel01Icon
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setSearchQuery("")}
                />
              </Badge>
            )}
            {filterByDifficulty && (
              <Badge variant="secondary" className="flex items-center gap-1">
                Difficulty: {filterByDifficulty}
                <Cancel01Icon
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setFilterByDifficulty("")}
                />
              </Badge>
            )}
            {filterByCategory && (
              <Badge variant="secondary" className="flex items-center gap-1">
                Category: {filterByCategory}
                <Cancel01Icon
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setFilterByCategory("")}
                />
              </Badge>
            )}
            {filterByProblemSet && (
              <Badge variant="secondary" className="flex items-center gap-1">
                Problem Set: {filterByProblemSet}
                <Cancel01Icon
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setFilterByProblemSet("")}
                />
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Learnings List */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {searchQuery ||
            filterByDifficulty ||
            filterByCategory ||
            filterByProblemSet
              ? "Filtered Learnings"
              : "Recent Learnings"}
            {filteredProblems.length !== totalCount && (
              <span className="font-normal">
                ({filteredProblems.length} of {totalCount})
              </span>
            )}
          </span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {filteredProblems.length === 0 ? (
          <div className="text-center py-12 rounded-lg border border-border bg-card">
            <NotebookIcon className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
            {totalCount === 0 ? (
              <>
                <h3 className="text-lg font-medium mb-2">No learnings yet</h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Start solving problems and add learning notes to see them
                  here.
                </p>
                <Link
                  href="/leetcode"
                  className="inline-flex items-center gap-2 text-sm text-foreground/80 hover:text-foreground hover:underline"
                >
                  Go to Problems <LinkSquare01Icon className="w-3 h-3" />
                </Link>
              </>
            ) : (
              <>
                <h3 className="text-lg font-medium mb-2">
                  No matching notes found
                </h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Try adjusting your search or filter criteria.
                </p>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchQuery("");
                    setFilterByDifficulty("");
                    setFilterByCategory("");
                    setFilterByProblemSet("");
                  }}
                  className="btn-outline btn-sm"
                >
                  Clear all filters
                </Button>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredProblems.map((problem) => (
              <div
                key={problem._id}
                className="rounded-lg border border-border bg-card p-4 sm:p-6"
              >
                {/* Problem Header - Mobile optimized */}
                <div className="space-y-3 mb-4">
                  {/* Title and Difficulty */}
                  <div className="flex items-start gap-2">
                    <h3 className="text-base sm:text-lg font-medium text-foreground flex-1 leading-tight">
                      {problem.title}
                    </h3>
                    <Badge
                      className={`shrink-0 text-xs ${
                        problem.difficulty === "Easy"
                          ? "badge-easy"
                          : problem.difficulty === "Medium"
                            ? "badge-medium"
                            : problem.difficulty === "Hard"
                              ? "badge-hard"
                              : "badge-default"
                      }`}
                    >
                      {problem.difficulty}
                    </Badge>
                  </div>

                  {/* Meta info - Stack on mobile, inline on desktop */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 text-sm text-muted-foreground">
                    <span className="truncate font-medium">
                      {problem.category}
                    </span>
                    <div className="flex items-center gap-1 text-xs">
                      <Calendar01Icon className="w-3 h-3" />
                      <span>
                        {problem.completedAt
                          ? new Date(problem.completedAt).toLocaleDateString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              }
                            )
                          : "No completion date"}
                      </span>
                    </div>
                  </div>

                  {/* Problem Sets - Better mobile spacing */}
                  {(() => {
                    const planNames = getStudyPlanNames(problem.problemSets);
                    return (
                      planNames.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {planNames.map((setName) => (
                            <Badge
                              key={setName}
                              variant="outline"
                              className="text-xs"
                            >
                              {setName}
                            </Badge>
                          ))}
                        </div>
                      )
                    );
                  })()}
                </div>

                {/* Learning Notes - Mobile optimized */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="text-xs">
                      <NotebookIcon className="w-3 h-3 mr-1" />
                      Notes
                    </Badge>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleEditNote(problem)}
                      className="flex items-center gap-1 text-xs h-7 px-2 sm:px-3"
                    >
                      <Edit01Icon className="h-3 w-3" />
                      <span className="hidden sm:inline">Edit</span>
                    </Button>
                  </div>

                  {/* Notes content - Optimized for mobile reading */}
                  <div className="bg-muted/30 rounded-lg p-3 sm:p-4 border border-border/50">
                    <div className="prose prose-sm sm:prose-base prose-zinc dark:prose-invert max-w-none">
                      <MarkdownRenderer content={problem.notes || ""} />
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Load More Button */}
            {hasMore && (
              <Button
                onClick={loadMore}
                disabled={isLoadingMore}
                className="w-full sm:w-auto"
              >
                {isLoadingMore ? "Loading more..." : "Load more"}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Edit Learning Note Dialog */}
      {selectedProblemForEdit && (
        <SimpleNoteDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          problemId={selectedProblemForEdit.id}
          problemTitle={selectedProblemForEdit.title}
          problemType="leetcode"
          difficulty={selectedProblemForEdit.difficulty}
          category={selectedProblemForEdit.category}
          problemSets={selectedProblemForEdit.problemSets}
          problemSetNames={selectedProblemForEdit.problemSetNames}
          currentNotes={
            filteredProblems.find(
              (p) => String(p._id) === String(selectedProblemForEdit.id)
            )?.notes || ""
          }
        />
      )}
    </div>
  );
}
