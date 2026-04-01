import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface NotificationPreferences {
  pushEnabled: boolean;
  monthlyReports: boolean;
  transactionAlerts: boolean;
  goalReminders: boolean;
}

const DEFAULT_NOTIF_PREFS: NotificationPreferences = {
  pushEnabled: true,
  monthlyReports: true,
  transactionAlerts: true,
  goalReminders: true,
};

const DEFAULT_HOME_VISIBLE: Record<string, boolean> = {
  savings: true,
  debtors: true,
  purchases: true,
  planner: true,
};

const DEFAULT_HOME_ORDER: string[] = [
  'balance', 'incomeExpenses', 'forecast', 'analysis', 'savings', 'debtors', 'purchases', 'planner',
];

interface UserContextType {
  userName: string | null;
  setUserName: (name: string) => Promise<void>;
  profilePhoto: string | null;
  setProfilePhoto: (uri: string | null) => Promise<void>;
  isLoading: boolean;
  logout: () => Promise<void>;
  locale: 'pt' | 'en';
  setLocale: (locale: 'pt' | 'en') => void;
  themeMode: 'light' | 'dark';
  setThemeMode: (mode: 'light' | 'dark') => void;
  notificationPrefs: NotificationPreferences;
  setNotificationPrefs: (prefs: NotificationPreferences) => Promise<void>;
  homeVisibleSections: Record<string, boolean>;
  setHomeVisibleSections: (sections: Record<string, boolean>) => Promise<void>;
  homeSectionOrder: string[];
  setHomeSectionOrder: (order: string[]) => Promise<void>;
}

const UserContext = createContext<UserContextType>({
  userName: null,
  setUserName: async () => {},
  profilePhoto: null,
  setProfilePhoto: async () => {},
  isLoading: true,
  logout: async () => {},
  locale: 'pt',
  setLocale: () => {},
  themeMode: 'light',
  setThemeMode: () => {},
  notificationPrefs: DEFAULT_NOTIF_PREFS,
  setNotificationPrefs: async () => {},
  homeVisibleSections: DEFAULT_HOME_VISIBLE,
  setHomeVisibleSections: async () => {},
  homeSectionOrder: DEFAULT_HOME_ORDER,
  setHomeSectionOrder: async () => {},
});

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [userName, setUserNameState] = useState<string | null>(null);
  const [profilePhoto, setProfilePhotoState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [locale, setLocale] = useState<'pt' | 'en'>('pt');
  const [themeMode, setThemeModeState] = useState<'light' | 'dark'>('light');
  const [notificationPrefs, setNotifPrefsState] = useState<NotificationPreferences>(DEFAULT_NOTIF_PREFS);
  const [homeVisibleSections, setHomeVisibleState] = useState<Record<string, boolean>>(DEFAULT_HOME_VISIBLE);
  const [homeSectionOrder, setHomeSectionOrderState] = useState<string[]>(DEFAULT_HOME_ORDER);

  useEffect(() => {
    loadUser();
  }, []);

  async function loadUser() {
    try {
      const [name, photo, savedLocale, savedTheme, savedNotif, savedHomeVisible, savedHomeOrder] = await Promise.all([
        AsyncStorage.getItem('@flow_user_name'),
        AsyncStorage.getItem('@flow_profile_photo'),
        AsyncStorage.getItem('@flow_locale'),
        AsyncStorage.getItem('@flow_theme_mode'),
        AsyncStorage.getItem('@flow_notification_prefs'),
        AsyncStorage.getItem('@flow_home_visible_sections'),
        AsyncStorage.getItem('@flow_home_section_order'),
      ]);
      if (name) setUserNameState(name);
      if (photo) setProfilePhotoState(photo);
      if (savedLocale === 'pt' || savedLocale === 'en') setLocale(savedLocale);
      if (savedTheme === 'light' || savedTheme === 'dark') setThemeModeState(savedTheme);
      if (savedNotif) {
        try { setNotifPrefsState(JSON.parse(savedNotif)); } catch {}
      }
      if (savedHomeVisible) {
        try { setHomeVisibleState(JSON.parse(savedHomeVisible)); } catch {}
      }
      if (savedHomeOrder) {
        try {
          const parsed = JSON.parse(savedHomeOrder);
          if (Array.isArray(parsed)) {
            const knownIds = DEFAULT_HOME_ORDER;
            const valid = parsed.filter((id: string) => knownIds.includes(id));
            const missing = knownIds.filter((id) => !valid.includes(id));
            setHomeSectionOrderState([...valid, ...missing]);
          }
        } catch {}
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function setUserName(name: string) {
    await AsyncStorage.setItem('@flow_user_name', name);
    setUserNameState(name);
  }

  async function setProfilePhoto(uri: string | null) {
    if (uri) await AsyncStorage.setItem('@flow_profile_photo', uri);
    else await AsyncStorage.removeItem('@flow_profile_photo');
    setProfilePhotoState(uri);
  }

  async function logout() {
    await AsyncStorage.multiRemove(['@flow_user_name', '@flow_profile_photo']);
    setUserNameState(null);
    setProfilePhotoState(null);
  }

  function handleSetLocale(newLocale: 'pt' | 'en') {
    setLocale(newLocale);
    AsyncStorage.setItem('@flow_locale', newLocale);
  }

  function handleSetThemeMode(mode: 'light' | 'dark') {
    setThemeModeState(mode);
    AsyncStorage.setItem('@flow_theme_mode', mode);
  }

  async function handleSetNotifPrefs(prefs: NotificationPreferences) {
    setNotifPrefsState(prefs);
    await AsyncStorage.setItem('@flow_notification_prefs', JSON.stringify(prefs));
  }

  async function handleSetHomeVisibleSections(sections: Record<string, boolean>) {
    setHomeVisibleState(sections);
    await AsyncStorage.setItem('@flow_home_visible_sections', JSON.stringify(sections));
  }

  async function handleSetHomeSectionOrder(order: string[]) {
    setHomeSectionOrderState(order);
    await AsyncStorage.setItem('@flow_home_section_order', JSON.stringify(order));
  }

  return (
    <UserContext.Provider
      value={{
        userName,
        setUserName,
        profilePhoto,
        setProfilePhoto,
        isLoading,
        logout,
        locale,
        setLocale: handleSetLocale,
        themeMode,
        setThemeMode: handleSetThemeMode,
        notificationPrefs,
        setNotificationPrefs: handleSetNotifPrefs,
        homeVisibleSections,
        setHomeVisibleSections: handleSetHomeVisibleSections,
        homeSectionOrder,
        setHomeSectionOrder: handleSetHomeSectionOrder,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
