import { StyleSheet, Platform } from 'react-native';

/**
 * Typography: Barlow Condensed (display / numbers, racing feel) +
 * Inter (body). 3 weights max per family.
 */
export const Fonts = {
  display: Platform.select({ ios: 'BarlowCondensed-Bold', android: 'barlow-condensed-bold', default: 'BarlowCondensed-Bold' }),
  displaySemi: Platform.select({ ios: 'BarlowCondensed-SemiBold', android: 'barlow-condensed-semibold', default: 'BarlowCondensed-SemiBold' }),
  body: Platform.select({ ios: 'Inter-Regular', android: 'inter-regular', default: 'Inter-Regular' }),
  bodySemi: Platform.select({ ios: 'Inter-SemiBold', android: 'inter-semibold', default: 'Inter-SemiBold' }),
  bodyBold: Platform.select({ ios: 'Inter-Bold', android: 'inter-bold', default: 'Inter-Bold' }),
} as const;

export const typeStyles = StyleSheet.create({
  display: { fontFamily: Fonts.display, lineHeight: 56 },
  heading: { fontFamily: Fonts.displaySemi, lineHeight: 28 },
  body: { fontFamily: Fonts.body, lineHeight: 22 },
  bodyBold: { fontFamily: Fonts.bodyBold, lineHeight: 22 },
});
