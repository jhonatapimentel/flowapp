import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Switch,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import GlassCard from '../../src/components/GlassCard';
import { useUser } from '../../src/context/UserContext';
import { useSavings, SavingsGoal } from '../../src/context/SavingsContext';
import { useCards, CreditCard } from '../../src/context/CardContext';
import { useTags, Tag } from '../../src/context/TagContext';
import { useTranslation } from '../../src/i18n';
import { Spacing, BorderRadius, FontSize } from '../../src/constants/theme';
import { useThemeColors } from '../../src/hooks/useThemeColors';

const EMOJI_OPTIONS = ['✈️', '🏠', '🚗', '📱', '🎓', '💰', '🎯', '🐷', '🎮', '👟', '💍', '🏖️'];

const CARD_COLORS = [
  '#7B1FA2', '#1565C0', '#2E7D32', '#E65100',
  '#C62828', '#00838F', '#AD1457', '#283593',
  '#F57F17', '#37474F',
];

const TAG_COLORS = [
  '#4CAF50', '#2196F3', '#9C27B0', '#F44336',
  '#FF9800', '#00BCD4', '#E91E63', '#607D8B',
  '#795548', '#3F51B5',
];

interface SettingItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  colors: ReturnType<typeof useThemeColors>;
}

function SettingItem({ icon, title, subtitle, onPress, rightElement, colors }: SettingItemProps) {
  return (
    <TouchableOpacity
      style={styles.settingItem}
      activeOpacity={0.6}
      onPress={onPress}
    >
      <View style={[styles.settingIcon, { backgroundColor: colors.surfaceContainerLow }]}>
        <Ionicons name={icon} size={22} color={colors.onSurface} />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingTitle, { color: colors.onSurface }]}>{title}</Text>
        <Text style={[styles.settingSubtitle, { color: colors.onSurfaceVariant }]}>{subtitle}</Text>
      </View>
      {rightElement || (
        <Ionicons name="chevron-forward" size={20} color={colors.onSurfaceVariant} />
      )}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const {
    userName,
    setUserName,
    profilePhoto,
    setProfilePhoto,
    logout,
    locale,
    setLocale,
    themeMode,
    setThemeMode,
    notificationPrefs,
    setNotificationPrefs,
  } = useUser();
  const c = useThemeColors();
  const { t } = useTranslation();
  const { goals, addGoal, updateGoal, deleteGoal } = useSavings();
  const { cards, addCard, updateCard, deleteCard } = useCards();
  const { tags, addTag, updateTag, deleteTag } = useTags();

  // Tags modal state
  const [tagsModalVisible, setTagsModalVisible] = useState(false);
  const [tagFormMode, setTagFormMode] = useState<'list' | 'form'>('list');
  const [editingTag, setEditingTag] = useState<Tag | null>(null);
  const [tagNameInput, setTagNameInput] = useState('');
  const [tagColorInput, setTagColorInput] = useState('#4CAF50');

  // Cards modal state
  const [cardModalVisible, setCardModalVisible] = useState(false);
  const [cardFormMode, setCardFormMode] = useState<'list' | 'form'>('list');
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null);
  const [cardName, setCardName] = useState('');
  const [cardDigits, setCardDigits] = useState('');
  const [cardLimit, setCardLimit] = useState('');
  const [cardClosing, setCardClosing] = useState('');
  const [cardDue, setCardDue] = useState('');
  const [cardColor, setCardColor] = useState(CARD_COLORS[0]);

  // Cofrinhos modal state
  const [cofrinhoModalVisible, setCofrinhoModalVisible] = useState(false);
  const [formMode, setFormMode] = useState<'list' | 'form'>('list');
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);

  // Form fields
  const [goalName, setGoalName] = useState('');
  const [goalIcon, setGoalIcon] = useState('🐷');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrent, setGoalCurrent] = useState('');

  // Notification settings modal state
  const [notifModalVisible, setNotifModalVisible] = useState(false);

  // Account / Edit Profile modal state
  const [accountModalVisible, setAccountModalVisible] = useState(false);
  const [editName, setEditName] = useState('');

  function handleLogout() {
    logout();
    router.replace('/');
  }

  function toggleLocale() {
    setLocale(locale === 'pt' ? 'en' : 'pt');
  }

  function openCofrinhos() {
    setFormMode('list');
    setCofrinhoModalVisible(true);
  }

  function openAddForm() {
    setEditingGoal(null);
    setGoalName('');
    setGoalIcon('🐷');
    setGoalTarget('');
    setGoalCurrent('0');
    setFormMode('form');
  }

  function openEditForm(goal: SavingsGoal) {
    setEditingGoal(goal);
    setGoalName(goal.name);
    setGoalIcon(goal.icon);
    setGoalTarget(goal.targetAmount.toString());
    setGoalCurrent(goal.currentAmount.toString());
    setFormMode('form');
  }

  async function handleSaveGoal() {
    const target = parseFloat(goalTarget.replace(',', '.'));
    const current = parseFloat(goalCurrent.replace(',', '.'));
    if (!goalName.trim() || isNaN(target) || target <= 0) return;

    const data = {
      name: goalName.trim(),
      icon: goalIcon,
      targetAmount: target,
      currentAmount: isNaN(current) ? 0 : current,
    };

    if (editingGoal) {
      await updateGoal(editingGoal.id, data);
    } else {
      await addGoal(data);
    }
    setFormMode('list');
  }

  function handleDeleteGoal(goal: SavingsGoal) {
    Alert.alert(t('deleteGoal'), t('deleteGoalConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('deleteGoal'),
        style: 'destructive',
        onPress: () => deleteGoal(goal.id),
      },
    ]);
  }

  async function handlePickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled) {
      setProfilePhoto(result.assets[0].uri);
    }
  }

  function handleOpenAccountModal() {
    setEditName(userName ?? '');
    setAccountModalVisible(true);
  }

  function handleSaveProfile() {
    const trimmed = editName.trim();
    if (trimmed) {
      setUserName(trimmed);
    }
    setAccountModalVisible(false);
  }

  // Tag handlers
  function openTags() {
    setTagsModalVisible(true);
    setTagFormMode('list');
    setEditingTag(null);
  }

  function openTagForm(tag?: Tag) {
    if (tag) {
      setEditingTag(tag);
      setTagNameInput(tag.isDefault ? t(tag.name) : tag.name);
      setTagColorInput(tag.color);
    } else {
      setEditingTag(null);
      setTagNameInput('');
      setTagColorInput('#4CAF50');
    }
    setTagFormMode('form');
  }

  async function handleSaveTag() {
    if (!tagNameInput.trim()) return;
    if (editingTag) {
      await updateTag(editingTag.id, { name: tagNameInput.trim(), color: tagColorInput });
    } else {
      await addTag({ name: tagNameInput.trim(), color: tagColorInput });
    }
    setTagFormMode('list');
    setEditingTag(null);
  }

  function handleDeleteTag(tag: Tag) {
    if (tag.isDefault) {
      Alert.alert(t('cannotDeleteDefault'));
      return;
    }
    Alert.alert(t('deleteTag'), t('confirmDeleteTag'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('deleteTag'), style: 'destructive', onPress: () => deleteTag(tag.id) },
    ]);
  }

  // Card handlers
  function openCards() {
    setCardFormMode('list');
    setCardModalVisible(true);
  }

  function openAddCardForm() {
    setEditingCard(null);
    setCardName('');
    setCardDigits('');
    setCardLimit('');
    setCardClosing('');
    setCardDue('');
    setCardColor(CARD_COLORS[0]);
    setCardFormMode('form');
  }

  function openEditCardForm(card: CreditCard) {
    setEditingCard(card);
    setCardName(card.name);
    setCardDigits(card.lastDigits);
    setCardLimit(card.limit.toString());
    setCardClosing(card.closingDay.toString());
    setCardDue(card.dueDay.toString());
    setCardColor(card.color);
    setCardFormMode('form');
  }

  async function handleSaveCard() {
    const limit = parseFloat(cardLimit.replace(',', '.'));
    const closing = parseInt(cardClosing);
    const due = parseInt(cardDue);
    if (!cardName.trim() || isNaN(limit) || isNaN(closing) || isNaN(due)) return;
    if (closing < 1 || closing > 31 || due < 1 || due > 31) return;

    const data = {
      name: cardName.trim(),
      lastDigits: cardDigits.trim().slice(-4),
      limit,
      closingDay: closing,
      dueDay: due,
      color: cardColor,
    };

    if (editingCard) {
      await updateCard(editingCard.id, data);
    } else {
      await addCard(data);
    }
    setCardFormMode('list');
  }

  function handleDeleteCard(card: CreditCard) {
    Alert.alert(t('deleteCard'), t('deleteCardConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('deleteCard'), style: 'destructive', onPress: () => deleteCard(card.id) },
    ]);
  }

  const email = userName
    ? `${userName.toLowerCase().replace(/\s+/g, '.')}@flow.io`
    : '';

  return (
    <View style={[styles.container, { backgroundColor: c.surface, paddingTop: insets.top }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: c.onSurface }]}>{t('appName')}</Text>
        </View>

        {/* Profile Card */}
        <View style={styles.profileSection}>
          {profilePhoto ? (
            <Image
              source={{ uri: profilePhoto }}
              style={styles.profileAvatar}
            />
          ) : (
            <LinearGradient
              colors={[c.gradient.start, c.gradient.end]}
              style={styles.profileAvatar}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.profileInitial}>
                {userName?.charAt(0).toUpperCase() ?? 'U'}
              </Text>
            </LinearGradient>
          )}
          <Text style={[styles.profileName, { color: c.onSurface }]}>{userName}</Text>
          <Text style={[styles.profileEmail, { color: c.onSurfaceVariant }]}>{email}</Text>
          <View style={[styles.premiumBadge, { backgroundColor: c.primaryTint }]}>
            <Ionicons name="diamond-outline" size={12} color={c.primary} />
            <Text style={[styles.premiumText, { color: c.primary }]}>{t('premiumMember')}</Text>
          </View>
        </View>

        {/* Language Toggle */}
        <TouchableOpacity
          onPress={toggleLocale}
          style={[styles.langToggle, { backgroundColor: c.primaryTintLight }]}
          activeOpacity={0.7}
        >
          <Ionicons name="language-outline" size={18} color={c.primary} />
          <Text style={[styles.langText, { color: c.primary }]}>
            {locale === 'pt' ? 'Português' : 'English'}
          </Text>
          <View style={[styles.langBadge, { backgroundColor: c.primary }]}>
            <Text style={styles.langBadgeText}>{locale.toUpperCase()}</Text>
          </View>
        </TouchableOpacity>

        {/* Account Preferences */}
        <Text style={[styles.sectionLabel, { color: c.onSurfaceVariant }]}>
          {t('accountPreferences')}
        </Text>

        <GlassCard style={styles.settingsCard}>
          <SettingItem
            icon="person-outline"
            title={t('account')}
            subtitle={t('accountDesc')}
            onPress={handleOpenAccountModal}
            colors={c}
          />
          <View style={[styles.settingDivider, { backgroundColor: c.surfaceContainerLow }]} />
          <SettingItem
            icon="notifications-outline"
            title={t('notifications')}
            subtitle={t('notificationsDesc')}
            onPress={() => setNotifModalVisible(true)}
            colors={c}
          />
          <View style={[styles.settingDivider, { backgroundColor: c.surfaceContainerLow }]} />
          <SettingItem
            icon="wallet-outline"
            title={t('savingsGoals')}
            subtitle={t('savingsGoalsDesc')}
            onPress={openCofrinhos}
            colors={c}
          />
          <View style={[styles.settingDivider, { backgroundColor: c.surfaceContainerLow }]} />
          <SettingItem
            icon="card-outline"
            title={t('cards')}
            subtitle={t('cardsDesc')}
            onPress={openCards}
            colors={c}
          />
          <View style={[styles.settingDivider, { backgroundColor: c.surfaceContainerLow }]} />
          <SettingItem
            icon="pricetags-outline"
            title={t('tags')}
            subtitle={t('tagsDesc')}
            onPress={openTags}
            colors={c}
          />
          <View style={[styles.settingDivider, { backgroundColor: c.surfaceContainerLow }]} />
          <SettingItem
            icon="color-palette-outline"
            title={t('theme')}
            subtitle={t('themeDesc')}
            colors={c}
            rightElement={
              <View style={[styles.themeToggle, { backgroundColor: c.surfaceContainerLow }]}>
                <TouchableOpacity
                  style={[
                    styles.themeOption,
                    themeMode === 'light' && { backgroundColor: c.surfaceContainerLowest },
                  ]}
                  onPress={() => setThemeMode('light')}
                >
                  <Text
                    style={[
                      styles.themeOptionText,
                      { color: c.onSurfaceVariant },
                      themeMode === 'light' && { color: c.onSurface },
                    ]}
                  >
                    {t('light')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.themeOption,
                    themeMode === 'dark' && { backgroundColor: c.surfaceContainerLowest },
                  ]}
                  onPress={() => setThemeMode('dark')}
                >
                  <Text
                    style={[
                      styles.themeOptionText,
                      { color: c.onSurfaceVariant },
                      themeMode === 'dark' && { color: c.onSurface },
                    ]}
                  >
                    {t('dark')}
                  </Text>
                </TouchableOpacity>
              </View>
            }
          />
        </GlassCard>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.7}>
          <Ionicons name="log-out-outline" size={20} color={c.expenseRed} />
          <Text style={[styles.logoutText, { color: c.expenseRed }]}>{t('logout')}</Text>
        </TouchableOpacity>

        <Text style={[styles.versionText, { color: c.onSurfaceVariant }]}>{t('appVersion')}</Text>
      </ScrollView>

      {/* ===== Cofrinhos Management Modal ===== */}
      <Modal
        visible={cofrinhoModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => {
          if (formMode === 'form') setFormMode('list');
          else setCofrinhoModalVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
            {formMode === 'list' ? (
              <>
                {/* List Header */}
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: c.onSurface }]}>{t('manageSavings')}</Text>
                  <TouchableOpacity onPress={() => setCofrinhoModalVisible(false)}>
                    <Ionicons name="close" size={24} color={c.onSurface} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.goalList} showsVerticalScrollIndicator={false}>
                  {goals.length === 0 ? (
                    <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>{t('noGoals')}</Text>
                  ) : (
                    goals.map((goal) => {
                      const progress = goal.targetAmount > 0
                        ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                        : 0;
                      return (
                        <View key={goal.id} style={[styles.goalListItem, { backgroundColor: c.surfaceContainerLow }]}>
                          <Text style={styles.goalListIcon}>{goal.icon}</Text>
                          <View style={styles.goalListInfo}>
                            <Text style={[styles.goalListName, { color: c.onSurface }]}>{goal.name}</Text>
                            <View style={[styles.goalProgressBarBg, { backgroundColor: c.surfaceContainerHigh }]}>
                              <LinearGradient
                                colors={[c.gradient.start, c.gradient.end]}
                                style={[styles.goalProgressBarFill, { width: `${progress}%` }]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                              />
                            </View>
                            <Text style={[styles.goalListAmounts, { color: c.onSurfaceVariant }]}>
                              R$ {goal.currentAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} {t('of')} R$ {goal.targetAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </Text>
                          </View>
                          <Text style={[styles.goalListPercent, { color: c.primary }]}>{progress}%</Text>
                          <TouchableOpacity onPress={() => openEditForm(goal)} style={styles.goalActionBtn}>
                            <Ionicons name="pencil-outline" size={18} color={c.primary} />
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => handleDeleteGoal(goal)} style={styles.goalActionBtn}>
                            <Ionicons name="trash-outline" size={18} color={c.expenseRed} />
                          </TouchableOpacity>
                        </View>
                      );
                    })
                  )}
                </ScrollView>

                {/* Add Button */}
                <TouchableOpacity activeOpacity={0.8} onPress={openAddForm} style={{ marginTop: Spacing.lg }}>
                  <LinearGradient
                    colors={[c.gradient.start, c.gradient.end]}
                    style={styles.confirmButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Ionicons name="add" size={20} color="#fff" />
                    <Text style={styles.confirmButtonText}>{t('addGoal')}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </>
            ) : (
              <>
                {/* Form Header */}
                <View style={styles.modalHeader}>
                  <TouchableOpacity onPress={() => setFormMode('list')}>
                    <Ionicons name="arrow-back" size={24} color={c.onSurface} />
                  </TouchableOpacity>
                  <Text style={[styles.modalTitle, { color: c.onSurface }]}>
                    {editingGoal ? t('editGoal') : t('addGoal')}
                  </Text>
                  <View style={{ width: 24 }} />
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  {/* Goal Name */}
                  <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('goalName')}</Text>
                  <TextInput
                    style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                    value={goalName}
                    onChangeText={setGoalName}
                    placeholder={t('goalNamePlaceholder')}
                    placeholderTextColor={c.onSurfaceVariant}
                  />

                  {/* Emoji Picker */}
                  <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('selectIcon')}</Text>
                  <View style={styles.emojiGrid}>
                    {EMOJI_OPTIONS.map((emoji) => (
                      <TouchableOpacity
                        key={emoji}
                        style={[
                          styles.emojiOption,
                          { backgroundColor: c.surfaceContainerLow },
                          goalIcon === emoji && { borderWidth: 2, borderColor: c.primary },
                        ]}
                        onPress={() => setGoalIcon(emoji)}
                      >
                        <Text style={styles.emojiText}>{emoji}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Target Amount */}
                  <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('targetAmount')}</Text>
                  <View style={[styles.amountFieldRow, { backgroundColor: c.surfaceContainerLow }]}>
                    <Text style={[styles.currencyPrefix, { color: c.onSurfaceVariant }]}>R$</Text>
                    <TextInput
                      style={[styles.amountField, { color: c.onSurface }]}
                      value={goalTarget}
                      onChangeText={setGoalTarget}
                      keyboardType="decimal-pad"
                      placeholder="0,00"
                      placeholderTextColor={c.onSurfaceVariant}
                    />
                  </View>

                  {/* Current Amount */}
                  <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('currentAmount')}</Text>
                  <View style={[styles.amountFieldRow, { backgroundColor: c.surfaceContainerLow }]}>
                    <Text style={[styles.currencyPrefix, { color: c.onSurfaceVariant }]}>R$</Text>
                    <TextInput
                      style={[styles.amountField, { color: c.onSurface }]}
                      value={goalCurrent}
                      onChangeText={setGoalCurrent}
                      keyboardType="decimal-pad"
                      placeholder="0,00"
                      placeholderTextColor={c.onSurfaceVariant}
                    />
                  </View>
                </ScrollView>

                {/* Save Button */}
                <TouchableOpacity activeOpacity={0.8} onPress={handleSaveGoal} style={{ marginTop: Spacing.lg }}>
                  <LinearGradient
                    colors={[c.gradient.start, c.gradient.end]}
                    style={styles.confirmButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.confirmButtonText}>{t('save')}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* ===== Notification Settings Modal ===== */}
      <Modal
        visible={notifModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setNotifModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.onSurface }]}>{t('notificationSettings')}</Text>
              <TouchableOpacity onPress={() => setNotifModalVisible(false)}>
                <Ionicons name="close" size={24} color={c.onSurface} />
              </TouchableOpacity>
            </View>

            {/* Push Notifications */}
            <View style={[styles.notifRow, { borderBottomColor: c.surfaceContainerLow }]}>
              <View style={styles.notifInfo}>
                <Text style={[styles.notifTitle, { color: c.onSurface }]}>{t('pushNotifications')}</Text>
                <Text style={[styles.notifDesc, { color: c.onSurfaceVariant }]}>{t('pushNotificationsDesc')}</Text>
              </View>
              <Switch
                value={notificationPrefs.pushEnabled}
                onValueChange={(val) =>
                  setNotificationPrefs({ ...notificationPrefs, pushEnabled: val })
                }
                trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
                thumbColor={notificationPrefs.pushEnabled ? c.primary : c.onSurfaceVariant}
              />
            </View>

            {/* Monthly Reports */}
            <View style={[styles.notifRow, { borderBottomColor: c.surfaceContainerLow }]}>
              <View style={styles.notifInfo}>
                <Text style={[styles.notifTitle, { color: c.onSurface }]}>{t('monthlyReports')}</Text>
                <Text style={[styles.notifDesc, { color: c.onSurfaceVariant }]}>{t('monthlyReportsDesc')}</Text>
              </View>
              <Switch
                value={notificationPrefs.monthlyReports}
                onValueChange={(val) =>
                  setNotificationPrefs({ ...notificationPrefs, monthlyReports: val })
                }
                trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
                thumbColor={notificationPrefs.monthlyReports ? c.primary : c.onSurfaceVariant}
              />
            </View>

            {/* Transaction Alerts */}
            <View style={[styles.notifRow, { borderBottomColor: c.surfaceContainerLow }]}>
              <View style={styles.notifInfo}>
                <Text style={[styles.notifTitle, { color: c.onSurface }]}>{t('transactionAlerts')}</Text>
                <Text style={[styles.notifDesc, { color: c.onSurfaceVariant }]}>{t('transactionAlertsDesc')}</Text>
              </View>
              <Switch
                value={notificationPrefs.transactionAlerts}
                onValueChange={(val) =>
                  setNotificationPrefs({ ...notificationPrefs, transactionAlerts: val })
                }
                trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
                thumbColor={notificationPrefs.transactionAlerts ? c.primary : c.onSurfaceVariant}
              />
            </View>

            {/* Goal Reminders */}
            <View style={[styles.notifRow, { borderBottomColor: c.surfaceContainerLow }]}>
              <View style={styles.notifInfo}>
                <Text style={[styles.notifTitle, { color: c.onSurface }]}>{t('goalReminders')}</Text>
                <Text style={[styles.notifDesc, { color: c.onSurfaceVariant }]}>{t('goalRemindersDesc')}</Text>
              </View>
              <Switch
                value={notificationPrefs.goalReminders}
                onValueChange={(val) =>
                  setNotificationPrefs({ ...notificationPrefs, goalReminders: val })
                }
                trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
                thumbColor={notificationPrefs.goalReminders ? c.primary : c.onSurfaceVariant}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* ===== Account / Edit Profile Modal ===== */}
      <Modal
        visible={accountModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setAccountModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.onSurface }]}>{t('editProfile')}</Text>
              <TouchableOpacity onPress={() => setAccountModalVisible(false)}>
                <Ionicons name="close" size={24} color={c.onSurface} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Profile Photo */}
              <View style={styles.accountPhotoSection}>
                {profilePhoto ? (
                  <Image
                    source={{ uri: profilePhoto }}
                    style={styles.accountAvatar}
                  />
                ) : (
                  <LinearGradient
                    colors={[c.gradient.start, c.gradient.end]}
                    style={styles.accountAvatar}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.accountAvatarInitial}>
                      {userName?.charAt(0).toUpperCase() ?? 'U'}
                    </Text>
                  </LinearGradient>
                )}

                <View style={styles.accountPhotoButtons}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handlePickPhoto}
                  >
                    <LinearGradient
                      colors={[c.gradient.start, c.gradient.end]}
                      style={styles.photoButton}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <Ionicons name="camera-outline" size={16} color="#fff" />
                      <Text style={styles.photoButtonText}>{t('changePhoto')}</Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  {profilePhoto && (
                    <TouchableOpacity
                      style={[styles.removePhotoButton, { borderColor: c.expenseRed }]}
                      activeOpacity={0.7}
                      onPress={() => setProfilePhoto(null)}
                    >
                      <Ionicons name="trash-outline" size={16} color={c.expenseRed} />
                      <Text style={[styles.removePhotoText, { color: c.expenseRed }]}>
                        {t('removePhoto')}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Name Field */}
              <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('yourName')}</Text>
              <TextInput
                style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                value={editName}
                onChangeText={setEditName}
                placeholder={t('enterName')}
                placeholderTextColor={c.onSurfaceVariant}
              />
            </ScrollView>

            {/* Save Button */}
            <TouchableOpacity activeOpacity={0.8} onPress={handleSaveProfile} style={{ marginTop: Spacing.lg }}>
              <LinearGradient
                colors={[c.gradient.start, c.gradient.end]}
                style={styles.confirmButton}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={styles.confirmButtonText}>{t('save')}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ===== Cards Management Modal ===== */}
      <Modal
        visible={cardModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => {
          if (cardFormMode === 'form') setCardFormMode('list');
          else setCardModalVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
            {cardFormMode === 'list' ? (
              <>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: c.onSurface }]}>{t('manageCards')}</Text>
                  <TouchableOpacity onPress={() => setCardModalVisible(false)}>
                    <Ionicons name="close" size={24} color={c.onSurface} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.goalList} showsVerticalScrollIndicator={false}>
                  {cards.length === 0 ? (
                    <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>{t('noCards')}</Text>
                  ) : (
                    cards.map((card) => (
                      <View key={card.id} style={[styles.cardListItem, { backgroundColor: c.surfaceContainerLow }]}>
                        <View style={[styles.cardColorStripe, { backgroundColor: card.color }]} />
                        <View style={styles.cardListInfo}>
                          <Text style={[styles.cardListName, { color: c.onSurface }]}>{card.name}</Text>
                          <Text style={[styles.cardListDetails, { color: c.onSurfaceVariant }]}>
                            •••• {card.lastDigits}
                          </Text>
                          <Text style={[styles.cardListDetails, { color: c.onSurfaceVariant }]}>
                            {t('closingDay')}: {card.closingDay} | {t('dueDay')}: {card.dueDay}
                          </Text>
                          <Text style={[styles.cardListLimit, { color: c.primary }]}>
                            R$ {card.limit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </Text>
                        </View>
                        <TouchableOpacity onPress={() => openEditCardForm(card)} style={styles.goalActionBtn}>
                          <Ionicons name="pencil-outline" size={18} color={c.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => handleDeleteCard(card)} style={styles.goalActionBtn}>
                          <Ionicons name="trash-outline" size={18} color={c.expenseRed} />
                        </TouchableOpacity>
                      </View>
                    ))
                  )}
                </ScrollView>

                <TouchableOpacity activeOpacity={0.8} onPress={openAddCardForm} style={{ marginTop: Spacing.lg }}>
                  <LinearGradient
                    colors={[c.gradient.start, c.gradient.end]}
                    style={styles.confirmButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Ionicons name="add" size={20} color="#fff" />
                    <Text style={styles.confirmButtonText}>{t('addCard')}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.modalHeader}>
                  <TouchableOpacity onPress={() => setCardFormMode('list')}>
                    <Ionicons name="arrow-back" size={24} color={c.onSurface} />
                  </TouchableOpacity>
                  <Text style={[styles.modalTitle, { color: c.onSurface }]}>
                    {editingCard ? t('editCard') : t('addCard')}
                  </Text>
                  <View style={{ width: 24 }} />
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('cardName')}</Text>
                  <TextInput
                    style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                    value={cardName}
                    onChangeText={setCardName}
                    placeholder={t('cardNamePlaceholder')}
                    placeholderTextColor={c.onSurfaceVariant}
                  />

                  <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('lastDigits')}</Text>
                  <TextInput
                    style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                    value={cardDigits}
                    onChangeText={(v) => setCardDigits(v.replace(/\D/g, '').slice(0, 4))}
                    keyboardType="number-pad"
                    placeholder="1234"
                    placeholderTextColor={c.onSurfaceVariant}
                    maxLength={4}
                  />

                  <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('cardLimit')}</Text>
                  <View style={[styles.amountFieldRow, { backgroundColor: c.surfaceContainerLow }]}>
                    <Text style={[styles.currencyPrefix, { color: c.onSurfaceVariant }]}>R$</Text>
                    <TextInput
                      style={[styles.amountField, { color: c.onSurface }]}
                      value={cardLimit}
                      onChangeText={setCardLimit}
                      keyboardType="decimal-pad"
                      placeholder="0,00"
                      placeholderTextColor={c.onSurfaceVariant}
                    />
                  </View>

                  <View style={styles.cardDayRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('closingDay')}</Text>
                      <TextInput
                        style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                        value={cardClosing}
                        onChangeText={(v) => setCardClosing(v.replace(/\D/g, '').slice(0, 2))}
                        keyboardType="number-pad"
                        placeholder="1-31"
                        placeholderTextColor={c.onSurfaceVariant}
                        maxLength={2}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('dueDay')}</Text>
                      <TextInput
                        style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                        value={cardDue}
                        onChangeText={(v) => setCardDue(v.replace(/\D/g, '').slice(0, 2))}
                        keyboardType="number-pad"
                        placeholder="1-31"
                        placeholderTextColor={c.onSurfaceVariant}
                        maxLength={2}
                      />
                    </View>
                  </View>

                  <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('cardColor')}</Text>
                  <View style={styles.cardColorGrid}>
                    {CARD_COLORS.map((color) => (
                      <TouchableOpacity
                        key={color}
                        style={[
                          styles.cardColorOption,
                          { backgroundColor: color },
                          cardColor === color && { borderWidth: 3, borderColor: c.onSurface },
                        ]}
                        onPress={() => setCardColor(color)}
                      />
                    ))}
                  </View>
                </ScrollView>

                <TouchableOpacity activeOpacity={0.8} onPress={handleSaveCard} style={{ marginTop: Spacing.lg }}>
                  <LinearGradient
                    colors={[c.gradient.start, c.gradient.end]}
                    style={styles.confirmButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.confirmButtonText}>{t('save')}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Tags Modal */}
      <Modal visible={tagsModalVisible} animationType="slide" transparent onRequestClose={() => {
        if (tagFormMode === 'form') setTagFormMode('list');
        else setTagsModalVisible(false);
      }}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => {
                if (tagFormMode === 'form') setTagFormMode('list');
                else setTagsModalVisible(false);
              }}>
                <Ionicons name={tagFormMode === 'form' ? 'arrow-back' : 'close'} size={24} color={c.onSurface} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: c.onSurface }]}>
                {tagFormMode === 'form' ? (editingTag ? t('editTag') : t('addTag')) : t('manageTags')}
              </Text>
              <View style={{ width: 24 }} />
            </View>

            {tagFormMode === 'list' ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                {tags.length === 0 ? (
                  <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>{t('noTags')}</Text>
                ) : (
                  tags.map((tag) => (
                    <Swipeable
                      key={tag.id}
                      renderRightActions={() =>
                        !tag.isDefault ? (
                          <TouchableOpacity
                            style={[styles.swipeAction, styles.swipeDeleteAction]}
                            onPress={() => handleDeleteTag(tag)}
                          >
                            <Ionicons name="trash-outline" size={22} color="#fff" />
                          </TouchableOpacity>
                        ) : null
                      }
                      overshootRight={false}
                    >
                      <TouchableOpacity
                        style={styles.tagListItem}
                        onPress={() => openTagForm(tag)}
                        activeOpacity={0.6}
                      >
                        <View style={[styles.tagListDot, { backgroundColor: tag.color }]} />
                        <Text style={[styles.tagListName, { color: c.onSurface }]}>
                          {tag.isDefault ? t(tag.name) : tag.name}
                        </Text>
                        {tag.isDefault && (
                          <View style={[styles.defaultBadge, { backgroundColor: c.primaryTint }]}>
                            <Text style={[styles.defaultBadgeText, { color: c.primary }]}>default</Text>
                          </View>
                        )}
                        <Ionicons name="chevron-forward" size={18} color={c.onSurfaceVariant} />
                      </TouchableOpacity>
                    </Swipeable>
                  ))
                )}
                <TouchableOpacity
                  style={[styles.addButton, { borderColor: c.primary }]}
                  onPress={() => openTagForm()}
                >
                  <Ionicons name="add" size={20} color={c.primary} />
                  <Text style={[styles.addButtonText, { color: c.primary }]}>{t('addTag')}</Text>
                </TouchableOpacity>
              </ScrollView>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('tagName')}</Text>
                <TextInput
                  style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                  value={tagNameInput}
                  onChangeText={setTagNameInput}
                  placeholder={t('tagNamePlaceholder')}
                  placeholderTextColor={c.onSurfaceVariant}
                />

                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('tagColor')}</Text>
                <View style={styles.colorPicker}>
                  {TAG_COLORS.map((color) => (
                    <TouchableOpacity
                      key={color}
                      onPress={() => setTagColorInput(color)}
                      style={[
                        styles.colorOption,
                        { backgroundColor: color },
                        tagColorInput === color && { borderWidth: 3, borderColor: c.onSurface },
                      ]}
                    />
                  ))}
                </View>

                <TouchableOpacity activeOpacity={0.8} onPress={handleSaveTag} style={{ marginTop: Spacing.xl }}>
                  <LinearGradient
                    colors={[c.gradient.start, c.gradient.end]}
                    style={styles.confirmButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.confirmButtonText}>{t('save')}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xxxl + 20 },
  header: { alignItems: 'center', marginTop: Spacing.lg, marginBottom: Spacing.xl },
  headerTitle: { fontSize: FontSize.xl, fontWeight: '700' },

  // Profile
  profileSection: { alignItems: 'center', marginBottom: Spacing.xl },
  profileAvatar: {
    width: 80, height: 80, borderRadius: 40,
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  profileInitial: { fontSize: FontSize.xxxl, fontWeight: '700', color: '#fff' },
  profileName: { fontSize: FontSize.xxl, fontWeight: '700', marginBottom: 4 },
  profileEmail: { fontSize: FontSize.md, marginBottom: Spacing.md },
  premiumBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs + 2,
    borderRadius: BorderRadius.full,
  },
  premiumText: { fontSize: FontSize.xs, fontWeight: '700', letterSpacing: 0.5 },

  // Language
  langToggle: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, alignSelf: 'center',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full, marginBottom: Spacing.xxl,
  },
  langText: { fontSize: FontSize.sm, fontWeight: '600' },
  langBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  langBadgeText: { fontSize: 9, fontWeight: '700', color: '#fff' },

  // Settings
  sectionLabel: {
    fontSize: FontSize.xs, fontWeight: '600',
    letterSpacing: 1, marginBottom: Spacing.md,
  },
  settingsCard: { padding: 0, overflow: 'hidden' },
  settingItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg,
  },
  settingIcon: {
    width: 40, height: 40, borderRadius: BorderRadius.md,
    alignItems: 'center', justifyContent: 'center', marginRight: Spacing.md,
  },
  settingContent: { flex: 1 },
  settingTitle: { fontSize: FontSize.md, fontWeight: '600' },
  settingSubtitle: { fontSize: FontSize.sm, marginTop: 2 },
  settingDivider: { height: 1, marginHorizontal: Spacing.xl },
  themeToggle: {
    flexDirection: 'row',
    borderRadius: BorderRadius.sm, padding: 2,
  },
  themeOption: {
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs + 2,
    borderRadius: BorderRadius.sm - 2,
  },
  themeOptionText: { fontSize: FontSize.xs, fontWeight: '600' },

  // Logout
  logoutButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.sm, marginTop: Spacing.xxl, paddingVertical: Spacing.lg,
  },
  logoutText: { fontSize: FontSize.lg, fontWeight: '600' },
  versionText: { fontSize: FontSize.xs, textAlign: 'center', marginTop: Spacing.md },

  // ===== Modals =====
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl, padding: Spacing.xxl, paddingBottom: 40,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  modalTitle: { fontSize: FontSize.xxl, fontWeight: '700' },
  emptyText: {
    textAlign: 'center', fontSize: FontSize.md,
    paddingVertical: Spacing.xxxl,
  },

  // Goal list
  goalList: { maxHeight: 400 },
  goalListItem: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg, marginBottom: Spacing.md,
  },
  goalListIcon: { fontSize: 28, marginRight: Spacing.md },
  goalListInfo: { flex: 1 },
  goalListName: { fontSize: FontSize.md, fontWeight: '600', marginBottom: Spacing.xs },
  goalProgressBarBg: { height: 5, borderRadius: 3, overflow: 'hidden' },
  goalProgressBarFill: { height: 5, borderRadius: 3 },
  goalListAmounts: { fontSize: FontSize.xs, marginTop: Spacing.xs },
  goalListPercent: {
    fontSize: FontSize.sm, fontWeight: '700',
    marginHorizontal: Spacing.sm,
  },
  goalActionBtn: { padding: Spacing.sm },

  // Form
  fieldLabel: {
    fontSize: FontSize.xs, fontWeight: '600',
    letterSpacing: 1, marginBottom: Spacing.sm,
  },
  textField: {
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.md,
    fontSize: FontSize.md, marginBottom: Spacing.lg,
  },
  emojiGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  emojiOption: {
    width: 44, height: 44, borderRadius: BorderRadius.md,
    alignItems: 'center', justifyContent: 'center',
  },
  emojiText: { fontSize: 22 },
  amountFieldRow: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md, marginBottom: Spacing.lg,
  },
  currencyPrefix: { fontSize: FontSize.lg, fontWeight: '600', marginRight: Spacing.sm },
  amountField: {
    flex: 1, fontSize: FontSize.lg, fontWeight: '600',
    paddingVertical: Spacing.md,
  },
  confirmButton: {
    borderRadius: BorderRadius.full, paddingVertical: Spacing.lg,
    alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: Spacing.sm,
  },
  confirmButtonText: { color: '#fff', fontSize: FontSize.lg, fontWeight: '600' },

  // Notification modal
  notifRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: Spacing.lg, borderBottomWidth: 1,
  },
  notifInfo: { flex: 1, marginRight: Spacing.md },
  notifTitle: { fontSize: FontSize.md, fontWeight: '600', marginBottom: 2 },
  notifDesc: { fontSize: FontSize.sm },

  // Account modal
  accountPhotoSection: { alignItems: 'center', marginBottom: Spacing.xxl },
  accountAvatar: {
    width: 96, height: 96, borderRadius: 48,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.lg, overflow: 'hidden',
  },
  accountAvatarInitial: { fontSize: FontSize.display, fontWeight: '700', color: '#fff' },
  accountPhotoButtons: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center' },
  photoButton: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.full,
  },
  photoButtonText: { color: '#fff', fontSize: FontSize.sm, fontWeight: '600' },
  removePhotoButton: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full, borderWidth: 1,
  },
  removePhotoText: { fontSize: FontSize.sm, fontWeight: '600' },

  // Card modal
  cardListItem: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg, marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  cardColorStripe: {
    width: 4, height: '100%', borderRadius: 2,
    position: 'absolute', left: 0, top: 0, bottom: 0,
  },
  cardListInfo: { flex: 1, marginLeft: Spacing.sm },
  cardListName: { fontSize: FontSize.md, fontWeight: '700', marginBottom: 2 },
  cardListDetails: { fontSize: FontSize.sm, marginBottom: 2 },
  cardListLimit: { fontSize: FontSize.sm, fontWeight: '700', marginTop: 2 },
  cardDayRow: { flexDirection: 'row', gap: Spacing.md },
  cardColorGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  cardColorOption: {
    width: 36, height: 36, borderRadius: 18,
  },

  // Tag modal
  tagListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  tagListDot: { width: 16, height: 16, borderRadius: 8 },
  tagListName: { flex: 1, fontSize: FontSize.lg, fontWeight: '500' },
  defaultBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  defaultBadgeText: { fontSize: FontSize.xs, fontWeight: '600' },
  colorPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.lg,
  },
  addButtonText: { fontSize: FontSize.md, fontWeight: '600' },
  swipeAction: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 70,
  },
  swipeDeleteAction: {
    backgroundColor: '#c62828',
    borderRadius: BorderRadius.lg,
  },
});
