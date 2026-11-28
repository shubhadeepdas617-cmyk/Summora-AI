import * as React from 'react';

import { AlertTriangle, Copy, Check, Download, RefreshCw, Sparkles, FileDown, Clock, BookOpen, Printer, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import { SavedSummary } from '@/types';
import { MarkdownRenderer } from './MarkdownRenderer';

interface SummaryPanelProps {
  summary: SavedSummary | null;
  streamingContent?: string;
  isStreaming?: boolean;
  loading: boolean;
  onRegenerate: () => void;
  // UI enhancements
  stage?: string;
  error?: string;
  onRetry?: () => void;
}

export function SummaryPanel({
  summary,
  streamingContent = '',
  isStreaming = false,
  loading,
  onRegenerate,
  stage,
  error,
  onRetry,
}: SummaryPanelProps) {
  const { toast } = useToast();
  const [copied, setCopied] = React.useState(false);

  const displayContent = isStreaming ? streamingContent : summary?.content || '';
  const wordCount = displayContent.split(/\s+/).filter(Boolean).length;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  const handleCopy = () => {
    if (!displayContent) return;
    navigator.clipboard.writeText(displayContent);
    setCopied(true);
    toast('Formatted summary copied to clipboard!', 'info');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    if (!displayContent) return;
    const cleanText = displayContent
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/\[\s*\]/g, '•')
      .replace(/\[x\]/gi, '✓');
    const title = summary?.title || 'Document Summary';
    const blob = new Blob([`${title}\n${'='.repeat(title.length)}\n\n${cleanText}`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-summary.txt`;
    link.click();
    URL.revokeObjectURL(url);
    toast('Downloaded as plain text file (.txt)', 'success');
  };

  const handleDownloadMd = () => {
    if (!displayContent) return;
    const title = summary?.title || 'Document Summary';
    const blob = new Blob([`# ${title}\n\n${displayContent}`], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-summary.md`;
    link.click();
    URL.revokeObjectURL(url);
    toast('Downloaded as Markdown document (.md)', 'success');
  };

  const handlePrint = () => {
    if (!displayContent) return;
    window.print();
  };

  // Loading / error skeleton
  if (loading) {
    if (error) {
      return (
        <div className="rounded-3xl border border-dashed border-red-400/50 bg-card/60 p-8 flex flex-col items-center justify-center min-h-[520px] text-center space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-red-100 flex items-center justify-center text-red-600 shadow-lg animate-bounce">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-foreground">Error</h3>
            <p className="text-xs text-muted-foreground max-w-sm">{error}</p>
          </div>
          {onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry} className="mt-2">
              Retry
            </Button>
          )}
        </div>
      );
    }
    return (
      <div className="rounded-3xl border border-dashed border-purple-400/50 dark:border-purple-800/50 bg-card/60 p-8 flex flex-col items-start space-y-4 min-h-[520px]">
        <h3 className="text-base font-bold text-foreground">Generating your summary</h3>
        <Badge variant="default" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 px-2 py-0.5 rounded-md text-xs font-medium">
          Processing
        </Badge>
        <div className="mt-4 w-full max-w-md space-y-3">
          {/* Stage 1: Document uploaded */}
          <div className="flex items-center space-x-2">
            {stage && stage !== 'Preparing summary' ? (
              <Check className="h-5 w-5 text-emerald-500" />
            ) : (
              <Loader2 className="h-5 w-5 animate-spin text-purple-600" />
            )}
            <span className="text-sm text-foreground">Document uploaded successfully</span>
          </div>
          {/* Stage 2: Extracting document text */}
          <div className="flex items-center space-x-2">
            {stage === 'Extracting document text' ? (
              <Loader2 className="h-5 w-5 animate-spin text-purple-600" />
            ) : (stage && stage !== 'Extracting document text' && stage !== 'Generating AI summary' && stage !== 'Summary completed' ? (
              <Check className="h-5 w-5 text-emerald-500" />
            ) : null)}
            <span className="text-sm text-foreground">Extracting document text</span>
          </div>
          {/* Stage 3: Generating AI summary */}
          <div className="flex items-center space-x-2">
            {stage === 'Generating AI summary' ? (
              <Loader2 className="h-5 w-5 animate-spin text-purple-600" />
            ) : (stage === 'Summary completed' ? (
              <Check className="h-5 w-5 text-emerald-500" />
            ) : null)}
            <span className="text-sm text-foreground">Generating AI summary...</span>
          </div>
          {/* Progress bar */}
          <div className="mt-2 w-full h-2 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full bg-purple-600 transition-all duration-500 ${stage && stage !== 'Summary completed' ? 'animate-pulse' : ''}`}
              style={{ width: (() => {
                switch (stage) {
                  case 'Extracting document text':
                    return '33%';
                  case 'Generating AI summary':
                    return '66%';
                  case 'Summary completed':
                    return '100%';
                  default:
                    return '0%';
                }
              })() }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            The summarization process may take a few seconds depending on document size.
          </p>
        </div>
      </div>
    );
  }

  // Empty state
  if (!summary && !isStreaming && !displayContent) {
    return (
      <div className="rounded-3xl border border-dashed border-border bg-card/40 p-8 flex flex-col items-center justify-center min-h-[520px] text-center space-y-4">
        <div className="h-12 w-12 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground shadow-xs">
          <Sparkles className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-foreground">No Summary Generated Yet</h3>
          <p className="text-xs text-muted-foreground max-w-sm">
            Paste text or drop a PDF, DOCX, or TXT file on the left, customize your preferences, and click "Generate Summary".
          </p>
        </div>
      </div>
    );
  }

  const inputWords = summary?.inputWordCount || 0;
  const reductionPercent = inputWords > 0 && wordCount > 0 ? Math.max(0, Math.round(((inputWords - wordCount) / inputWords) * 100)) : null;
  const displayType = summary?.summaryType ? summary.summaryType.replace(/_/g, ' ') : 'Summary';

  return (
    <div className="rounded-3xl border border-border/80 bg-card shadow-sm overflow-hidden flex flex-col min-h-[520px] transition-all">
      {/* Header */}
      <div className="p-5 border-b border-border/80 bg-card/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center space-x-2">
            <Badge variant="indigo" className="text-[10px] font-bold uppercase tracking-wider capitalize">
              {displayType}
            </Badge>
            {isStreaming && (
              <span className="inline-flex items-center space-x-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Streaming</span>
              </span>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-bold text-foreground truncate">
            {summary?.title || (isStreaming ? 'Streaming AI Synthesis...' : 'Generated Summary')}
          </h2>
        </div>
        {/* Action Controls */}
        <div className="flex items-center space-x-1.5 flex-wrap shrink-0">
          <Button variant="outline" size="sm" onClick={handleCopy} disabled={!displayContent} className="h-8 space-x-1.5 text-xs font-semibold" title="Copy to clipboard">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownloadTxt} disabled={!displayContent || isStreaming} className="h-8 space-x-1.5 text-xs font-semibold" title="Download clean plain text">
            <Download className="h-3.5 w-3.5" />
            <span>.TXT</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownloadMd} disabled={!displayContent || isStreaming} className="h-8 space-x-1.5 text-xs font-semibold" title="Download Markdown file">
            <FileDown className="h-3.5 w-3.5" />
            <span>.MD</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrint} disabled={!displayContent || isStreaming} className="h-8 space-x-1.5 text-xs font-semibold hidden md:inline-flex" title="Print or Save as PDF">
            <Printer className="h-3.5 w-3.5" />
            <span>Print</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={onRegenerate} disabled={loading || isStreaming} className="h-8 px-2 text-xs" title="Regenerate summary">
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      {/* Metrics Bar */}
      <div className="px-5 py-2.5 border-b border-border/60 bg-muted/20 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-1.5">
            <BookOpen className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
            <span><strong className="text-foreground">{wordCount.toLocaleString()}</strong> words</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Clock className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
            <span>~{readingTime} min read</span>
          </div>
        </div>
        {reductionPercent !== null && (
          <div className="flex items-center space-x-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <span>{reductionPercent}% more concise than source</span>
          </div>
        )}
      </div>
      {/* Content */}
      <div className="p-6 md:p-8 overflow-y-auto max-h-[660px]">
        <MarkdownRenderer content={displayContent} isStreaming={isStreaming} />
      </div>
    </div>
  );
}
