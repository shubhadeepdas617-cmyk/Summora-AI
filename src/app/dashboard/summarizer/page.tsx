'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Sparkles,
  FileText,
  AlignLeft,
  Loader2,
  Trash2,
  History,
  Clock,
  BookOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SummaryOptions } from '@/components/summarizer/SummaryOptions';
import { SummaryPanel } from '@/components/summarizer/SummaryPanel';
import { FileUploadDropzone } from '@/components/summarizer/FileUploadDropzone';
import { useToast } from '@/components/ui/toast';
import { SummaryConfig, SavedSummary } from '@/types';
import { DEFAULT_MODEL, GROQ_MODELS } from '@/config/models';
import {
  getRecentSummaries,
  saveSummary,
  deleteSummary,
} from '@/lib/storage';

export default function SummarizerPage() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const summaryIdParam = searchParams.get('id');

  const [inputMode, setInputMode] = React.useState<'paste' | 'file'>('paste');
  const [pastedText, setPastedText] = React.useState('');
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);

  const [config, setConfig] = React.useState<SummaryConfig>({
    type: 'detailed',
    length: 'medium',
    language: 'English',
    model: DEFAULT_MODEL,
  });

  const [currentSummary, setCurrentSummary] = React.useState<SavedSummary | null>(null);
  const [recentSummaries, setRecentSummaries] = React.useState<SavedSummary[]>([]);
  const [streamingContent, setStreamingContent] = React.useState('');
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  // Load recent summaries from localStorage on mount
  React.useEffect(() => {
    const list = getRecentSummaries();
    setRecentSummaries(list);

    if (summaryIdParam) {
      const match = list.find((s) => s.id === summaryIdParam);
      if (match) {
        setCurrentSummary(match);
      }
    } else if (list.length > 0 && !currentSummary) {
      setCurrentSummary(list[0]);
    }
  }, [summaryIdParam]);

  // Live input metrics
  const inputWords = React.useMemo(() => {
    if (inputMode === 'paste') {
      return pastedText.split(/\s+/).filter(Boolean).length;
    }
    // For file, estimate ~300 words per 2KB if text/plain or based on file size
    if (selectedFile) {
      return Math.round(selectedFile.size / 6.5);
    }
    return 0;
  }, [inputMode, pastedText, selectedFile]);

  const inputReadingTime = Math.max(1, Math.ceil(inputWords / 200));

  const handleGenerate = async () => {
    if (inputMode === 'paste' && !pastedText.trim()) {
      toast('Please enter or paste text to summarize.', 'error');
      return;
    }
    if (inputMode === 'file' && !selectedFile) {
      toast('Please choose or drop a PDF, DOCX, or TXT file.', 'error');
      return;
    }

    setLoading(true);
    setIsStreaming(true);
    setStreamingContent('');
    setCurrentSummary(null);

    try {
      let res: Response;

      if (inputMode === 'file' && selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('type', config.type);
        formData.append('length', config.length);
        formData.append('language', config.language);
        formData.append('model', config.model);

        res = await fetch('/api/summarize', {
          method: 'POST',
          body: formData,
        });
      } else {
        res = await fetch('/api/summarize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: pastedText.trim(),
            type: config.type,
            length: config.length,
            language: config.language,
            model: config.model,
          }),
        });
      }

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Request failed with status ${res.status}`);
      }

      if (!res.body) {
        throw new Error('ReadableStream not supported by browser.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        fullText += chunk;
        setStreamingContent(fullText);
      }

      setIsStreaming(false);

      // Save generated summary to localStorage
      const title =
        selectedFile?.name.replace(/\.[^/.]+$/, '') ||
        pastedText.slice(0, 50).trim() + (pastedText.length > 50 ? '...' : '') ||
        'Document Summary';

      const finalOutputWords = fullText.split(/\s+/).filter(Boolean).length;

      const saved = saveSummary({
        title,
        summaryType: config.type,
        length: config.length,
        language: config.language,
        model: config.model,
        content: fullText,
        inputWordCount: inputWords,
        outputWordCount: finalOutputWords,
        inputReadingTimeMinutes: inputReadingTime,
        outputReadingTimeMinutes: Math.max(1, Math.ceil(finalOutputWords / 200)),
        sourceType: inputMode === 'file' ? 'file' : 'pasted',
        fileName: selectedFile?.name,
      });

      setCurrentSummary(saved);
      setRecentSummaries(getRecentSummaries());
      toast('Summary synthesized successfully!', 'success');
    } catch (err: any) {
      console.error(err);
      toast(err.message || 'Summarization failed. Please try again.', 'error');
    } finally {
      setLoading(false);
      setIsStreaming(false);
    }
  };

  const handleDeleteSummary = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const updated = deleteSummary(id);
    setRecentSummaries(updated);
    if (currentSummary?.id === id) {
      setCurrentSummary(updated.length > 0 ? updated[0] : null);
    }
    toast('Summary deleted from local history', 'info');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Page Title */}
      <div>
        <h2 className="text-xl font-black tracking-tight text-foreground">
          AI Summarizer
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Transform lengthy documents into actionable knowledge with intelligent AI summarization.
        </p>
      </div>

      {/* Two-Panel Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Input Panel & Options (Span 5) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-3.5">
            {/* Input Mode Tabs */}
            <div className="flex rounded-xl bg-muted/60 p-1 text-xs font-semibold border border-border/60">
              <button
                type="button"
                onClick={() => setInputMode('paste')}
                className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center space-x-1.5 ${
                  inputMode === 'paste'
                    ? 'bg-card text-foreground shadow-xs font-bold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <AlignLeft className="h-3.5 w-3.5" />
                <span>Paste Text</span>
              </button>
              <button
                type="button"
                onClick={() => setInputMode('file')}
                className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center space-x-1.5 ${
                  inputMode === 'file'
                    ? 'bg-card text-foreground shadow-xs font-bold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Upload Document</span>
              </button>
            </div>

            {/* Input Body */}
            {inputMode === 'paste' ? (
              <div className="space-y-2">
                <textarea
                  rows={8}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Paste your research paper, lecture notes, article, or dense document here..."
                  className="w-full rounded-xl border border-input bg-card p-3.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 shadow-xs resize-none"
                />
                {pastedText.trim().length > 0 && (
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
                    <span>
                      <strong className="text-foreground">{inputWords.toLocaleString()}</strong> words
                    </span>
                    <span>~{inputReadingTime} min read</span>
                  </div>
                )}
              </div>
            ) : (
              <FileUploadDropzone
                file={selectedFile}
                onFileSelect={setSelectedFile}
                disabled={loading}
              />
            )}
          </div>

          {/* Options Component */}
          <SummaryOptions
            config={config}
            onChange={setConfig}
            disabled={loading || isStreaming}
          />

          {/* Generate Button */}
          <Button
            onClick={handleGenerate}
            disabled={
              loading ||
              isStreaming ||
              (inputMode === 'paste' ? !pastedText.trim() : !selectedFile)
            }
            size="lg"
            className="w-full h-12 space-x-2 text-sm font-bold shadow-xl shadow-purple-500/25 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-700 hover:to-indigo-700 text-white transition-all active:scale-[0.99]"
          >
            {loading || isStreaming ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Synthesizing Document...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Generate Summary</span>
              </>
            )}
          </Button>

          {/* Recent Summaries Quick Shelf */}
          {recentSummaries.length > 0 && (
            <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs space-y-2.5">
              <div className="flex items-center space-x-2 text-xs font-bold text-foreground">
                <History className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                <span>Recent Summaries ({recentSummaries.length})</span>
              </div>
              <div className="divide-y divide-border/60 max-h-48 overflow-y-auto pr-1">
                {recentSummaries.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setCurrentSummary(item);
                      setStreamingContent('');
                    }}
                    className={`py-2 px-2 rounded-lg flex items-center justify-between cursor-pointer transition-colors ${
                      currentSummary?.id === item.id
                        ? 'bg-purple-500/10 text-purple-700 dark:text-purple-300 font-bold'
                        : 'hover:bg-muted/60 text-muted-foreground'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {item.title}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {item.outputWordCount} words • {item.summaryType}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteSummary(e, item.id)}
                      className="p-1 rounded text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors shrink-0"
                      title="Delete from history"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Output Result Panel (Span 7) */}
        <div className="lg:col-span-7">
          <SummaryPanel
            summary={currentSummary}
            streamingContent={streamingContent}
            isStreaming={isStreaming}
            loading={loading}
            onRegenerate={handleGenerate}
          />
        </div>
      </div>
    </motion.div>
  );
}
