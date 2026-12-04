import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Play, Square, Bluetooth, Zap, ShieldAlert } from 'lucide-react-native';
import Tachometer from '@/components/Tachometer';
import PowerCurve from '@/components/PowerCurve';
import { LogoHeader } from '@/components/LogoHeader';
import EngineGlyph from '@/components/EngineGlyph';
import { useDrive } from '@/context/DriveContext';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, FontSize } from '@/constants/theme';

export default function MainScreen() {
  const { state, running, engine, error, start, stop, settings } = useDrive();
  const { isWide } = useBreakpoint();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [demo, setDemo] = useState(false);

  const toggle = async (demoMode: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      if (running && demoMode === demo) {
        await stop();
        setDemo(false);
      } else {
        setDemo(demoMode);
        await start(demoMode);
      }
    } finally {
      setBusy(false);
    }
  };

  const boostActive = state.boost > 0.1;

  const controls = (
    <View style={[styles.panel, isWide && styles.panelWide]}>
      <View style={styles.statusRow}>
        <View style={styles.statusItem}>
          <Bluetooth size={16} color={running ? Colors.success : Colors.textMuted} />
          <Text style={styles.statusLabel}>{running ? 'Audio actif' : 'Audio arrêté'}</Text>
        </View>
        <View style={styles.statusItem}>
          <Zap size={16} color={boostActive ? Colors.accent : Colors.textMuted} />
          <Text style={styles.statusLabel}>{boostActive ? 'Turbo' : 'Atmo'}</Text>
        </View>
        <View style={styles.statusItem}>
          <Text style={[styles.statusLabel, { color: state.throttle > 0.1 ? Colors.accent : Colors.textMuted }]}>
            Accélérateur {Math.round(state.throttle * 100)}%
          </Text>
        </View>
      </View>

      <View style={styles.specBox}>
        <EngineGlyph glyph={engine.glyph} color={engine.color} size={isWide ? 90 : 64} />
        <View style={styles.specText}>
          <Text style={styles.specName}>{engine.name}</Text>
          <Text style={styles.specMeta}>
            {engine.maxRpm} tr/min · {settings.gearCount > 0 ? settings.gearCount : engine.gears} rapports · {engine.category}
          </Text>
          <Text style={styles.specChar}>{engine.character}</Text>
        </View>
      </View>

      <View style={[styles.buttonRow, isWide && { maxWidth: 480, alignSelf: 'center', width: '100%' }]}>
        <TouchableOpacity
          style={[styles.button, styles.stopButton, !running && styles.disabled]}
          onPress={() => toggle(demo)}
          disabled={!running || busy}
        >
          <Square size={20} color={Colors.text} />
          <Text style={styles.buttonText}>Arrêter</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, styles.startButton, running && styles.disabled]}
          onPress={() => toggle(false)}
          disabled={running || busy}
        >
          <Play size={20} color="#0A0C10" fill="#0A0C10" />
          <Text style={[styles.buttonText, { color: '#0A0C10' }]}>Démarrer</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.demoButton} onPress={() => toggle(true)} disabled={busy}>
        <Text style={styles.demoText}>
          {running && demo ? 'Mode démo actif — appuyez pour arrêter' : 'Essayer sans capteurs (démo)'}
        </Text>
      </TouchableOpacity>

      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>Comment ça marche</Text>
        <Text style={styles.infoText}>
          Installez le téléphone dans l&apos;habitacle, démarrez le moteur virtuel et connectez
          votre téléphone à votre autoradio en Bluetooth. Les capteurs estiment l&apos;accélération
          et font monter le régime du moteur virtuel. Le véhicule réel n&apos;est pas modifié :
          c&apos;est une simulation sonore.
        </Text>
      </View>
    </View>
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        isWide ? styles.contentWide : styles.content,
        { paddingTop: (isWide ? Spacing.lg : Spacing.sm) + insets.top },
      ]}
    >
      {error && (
        <View style={styles.errorBox}>
          <ShieldAlert size={16} color={Colors.warning} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
      <LogoHeader />
      <View style={isWide ? styles.wideRow : undefined}>
        <View style={isWide ? styles.tachCol : undefined}>
          <Tachometer
            rpm={state.rpm}
            maxRpm={engine.maxRpm}
            idleRpm={engine.idleRpm}
            gear={state.gear}
            gearShiftFlash={state.gearShiftFlash}
            engine={engine}
            speedKmh={state.speedKmh}
          />
        </View>
        <View style={[styles.panel, isWide && styles.panelWide, !isWide && { width: '100%' }]}>
          {controls}
          <PowerCurve engine={engine} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.md, paddingBottom: Spacing.xl + 24, gap: Spacing.md },
  contentWide: {
    padding: Spacing.xl, paddingBottom: Spacing.xxl, gap: Spacing.lg,
    maxWidth: 1200, width: '100%', alignSelf: 'center',
  },
  wideRow: { flexDirection: 'row', gap: Spacing.xl, alignItems: 'flex-start' },
  tachCol: { flex: 1, maxWidth: 520 },
  panel: { gap: Spacing.md },
  panelWide: { flex: 1, paddingTop: Spacing.md },
  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.surfaceLight, borderColor: Colors.warning,
    borderWidth: 1, borderRadius: 12, padding: Spacing.sm,
  },
  errorText: { color: Colors.warning, fontSize: FontSize.sm, flex: 1, lineHeight: 19 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-around', flexWrap: 'wrap', gap: Spacing.sm },
  statusItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusLabel: { color: Colors.textMuted, fontSize: FontSize.sm },
  specBox: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.surface, borderRadius: 14, padding: Spacing.md,
    borderWidth: 1, borderColor: Colors.border,
  },
  specText: { flex: 1, gap: 4 },
  specName: { color: Colors.text, fontSize: FontSize.xl, fontWeight: '700' },
  specMeta: { color: Colors.textMuted, fontSize: FontSize.sm },
  specChar: { color: Colors.textMuted, fontSize: FontSize.sm, lineHeight: 19 },
  buttonRow: { flexDirection: 'row', gap: Spacing.sm },
  button: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 16, borderRadius: 14,
  },
  startButton: { backgroundColor: Colors.accent },
  stopButton: { backgroundColor: Colors.surfaceLight, borderWidth: 1, borderColor: Colors.border },
  disabled: { opacity: 0.4 },
  buttonText: { color: Colors.text, fontWeight: '700', fontSize: FontSize.lg },
  demoButton: { alignItems: 'center', paddingVertical: 10 },
  demoText: { color: Colors.primary, fontSize: FontSize.sm, fontWeight: '600' },
  infoBox: {
    backgroundColor: Colors.surface, borderRadius: 14, padding: Spacing.md,
    borderWidth: 1, borderColor: Colors.border,
  },
  infoTitle: { color: Colors.text, fontWeight: '700', fontSize: FontSize.md, marginBottom: 6 },
  infoText: { color: Colors.textMuted, fontSize: FontSize.sm, lineHeight: 20 },
});
