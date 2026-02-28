"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LeetcodeProblem } from "@/lib/leetcode-types";

interface ReviewProblem extends LeetcodeProblem {
  userReviewAnswer: string;
  isRevealed: boolean;
}

interface SolutionReviewProps {
  problems: LeetcodeProblem[];
  onRefresh: () => void;
}

export const SolutionReview = ({
  problems,
  onRefresh,
}: SolutionReviewProps) => {
  const [reviewProblems, setReviewProblems] = useState<ReviewProblem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isStarted, setIsStarted] = useState(false);

  const generateRandomReview = () => {
    // Get completed problems that have notes
    const completedWithSolutions = problems.filter(
      (p) => p.status === "completed" && p.notes && p.notes.trim().length > 0
    );

    if (completedWithSolutions.length === 0) {
      return [];
    }

    // Shuffle and take up to 5 problems
    const shuffled = [...completedWithSolutions].sort(
      () => Math.random() - 0.5
    );
    const selected = shuffled.slice(0, Math.min(5, shuffled.length));

    return selected.map((p) => ({
      ...p,
      userReviewAnswer: "",
      isRevealed: false,
    }));
  };

  const startReview = () => {
    const reviewSet = generateRandomReview();
    setReviewProblems(reviewSet);
    setCurrentIndex(0);
    setIsStarted(true);
  };

  const updateAnswer = (answer: string) => {
    const updated = [...reviewProblems];
    updated[currentIndex].userReviewAnswer = answer;
    setReviewProblems(updated);
  };

  const revealSolution = () => {
    const updated = [...reviewProblems];
    updated[currentIndex].isRevealed = true;
    setReviewProblems(updated);
  };

  const nextProblem = () => {
    if (currentIndex < reviewProblems.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const previousProblem = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const finishReview = () => {
    setIsStarted(false);
    setReviewProblems([]);
    setCurrentIndex(0);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "Easy":
        return "text-green-600";
      case "Medium":
        return "text-yellow-600";
      case "Hard":
        return "text-red-600";
      default:
        return "text-gray-600";
    }
  };

  const completedProblems = problems.filter(
    (p) => p.status === "completed" && p.notes && p.notes.trim().length > 0
  );

  if (completedProblems.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Solution Review</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-gray-500 mb-4">
              No completed problems with notes found.
            </p>
            <p className="text-sm text-gray-400">
              Complete some problems and add notes to enable solution review.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!isStarted) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Solution Review</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-lg mb-4">
              Test your memory with {Math.min(5, completedProblems.length)}{" "}
              random problems
            </p>
            <p className="text-gray-600 mb-6">
              You&apos;ll be asked to write your approach from memory, then
              compare with your original notes.
            </p>
            <div className="mb-6">
              <p className="text-sm text-gray-500">
                Available problems: {completedProblems.length}
              </p>
            </div>
            <Button onClick={startReview} className="px-8 py-3">
              Start Solution Review
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const currentProblem = reviewProblems[currentIndex];

  if (!currentProblem) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Progress */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold">Solution Review</h2>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">
            Problem {currentIndex + 1} of {reviewProblems.length}
          </span>
          <Button variant="outline" onClick={finishReview}>
            End Review
          </Button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
          style={{
            width: `${((currentIndex + 1) / reviewProblems.length) * 100}%`,
          }}
        />
      </div>

      {/* Problem Card */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-lg">{currentProblem.title}</CardTitle>
              <div className="flex items-center gap-4 mt-2 text-sm">
                <span>#{currentProblem.number}</span>
                <span
                  className={`font-medium ${getDifficultyColor(currentProblem.difficulty)}`}
                >
                  {currentProblem.difficulty}
                </span>
                <span className="text-gray-600">{currentProblem.category}</span>
                <a
                  href={currentProblem.leetcodeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  View Problem →
                </a>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* User's Answer */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Write your approach from memory:
            </label>
            <textarea
              value={currentProblem.userReviewAnswer}
              onChange={(e) => updateAnswer(e.target.value)}
              placeholder="Describe your approach, time complexity, key insights, etc..."
              className="w-full h-48 p-3 border rounded-md resize-none focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Original Notes (Revealed) */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-sm font-medium">
                Your original notes:
              </label>
              {!currentProblem.isRevealed && (
                <Button onClick={revealSolution} variant="outline" size="sm">
                  Reveal Notes
                </Button>
              )}
            </div>
            <div className="relative">
              <div
                aria-hidden={!currentProblem.isRevealed}
                className={`w-full h-48 p-3 border rounded-md overflow-y-auto bg-gray-50 ${
                  currentProblem.isRevealed ? "" : "blur-sm select-none"
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">
                  {currentProblem.notes}
                </p>
              </div>
              {!currentProblem.isRevealed && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm">
                  <div className="bg-white px-4 py-2 rounded-lg shadow-md border">
                    <p className="text-sm text-gray-600 mb-2">
                      Notes are hidden
                    </p>
                    <Button onClick={revealSolution} size="sm">
                      Click to Reveal
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Navigation */}
          <div className="flex justify-between">
            <Button
              onClick={previousProblem}
              disabled={currentIndex === 0}
              variant="outline"
            >
              ← Previous
            </Button>

            <div className="flex gap-2">
              {currentIndex === reviewProblems.length - 1 ? (
                <Button onClick={finishReview} className="px-6">
                  Finish Review
                </Button>
              ) : (
                <Button onClick={nextProblem}>Next →</Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Problem Navigation Dots */}
      <div className="flex justify-center gap-2">
        {reviewProblems.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentIndex(index)}
            className={`w-3 h-3 rounded-full ${
              index === currentIndex
                ? "bg-blue-600"
                : reviewProblems[index].isRevealed
                  ? "bg-green-400"
                  : "bg-gray-300"
            }`}
          />
        ))}
      </div>
    </div>
  );
};
