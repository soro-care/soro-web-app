import { ThemeProvider } from '@/components/providers/ThemeProvider';
import type { Metadata, Viewport } from 'next';
import './fonts.css';
import './globals.css';
import { Providers } from './providers';

// Industry Standard SEO
export const metadata: Metadata = {
  title: 'SORO - Mental Health Support Platform',
  description:
    'Your trusted companion for mental wellness. Connect with certified professionals, access self-help tools, and join a supportive community.',
  manifest: '/manifest.json',
  metadataBase: new URL('https://soro.care'), // Replace with your actual domain
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/',
    siteName: 'SORO',
    title: 'SORO - Mental Health Support Platform',
    description: 'Your trusted companion for mental wellness',
    images: [
      {
        url: '/hero.png', // MUST create a 1200x630px image in your public folder
        width: 1200,
        height: 630,
        alt: 'SORO Mental Health Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SORO - Mental Health Support Platform',
    description: 'Your trusted companion for mental wellness.',
    images: ['/hero.png'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f8fc' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1b2c' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        {/* The ThemeProvider handles the dark class injection instantly */}
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Providers>{children}</Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
