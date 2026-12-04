import { View, Text, StyleSheet, Image } from 'react-native';
import { Colors, FontSize } from '@/constants/theme';

/** REVORA brand header: logo mark + wordmark, shown on the main screen. */
export function LogoHeader() {
  return (
    <View style={styles.row}>
      <Image
        source={require('@/assets/images/revora-192.png')}
        style={styles.mark}
        resizeMode="contain"
      />
      <Text style={styles.wordmark}>REVORA</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    alignSelf: 'center',
  },
  mark: { width: 30, height: 30, borderRadius: 8 },
  wordmark: {
    color: Colors.text,
    fontSize: FontSize.xl,
    fontWeight: '800',
    letterSpacing: 4,
  },
});
