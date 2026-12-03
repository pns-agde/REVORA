import { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Polyline, Line, G, Text as SvgText } from 'react-native-svg';
import type { EngineSpec } from '@/types/engine';
import { computePowerCurve } from '@/services/engine/powerCurve';
import { Colors, FontSize } from '@/constants/theme';

const W = 320;
const H = 150;
const PAD_L = 34;
const PAD_R = 34;
const PAD_T = 10;
const PAD_B = 24;

export default function PowerCurve({ engine }: { engine: EngineSpec }) {
  const curve = useMemo(() => computePowerCurve(engine), [engine]);
  const { points, peakPowerCh, peakPowerRpm, peakTorqueNm, peakTorqueRpm } = curve;

  const maxPower = peakPowerCh * 1.1;
  const maxTorque = peakTorqueNm * 1.1;

  const px = (rpm: number) =>
    PAD_L + (W - PAD_L - PAD_R) * ((rpm - engine.idleRpm) / (engine.maxRpm - engine.idleRpm));
  const pyPower = (p: number) => H - PAD_B - (H - PAD_T - PAD_B) * (p / maxPower);
  const pyTorque = (t: number) => H - PAD_B - (H - PAD_T - PAD_B) * (t / maxTorque);

  const powerLine = points.map((p) => `${px(p.rpm)},${pyPower(p.powerCh)}`).join(' ');
  const torqueLine = points.map((p) => `${px(p.rpm)},${pyTorque(p.torqueNm)}`).join(' ');

  const kRpm = (rpm: number) => `${Math.round(rpm / 1000)}k`;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Courbe de puissance</Text>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: engine.color }]} />
            <Text style={styles.legendText}>{Math.round(peakPowerCh)} ch @ {kRpm(peakPowerRpm)}</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: Colors.primary }]} />
            <Text style={styles.legendText}>{Math.round(peakTorqueNm)} Nm @ {kRpm(peakTorqueRpm)}</Text>
          </View>
        </View>
      </View>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        {/* grid */}
        {[0.25, 0.5, 0.75].map((f) => (
          <Line
            key={f}
            x1={PAD_L} y1={H - PAD_B - (H - PAD_T - PAD_B) * f}
            x2={W - PAD_R} y2={H - PAD_B - (H - PAD_T - PAD_B) * f}
            stroke={Colors.neutral700} strokeWidth={1}
          />
        ))}
        {/* redline zone */}
        <Line
          x1={px(engine.maxRpm * 0.9)} y1={PAD_T}
          x2={px(engine.maxRpm * 0.9)} y2={H - PAD_B}
          stroke={Colors.redline} strokeWidth={1} strokeDasharray="3 3"
        />
        {/* torque */}
        <Polyline points={torqueLine} stroke={Colors.primary} strokeWidth={2} fill="none" />
        {/* power */}
        <Polyline points={powerLine} stroke={engine.color} strokeWidth={2.5} fill="none" />
        {/* axis labels */}
        <G>
          {[0, 0.25, 0.5, 0.75, 1].map((f) => {
            const rpm = engine.idleRpm + (engine.maxRpm - engine.idleRpm) * f;
            return (
              <SvgText key={f} x={px(rpm)} y={H - 8} fill={Colors.textMuted} fontSize={9} textAnchor="middle">
                {kRpm(rpm)}
              </SvgText>
            );
          })}
          <SvgText x={8} y={PAD_T + 8} fill={Colors.textMuted} fontSize={9}>ch</SvgText>
          <SvgText x={W - PAD_R + 4} y={H - PAD_B} fill={Colors.textMuted} fontSize={9}>Nm</SvgText>
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: Colors.border, width: '100%', maxWidth: 400,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, flexWrap: 'wrap', gap: 8 },
  title: { color: Colors.text, fontSize: FontSize.sm, fontWeight: '700' },
  legend: { flexDirection: 'row', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendText: { color: Colors.textMuted, fontSize: FontSize.xs },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
