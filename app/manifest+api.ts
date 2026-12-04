import { Text, View } from 'react-native';

const manifest = {
  name: 'REVORA',
  short_name: 'REVORA',
  description: 'Simulateur de son de moteur sportif en temps réel',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#0A0C10',
  theme_color: '#0A0C10',
  icons: [
    { src: '/assets/images/revora-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/assets/images/revora-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/assets/images/revora-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};

export const getResponseMeta = () => ({
  headers: { 'Content-Type': 'application/manifest+json' },
});

export async function GET(): Promise<Response> {
  return new Response(JSON.stringify(manifest), {
    headers: {
      'Content-Type': 'application/manifest+json',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

export default function Manifest() {
  return (
    <View>
      <Text>manifest</Text>
    </View>
  );
}
