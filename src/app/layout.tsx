import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";

export const metadata: Metadata = {
  title: 'GiocaConAmici.it: Incontri, Giochi di Parole e Nuove Amicizie',
  description: 'La nuova piattaforma per conoscere persone attraverso giochi di parole e sfide intellettuali. Chatta, gioca e trova la tua anima gemella. Iscriviti ora!',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="it">
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
