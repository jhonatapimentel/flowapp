import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../src/context/UserContext';
import { useTranslation } from '../src/i18n';
import { useThemeColors } from '../src/hooks/useThemeColors';
import { Spacing, BorderRadius, FontSize } from '../src/constants/theme';

export default function LoginScreen() {
  const { userName, setUserName, isLoading } = useUser();
  const { t } = useTranslation();
  const c = useThemeColors();
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoading && userName) {
      router.replace('/(tabs)');
    }
  }, [isLoading, userName]);

  if (isLoading) {
    return (
      <View style={[styles.center, { flex: 1, backgroundColor: c.surface }]}>
        <ActivityIndicator size="large" color={c.primary} />
      </View>
    );
  }

  async function handleContinue() {
    const trimmed = name.trim();
    if (!trimmed) { setError(t('nameRequired')); return; }
    await setUserName(trimmed);
    router.replace('/(tabs)');
  }

  return (
    <KeyboardAwareScrollView style={{ flex: 1, backgroundColor: c.surface }} contentContainerStyle={{ flexGrow: 1 }} enableOnAndroid extraScrollHeight={20} keyboardShouldPersistTaps="handled">
      <View style={styles.content}>
        <View style={styles.logoContainer}>
          <LinearGradient colors={[c.gradient.start, c.gradient.end]} style={styles.logoCircle} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <Ionicons name="wallet-outline" size={32} color="#fff" />
          </LinearGradient>
        </View>
        <Text style={[styles.welcomeText, { color: c.onSurfaceVariant }]}>{t('welcome')}</Text>
        <Text style={[styles.appName, { color: c.onSurface }]}>{t('appName')}</Text>
        <View style={styles.inputContainer}>
          <TextInput
            style={[styles.input, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
            placeholder={t('enterName')}
            placeholderTextColor={c.onSurfaceVariant}
            value={name}
            onChangeText={(text) => { setName(text); if (error) setError(''); }}
            autoCapitalize="words"
            returnKeyType="done"
            onSubmitEditing={handleContinue}
          />
          {error ? <Text style={[styles.errorText, { color: c.expenseRed }]}>{error}</Text> : null}
        </View>
        <TouchableOpacity onPress={handleContinue} activeOpacity={0.8}>
          <LinearGradient colors={[c.gradient.start, c.gradient.end]} style={styles.button} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <Text style={styles.buttonText}>{t('continue')}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  center: { justifyContent: 'center', alignItems: 'center' },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: Spacing.xxxl },
  logoContainer: { alignItems: 'center', marginBottom: Spacing.xxxl },
  logoCircle: { width: 72, height: 72, borderRadius: BorderRadius.full, alignItems: 'center', justifyContent: 'center' },
  welcomeText: { fontSize: FontSize.lg, textAlign: 'center' },
  appName: { fontSize: FontSize.display, fontWeight: '700', textAlign: 'center', marginBottom: Spacing.xxxl + 8 },
  inputContainer: { marginBottom: Spacing.xl },
  input: { borderRadius: BorderRadius.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.lg, fontSize: FontSize.lg },
  errorText: { fontSize: FontSize.sm, marginTop: Spacing.sm, marginLeft: Spacing.sm },
  button: { borderRadius: BorderRadius.full, paddingVertical: Spacing.lg, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: FontSize.lg, fontWeight: '600' },
});
