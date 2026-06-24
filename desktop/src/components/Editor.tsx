import MonacoEditor from "@monaco-editor/react";
import type { editor } from "monaco-editor";

interface EditorProps {
  language: string;
  content: string;
  onChange: (value: string) => void;
  onSelectionChange?: (value: string) => void;
}

export default function Editor({
  language,
  content,
  onChange,
  onSelectionChange,
}: EditorProps) {

  return (
    <MonacoEditor
      height="100%"
      language={language}
      theme="vs-dark"
      value={content}

      onChange={(value) =>
        onChange(value || "")
      }

      onMount={(editorInstance: editor.IStandaloneCodeEditor) => {
        onSelectionChange?.("");

        editorInstance.onDidChangeCursorSelection(() => {
          const model = editorInstance.getModel();
          const selection = editorInstance.getSelection();

          if (!model || !selection || selection.isEmpty()) {
            onSelectionChange?.("");
            return;
          }

          onSelectionChange?.(model.getValueInRange(selection));
        });
      }}

      options={{
        minimap: { enabled: true, scale: 1 },
        fontSize: 14,
        fontFamily: "'Cascadia Code', 'Fira Code', 'Consolas', monospace",
        fontLigatures: true,
        lineHeight: 22,
        automaticLayout: true,
        wordWrap: "on",
        wordWrapColumn: 120,
        smoothScrolling: true,
        cursorBlinking: "smooth",
        cursorSmoothCaretAnimation: "on",
        bracketPairColorization: { enabled: true },
        padding: { top: 12, bottom: 12 },
        scrollbar: {
          verticalScrollbarSize: 8,
          horizontalScrollbarSize: 8,
          useShadows: false,
        },
        renderLineHighlight: "gutter",
        lineNumbers: "on",
        glyphMargin: true,
        folding: true,
        foldingHighlight: true,
        showFoldingControls: "mouseover",
        suggest: { showKeywords: true },
        formatOnPaste: true,
        tabSize: 2,
      }}
    />
  );
}
