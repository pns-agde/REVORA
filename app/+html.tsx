import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/** Root HTML for web: PWA metadata, Apple touch tags, service worker registration. */
export default function RootLayout({ children }: PropsWithChildren) {
  return (
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <title>REVORA — Simulateur de son de moteur</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />

        {/* PWA */}
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#0A0C10" />

        {/* iOS standalone */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="REVORA" />
        <link rel="apple-touch-icon" href="/assets/images/revora-192.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/assets/images/revora-192.png" />

        {/* favicon */}
        <link rel="icon" type="image/png" href="/assets/images/favicon.png" />

        <ScrollViewStyleReset />
      </head>
      <body style={{ backgroundColor: '#0A0C10' }}>{children}</body>
      <script
        dangerouslySetInnerHTML={{
          __html: `if ('serviceWorker' in navigator) { window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js'); }); }`,
        }}
      />
    </html>
  );
}
