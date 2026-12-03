import { useWindowDimensions } from 'react-native';

export function useBreakpoint() {
  const { width } = useWindowDimensions();
  return {
    width,
    isWide: width >= 1024,
    isMedium: width >= 640 && width < 1024,
    columns: width >= 1024 ? 3 : width >= 640 ? 2 : 1,
  };
}
