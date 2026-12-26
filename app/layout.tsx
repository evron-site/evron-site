import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'EVRON — NIGHT HAWK',
  description: 'EVRON NIGHT HAWK — hareketli aydınlatma ve akıllı kontrol sistemi.',
  metadataBase: new URL('https://evron.com.tr'),
  openGraph: {
    title: 'EVRON — NIGHT HAWK',
    description: 'Hareketli aydınlatma ve akıllı kontrol sistemleri.',
    url: 'https://evron.com.tr',
    siteName: 'EVRON',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
