import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ZipArchive } from 'archiver';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: job, error } = await supabase
      .from('jobs')
      .select('id, status, result_urls, product_name')
      .eq('id', id)
      .eq('user_id', user.id)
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

    const zipName = `${job.product_name.replace(/[^a-zA-Zа-яА-Я0-9]/g, '_')}_cards.zip`;

    const chunks: Buffer[] = [];
    const archive = new ZipArchive();

    archive.on('data', (chunk: Buffer) => chunks.push(chunk));

    for (const [key, url] of photoEntries) {
      const imageResponse = await fetch(url as string);
      if (!imageResponse.ok) continue;
      const buffer = Buffer.from(await imageResponse.arrayBuffer());
      archive.append(buffer, { name: `${key}.jpg` });
    }

    await archive.finalize();
    const zipBuffer = Buffer.concat(chunks);

    return new NextResponse(zipBuffer, {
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
