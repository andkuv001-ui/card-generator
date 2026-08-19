import OpenAI from 'openai';
import type { AiGeneratedText } from '@/types';

const client = new OpenAI({
  apiKey: process.env.ROUTERAI_API_KEY,
  baseURL: process.env.ROUTERAI_BASE_URL,
});

const SYSTEM_PROMPT = `Ты — маркетолог-копирайтер для карточек товаров на классифайдах.

На выходе дай ТОЛЬКО валидный JSON без markdown:
{
  "title": "Заголовок для главного фото (до 50 символов, цепляющий)",
  "bullets": [
    "Буллит 1 (до 60 символов, конкретная выгода)",
    "Буллит 2",
    "Буллит 3",
    "Буллит 4"
  ],
  "cta": "Призыв к действию для последнего фото (до 40 символов)"
}

Правила:
- Не используй капс
- Конкретные цифры вместо общих слов
- Фокус на выгоде для покупателя
- Цена указывается отдельно, не в тексте
- Возвращай ТОЛЬКО JSON, никакого дополнительного текста`;

export async function generateCardText(
  productName: string,
  features: string,
  price?: number
): Promise<AiGeneratedText> {
  const userMessage = `Название товара: ${productName}
Характеристики: ${features || 'не указаны'}
Цена: ${price ? `${price} ₽` : 'не указана'}`;

  const response = await client.chat.completions.create({
    model: 'openai/gpt-4o-mini',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userMessage },
    ],
    temperature: 0.7,
    max_tokens: 500,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('Empty response from AI');
  }

  const cleaned = content.replace(/```json\n?|\n?```/g, '').trim();
  const parsed = JSON.parse(cleaned) as AiGeneratedText;

  if (!parsed.title || !Array.isArray(parsed.bullets) || !parsed.cta) {
    throw new Error('Invalid AI response structure');
  }

  return parsed;
}

export async function validatePhotoQuality(
  imageUrl: string
): Promise<{ ok: boolean; reason?: string }> {
  try {
    const response = await client.chat.completions.create({
      model: 'openai/gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'Ты — модератор фото товаров. Оцени качество фото. Верни JSON: {"ok": true/false, "reason": "причина отказа"}. Проблемы: размытость, плохое освещение, не товар на фото, слишком маленький товар.',
        },
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: imageUrl },
            },
            {
              type: 'text',
              text: 'Оцени качество этого фото для использования в карточке товара на классифайде.',
            },
          ],
        },
      ],
      max_tokens: 200,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return { ok: false, reason: 'Empty response' };

    const cleaned = content.replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return { ok: true };
  }
}
