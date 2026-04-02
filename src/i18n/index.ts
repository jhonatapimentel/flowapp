import { I18n } from 'i18n-js';
import { getLocales } from 'expo-localization';
import en from './en';
import pt from './pt';
import { useUser } from '../context/UserContext';

const i18n = new I18n({ en, pt });

const deviceLocale = getLocales()[0]?.languageCode ?? 'en';
i18n.locale = deviceLocale.startsWith('pt') ? 'pt' : 'en';
i18n.enableFallback = true;
i18n.defaultLocale = 'en';
i18n.defaultSeparator = '|';

export function useTranslation() {
  const { locale } = useUser();
  i18n.locale = locale;
  return { t: (key: string, options?: Record<string, string>) => i18n.t(key, options), locale };
}

export default i18n;
