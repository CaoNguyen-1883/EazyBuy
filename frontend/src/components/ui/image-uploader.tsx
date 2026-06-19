"use client";

import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { Upload, X, Loader2, ClipboardPaste } from "lucide-react";
import { useRef, useState } from "react";

async function uploadFile(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const { data } = await apiClient.post("/api/v1/media/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.imageUrl;
}

interface ImageUploaderProps {
  value?: string | null;
  onChange: (url: string) => void;
}

export function ImageUploader({ value, onChange }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(value || null);

  const uploadMut = useMutation({
    mutationFn: uploadFile,
    onSuccess: (url) => {
      setPreview(url);
      onChange(url);
    },
  });

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { alert("File must be under 10MB"); return; }
    uploadMut.mutate(file);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          if (file.size > 10 * 1024 * 1024) { alert("Image must be under 10MB"); return; }
          uploadMut.mutate(file);
        }
        return;
      }
    }
  };

  const handleRemove = () => {
    setPreview(null);
    onChange("");
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div>
      {preview ? (
        <div className="relative inline-block">
          <img src={preview} alt="Preview" className="h-32 w-32 rounded-lg border border-zinc-200 object-cover" />
          <button onClick={handleRemove} className="absolute -right-2 -top-2 rounded-full bg-red-500 p-1 text-white shadow hover:bg-red-600">
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : (
        <div
          onClick={() => inputRef.current?.click()}
          onPaste={handlePaste}
          tabIndex={0}
          className="flex h-24 w-full cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-zinc-300 bg-zinc-50 transition-colors hover:border-zinc-900 hover:bg-zinc-100"
        >
          {uploadMut.isPending ? (
            <div className="flex flex-col items-center gap-1">
              <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
              <span className="text-xs text-zinc-500">Uploading...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1">
              <Upload className="h-6 w-6 text-zinc-400" />
              <span className="text-xs text-zinc-500">Click or paste image</span>
            </div>
          )}
        </div>
      )}
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFile} className="hidden" />
      {uploadMut.isError && <p className="mt-1 text-xs text-red-600">Upload failed. Try again.</p>}
    </div>
  );
}
