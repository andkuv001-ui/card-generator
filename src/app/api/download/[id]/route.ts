import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import JSZip from 'jszip';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    const { data: job, error } = await supabase
      .from('jobs')
      .select('id, status, result_urls, product_name')
      .eq('id', id)
      .single();

    if (error || !job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    if (job.status !== 'completed' || !job.result_urls) {
      return NextResponse.json({ error: 'Job not completed' }, { status: 400 });
    }

    const photoEntries = Object.entries(job.result_urls);
    if (photoEntries.length === 0) {
      return NextResponse.json({ error: 'No photos available' }, { status: 404 });
    }

    const zip = new JSZip();

    for (const [key, url] of photoEntries) {
      const imageResponse = await fetch(url as string);
      if (!imageResponse.ok) continue;
      const buffer = Buffer.from(await imageResponse.arrayBuffer());
      zip.file(`${key}.jpg`, new Uint8Array(buffer));
    }

    const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
    const zipName = `${job.product_name.replace(/[^a-zA-Zа-яА-Я0-9]/g, '_')}_cards.zip`;

    return new NextResponse(new Uint8Array(zipBuffer), {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${zipName}"`,
        'Content-Length': zipBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error('Download error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
