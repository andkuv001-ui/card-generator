'use client';

import GenerateForm from '@/components/GenerateForm';

export default function ClientApp() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-gray-900">
            <span className="text-orange-500">Card</span>Generator
          </h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              Карточки товаров за минуту
            </h2>
            <p className="text-gray-500">
              Загрузите фото товара и заполните информацию
            </p>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <GenerateForm />
          </div>
        </div>
      </main>
    </div>
  );
}
