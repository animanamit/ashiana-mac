"use client";

import { Button } from "@/components/ui/button";
import { RecordIcon, Loading03Icon } from "hugeicons-react";
import { useState } from "react";

interface OuraConnectButtonProps {
  isConnected?: boolean;
  onDisconnect?: () => void;
}

export function OuraConnectButton({
  isConnected,
  onDisconnect,
}: OuraConnectButtonProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleConnect = () => {
    setIsLoading(true);
    // Redirect to OAuth flow
    window.location.href = "/api/oura/auth";
  };

  const handleDisconnect = async () => {
    setIsLoading(true);
    try {
      await fetch("/api/oura/data", { method: "DELETE" });
      onDisconnect?.();
    } catch (error) {
      console.error("Failed to disconnect:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isConnected) {
    return (
      <Button
        variant="outline"
        onClick={handleDisconnect}
        disabled={isLoading}
        className="gap-2"
      >
        {isLoading ? (
          <Loading03Icon className="size-4 animate-spin" />
        ) : (
          <RecordIcon className="size-4" />
        )}
        Disconnect Oura Ring
      </Button>
    );
  }

  return (
    <Button
      onClick={handleConnect}
      disabled={isLoading}
      className="gap-2 bg-primary hover:bg-primary/90"
    >
      {isLoading ? (
        <Loading03Icon className="size-4 animate-spin" />
      ) : (
        <RecordIcon className="size-4" />
      )}
      Connect Oura Ring
    </Button>
  );
}

