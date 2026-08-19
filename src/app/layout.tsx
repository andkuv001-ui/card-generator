import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CardGenerator — Карточки товаров для классифайдов",
  description: "Генерация профессиональных карточек товаров для Avito, Wildberries, Ozon за минуту",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
