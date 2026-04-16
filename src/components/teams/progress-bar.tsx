"use client";

import { useState } from "react";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Pencil, Check, X } from "lucide-react";

interface ProgressBarProps {
  percent: number;
  editable?: boolean;
  onSave?: (value: number) => void;
}

export function ProgressBar({ percent, editable, onSave }: ProgressBarProps) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(percent);

  if (editing) {
    return (
      <div className="flex items-center gap-2">
        <input
          type="number"
          min={0}
          max={100}
          value={editValue}
          onChange={(e) => setEditValue(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
          className="w-16 rounded border border-gray-300 px-2 py-0.5 text-sm dark:border-gray-700 dark:bg-gray-800"
        />
        <span className="text-sm text-gray-500">%</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            onSave?.(editValue);
            setEditing(false);
          }}
        >
          <Check className="size-3 text-green-500" />
        </Button>
        <Button variant="ghost" size="sm" onClick={() => { setEditValue(percent); setEditing(false); }}>
          <X className="size-3 text-red-400" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Progress value={percent} className="flex-1">
        <div className="flex w-full items-center justify-between text-xs text-gray-500">
          <ProgressLabel>Progress</ProgressLabel>
          <ProgressValue>{(v) => v ?? `${percent}%`}</ProgressValue>
        </div>
      </Progress>
      {editable && (
        <Button variant="ghost" size="sm" onClick={() => setEditing(true)} className="shrink-0">
          <Pencil className="size-3" />
        </Button>
      )}
    </div>
  );
}
