import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/** Root HTML for web: PWA metadata, Apple touch tags, service worker registration. */
export default function RootLayout({ children }: PropsWithChildren) {
  return (
    <html lang="fr" style={{ backgroundColor: '#0A0C10' }}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <title>REVORA — Simulateur de son de moteur</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />

        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#0A0C10" />

        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="REVORA" />
        <link rel="apple-touch-icon" href="/assets/images/revora-192.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/assets/images/revora-192.png" />

        {/* Use an image that actually exists in public/assets/images. */}
        <link rel="icon" type="image/png" href="/assets/images/revora-192.png" />

        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: 'html,body{background-color:#0A0C10;margin:0;padding:0;}' }} />
      </head>
      <body style={{ backgroundColor: '#0A0C10', margin: 0 }}>
        <div id="root" style={{ backgroundColor: '#0A0C10', minHeight: '100vh' }}>{children}</div>
      </body>
      <script
        dangerouslySetInnerHTML={{
          __html: `if ('serviceWorker' in navigator) { window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); }); }`,
        }}
      />
    </html>
  );
}
