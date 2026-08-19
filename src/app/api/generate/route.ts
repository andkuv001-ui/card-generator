import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { generateCardText } from '@/lib/ai/router-ai';
import { generateCardPhotos } from '@/lib/generator/pipeline';
import { removeBackground, generateBackground } from '@/lib/image/background-removal';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const productName = formData.get('productName') as string | null;
    const features = formData.get('features') as string | null;
    const priceStr = formData.get('price') as string | null;
    const platform = formData.get('platform') as string | null;
    const photo = formData.get('photo') as File | null;

    if (!productName) {
      return NextResponse.json({ error: 'productName is required' }, { status: 400 });
    }

    if (!photo) {
      return NextResponse.json({ error: 'photo is required' }, { status: 400 });
    }

    const price = priceStr ? parseFloat(priceStr) : null;

    // Check credits
    const { data: profile } = await supabase
      .from('profiles')
      .select('credits_remaining')
      .eq('id', user.id)
      .single();

    if (!profile || profile.credits_remaining <= 0) {
      return NextResponse.json({ error: 'No credits remaining' }, { status: 403 });
    }

    // Create job record
    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .insert({
        user_id: user.id,
        status: 'processing',
        platform: platform || 'avito',
        product_name: productName,
        features: features || null,
        price: price || null,
        processing_started_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    if (jobError || !job) {
      return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
    }

    try {
      // Step 1: Generate text with AI
      const aiText = await generateCardText(productName, features || '', price ?? undefined);

      // Step 2: Remove background from product photo
      const photoBuffer = Buffer.from(await photo.arrayBuffer());
      let productNoBg: Buffer;
      try {
        productNoBg = await removeBackground(photoBuffer);
      } catch {
        productNoBg = photoBuffer;
      }

      const productBase64 = productNoBg.toString('base64');

      // Step 3: Generate background (optional - use default if fails)
      let bgBase64: string | undefined;
      try {
        const bgBuffer = await generateBackground('product');
        bgBase64 = bgBuffer.toString('base64');
      } catch {
        bgBase64 = undefined;
      }

      // Step 4: Generate card photos via Puppeteer
      const photos = await generateCardPhotos({
        productName,
        title: aiText.title,
        bullets: aiText.bullets,
        cta: aiText.cta,
        price: price ?? null,
        productImageBase64: productBase64,
        backgroundBase64: bgBase64,
        platform: platform || undefined,
        features: features || undefined,
      });

      // Step 5: Upload results to Supabase Storage
      const resultUrls: Record<string, string> = {};

      for (const photo of photos) {
        const path = `${user.id}/${job.id}/photo_${photo.index}.jpg`;
        const { error: uploadError } = await supabase.storage
          .from('results')
          .upload(path, photo.buffer, {
            contentType: 'image/jpeg',
            upsert: true,
          });

        if (!uploadError) {
          const { data: urlData } = supabase.storage.from('results').getPublicUrl(path);
          resultUrls[`photo_${photo.index}`] = urlData.publicUrl;
        }
      }

      // Step 6: Update job
      await supabase
        .from('jobs')
        .update({
          status: 'completed',
          result_urls: resultUrls,
          ai_generated_text: aiText,
          original_photo_url: `uploads/${user.id}/${job.id}/original.jpg`,
          processing_completed_at: new Date().toISOString(),
        })
        .eq('id', job.id);

      // Step 7: Decrement credits
      await supabase
        .from('profiles')
        .update({ credits_remaining: profile.credits_remaining - 1 })
        .eq('id', user.id);

      return NextResponse.json({
        jobId: job.id,
        status: 'completed',
        resultUrls,
        aiText,
      });
    } catch (processingError) {
      await supabase
        .from('jobs')
        .update({
          status: 'failed',
          error_message: processingError instanceof Error ? processingError.message : 'Unknown error',
          processing_completed_at: new Date().toISOString(),
        })
        .eq('id', job.id);

      throw processingError;
    }
  } catch (error) {
    console.error('Generate error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
