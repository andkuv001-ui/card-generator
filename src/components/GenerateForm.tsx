'use client';

import { useState, useRef } from 'react';

interface GenerateResult {
  jobId: string;
  status: string;
  resultUrls: Record<string, string>;
  aiText: {
    title: string;
    bullets: string[];
    cta: string;
  };
}

export default function GenerateForm() {
  const [productName, setProductName] = useState('');
  const [features, setFeatures] = useState('');
  const [price, setPrice] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoFile || !productName) return;

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('photo', photoFile);
      formData.append('productName', productName);
      if (features) formData.append('features', features);
      if (price) formData.append('price', price);
      formData.append('platform', 'avito');

      const response = await fetch('/api/generate', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate');
      }

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <div className="space-y-6">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h3 className="text-green-800 font-semibold">Генерация завершена!</h3>
          <p className="text-green-600 text-sm mt-1">
            Сгенерировано {Object.keys(result.resultUrls).length} фото
          </p>
        </div>

        <div>
          <h4 className="font-medium text-gray-700 mb-2">AI-текст:</h4>
          <p className="text-sm text-gray-600"><strong>Заголовок:</strong> {result.aiText.title}</p>
          <ul className="text-sm text-gray-600 mt-1 space-y-1">
            {result.aiText.bullets.map((b, i) => (
              <li key={i}>• {b}</li>
            ))}
          </ul>
          <p className="text-sm text-gray-600 mt-1"><strong>CTA:</strong> {result.aiText.cta}</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {Object.entries(result.resultUrls).map(([key, url]) => (
            <div key={key} className="relative group">
              <img src={url} alt={key} className="w-full rounded-lg shadow-md" />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                <a
                  href={url}
                  download
                  className="bg-white text-gray-800 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-100"
                >
                  Скачать
                </a>
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-3">
          <a
            href={`/api/download/${result.jobId}`}
            className="bg-orange-500 text-white px-6 py-3 rounded-lg font-medium hover:bg-orange-600"
          >
            Скачать все фото (ZIP)
          </a>
          <button
            onClick={() => {
              setResult(null);
              setProductName('');
              setFeatures('');
              setPrice('');
              setPhotoFile(null);
              setPreview(null);
            }}
            className="bg-gray-200 text-gray-700 px-6 py-3 rounded-lg font-medium hover:bg-gray-300"
          >
            Новая генерация
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Фото товара *
        </label>
        <div
          onClick={() => fileRef.current?.click()}
          className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-orange-400 transition-colors"
        >
          {preview ? (
            <img src={preview} alt="Preview" className="max-h-48 mx-auto rounded-lg" />
          ) : (
            <div>
              <p className="text-gray-500">Нажмите или перетащите фото</p>
              <p className="text-gray-400 text-sm mt-1">JPG, PNG, до 10MB</p>
            </div>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Название товара *
        </label>
        <input
          type="text"
          value={productName}
          onChange={(e) => setProductName(e.target.value)}
          placeholder="Например: Беспроводные наушники Xiaomi"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Характеристики
        </label>
        <textarea
          value={features}
          onChange={(e) => setFeatures(e.target.value)}
          placeholder={"Каждая характеристика с новой строки:\nЦвет: Чёрный\nВес: 250г\nБатарея: 40 часов"}
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Цена (₽)</label>
        <input
          type="number"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="2990"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
        />
      </div>

      {error && <p className="text-red-500 text-sm">{error}</p>}

      <button
        type="submit"
        disabled={loading || !photoFile || !productName}
        className="w-full bg-orange-500 text-white py-3 px-4 rounded-lg font-medium hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Генерация карточек...
          </span>
        ) : (
          'Сгенерировать карточки'
        )}
      </button>
    </form>
  );
}
