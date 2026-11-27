import { NextRequest, NextResponse } from 'next/server';
import { createSummaryStream, formatGroqError, resolveModel } from '@/lib/groq';
import { extractTextFromBuffer } from '@/lib/document-parser';
import { validateFileUpload } from '@/lib/validation';
import { SummaryType, SummaryLength } from '@/types';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  let model = resolveModel();
  try {
    const contentType = request.headers.get('content-type') || '';
    let textToSummarize = '';
    let type: SummaryType = 'detailed';
    let length: SummaryLength = 'medium';
    let language = 'English';
    let fileName: string | undefined = undefined;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      type = (formData.get('type') as SummaryType) || 'detailed';
      length = (formData.get('length') as SummaryLength) || 'medium';
      language = (formData.get('language') as string) || 'English';
      model = resolveModel((formData.get('model') as string) || undefined);

      if (!file) {
        return NextResponse.json(
          { error: 'No file was provided in the upload request.' },
          { status: 400 }
        );
      }

      const validation = validateFileUpload({
        name: file.name,
        size: file.size,
        type: file.type,
      });

      if (!validation.valid) {
        return NextResponse.json({ error: validation.error }, { status: 422 });
      }

      fileName = file.name;
      const buffer = Buffer.from(await file.arrayBuffer());
      const extracted = await extractTextFromBuffer(buffer, file.name, file.type || 'application/octet-stream');
      textToSummarize = extracted.text;
    } else {
      const body = await request.json().catch(() => ({}));
      textToSummarize = body.text || '';
      type = body.type || 'detailed';
      length = body.length || 'medium';
      language = body.language || 'English';
      model = resolveModel(body.model);
    }

    if (!textToSummarize || textToSummarize.trim().length === 0) {
      return NextResponse.json(
        { error: 'No text content available to summarize. Please enter text or upload a valid document.' },
        { status: 400 }
      );
    }

    // Create streaming response from Groq using the resolved valid model
    const stream = await createSummaryStream(textToSummarize, {
      type,
      length,
      language,
      model,
    });

    const headers = new Headers({
      'Content-Type': 'text/plain; charset=utf-8',
      'Transfer-Encoding': 'chunked',
      'X-Content-Type-Options': 'nosniff',
      'X-Groq-Model': encodeURIComponent(model),
    });

    if (fileName) {
      headers.set('X-File-Name', encodeURIComponent(fileName));
    }

    return new Response(stream, { headers });
  } catch (err: any) {
    console.error('Groq summarization error:', err);
    const { status, message } = formatGroqError(err, model);
    return NextResponse.json({ error: message }, { status });
  }
}
