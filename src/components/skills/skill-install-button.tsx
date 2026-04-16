"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Trash2 } from "lucide-react";

interface SkillInstallButtonProps {
  skillId: string;
  isInstalled: boolean;
  onAction: (skillId: string, action: "install" | "uninstall") => Promise<void>;
}

export function SkillInstallButton({ skillId, isInstalled, onAction }: SkillInstallButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      await onAction(skillId, isInstalled ? "uninstall" : "install");
    } finally {
      setLoading(false);
    }
  };

  if (isInstalled) {
    return (
      <Button variant="outline" onClick={handleClick} disabled={loading} className="text-red-400 hover:text-red-300">
        <Trash2 className="mr-1 size-4" /> {loading ? "Removing..." : "Uninstall"}
      </Button>
    );
  }

  return (
    <Button onClick={handleClick} disabled={loading} className="bg-amber-500 text-gray-900 hover:bg-amber-600">
      <Download className="mr-1 size-4" /> {loading ? "Installing..." : "Install"}
    </Button>
  );
}
