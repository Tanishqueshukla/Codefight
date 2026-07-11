"use client";

import { useRef, useEffect } from "react";
import Editor, { OnMount } from "@monaco-editor/react";

interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  language?: string;
  height?: string;
  opponentCursor?: { lineNumber: number; column: number };
  onCursorChange?: (cursor: { lineNumber: number; column: number }) => void;
  disabled?: boolean; // When frozen by power-up
}

export default function CodeEditor({
  value,
  onChange,
  readOnly = false,
  language = "javascript",
  height = "100%",
  opponentCursor,
  onCursorChange,
  disabled = false,
}: CodeEditorProps) {
  const editorRef = useRef<any>(null);
  const decorationsRef = useRef<any[]>([]);

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    
    // Theme for merge conflicts
    monaco.editor.defineTheme("merge-conflict-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "conflict-marker", foreground: "ef4444", fontStyle: "bold" },
      ],
      colors: {
        "editor.background": "#0f172a",
        "editor.foreground": "#e2e8f0",
        "editor.lineHighlightBackground": "#1e293b",
        "editorCursor.foreground": "#10b981",
        "editor.selectionBackground": "#1e40af80",
        "editorLineNumber.foreground": "#64748b",
        "editorLineNumber.activeForeground": "#10b981",
      },
    });
    monaco.editor.setTheme("merge-conflict-dark");
    
    // Cursor tracking
    editor.onDidChangeCursorPosition((e: any) => {
      if (onCursorChange) {
        onCursorChange({
          lineNumber: e.position.lineNumber,
          column: e.position.column,
        });
      }
    });
    
    // Disable keyboard if disabled (frozen by power-up)
    if (disabled) {
      editor.updateOptions({ readOnly: true });
    }
  };

  // Update decorations for conflict markers
  useEffect(() => {
    if (!editorRef.current) return;
    
    const model = editorRef.current.getModel();
    if (!model) return;
    
    const lines = value.split("\n");
    const newDecorations: any[] = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.startsWith("<<<<<<<") || line === "=======" || line.startsWith(">>>>>>>")) {
        newDecorations.push({
          range: new (window as any).monaco.Range(i + 1, 1, i + 1, line.length + 1),
          options: {
            isWholeLine: true,
            className: "conflict-marker-line",
            linesDecorationsClassName: "conflict-marker-gutter",
            inlineClassName: "conflict-marker-text",
          },
        });
      }
    }
    
    decorationsRef.current = editorRef.current.deltaDecorations(
      decorationsRef.current,
      newDecorations
    );
  }, [value]);

  // Handle opponent cursor
  useEffect(() => {
    if (!editorRef.current || !opponentCursor) return;
    
    const monaco = (window as any).monaco;
    if (!monaco) return;
    
    editorRef.current.deltaDecorations(
      [],
      [
        {
          range: new monaco.Range(
            opponentCursor.lineNumber,
            opponentCursor.column,
            opponentCursor.lineNumber,
            opponentCursor.column
          ),
          options: {
            className: "opponent-cursor",
            stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
          },
        },
      ]
    );
  }, [opponentCursor]);

  // Handle disabled state
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.updateOptions({ 
        readOnly: readOnly || disabled 
      });
    }
  }, [readOnly, disabled]);

  return (
    <div className="relative h-full">
      {disabled && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm">
          <div className="rounded-xl border border-battle-500/50 bg-battle-500/10 px-6 py-4 text-center">
            <p className="text-lg font-bold text-battle-400">⚠️ Editor Frozen</p>
            <p className="text-sm text-slate-400">Force Push active</p>
          </div>
        </div>
      )}
      <Editor
        height={height}
        language={language}
        value={value}
        onChange={(val) => onChange?.(val || "")}
        onMount={handleMount}
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          fontFamily: "'Fira Code', 'Consolas', monospace",
          lineNumbers: "on",
          roundedSelection: false,
          scrollBeyondLastLine: false,
          readOnly: readOnly || disabled,
          automaticLayout: true,
          tabSize: 2,
          padding: { top: 16, bottom: 16 },
          renderWhitespace: "selection",
          smoothScrolling: true,
          cursorBlinking: "smooth",
          cursorSmoothCaretAnimation: "on",
          contextmenu: false,
          scrollbar: {
            verticalScrollbarSize: 8,
            horizontalScrollbarSize: 8,
          },
        }}
      />
      <style jsx global>{`
        .conflict-marker-line {
          background-color: rgba(239, 68, 68, 0.15) !important;
        }
        .conflict-marker-gutter {
          background-color: #ef4444;
          width: 4px !important;
          margin-left: 3px;
        }
        .conflict-marker-text {
          color: #ef4444 !important;
          font-weight: bold;
        }
        .opponent-cursor {
          background-color: #f59e0b;
          width: 2px;
          animation: blink 1s infinite;
        }
        @keyframes blink {
          0%, 50% { opacity: 1; }
          51%, 100% { opacity: 0; }
        }
      `}</style>
    </div>
  );
}
