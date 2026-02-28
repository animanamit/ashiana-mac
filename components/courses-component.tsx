"use client";

import { useState, useOptimistic, useTransition } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Add01Icon,
  Edit01Icon,
  Delete02Icon,
  LinkSquare01Icon,
  FilterIcon,
  Book01Icon,
  Clock01Icon,
  CheckmarkCircle01Icon,
  PlayCircleIcon,
  Calendar01Icon,
  ArrowRight01Icon,
} from "hugeicons-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { AddCourseDialog } from "@/components/add-course-dialog";
import { EditCourseDialog } from "@/components/edit-course-dialog";
import {
  formatDistanceToNow,
  startOfWeek,
  startOfMonth,
  isAfter,
  parseISO,
  isSameDay,
} from "date-fns";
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

export function CoursesComponent() {
  const [selectedPlatform, setSelectedPlatform] = useState<string>("all");
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [showCompleted, setShowCompleted] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);

  // Queries
  const courses = useQuery(api.courses.getAllCourses, {
    platform: selectedPlatform === "all" ? undefined : selectedPlatform,
    tag: selectedTag === "all" ? undefined : selectedTag,
    isCompleted: showCompleted ? undefined : false,
  }) as Course[] | undefined;

  const allTags = useQuery(api.courses.getAllTags);
  const allPlatforms = useQuery(api.courses.getAllPlatforms);

  // Mutations
  const deleteCourse = useMutation(api.courses.deleteCourse);
  const markProgress = useMutation(api.courses.markProgress);
  const markCompleted = useMutation(api.courses.markCompleted);
  const markIncomplete = useMutation(api.courses.markIncomplete);

  // Optimistic updates for instant UI feedback
  const [isPending, startTransition] = useTransition();
  const [optimisticCourses, updateOptimistic] = useOptimistic(
    courses ?? [],
    (
      state: Course[],
      action: {
        type: "markProgress" | "delete" | "toggleComplete";
        courseId: Id<"courses">;
      }
    ) => {
      const today = new Date().toISOString().split("T")[0];

      switch (action.type) {
        case "markProgress":
          return state.map((course) =>
            course._id === action.courseId
              ? {
                  ...course,
                  progressDates: [...(course.progressDates || []), today],
                  lastProgressAt: new Date().toISOString(),
                  totalSessions: (course.totalSessions || 0) + 1,
                }
              : course
          );
        case "delete":
          return state.filter((course) => course._id !== action.courseId);
        case "toggleComplete":
          return state.map((course) =>
            course._id === action.courseId
              ? {
                  ...course,
                  isCompleted: !course.isCompleted,
                  completedAt: course.isCompleted
                    ? undefined
                    : new Date().toISOString(),
                }
              : course
          );
        default:
          return state;
      }
    }
  );

  const filteredCourses =
    optimisticCourses.filter(
      (course) =>
        course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.platform?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.tags?.some((tag) =>
          tag.toLowerCase().includes(searchQuery.toLowerCase())
        )
    );

  const handleDeleteClick = (course: Course) => {
    setCourseToDelete(course);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!courseToDelete) return;

    const courseTitle = courseToDelete.title;
    const courseId = courseToDelete._id;

    // Close dialog immediately for better UX
    setDeleteDialogOpen(false);
    setCourseToDelete(null);

    startTransition(async () => {
      updateOptimistic({ type: "delete", courseId });
      try {
        await deleteCourse({ courseId });
        toast.success(`"${courseTitle}" deleted successfully`);
      } catch (error) {
        toast.error("Failed to delete course - please refresh");
      }
    });
  };

  const handleEdit = (course: Course) => {
    setSelectedCourse(course);
    setEditDialogOpen(true);
  };

  const handleMarkProgress = (courseId: Id<"courses">) => {
    startTransition(async () => {
      updateOptimistic({ type: "markProgress", courseId });
      try {
        await markProgress({ courseId });
        toast.success("Progress marked for today!");
      } catch (error) {
        toast.error("Failed to mark progress - please refresh");
      }
    });
  };

  const handleToggleComplete = (course: Course) => {
    const wasCompleted = course.isCompleted;
    const courseTitle = course.title;

    startTransition(async () => {
      updateOptimistic({ type: "toggleComplete", courseId: course._id });
      try {
        if (wasCompleted) {
          await markIncomplete({ courseId: course._id });
          toast.success(`"${courseTitle}" reopened`);
        } else {
          await markCompleted({ courseId: course._id });
          toast.success(`"${courseTitle}" marked as completed!`);
        }
      } catch (error) {
        toast.error("Failed to update course status - please refresh");
      }
    });
  };

  const getLastProgressDisplay = (course: Course): string => {
    if (!course.lastProgressAt) return "Never";

    const lastProgress = parseISO(course.lastProgressAt);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (isSameDay(lastProgress, today)) {
      return "Today";
    } else if (isSameDay(lastProgress, yesterday)) {
      return "Yesterday";
    } else {
      return formatDistanceToNow(lastProgress, { addSuffix: true });
    }
  };

  const isActiveToday = (course: Course): boolean => {
    if (!course.progressDates) return false;
    const today = new Date().toISOString().split("T")[0];
    return course.progressDates.includes(today);
  };

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-end">
          <Button
            onClick={() => setAddDialogOpen(true)}
            className="flex items-center gap-2"
          >
            <Add01Icon className="h-4 w-4" />
            Add Course
          </Button>
        </div>

        {/* Progress Overview */}
        {optimisticCourses.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Activity
              </span>
              <div className="h-px flex-1 bg-border" />
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-6">
              <div className="space-y-1">
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Total Courses
                </p>
                <p className="text-3xl font-light tracking-tight">
                  {optimisticCourses.length}
                </p>
                <p className="text-xs text-muted-foreground">In library</p>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Active Today
                </p>
                <p className="text-3xl font-light tracking-tight">
                  {optimisticCourses.filter((c) => isActiveToday(c)).length}
                </p>
                <p className="text-xs text-muted-foreground">Made progress</p>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  This Week
                </p>
                <p className="text-3xl font-light tracking-tight">
                  {
                    optimisticCourses.filter(
                      (c) =>
                        c.lastProgressAt &&
                        isAfter(
                          parseISO(c.lastProgressAt),
                          startOfWeek(new Date())
                        )
                    ).length
                  }
                </p>
                <p className="text-xs text-muted-foreground">Active courses</p>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  This Month
                </p>
                <p className="text-3xl font-light tracking-tight">
                  {
                    optimisticCourses.filter(
                      (c) =>
                        c.lastProgressAt &&
                        isAfter(
                          parseISO(c.lastProgressAt),
                          startOfMonth(new Date())
                        )
                    ).length
                  }
                </p>
                <p className="text-xs text-muted-foreground">Courses touched</p>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Completed
                </p>
                <p className="text-3xl font-light tracking-tight">
                  {optimisticCourses.filter((c) => c.isCompleted).length}
                </p>
                <p className="text-xs text-muted-foreground">All time</p>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-2">
            <FilterIcon className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-muted-foreground">
              Filters:
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={showCompleted ? "outline" : "default"}
              size="sm"
              onClick={() => setShowCompleted(!showCompleted)}
            >
              {showCompleted ? "All Courses" : "Active Only"}
            </Button>

            <Select
              value={selectedPlatform}
              onValueChange={setSelectedPlatform}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Platforms</SelectItem>
                {allPlatforms?.map((platform) => (
                  <SelectItem key={platform} value={platform}>
                    {platform}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedTag} onValueChange={setSelectedTag}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tags</SelectItem>
                {allTags?.map((tag) => (
                  <SelectItem key={tag} value={tag}>
                    {tag}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Input
            placeholder="Search courses..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full md:w-64"
          />
        </div>

        {/* Courses List */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Courses
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>

          {filteredCourses.length === 0 ? (
            <div className="text-center py-8">
              <div className="flex flex-col items-center gap-2">
                <Book01Icon className="h-8 w-8 text-muted-foreground" />
                <p className="text-muted-foreground">No courses found</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAddDialogOpen(true)}
                >
                  Add your first course
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredCourses.map((course) => (
                <div
                  key={course._id}
                  className={`w-full text-left p-3 transition-all duration-200 border-l-2 border-transparent hover:border-blue-500 hover:bg-muted/20 hover:pl-4 ${course.isCompleted ? "opacity-60" : ""}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1">
                      {/* Course Title & Platform */}
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <a
                            href={course.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium hover:text-foreground/80 transition-colors flex items-center gap-1"
                          >
                            {course.title}
                            <LinkSquare01Icon className="h-3 w-3" />
                          </a>
                          {course.isCompleted && (
                            <CheckmarkCircle01Icon className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {course.platform && `${course.platform} • `}
                          {course.totalSessions || 0} sessions
                        </div>
                      </div>

                      {/* Last Progress */}
                      <div className="text-center min-w-[100px]">
                        <div className="flex items-center gap-2 justify-center">
                          {isActiveToday(course) && (
                            <div className="h-2 w-2 rounded-full bg-green-500" />
                          )}
                          <span
                            className={`text-sm ${isActiveToday(course) ? "font-medium" : "text-muted-foreground"}`}
                          >
                            {getLastProgressDisplay(course)}
                          </span>
                        </div>
                      </div>

                      {/* Tags */}
                      <div className="min-w-[150px]">
                        <div className="flex flex-wrap gap-1 justify-center">
                          {course.tags && course.tags.length > 0 ? (
                            <>
                              {course.tags.slice(0, 2).map((tag) => (
                                <Badge
                                  key={tag}
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {tag}
                                </Badge>
                              ))}
                              {course.tags.length > 2 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{course.tags.length - 2}
                                </Badge>
                              )}
                            </>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              —
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1">
                        {!course.isCompleted && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleMarkProgress(course._id)}
                                disabled={isActiveToday(course)}
                                className="p-1.5"
                              >
                                {isActiveToday(course) ? (
                                  <CheckmarkCircle01Icon className="h-4 w-4" />
                                ) : (
                                  <PlayCircleIcon className="h-4 w-4" />
                                )}
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              {isActiveToday(course)
                                ? "Already marked today"
                                : "Mark progress for today"}
                            </TooltipContent>
                          </Tooltip>
                        )}
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleToggleComplete(course)}
                              className="p-1.5"
                            >
                              {course.isCompleted ? (
                                <Calendar01Icon className="h-4 w-4" />
                              ) : (
                                <CheckmarkCircle01Icon className="h-4 w-4" />
                              )}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            {course.isCompleted
                              ? "Reopen course"
                              : "Mark as completed"}
                          </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(course)}
                              className="p-1.5"
                            >
                              <Edit01Icon className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Edit course details</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteClick(course)}
                              className="p-1.5"
                            >
                              <Delete02Icon className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Delete course</TooltipContent>
                        </Tooltip>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Dialogs */}
        <AddCourseDialog open={addDialogOpen} onOpenChange={setAddDialogOpen} />
        {selectedCourse && (
          <EditCourseDialog
            open={editDialogOpen}
            onOpenChange={setEditDialogOpen}
            course={selectedCourse}
          />
        )}

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Course</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete &quot;{courseToDelete?.title}
                &quot;? This action cannot be undone and will remove all
                progress data for this course.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                onClick={() => {
                  setDeleteDialogOpen(false);
                  setCourseToDelete(null);
                }}
              >
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteConfirm}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </TooltipProvider>
  );
}
