import { View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';
import type { EngineSpec } from '@/types/engine';
import { Colors } from '@/constants/theme';

/** Procedural engine artwork — each glyph type reflects the engine family. */
export default function EngineGlyph({ glyph, color, size = 72 }: { glyph: EngineSpec['glyph']; color: string; size?: number }) {
  const s = size;
  return (
    <View style={[styles.wrap, { width: s, height: s }]}>
      <Svg width={s} height={s} viewBox="0 0 64 64">
        {glyph === 'v-engine' && (
          <G stroke={color} strokeWidth={3} fill="none" strokeLinecap="round">
            <Path d="M14 14 L26 34 L26 50 M50 14 L38 34 L38 50" />
            <Path d="M14 14 L20 10 M50 14 L44 10" />
            <Path d="M26 42 H38" />
            <Circle cx={32} cy={50} r={3} fill={color} />
          </G>
        )}
        {glyph === 'inline' && (
          <G stroke={color} strokeWidth={3} fill="none" strokeLinecap="round">
            <Rect x={12} y={28} width={40} height={18} rx={4} />
            <Path d="M20 28 V18 M28 28 V18 M36 28 V18 M44 28 V18" />
            <Circle cx={20} cy={15} r={3} />
            <Circle cx={28} cy={15} r={3} />
            <Circle cx={36} cy={15} r={3} />
            <Circle cx={44} cy={15} r={3} />
          </G>
        )}
        {glyph === 'rotary' && (
          <G stroke={color} strokeWidth={3} fill="none">
            <Circle cx={32} cy={32} r={18} />
            <Path d="M32 20 L43 39 H21 Z" strokeLinejoin="round" />
            <Circle cx={32} cy={32} r={4} fill={color} />
          </G>
        )}
        {glyph === 'electric' && (
          <G stroke={color} strokeWidth={3} fill="none" strokeLinecap="round">
            <Path d="M36 10 L22 34 H32 L28 54 L46 28 H35 Z" strokeLinejoin="round" />
          </G>
        )}
        {glyph === 'motorbike' && (
          <G stroke={color} strokeWidth={3} fill="none" strokeLinecap="round">
            <Circle cx={16} cy={42} r={10} />
            <Circle cx={48} cy={42} r={10} />
            <Path d="M16 42 L30 24 H42 L48 42 M30 24 L36 42" />
            <Path d="M42 24 L50 18" />
          </G>
        )}
        {glyph === 'formula' && (
          <G stroke={color} strokeWidth={3} fill="none" strokeLinecap="round">
            <Path d="M8 40 H56 M14 40 L22 30 H44 L52 40" />
            <Path d="M30 30 V20 H38 V30" />
            <Circle cx={18} cy={44} r={6} />
            <Circle cx={48} cy={44} r={6} />
            <Path d="M50 30 H58" />
          </G>
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
});
