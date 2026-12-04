import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Switch, TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { ChevronRight, Smartphone, Volume2 } from 'lucide-react-native';
import { useDrive } from '@/context/DriveContext';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { settingsStore } from '@/services/storage/settingsStore';
import { sensorService } from '@/services/sensors/sensorService';
import { Colors, Spacing, FontSize, radius } from '@/constants/theme';
import type { PhonePosition } from '@/types/engine';

const POSITIONS: { key: PhonePosition; label: string }[] = [
  { key: 'dashboard', label: 'Tableau de bord (à plat)' },
  { key: 'windshield', label: 'Pare-brise (support ventouse)' },
  { key: 'center-console', label: 'Console centrale' },
  { key: 'door-pocket', label: 'Boîte à gants / portière' },
  { key: 'holder', label: 'Support grille aération' },
];

const PROFILES = ['Confort', 'Sport', 'Racing', 'Extrême'] as const;

export default function SettingsScreen() {
  const { settings, updateSettings } = useDrive();
  const { isWide } = useBreakpoint();
  const insets = useSafeAreaInsets();
  const [calibrating, setCalibrating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [lastQuality, setLastQuality] = useState<'good' | 'fair' | 'failed' | null>(null);
  const [position, setPosition] = useState<PhonePosition>(settingsStore.getCalibration()?.position ?? 'dashboard');

  const calibrate = async () => {
    setCalibrating(true);
    setProgress(0);
    try {
      const result = await sensorService.calibrate(position, setProgress);
      if (result.cal) {
        await settingsStore.saveCalibration(result.cal);
        sensorService.setCalibration(result.cal);
        setLastQuality(result.quality);
        Alert.alert(
          result.quality === 'good' ? 'Calibration réussie' : 'Calibration acceptée',
          result.message
        );
      } else {
        setLastQuality('failed');
        Alert.alert('Calibration échouée', result.message);
      }
    } catch {
      setLastQuality('failed');
      Alert.alert('Erreur', 'La calibration a échoué. Vérifiez que les capteurs sont autorisés.');
    } finally {
      setCalibrating(false);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        isWide ? [styles.content, styles.contentWide] : styles.content,
        { paddingTop: insets.top + Spacing.sm },
      ]}
    >
      <View style={isWide ? styles.twoCol : undefined}>
        <View style={isWide ? styles.col : undefined}>
          <Text style={styles.sectionTitle}>Profils de conduite</Text>
          <View style={styles.profileRow}>
            {PROFILES.map((p) => (
              <TouchableOpacity
                key={p}
                style={[styles.profileChip, settings.profile === p && styles.profileChipActive]}
                onPress={() => updateSettings(settingsStore.applyProfile(p))}
              >
                <Text style={[styles.profileText, settings.profile === p && styles.profileTextActive]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Audio</Text>
          <View style={styles.card}>
            <SliderRow label="Volume moteur" value={settings.engineVolume} onChange={(v) => updateSettings({ engineVolume: v })} />
            <SliderRow label="Volume échappement" value={settings.exhaustVolume} onChange={(v) => updateSettings({ exhaustVolume: v })} />
            <SliderRow label="Intensité sonore" value={settings.intensity} min={0.5} max={1.5} onChange={(v) => updateSettings({ intensity: v })} />
            <SliderRow label="Intensité des crépitements" value={settings.crackleIntensity} onChange={(v) => updateSettings({ crackleIntensity: v })} />
          </View>

          <Text style={styles.sectionTitle}>Comportement du moteur virtuel</Text>
          <View style={styles.card}>
            <SliderRow label="Agressivité du moteur" value={settings.aggressiveness} min={0.5} max={2} onChange={(v) => updateSettings({ aggressiveness: v })} />
            <SliderRow label="Sensibilité de détection" value={settings.sensorSensitivity} min={0.5} max={2} onChange={(v) => updateSettings({ sensorSensitivity: v })} />
            <SliderRow
              label="Nombre de rapports (0 = selon moteur)"
              value={settings.gearCount} min={0} max={8} step={1}
              onChange={(v) => updateSettings({ gearCount: v })}
              format={(v) => (v === 0 ? 'Auto' : String(v))}
            />
            <View style={styles.switchRow}>
              <Text style={styles.label}>Changement de rapport automatique</Text>
              <Switch
                value={settings.autoMode}
                onValueChange={(v) => updateSettings({ autoMode: v })}
                trackColor={{ true: Colors.accent, false: Colors.neutral700 }}
              />
            </View>
          </View>
        </View>

        <View style={isWide ? styles.col : undefined}>
          <Text style={styles.sectionTitle}>Calibration des capteurs</Text>
          <View style={styles.card}>
            <Text style={styles.helpText}>
              Posez le téléphone à sa place définitive dans l&apos;habitacle, puis lancez la
              calibration en gardant le téléphone immobile pendant 3 secondes.
            </Text>
            {POSITIONS.map((p) => (
              <TouchableOpacity key={p.key} style={styles.positionRow} onPress={() => setPosition(p.key)}>
                <Smartphone size={18} color={position === p.key ? Colors.accent : Colors.textMuted} />
                <Text style={[styles.positionText, position === p.key && { color: Colors.accent }]}>{p.label}</Text>
                {position === p.key && <ChevronRight size={16} color={Colors.accent} />}
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.calibrateBtn} onPress={calibrate} disabled={calibrating}>
              {calibrating
                ? <>
                    <ActivityIndicator color="#0A0C10" />
                    <Text style={styles.calibrateText}>Ne bougez pas le téléphone… {Math.round(progress * 100)}%</Text>
                  </>
                : <Text style={styles.calibrateText}>Lancer la calibration (3 s, téléphone immobile)</Text>}
            </TouchableOpacity>
            {lastQuality === 'good' && !calibrating && (
              <Text style={styles.calibDone}>Calibration précise enregistrée pour : {position}</Text>
            )}
            {lastQuality === 'fair' && !calibrating && (
              <Text style={styles.calibFair}>Calibration enregistrée (qualité moyenne) — refaites-la pour affiner.</Text>
            )}
            {lastQuality === 'failed' && !calibrating && (
              <Text style={styles.calibFail}>Dernière tentative échouée — suivez les consignes ci-dessus.</Text>
            )}
          </View>

          <Text style={styles.sectionTitle}>Connexion audio</Text>
          <View style={styles.card}>
            <View style={styles.helpRow}>
              <Volume2 size={18} color={Colors.primary} />
              <Text style={styles.helpText}>
                Le son sort par la sortie audio du téléphone. Pour l&apos;autoradio : appairez le
                téléphone à votre autoradio en Bluetooth, puis lancez le moteur virtuel — le son
                sera diffusé par les haut-parleurs du véhicule.
              </Text>
            </View>
            <Text style={styles.helpTextSmall}>
              Pendant la conduite, tout se pilote depuis l&apos;écran principal : démarrez avant de
              partir, ne manipulez pas le téléphone en roulant.
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

function SliderRow({
  label, value, onChange, min = 0, max = 1, step, format,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (v: number) => string;
}) {
  return (
    <View style={styles.sliderRow}>
      <Text style={styles.label}>{label}</Text>
      <Slider
        style={styles.slider}
        minimumValue={min}
        maximumValue={max}
        step={step}
        value={value}
        onSlidingComplete={onChange}
        minimumTrackTintColor={Colors.accent}
        maximumTrackTintColor={Colors.neutral700}
        thumbTintColor={Colors.text}
      />
      <Text style={styles.sliderValue}>{format ? format(value) : `${Math.round(value * 100)}%`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.md, paddingBottom: Spacing.xl, gap: Spacing.md },
  contentWide: { maxWidth: 1100, width: '100%', alignSelf: 'center', paddingTop: Spacing.lg },
  twoCol: { flexDirection: 'row', gap: Spacing.xl, alignItems: 'flex-start', flexWrap: 'wrap' },
  col: { flex: 1, minWidth: 380, gap: Spacing.md },
  sectionTitle: { color: Colors.text, fontSize: FontSize.lg, fontWeight: '700', marginTop: Spacing.sm },
  card: {
    backgroundColor: Colors.surface, borderRadius: radius.md, padding: Spacing.md,
    gap: Spacing.md, borderWidth: 1, borderColor: Colors.border,
  },
  sliderRow: { gap: 4 },
  label: { color: Colors.text, fontSize: FontSize.sm },
  slider: { width: '100%', height: 36 },
  sliderValue: { color: Colors.textMuted, fontSize: FontSize.xs, alignSelf: 'flex-end' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  profileRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  profileChip: {
    paddingVertical: 8, paddingHorizontal: 16, borderRadius: radius.full,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, flex: 1,
    alignItems: 'center', minWidth: '45%',
  },
  profileChipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  profileText: { color: Colors.textMuted, fontWeight: '700', fontSize: FontSize.sm },
  profileTextActive: { color: '#0A0C10' },
  helpText: { color: Colors.textMuted, fontSize: FontSize.sm, lineHeight: 19, flex: 1 },
  helpTextSmall: { color: Colors.neutral500, fontSize: FontSize.xs, lineHeight: 17 },
  helpRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start' },
  positionRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: 4 },
  positionText: { color: Colors.text, fontSize: FontSize.sm, flex: 1 },
  calibrateBtn: {
    backgroundColor: Colors.accent, borderRadius: radius.sm, paddingVertical: 12, alignItems: 'center',
    flexDirection: 'row', justifyContent: 'center', gap: 8,
  },
  calibrateText: { color: '#0A0C10', fontWeight: '700' },
  calibDone: { color: Colors.success, fontSize: FontSize.xs, textAlign: 'center' },
  calibFair: { color: Colors.warning, fontSize: FontSize.xs, textAlign: 'center' },
  calibFail: { color: Colors.error, fontSize: FontSize.xs, textAlign: 'center' },
});
