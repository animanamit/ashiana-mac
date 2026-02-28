"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

interface ImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface ImportProgress {
  currentBatch: number;
  totalBatches: number;
  processedSoFar: number;
  totalProblems: number;
  isImporting: boolean;
}

export const ImportModal = ({ open, onOpenChange, onSuccess }: ImportModalProps) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [listName, setListName] = useState("");
  const [importType, setImportType] = useState<"auto" | "markdown" | "csv" | "text">("auto");
  const [progress, setProgress] = useState<ImportProgress>({
    currentBatch: 0,
    totalBatches: 0,
    processedSoFar: 0,
    totalProblems: 0,
    isImporting: false,
  });

  // No longer need getUserId - single user app

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      // Auto-fill list name from file name
      const fileName = file.name.replace(/\.[^/.]+$/, "");
      if (!listName) {
        setListName(fileName.replace(/[-_]/g, " ").replace(/\b\w/g, l => l.toUpperCase()));
      }
    }
  };

  const processBatch = async (content: string, batchIndex: number, batchSize: number = 20): Promise<any> => {
    const response = await fetch("/api/leetcode/import-batch", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: importType,
        content,
        listName,
        userId: "global",
        batchIndex,
        batchSize,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Import failed");
    }

    return await response.json();
  };

  const handleImport = async () => {
    if (!selectedFile || !listName.trim()) {
      toast.error("Please select a file and enter a list name");
      return;
    }

    try {
      setProgress({ ...progress, isImporting: true });
      
      // Read file content
      const content = await selectedFile.text();
      
      // Start with first batch
      let batchIndex = 0;
      let hasMoreBatches = true;
      
      while (hasMoreBatches) {
        const result = await processBatch(content, batchIndex);
        
        setProgress({
          currentBatch: result.batchIndex + 1,
          totalBatches: Math.ceil(result.totalProblems / 20),
          processedSoFar: result.processedSoFar,
          totalProblems: result.totalProblems,
          isImporting: true,
        });

        hasMoreBatches = result.hasMoreBatches;
        batchIndex = result.nextBatchIndex;

        if (result.errors && result.errors.length > 0) {
          console.warn("Import warnings:", result.errors);
        }

        // Small delay between batches to prevent overwhelming the server
        if (hasMoreBatches) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }

      toast.success(`Successfully imported ${progress.processedSoFar} problems!`);
      
      // Reset form
      setSelectedFile(null);
      setListName("");
      setProgress({
        currentBatch: 0,
        totalBatches: 0,
        processedSoFar: 0,
        totalProblems: 0,
        isImporting: false,
      });
      
      onSuccess?.();
      onOpenChange(false);
      
    } catch (error) {
      console.error("Import error:", error);
      toast.error(error instanceof Error ? error.message : "Import failed");
      setProgress({ ...progress, isImporting: false });
    }
  };

  const resetModal = () => {
    setSelectedFile(null);
    setListName("");
    setImportType("auto");
    setProgress({
      currentBatch: 0,
      totalBatches: 0,
      processedSoFar: 0,
      totalProblems: 0,
      isImporting: false,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(newOpen) => {
      if (!newOpen && !progress.isImporting) {
        resetModal();
      }
      onOpenChange(newOpen);
    }}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Import LeetCode Problems</DialogTitle>
          <DialogDescription>
            Upload a markdown, CSV, or text file containing LeetCode problems to create a new study plan.
          </DialogDescription>
        </DialogHeader>

        {!progress.isImporting ? (
          <div className="space-y-4">
            {/* File Input */}
            <div className="space-y-2">
              <Label htmlFor="file-upload">Select File</Label>
              <input
                id="file-upload"
                type="file"
                accept=".md,.csv,.txt"
                onChange={handleFileSelect}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              {selectedFile && (
                <p className="text-sm text-gray-600">
                  Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                </p>
              )}
            </div>

            {/* List Name */}
            <div className="space-y-2">
              <Label htmlFor="list-name">Study Plan Name</Label>
              <input
                id="list-name"
                type="text"
                value={listName}
                onChange={(e) => setListName(e.target.value)}
                placeholder="e.g., NeetCode 150, LeetCode 75, etc."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Import Type */}
            <div className="space-y-2">
              <Label htmlFor="import-type">File Format</Label>
              <Select value={importType} onValueChange={(value) => setImportType(value as typeof importType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto-detect</SelectItem>
                  <SelectItem value="markdown">Markdown (.md)</SelectItem>
                  <SelectItem value="csv">CSV (.csv)</SelectItem>
                  <SelectItem value="text">Text (.txt)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-center">
              <div className="text-lg font-semibold">Importing Problems...</div>
              <div className="text-sm text-gray-600">
                Batch {progress.currentBatch} of {progress.totalBatches}
              </div>
              <div className="text-sm text-gray-600">
                {progress.processedSoFar} of {progress.totalProblems} problems processed
              </div>
            </div>
            
            {/* Progress Bar */}
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ 
                  width: `${progress.totalProblems > 0 ? (progress.processedSoFar / progress.totalProblems) * 100 : 0}%` 
                }}
              />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={progress.isImporting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleImport}
            disabled={!selectedFile || !listName.trim() || progress.isImporting}
          >
            {progress.isImporting ? "Importing..." : "Import Problems"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};