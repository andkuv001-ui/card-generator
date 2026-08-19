import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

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

    // Return first photo as direct download
    const firstEntry = photoEntries[0];
    const imageUrl = firstEntry[1] as string;

    const imageResponse = await fetch(imageUrl);
    if (!imageResponse.ok) {
      return NextResponse.json({ error: 'Failed to fetch image' }, { status: 500 });
    }

    const imageBuffer = await imageResponse.arrayBuffer();
    const filename = `${job.product_name.replace(/[^a-zA-Zа-яА-Я0-9]/g, '_')}_card.jpg`;

    return new NextResponse(imageBuffer, {
      headers: {
        'Content-Type': 'image/jpeg',
        'Content-Disposition': `attachment; filename="${filename}"`,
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
