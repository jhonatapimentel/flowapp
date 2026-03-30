import { useUser } from '../context/UserContext';
import { getColors, ThemeColors } from '../constants/theme';

export function useThemeColors(): ThemeColors {
  const { themeMode } = useUser();
  return getColors(themeMode);
}
