"use client";

import { useRef } from "react";

/**
 * Camera and Library are separate buttons rather than one button with a
 * menu — the common case should cost one tap, not two.
 */
export function PhotoPicker({
  files,
  onChange,
  accent = "chloro",
}: {
  files: File[];
  onChange: (files: File[]) => void;
  accent?: "chloro" | "amber";
}) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const libraryRef = useRef<HTMLInputElement>(null);

  const add = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    onChange([...files, ...Array.from(list)]);
  };

  const tone = accent === "amber" ? "text-amber" : "text-chloro";

  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => cameraRef.current?.click()}
          className="h-12 rounded-xl border border-line-soft bg-surface-2 text-[14px] text-dim transition-colors hover:border-line"
        >
          Camera
        </button>
        <button
          type="button"
          onClick={() => libraryRef.current?.click()}
          className="h-12 rounded-xl border border-line-soft bg-surface-2 text-[14px] text-dim transition-colors hover:border-line"
        >
          Library
        </button>
      </div>

      {files.length > 0 && (
        <div className="flex items-center justify-between">
          <span className={`tnum text-[13px] ${tone}`}>
            ✓ {files.length} photo{files.length > 1 ? "s" : ""} ready
          </span>
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[12px] text-faint transition-colors hover:text-dim"
          >
            Clear
          </button>
        </div>
      )}

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          add(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={libraryRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          add(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}
