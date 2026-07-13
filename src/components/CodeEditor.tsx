import React from 'react';
import MonacoEditor, { loader } from '@monaco-editor/react';

// Configure Monaco loader to use public CDN for speed and stability
loader.config({ paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.43.0/min/vs' } });

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  theme: 'light' | 'dark';
}

export const CodeEditor: React.FC<CodeEditorProps> = ({ value, onChange, theme }) => {
  const handleEditorChange = (val: string | undefined) => {
    if (val !== undefined) {
      onChange(val);
    }
  };

  const handleEditorDidMount = (_editor: any, monaco: any) => {
    // Register basic Mermaid syntax highlighting in Monaco
    monaco.languages.register({ id: 'mermaid' });

    monaco.languages.setMonarchTokensProvider('mermaid', {
      tokenizer: {
        root: [
          [/^(?:graph|flowchart)\b.*/, 'keyword.diagram'],
          [/^(?:subgraph|end)\b.*/, 'keyword.subgraph'],
          [/[a-zA-Z0-9_-]+(?=\(|\[|\{|\>)/, 'entity.name.tag'], // node definition
          [/-->|---|-\.->|==>/, 'keyword.operator'], // arrow / edge
          [/%%.*/, 'comment'], // comments
          [/\|[^|]+\|/, 'string.label'], // link labels
          [/"[^"]*"/, 'string'], // quoted labels
        ]
      }
    });

    // Define a custom glowing dark theme for Mermaid
    monaco.editor.defineTheme('mermaid-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'keyword.diagram', foreground: 'a78bfa', fontStyle: 'bold' },
        { token: 'keyword.subgraph', foreground: 'ec4899', fontStyle: 'bold' },
        { token: 'entity.name.tag', foreground: '60a5fa' },
        { token: 'keyword.operator', foreground: '34d399' },
        { token: 'comment', foreground: '6b7280', fontStyle: 'italic' },
        { token: 'string.label', foreground: 'fbbf24' },
        { token: 'string', foreground: 'f472b6' }
      ],
      colors: {
        'editor.background': '#0f111a',
        'editor.foreground': '#f3f4f6',
        'editor.lineHighlightBackground': '#1e293b55',
        'editorLineNumber.foreground': '#4b5563',
        'editorLineNumber.activeForeground': '#8b5cf6'
      }
    });
  };

  return (
    <div className="editor-container" style={{ width: '100%', height: '100%' }}>
      <MonacoEditor
        height="100%"
        language="mermaid"
        value={value}
        onChange={handleEditorChange}
        onMount={handleEditorDidMount}
        theme={theme === 'light' ? 'vs' : 'mermaid-dark'}
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
          lineNumbers: 'on',
          roundedSelection: false,
          scrollBeyondLastLine: false,
          readOnly: false,
          automaticLayout: true,
          wordWrap: 'on',
          padding: { top: 12, bottom: 12 }
        }}
      />
    </div>
  );
};
