"use client";

import { useState } from "react";
import { Button } from "../../../components/ui/button";
import { Add01Icon } from "hugeicons-react";
import { ImportModal } from "./import-modal";

export function InteractiveHeader() {
  const [showImportModal, setShowImportModal] = useState(false);

  return (
    <>
      <div className="flex justify-end">
        <Button
          onClick={() => setShowImportModal(true)}
          className="btn-primary btn-sm"
        >
          <Add01Icon className="w-4 h-4 mr-2" />
          Import Problems
        </Button>
      </div>

      <ImportModal
        open={showImportModal}
        onOpenChange={setShowImportModal}
        onSuccess={() => {
          // The data will automatically refresh due to Convex real-time updates
        }}
      />
    </>
  );
}
