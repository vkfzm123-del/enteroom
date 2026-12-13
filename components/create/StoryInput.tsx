"use client";

import { useCallback, useRef } from "react";
import { FileText, Upload } from "lucide-react";

interface StoryInputProps {
  value: string;
  onChange: (value: string) => void;
  onFileUpload: (file: File) => void;
}

export function StoryInput({ value, onChange, onFileUpload }: StoryInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const adjustHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.max(200, textarea.scrollHeight)}px`;
  }, []);

  const handleChange = (text: string) => {
    onChange(text);
    requestAnimationFrame(adjustHeight);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileUpload(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label htmlFor="story-input" className="text-sm font-semibold text-white">
          스토리 입력
        </label>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-violet-500/30 hover:bg-violet-500/10 hover:text-violet-200"
        >
          <Upload className="h-3.5 w-3.5" />
          텍스트 파일 업로드
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.md,.text"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      <div className="relative">
        <FileText className="pointer-events-none absolute left-4 top-4 h-5 w-5 text-slate-600" />
        <textarea
          ref={textareaRef}
          id="story-input"
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="여기에 방탈출 스토리를 입력하세요.&#10;&#10;예: 어두운 지하실에서 눈을 떴다. 문은 잠겨 있고, 책상 위에는 낡은 일기장과 4자리 자물쇠가 놓여 있다..."
          className="w-full resize-none rounded-xl border border-white/10 bg-slate-900/60 py-4 pl-12 pr-4 text-sm leading-relaxed text-slate-200 placeholder:text-slate-600 focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
          style={{ minHeight: "200px" }}
        />
      </div>

      <p className="text-right text-xs text-slate-500">
        {value.length.toLocaleString()}자
      </p>
    </div>
  );
}
