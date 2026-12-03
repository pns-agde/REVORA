import { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Line, Text as SvgText } from 'react-native-svg';
import { Colors } from '@/constants/theme';
import type { EngineSpec } from '@/types/engine';

interface Props {
  rpm: number;
  maxRpm: number;
  idleRpm: number;
  gear: number;
  gearShiftFlash: boolean;
  engine: EngineSpec;
  speedKmh: number;
}

const START = 135;
const SWEEP = 270;

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p0 = polar(cx, cy, r, a0);
  const p1 = polar(cx, cy, r, a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M ${p0.x} ${p0.y} A ${r} ${r} 0 ${large} 1 ${p1.x} ${p1.y}`;
}

export default function Tachometer({ rpm, maxRpm, idleRpm, gear, gearShiftFlash, engine, speedKmh }: Props) {
  const [w, setW] = useState(0);
  const size = Math.min(w, 520);
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.42;
  const fraction = Math.min(1, Math.max(0, rpm / maxRpm));
  const redlineFrac = 0.86;
  const tickCount = Math.max(3, Math.round(maxRpm / 1000));
  const redline = fraction >= redlineFrac;

  return (
    <View style={styles.wrap} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {size > 0 && (
        <Svg width={size} height={size} style={styles.svg}>
          <Path d={arc(cx, cy, r, START, START + SWEEP)} stroke={Colors.neutral700} strokeWidth={14} fill="none" strokeLinecap="round" />
          <Path
            d={arc(cx, cy, r, START + SWEEP * redlineFrac, START + SWEEP)}
            stroke={Colors.redline}
            strokeWidth={14}
            fill="none"
            strokeLinecap="round"
            opacity={0.5}
          />
          {fraction > 0.005 && (
            <Path
              d={arc(cx, cy, r, START, START + SWEEP * fraction)}
              stroke={redline ? Colors.redline : Colors.accent}
              strokeWidth={14}
              fill="none"
              strokeLinecap="round"
            />
          )}
          {Array.from({ length: tickCount + 1 }).map((_, i) => {
            const a = START + SWEEP * (i / tickCount);
            const isRed = i / tickCount >= redlineFrac;
            const p1 = polar(cx, cy, r - 24, a);
            const p2 = polar(cx, cy, r - 34, a);
            const lp = polar(cx, cy, r - 50, a);
            return (
              <g key={`t-${i}`}>
                <Line
                  x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
                  stroke={isRed ? Colors.redline : Colors.neutral500}
                  strokeWidth={2}
                />
                {tickCount <= 12 && (
                  <SvgText
                    x={lp.x} y={lp.y + 4}
                    fill={isRed ? Colors.redline : Colors.textMuted}
                    fontSize={size * 0.045}
                    textAnchor="middle"
                  >
                    {Math.round((maxRpm / 1000) * (i / tickCount))}
                  </SvgText>
                )}
              </g>
            );
          })}
          {(() => {
            const a = START + SWEEP * fraction;
            const tip = polar(cx, cy, r - 20, a);
            const back = polar(cx, cy, 14, a + 180);
            return (
              <Path
                d={`M ${back.x} ${back.y} L ${tip.x} ${tip.y}`}
                stroke={redline ? Colors.redline : Colors.text}
                strokeWidth={4}
                strokeLinecap="round"
              />
            );
          })()}
          <Circle cx={cx} cy={cy} r={9} fill={Colors.text} />
        </Svg>
      )}
      <View style={styles.center} pointerEvents="none">
        <Text style={[styles.rpmValue, redline && { color: Colors.redline }]}>{Math.round(rpm)}</Text>
        <Text style={styles.rpmUnit}>tr/min</Text>
        <View style={[styles.gearBadge, gearShiftFlash && { backgroundColor: Colors.accent, borderColor: Colors.accent }]}>
          <Text style={styles.gearText}>{engine.idleRpm === 0 ? '—' : gear}</Text>
        </View>
        <Text style={styles.engineName}>{engine.name}</Text>
        <Text style={styles.speedText}>{Math.round(speedKmh)} km/h</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', alignItems: 'center', aspectRatio: 1, maxHeight: 520 },
  svg: { position: 'absolute' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  rpmValue: { color: Colors.text, fontSize: 52, fontWeight: '700', fontVariant: ['tabular-nums'] },
  rpmUnit: { color: Colors.textMuted, fontSize: 13, marginTop: -4, letterSpacing: 1 },
  gearBadge: {
    marginTop: 10,
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  gearText: { color: Colors.text, fontSize: 20, fontWeight: '700' },
  engineName: { color: Colors.textMuted, fontSize: 12, marginTop: 8, letterSpacing: 0.5 },
  speedText: { color: Colors.text, fontSize: 14, marginTop: 2, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
