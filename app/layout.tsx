import type { Metadata } from 'next';
import { Unbounded, Onest } from 'next/font/google';
import './globals.css';

const display = Unbounded({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-display',
  weight: ['400', '500', '600'],
});
const body = Onest({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-body',
  weight: ['300', '400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'CLICK — платёжная экосистема',
  description: '3D-презентация о платёжной экосистеме CLICK',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
