import { useState, useCallback } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, X, Mail } from 'lucide-react';

function parseEmails(text) {
  const emailRegex = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;
  const valid = [];
  const invalid = [];
  const seen = new Set();

  const tokens = text.split(/[\n\r,;\s]+/).map((t) => t.trim()).filter(Boolean);

  tokens.forEach((token) => {
    const match = token.match(/^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/);
    if (match) {
      const lower = token.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        valid.push(token);
      }
    } else if (token.includes('@')) {
      invalid.push(token);
    }
  });

  return { valid, invalid };
}

export function FileUploader({ onEmailsDetected }) {
  const [dragOver, setDragOver] = useState(false);
  const [result, setResult] = useState(null);
  const [fileName, setFileName] = useState(null);

  const processFile = useCallback((file) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['csv', 'txt'].includes(ext)) {
      alert('Please upload a .csv or .txt file');
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const { valid, invalid } = parseEmails(text);
      setResult({ valid, invalid });
      onEmailsDetected(valid);
    };
    reader.readAsText(file);
  }, [onEmailsDetected]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    processFile(e.dataTransfer.files[0]);
  }, [processFile]);

  const clear = () => {
    setResult(null);
    setFileName(null);
    onEmailsDetected([]);
  };

  if (result) {
    return (
      <div className="rounded-xl p-4 space-y-3 animate-fade-in"
        style={{ background: 'rgba(52,211,153,0.05)', border: '1px solid rgba(52,211,153,0.15)' }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CheckCircle size={15} className="text-emerald-400" />
            <div>
              <p className="text-xs font-semibold text-emerald-400">File processed</p>
              <p className="text-2xs text-zinc-600">{fileName}</p>
            </div>
          </div>
          <button onClick={clear} className="text-zinc-600 hover:text-zinc-400 transition-colors p-1">
            <X size={14} />
          </button>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-emerald-400" style={{ letterSpacing: '-0.03em' }}>
              {result.valid.length.toLocaleString()}
            </span>
            <span className="text-xs text-zinc-500">valid emails</span>
          </div>
          {result.invalid.length > 0 && (
            <div className="flex items-center gap-2">
              <AlertCircle size={13} className="text-amber-400" />
              <span className="text-xs text-amber-400">{result.invalid.length} invalid skipped</span>
            </div>
          )}
        </div>
        {/* Mini preview */}
        {result.valid.length > 0 && (
          <div className="mt-1">
            <p className="text-2xs text-zinc-700 mb-1">Preview:</p>
            <div className="flex flex-wrap gap-1 max-h-16 overflow-hidden">
              {result.valid.slice(0, 8).map((e) => (
                <span key={e} className="text-2xs bg-surface-300 text-zinc-500 px-2 py-0.5 rounded-full border border-white/5">
                  {e}
                </span>
              ))}
              {result.valid.length > 8 && (
                <span className="text-2xs text-zinc-700">+{result.valid.length - 8} more</span>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`rounded-xl text-center cursor-pointer transition-all duration-200 ${
        dragOver
          ? 'border-brand-500 bg-brand-600/8'
          : 'hover:border-white/20 hover:bg-white/2'
      }`}
      style={{
        border: `2px dashed ${dragOver ? 'rgba(124,58,237,0.5)' : 'rgba(255,255,255,0.1)'}`,
        padding: '32px 24px',
      }}
    >
      <input
        type="file"
        accept=".csv,.txt"
        className="hidden"
        id="email-file-upload"
        onChange={(e) => processFile(e.target.files[0])}
      />
      <label htmlFor="email-file-upload" className="cursor-pointer block">
        <div className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center"
          style={{ background: dragOver ? 'rgba(124,58,237,0.15)' : 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Upload size={20} className={dragOver ? 'text-brand-400' : 'text-zinc-600'} />
        </div>
        <p className="text-sm font-semibold text-zinc-300 mb-1">
          {dragOver ? 'Drop to upload' : 'Upload recipient list'}
        </p>
        <p className="text-xs text-zinc-600">Drag & drop or click to browse · CSV / TXT</p>
      </label>
    </div>
  );
}
