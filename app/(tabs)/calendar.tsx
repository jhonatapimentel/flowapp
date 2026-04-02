import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Image,
  Switch,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GlassCard from '../../src/components/GlassCard';
import { useTranslation } from '../../src/i18n';
import { useTransactions, Transaction } from '../../src/context/TransactionContext';
import { useCards } from '../../src/context/CardContext';
import { Spacing, BorderRadius, FontSize } from '../../src/constants/theme';
import { useThemeColors } from '../../src/hooks/useThemeColors';
import { useUser } from '../../src/context/UserContext';
import { useTags } from '../../src/context/TagContext';

const MONTHS = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
] as const;

const MONTH_SHORT = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
];

const WEEKDAYS_MONDAY = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'] as const;

const ICON_OPTIONS: { icon: keyof typeof Ionicons.glyphMap; color: string; lightBg: string; darkBg: string }[] = [
  { icon: 'cart-outline', color: '#2e7d32', lightBg: '#e8f5e9', darkBg: '#1b3a1f' },
  { icon: 'briefcase-outline', color: '#1565c0', lightBg: '#e3f2fd', darkBg: '#0d2744' },
  { icon: 'bag-handle-outline', color: '#c62828', lightBg: '#fce4ec', darkBg: '#3e1214' },
  { icon: 'cafe-outline', color: '#e65100', lightBg: '#fff3e0', darkBg: '#3e2000' },
  { icon: 'car-outline', color: '#6a1b9a', lightBg: '#f3e5f5', darkBg: '#2a0e3a' },
  { icon: 'home-outline', color: '#00838f', lightBg: '#e0f7fa', darkBg: '#0a2e32' },
  { icon: 'medical-outline', color: '#d32f2f', lightBg: '#ffebee', darkBg: '#3e1010' },
  { icon: 'restaurant-outline', color: '#f9a825', lightBg: '#fff8e1', darkBg: '#3e3000' },
  { icon: 'school-outline', color: '#283593', lightBg: '#e8eaf6', darkBg: '#141a3e' },
  { icon: 'game-controller-outline', color: '#ad1457', lightBg: '#fce4ec', darkBg: '#3e0e1e' },
];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayMondayBased(year: number, month: number) {
  const day = new Date(year, month, 1).getDay();
  return day === 0 ? 6 : day - 1;
}

function buildDateStr(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const {
    addTransaction, updateTransaction, deleteTransaction,
    toggleConfirmed, materializeRecurring,
    deleteOnlyThis, deleteThisAndFuture,
    updateOnlyThis, updateThisAndFuture,
    getTransactionsForDate, getTransactionsForMonth,
  } = useTransactions();
  const { cards } = useCards();
  const { tags, getTagsByIds } = useTags();
  const c = useThemeColors();
  const { profilePhoto, themeMode } = useUser();

  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedDay, setSelectedDay] = useState(today.getDate());
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');

  // Modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [txType, setTxType] = useState<'payment' | 'income' | 'transfer'>('payment');
  const [transferDir, setTransferDir] = useState<'in' | 'out'>('out');
  const [txName, setTxName] = useState('');
  const [txDesc, setTxDesc] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txRecurrence, setTxRecurrence] = useState<'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'>('none');
  const [selectedIconIdx, setSelectedIconIdx] = useState(0);
  const [txDay, setTxDay] = useState(today.getDate());
  const [txMonth, setTxMonth] = useState(today.getMonth());
  const [txYear, setTxYear] = useState(today.getFullYear());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showRecurrencePicker, setShowRecurrencePicker] = useState(false);
  const [txCardId, setTxCardId] = useState<string | undefined>(undefined);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [installmentEnabled, setInstallmentEnabled] = useState(false);
  const [installmentCount, setInstallmentCount] = useState('');
  const [installmentAmountType, setInstallmentAmountType] = useState<'total' | 'perInstallment'>('total');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const openSwipeableRef = useRef<Swipeable | null>(null);

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayMondayBased(currentYear, currentMonth);

  const calendarDays: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) calendarDays.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarDays.push(d);

  const todayTransactions = getTransactionsForDate(currentYear, currentMonth, selectedDay);
  const allTransactions = getTransactionsForMonth(currentYear, currentMonth);

  function goToPrevMonth() {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
    setSelectedDay(1);
  }

  function goToNextMonth() {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
    setSelectedDay(1);
  }

  function openModal() {
    setEditingTx(null);
    setTxType('payment');
    setTransferDir('out');
    setTxName('');
    setTxDesc('');
    setTxAmount('');
    setTxRecurrence('none');
    setSelectedIconIdx(0);
    setTxDay(selectedDay);
    setTxMonth(currentMonth);
    setTxYear(currentYear);
    setShowDatePicker(false);
    setShowRecurrencePicker(false);
    setTxCardId(undefined);
    setInstallmentEnabled(false);
    setInstallmentCount('');
    setInstallmentAmountType('total');
    setSelectedTagIds([]);
    setModalVisible(true);
  }

  const [editScope, setEditScope] = useState<'single' | 'future'>('future');

  function fillEditModal(tx: Transaction) {
    if (tx.amount >= 0) { setTxType('income'); setTransferDir('in'); }
    else { setTxType('payment'); setTransferDir('out'); }
    setTxName(tx.name);
    setTxDesc(tx.description);
    setTxAmount(Math.abs(tx.amount).toFixed(2).replace('.', ','));
    setTxRecurrence(tx.recurrence);
    const iconIdx = ICON_OPTIONS.findIndex((o) => o.icon === tx.icon);
    setSelectedIconIdx(iconIdx >= 0 ? iconIdx : 0);
    const [y, m, d] = tx.date.split('-').map(Number);
    setTxYear(y);
    setTxMonth(m - 1);
    setTxDay(d);
    setTxCardId(tx.cardId);
    setShowDatePicker(false);
    setShowRecurrencePicker(false);
    if (tx.installmentTotal) {
      setInstallmentEnabled(true);
      setInstallmentCount(String(tx.installmentTotal));
      setInstallmentAmountType(tx.installmentAmountType || 'total');
    } else {
      setInstallmentEnabled(false);
      setInstallmentCount('');
      setInstallmentAmountType('total');
    }
    setSelectedTagIds(tx.tagIds || []);
  }

  function openEditModal(tx: Transaction) {
    const isRecurring = tx.recurrence !== 'none' || tx.isVirtual;
    if (isRecurring) {
      Alert.alert(t('editRecurringTitle'), t('editRecurringMsg'), [
        { text: t('cancel'), style: 'cancel' },
        { text: t('onlyThis'), onPress: () => {
          setEditingTx(tx);
          setEditScope('single');
          fillEditModal(tx);
          setModalVisible(true);
        }},
        { text: t('thisAndFuture'), onPress: () => {
          setEditingTx(tx);
          setEditScope('future');
          fillEditModal(tx);
          setModalVisible(true);
        }},
      ]);
    } else {
      setEditingTx(tx);
      setEditScope('future');
      fillEditModal(tx);
      setModalVisible(true);
    }
  }

  async function handleConfirm() {
    const parsed = parseFloat(txAmount.replace(',', '.'));
    if (!txName.trim() || isNaN(parsed) || parsed <= 0) return;

    const instCount = installmentEnabled ? parseInt(installmentCount, 10) : 0;
    if (installmentEnabled && (isNaN(instCount) || instCount < 2)) return;

    let perInstallmentAmount = parsed;
    if (installmentEnabled && installmentAmountType === 'total') {
      perInstallmentAmount = parsed / instCount;
    }

    let finalAmount: number;
    if (txType === 'income') finalAmount = perInstallmentAmount;
    else if (txType === 'payment') finalAmount = -perInstallmentAmount;
    else finalAmount = transferDir === 'in' ? perInstallmentAmount : -perInstallmentAmount;

    const iconOpt = ICON_OPTIONS[selectedIconIdx];
    const data = {
      name: txName.trim(),
      description: txDesc.trim(),
      amount: finalAmount,
      date: buildDateStr(txYear, txMonth, txDay),
      icon: iconOpt.icon,
      iconBg: iconOpt.lightBg,
      recurrence: txRecurrence,
      cardId: txCardId || undefined,
      installmentTotal: installmentEnabled ? instCount : undefined,
      installmentCurrent: installmentEnabled ? 1 : undefined,
      installmentAmountType: installmentEnabled ? installmentAmountType : undefined,
      tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
    };

    if (editingTx) {
      if (editScope === 'single' && editingTx.isVirtual) {
        await updateOnlyThis(editingTx, data);
      } else if (editScope === 'future' || !editingTx.isVirtual) {
        const targetId = editingTx.isVirtual && editingTx.sourceId ? editingTx.sourceId : editingTx.id;
        if (editingTx.recurrence !== 'none' || editingTx.isVirtual) {
          await updateThisAndFuture(editingTx, data);
        } else {
          await updateTransaction(targetId, data);
        }
      }
    } else {
      await addTransaction({ ...data, confirmed: false });
    }
    setModalVisible(false);
    setEditingTx(null);
  }

  function handleDelete(tx: Transaction) {
    const isRecurring = tx.recurrence !== 'none' || tx.isVirtual;
    if (isRecurring) {
      Alert.alert(t('deleteRecurringTitle'), t('deleteRecurringMsg'), [
        { text: t('cancel'), style: 'cancel' },
        { text: t('onlyThis'), onPress: () => {
          if (tx.isVirtual) deleteOnlyThis(tx);
          else deleteTransaction(tx.id);
        }},
        { text: t('thisAndFuture'), style: 'destructive', onPress: () => deleteThisAndFuture(tx) },
      ]);
    } else {
      Alert.alert(t('deleteTransaction'), tx.name, [
        { text: t('cancel'), style: 'cancel' },
        { text: t('deleteTransaction'), style: 'destructive', onPress: () => deleteTransaction(tx.id) },
      ]);
    }
  }

  function formatAmount(val: number) {
    const prefix = val >= 0 ? '+' : '-';
    return `${prefix}R$ ${Math.abs(val).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
  }

  function hasTransactions(day: number) {
    return getTransactionsForDate(currentYear, currentMonth, day).length > 0;
  }

  const selectedDateStr = `${String(selectedDay).padStart(2, '0')}/${String(currentMonth + 1).padStart(2, '0')}/${currentYear}`;

  function getIconColors(tx: Transaction) {
    const match = ICON_OPTIONS.find((o) => o.icon === tx.icon);
    if (match) return { bg: themeMode === 'dark' ? match.darkBg : match.lightBg, fg: match.color };
    return { bg: themeMode === 'dark' ? c.surfaceContainerHigh : tx.iconBg, fg: c.onSurface };
  }

  function renderTransactionCard(tx: Transaction, showDate: boolean) {
    const isIncome = tx.amount >= 0;
    const day = parseInt(tx.date.split('-')[2], 10);
    const iconColors = getIconColors(tx);

    let swipeRef: Swipeable | null = null;

    return (
      <Swipeable
        key={tx.id}
        ref={(ref) => { swipeRef = ref; }}
        onSwipeableOpen={(direction) => {
          swipeRef?.close();
          if (direction === 'left') openEditModal(tx);
          else handleDelete(tx);
        }}
        renderLeftActions={() => (
          <View style={[styles.swipeAction, styles.swipeEditAction]}>
            <Ionicons name="pencil-outline" size={22} color="#fff" />
          </View>
        )}
        renderRightActions={() => (
          <View style={[styles.swipeAction, styles.swipeDeleteAction]}>
            <Ionicons name="trash-outline" size={22} color="#fff" />
          </View>
        )}
        overshootLeft={false}
        overshootRight={false}
      >
        <GlassCard style={styles.txCard}>
          <View style={styles.txRow}>
            <View style={[styles.txIconWrap, { backgroundColor: iconColors.bg }]}>
              <Ionicons name={tx.icon as keyof typeof Ionicons.glyphMap} size={20} color={iconColors.fg} />
            </View>
            <View style={styles.txInfo}>
              <View style={styles.txNameRow}>
                <Text style={[styles.txName, { color: c.onSurface }]}>{tx.name}</Text>
                {tx.recurrence !== 'none' && (
                  <Ionicons name="repeat-outline" size={14} color={c.primary} />
                )}
                {tx.installmentTotal && (
                  <View style={[styles.installmentBadge, { backgroundColor: c.primaryTint }]}>
                    <Text style={[styles.installmentBadgeText, { color: c.primary }]}>
                      {tx.installmentCurrent || 1}/{tx.installmentTotal}
                    </Text>
                  </View>
                )}
              </View>
              {tx.description ? <Text style={[styles.txDesc, { color: c.onSurfaceVariant }]}>{tx.description}</Text> : null}
              {tx.cardId && (() => {
                const card = cards.find((cd) => cd.id === tx.cardId);
                if (!card) return null;
                return (
                  <View style={[styles.txCardBadge, { backgroundColor: card.color + '20' }]}>
                    <View style={[styles.txCardBadgeDot, { backgroundColor: card.color }]} />
                    <Text style={[styles.txCardBadgeText, { color: card.color }]}>
                      {card.name} •{card.lastDigits}
                    </Text>
                  </View>
                );
              })()}
              {tx.tagIds && tx.tagIds.length > 0 && (
                <View style={styles.txTagsRow}>
                  {getTagsByIds(tx.tagIds).map((tag) => (
                    <View key={tag.id} style={[styles.txTagBadge, { backgroundColor: tag.color + '20' }]}>
                      <View style={[styles.txTagDot, { backgroundColor: tag.color }]} />
                      <Text style={[styles.txTagText, { color: tag.color }]}>
                        {tag.isDefault ? t(tag.name) : tag.name}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
            <View style={styles.txRight}>
              <Text style={[styles.txAmount, { color: isIncome ? c.incomeGreen : c.expenseRed }]}>
                {formatAmount(tx.amount)}
              </Text>
              {showDate ? (
                <Text style={[styles.txBadge, { color: c.onSurfaceVariant }]}>{MONTH_SHORT[currentMonth]} {day}</Text>
              ) : tx.recurrence !== 'none' ? (
                <Text style={[styles.txBadge, { color: c.onSurfaceVariant }]}>{t(tx.recurrence).toUpperCase()}</Text>
              ) : null}
            </View>
            <TouchableOpacity onPress={() => {
              if (tx.isVirtual) materializeRecurring(tx);
              else toggleConfirmed(tx.id);
            }} style={styles.txConfirmBtn}>
              <Ionicons
                name={tx.confirmed ? 'checkmark-circle' : 'ellipse-outline'}
                size={20}
                color={tx.confirmed ? c.incomeGreen : c.onSurfaceVariant}
              />
            </TouchableOpacity>
          </View>
        </GlassCard>
      </Swipeable>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: c.surface }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {profilePhoto ? (
              <Image source={{ uri: profilePhoto }} style={styles.avatar} />
            ) : (
              <LinearGradient
                colors={[c.gradient.start, c.gradient.end]}
                style={styles.avatar}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Ionicons name="wallet-outline" size={18} color="#fff" />
              </LinearGradient>
            )}
            <Text style={[styles.headerTitle, { color: c.onSurface }]}>{t('appName')}</Text>
          </View>
        </View>

        {/* Month + View Toggle */}
        <View style={styles.monthRow}>
          <View style={styles.monthLeft}>
            <TouchableOpacity onPress={goToPrevMonth} style={styles.monthArrow}>
              <Ionicons name="chevron-back" size={20} color={c.onSurfaceVariant} />
            </TouchableOpacity>
            <View>
              <Text style={[styles.monthTitle, { color: c.onSurface }]}>{t(MONTHS[currentMonth])}</Text>
              <Text style={[styles.yearText, { color: c.onSurface }]}>{currentYear}</Text>
            </View>
            <TouchableOpacity onPress={goToNextMonth} style={styles.monthArrow}>
              <Ionicons name="chevron-forward" size={20} color={c.onSurfaceVariant} />
            </TouchableOpacity>
          </View>
          <View style={[styles.viewToggle, { backgroundColor: c.surfaceContainerLow }]}>
            <TouchableOpacity
              onPress={() => setViewMode('calendar')}
              style={[styles.viewToggleBtn, viewMode === 'calendar' && { backgroundColor: c.surfaceContainerLowest }]}
            >
              <Text style={[styles.viewToggleText, { color: c.onSurfaceVariant }, viewMode === 'calendar' && { color: c.onSurface }]}>
                {t('calendarView')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setViewMode('list')}
              style={[styles.viewToggleBtn, viewMode === 'list' && { backgroundColor: c.surfaceContainerLowest }]}
            >
              <Text style={[styles.viewToggleText, { color: c.onSurfaceVariant }, viewMode === 'list' && { color: c.onSurface }]}>
                {t('listView')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {viewMode === 'calendar' ? (
          <>
            <GlassCard style={styles.calendarCard}>
              <View style={styles.weekRow}>
                {WEEKDAYS_MONDAY.map((day) => (
                  <Text key={day} style={[styles.weekdayText, { color: c.onSurfaceVariant }]}>{t(day)}</Text>
                ))}
              </View>
              <View style={styles.daysGrid}>
                {calendarDays.map((day, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={styles.dayCell}
                    onPress={() => day && setSelectedDay(day)}
                    disabled={!day}
                  >
                    {day ? (
                      <View style={[styles.dayInner, day === selectedDay && { backgroundColor: c.primary }]}>
                        <Text style={[styles.dayText, { color: c.onSurface }, day === selectedDay && styles.dayTextSelected]}>
                          {day}
                        </Text>
                        {hasTransactions(day) && day !== selectedDay && (
                          <View style={[styles.dayDot, { backgroundColor: c.primary }]} />
                        )}
                      </View>
                    ) : null}
                  </TouchableOpacity>
                ))}
              </View>
            </GlassCard>

            <Text style={[styles.scheduledLabel, { color: c.onSurfaceVariant }]}>{t('scheduledForToday')}</Text>
            {todayTransactions.length > 0 ? (
              todayTransactions.map((tx) => renderTransactionCard(tx, false))
            ) : (
              <GlassCard style={styles.txCard}>
                <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>{t('noTransactions')}</Text>
              </GlassCard>
            )}
          </>
        ) : (
          <>
            {allTransactions.length > 0 ? (
              allTransactions.map((tx) => renderTransactionCard(tx, true))
            ) : (
              <GlassCard style={styles.txCard}>
                <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>{t('noTransactions')}</Text>
              </GlassCard>
            )}
          </>
        )}

        <View style={{ height: 80 }} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} activeOpacity={0.8} onPress={openModal}>
        <LinearGradient
          colors={[c.gradient.start, c.gradient.end]}
          style={[styles.fabGradient, { shadowColor: c.primary }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Ionicons name="add" size={28} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>

      {/* Add Transaction Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => { setModalVisible(false); setEditingTx(null); }}>
        <View style={{ flex: 1 }}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
            <KeyboardAwareScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" enableOnAndroid extraScrollHeight={20}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.onSurface }]}>
                {editingTx ? t('editTransaction') : t('addTransaction')}
              </Text>
              <TouchableOpacity onPress={() => { setModalVisible(false); setEditingTx(null); }}>
                <Ionicons name="close" size={24} color={c.onSurface} />
              </TouchableOpacity>
            </View>

            {/* Type Toggle */}
            <View style={styles.typeToggle}>
              <TouchableOpacity
                style={[styles.typeButton, { backgroundColor: c.surfaceContainerLow }, txType === 'payment' && { backgroundColor: c.expenseRed }]}
                onPress={() => setTxType('payment')}
              >
                <Text style={[styles.typeButtonText, { color: c.onSurfaceVariant }, txType === 'payment' && styles.typeButtonTextActive]}>
                  {t('payment')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeButton, { backgroundColor: c.surfaceContainerLow }, txType === 'income' && { backgroundColor: c.primary }]}
                onPress={() => setTxType('income')}
              >
                <Text style={[styles.typeButtonText, { color: c.onSurfaceVariant }, txType === 'income' && styles.typeButtonTextActive]}>
                  {t('income')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeButton, { backgroundColor: c.surfaceContainerLow }, txType === 'transfer' && { backgroundColor: '#1565c0' }]}
                onPress={() => setTxType('transfer')}
              >
                <Text style={[styles.typeButtonText, { color: c.onSurfaceVariant }, txType === 'transfer' && styles.typeButtonTextActive]}>
                  {t('transferType')}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Transfer Direction */}
            {txType === 'transfer' && (
              <View style={styles.dirToggle}>
                <TouchableOpacity
                  style={[styles.dirButton, { backgroundColor: c.surfaceContainerLow }, transferDir === 'out' && { backgroundColor: c.expenseRed }]}
                  onPress={() => setTransferDir('out')}
                >
                  <Ionicons name="arrow-up-outline" size={14} color={transferDir === 'out' ? '#fff' : c.onSurfaceVariant} />
                  <Text style={[styles.dirButtonText, { color: c.onSurfaceVariant }, transferDir === 'out' && styles.dirButtonTextActive]}>
                    {t('transferOut')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.dirButton, { backgroundColor: c.surfaceContainerLow }, transferDir === 'in' && { backgroundColor: c.incomeGreen }]}
                  onPress={() => setTransferDir('in')}
                >
                  <Ionicons name="arrow-down-outline" size={14} color={transferDir === 'in' ? '#fff' : c.onSurfaceVariant} />
                  <Text style={[styles.dirButtonText, { color: c.onSurfaceVariant }, transferDir === 'in' && styles.dirButtonTextActive]}>
                    {t('transferIn')}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Name */}
            <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('transactionName')}</Text>
            <TextInput
              style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
              value={txName}
              onChangeText={setTxName}
              placeholder={t('transactionNamePlaceholder')}
              placeholderTextColor={c.onSurfaceVariant}
            />

            {/* Description */}
            <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('description')}</Text>
            <TextInput
              style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
              value={txDesc}
              onChangeText={setTxDesc}
              placeholder={t('descriptionPlaceholder')}
              placeholderTextColor={c.onSurfaceVariant}
            />

            {/* Icon Picker */}
            <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('selectIcon')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.iconPicker}>
              {ICON_OPTIONS.map((opt, idx) => (
                <TouchableOpacity
                  key={idx}
                  onPress={() => setSelectedIconIdx(idx)}
                  style={[
                    styles.iconOption,
                    { backgroundColor: themeMode === 'dark' ? opt.darkBg : opt.lightBg },
                    selectedIconIdx === idx && { borderWidth: 2, borderColor: c.primary },
                  ]}
                >
                  <Ionicons name={opt.icon} size={20} color={opt.color} />
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Card Selector (payments only) */}
            {txType === 'payment' && cards.length > 0 && (
              <>
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('selectCard')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cardPicker}>
                  <TouchableOpacity
                    onPress={() => setTxCardId(undefined)}
                    style={[
                      styles.cardOption,
                      { backgroundColor: c.surfaceContainerLow },
                      !txCardId && { borderWidth: 2, borderColor: c.primary },
                    ]}
                  >
                    <Text style={[styles.cardOptionText, { color: c.onSurfaceVariant }]}>{t('noCard')}</Text>
                  </TouchableOpacity>
                  {cards.map((card) => (
                    <TouchableOpacity
                      key={card.id}
                      onPress={() => setTxCardId(card.id)}
                      style={[
                        styles.cardOption,
                        { backgroundColor: card.color + '20' },
                        txCardId === card.id && { borderWidth: 2, borderColor: card.color },
                      ]}
                    >
                      <View style={[styles.cardDot, { backgroundColor: card.color }]} />
                      <Text style={[styles.cardOptionText, { color: c.onSurface }]}>
                        {card.name} •{card.lastDigits}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            {/* Tag Selector */}
            <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('selectTags')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tagPicker}>
              {tags.map((tag) => {
                const isSelected = selectedTagIds.includes(tag.id);
                const displayName = tag.isDefault ? t(tag.name) : tag.name;
                return (
                  <TouchableOpacity
                    key={tag.id}
                    onPress={() => {
                      setSelectedTagIds((prev) =>
                        isSelected ? prev.filter((id) => id !== tag.id) : [...prev, tag.id],
                      );
                    }}
                    style={[
                      styles.tagOption,
                      { backgroundColor: tag.color + '20' },
                      isSelected && { borderWidth: 2, borderColor: tag.color },
                    ]}
                  >
                    <View style={[styles.tagDot, { backgroundColor: tag.color }]} />
                    <Text style={[styles.tagOptionText, { color: c.onSurface }]}>{displayName}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Amount */}
            <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('amount')}</Text>
            <View style={styles.amountRow}>
              <Text style={[styles.currencySign, { color: c.onSurfaceVariant }]}>R$</Text>
              <TextInput
                style={[styles.amountInput, { color: c.onSurface }]}
                value={txAmount}
                onChangeText={setTxAmount}
                keyboardType="decimal-pad"
                placeholder="0,00"
                placeholderTextColor={c.onSurfaceVariant}
              />
            </View>

            {/* Date */}
            <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('date')}</Text>
            <TouchableOpacity
              style={[styles.selectField, { backgroundColor: c.surfaceContainerLow }]}
              onPress={() => { setShowDatePicker(!showDatePicker); setShowRecurrencePicker(false); }}
            >
              <Text style={[styles.selectFieldText, { color: c.onSurface }]}>
                {String(txDay).padStart(2, '0')}/{String(txMonth + 1).padStart(2, '0')}/{txYear}
              </Text>
              <Ionicons name={showDatePicker ? 'chevron-up' : 'calendar-outline'} size={18} color={c.onSurfaceVariant} />
            </TouchableOpacity>

            {showDatePicker && (
              <View style={[styles.datePickerWrap, { backgroundColor: c.surfaceContainerLow }]}>
                {/* Month nav */}
                <View style={styles.datePickerNav}>
                  <TouchableOpacity onPress={() => {
                    if (txMonth === 0) { setTxMonth(11); setTxYear(txYear - 1); }
                    else setTxMonth(txMonth - 1);
                    setTxDay(1);
                  }}>
                    <Ionicons name="chevron-back" size={20} color={c.onSurface} />
                  </TouchableOpacity>
                  <Text style={[styles.datePickerMonthText, { color: c.onSurface }]}>{t(MONTHS[txMonth])} {txYear}</Text>
                  <TouchableOpacity onPress={() => {
                    if (txMonth === 11) { setTxMonth(0); setTxYear(txYear + 1); }
                    else setTxMonth(txMonth + 1);
                    setTxDay(1);
                  }}>
                    <Ionicons name="chevron-forward" size={20} color={c.onSurface} />
                  </TouchableOpacity>
                </View>
                {/* Weekday headers */}
                <View style={styles.datePickerWeekRow}>
                  {WEEKDAYS_MONDAY.map((d) => (
                    <Text key={d} style={[styles.datePickerWeekday, { color: c.onSurfaceVariant }]}>{t(d)}</Text>
                  ))}
                </View>
                {/* Days grid */}
                <View style={styles.datePickerGrid}>
                  {(() => {
                    const fd = getFirstDayMondayBased(txYear, txMonth);
                    const dim = getDaysInMonth(txYear, txMonth);
                    const cells: (number | null)[] = [];
                    for (let i = 0; i < fd; i++) cells.push(null);
                    for (let d = 1; d <= dim; d++) cells.push(d);
                    return cells.map((d, i) => (
                      <TouchableOpacity
                        key={i}
                        style={styles.datePickerDayCell}
                        disabled={!d}
                        onPress={() => { if (d) { setTxDay(d); setShowDatePicker(false); } }}
                      >
                        {d ? (
                          <View style={[styles.datePickerDayInner, d === txDay && { backgroundColor: c.primary }]}>
                            <Text style={[styles.datePickerDayText, { color: c.onSurface }, d === txDay && styles.datePickerDayTextSelected]}>{d}</Text>
                          </View>
                        ) : null}
                      </TouchableOpacity>
                    ));
                  })()}
                </View>
              </View>
            )}

            {/* Recurrence */}
            <Text style={[styles.fieldLabel, { marginTop: Spacing.lg, color: c.onSurfaceVariant }]}>{t('recurrence')}</Text>
            <TouchableOpacity
              style={[styles.selectField, { backgroundColor: c.surfaceContainerLow }]}
              onPress={() => { setShowRecurrencePicker(!showRecurrencePicker); setShowDatePicker(false); }}
            >
              <Text style={[styles.selectFieldText, { color: c.onSurface }]}>
                {txRecurrence === 'none' ? t('none') : t(txRecurrence)}
              </Text>
              <Ionicons name={showRecurrencePicker ? 'chevron-up' : 'chevron-down'} size={18} color={c.onSurfaceVariant} />
            </TouchableOpacity>

            {showRecurrencePicker && (
              <View style={[styles.recurrenceOptions, { backgroundColor: c.surfaceContainerLow }]}>
                {(['none', 'daily', 'weekly', 'monthly', 'yearly'] as const).map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.recurrenceOption, txRecurrence === opt && { backgroundColor: c.primaryTint }]}
                    onPress={() => { setTxRecurrence(opt); setShowRecurrencePicker(false); }}
                  >
                    <Text style={[styles.recurrenceOptionText, { color: c.onSurface }, txRecurrence === opt && { color: c.primary, fontWeight: '600' }]}>
                      {opt === 'none' ? t('none') : t(opt)}
                    </Text>
                    {txRecurrence === opt && (
                      <Ionicons name="checkmark" size={18} color={c.primary} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Installments */}
            <View style={styles.installmentToggleRow}>
              <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant, marginBottom: 0 }]}>{t('installments')}</Text>
              <View style={styles.installmentToggleRight}>
                <Text style={[styles.installmentToggleLabel, { color: c.onSurfaceVariant }]}>{t('installmentToggle')}</Text>
                <Switch
                  value={installmentEnabled}
                  onValueChange={(val) => {
                    setInstallmentEnabled(val);
                    if (val && txRecurrence === 'none') setTxRecurrence('monthly');
                    if (!val) setInstallmentCount('');
                  }}
                  trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
                  thumbColor={installmentEnabled ? c.primary : c.onSurfaceVariant}
                />
              </View>
            </View>

            {installmentEnabled && (
              <View style={styles.installmentFields}>
                <View style={styles.installmentCountRow}>
                  <Text style={[styles.installmentCountLabel, { color: c.onSurfaceVariant }]}>{t('numberOfInstallments')}</Text>
                  <TextInput
                    style={[styles.installmentCountInput, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                    value={installmentCount}
                    onChangeText={setInstallmentCount}
                    keyboardType="number-pad"
                    placeholder="12"
                    placeholderTextColor={c.onSurfaceVariant}
                  />
                </View>
                <View style={styles.installmentTypeToggle}>
                  <TouchableOpacity
                    style={[
                      styles.installmentTypeBtn,
                      { backgroundColor: c.surfaceContainerLow },
                      installmentAmountType === 'total' && { backgroundColor: c.primaryTint },
                    ]}
                    onPress={() => setInstallmentAmountType('total')}
                  >
                    <Text style={[
                      styles.installmentTypeBtnText,
                      { color: c.onSurfaceVariant },
                      installmentAmountType === 'total' && { color: c.primary, fontWeight: '600' },
                    ]}>
                      {t('totalValue')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.installmentTypeBtn,
                      { backgroundColor: c.surfaceContainerLow },
                      installmentAmountType === 'perInstallment' && { backgroundColor: c.primaryTint },
                    ]}
                    onPress={() => setInstallmentAmountType('perInstallment')}
                  >
                    <Text style={[
                      styles.installmentTypeBtnText,
                      { color: c.onSurfaceVariant },
                      installmentAmountType === 'perInstallment' && { color: c.primary, fontWeight: '600' },
                    ]}>
                      {t('perInstallment')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Confirm */}
            <TouchableOpacity activeOpacity={0.8} onPress={handleConfirm} style={{ marginTop: Spacing.xl }}>
              <LinearGradient
                colors={[c.gradient.start, c.gradient.end]}
                style={styles.confirmButton}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={styles.confirmButtonText}>{editingTx ? t('save') : t('confirmTransaction')}</Text>
              </LinearGradient>
            </TouchableOpacity>
            </KeyboardAwareScrollView>
          </View>
        </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xxxl },

  // Header
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: Spacing.lg, marginBottom: Spacing.xl,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  avatar: {
    width: 36, height: 36, borderRadius: BorderRadius.full,
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: FontSize.xl, fontWeight: '700' },

  // Month + Toggle
  monthRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    marginBottom: Spacing.lg,
  },
  monthLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  monthArrow: { padding: Spacing.xs },
  monthTitle: { fontSize: FontSize.xxl, fontWeight: '700', lineHeight: 28 },
  yearText: { fontSize: FontSize.xxl, fontWeight: '700', lineHeight: 28 },
  viewToggle: {
    flexDirection: 'row', borderRadius: BorderRadius.sm, padding: 2,
  },
  viewToggleBtn: {
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs + 2,
    borderRadius: BorderRadius.sm - 2, alignItems: 'center',
  },
  viewToggleText: { fontSize: FontSize.xs, fontWeight: '600' },

  // Calendar
  calendarCard: { padding: Spacing.lg, marginBottom: Spacing.lg },
  weekRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: Spacing.md },
  weekdayText: { fontSize: FontSize.xs, fontWeight: '600', width: 36, textAlign: 'center' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  dayInner: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontSize: FontSize.md },
  dayTextSelected: { color: '#fff', fontWeight: '700' },
  dayDot: {
    position: 'absolute', bottom: 2, width: 4, height: 4, borderRadius: 2,
  },

  // Transactions
  scheduledLabel: {
    fontSize: FontSize.xs, fontWeight: '600',
    letterSpacing: 1, marginBottom: Spacing.md,
  },
  txCard: { marginBottom: Spacing.md, paddingVertical: Spacing.lg, paddingHorizontal: Spacing.lg },
  txRow: { flexDirection: 'row', alignItems: 'center' },
  txIconWrap: {
    width: 42, height: 42, borderRadius: BorderRadius.md,
    alignItems: 'center', justifyContent: 'center', marginRight: Spacing.md,
  },
  txInfo: { flex: 1 },
  txNameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  txName: { fontSize: FontSize.md, fontWeight: '600' },
  txDesc: { fontSize: FontSize.sm, marginTop: 2 },
  txCardBadge: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start',
    gap: 4, marginTop: 4,
    paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  txCardBadgeDot: { width: 6, height: 6, borderRadius: 3 },
  txCardBadgeText: { fontSize: 10, fontWeight: '700' },
  txRight: { alignItems: 'flex-end', marginRight: Spacing.sm },
  txAmount: { fontSize: FontSize.md, fontWeight: '700' },
  txBadge: { fontSize: 9, fontWeight: '600', letterSpacing: 0.5, marginTop: 2 },
  txConfirmBtn: { padding: Spacing.xs },
  emptyText: { textAlign: 'center', fontSize: FontSize.md },

  // Swipe actions
  swipeAction: {
    justifyContent: 'center', alignItems: 'center',
    width: 80, marginBottom: Spacing.md,
  },
  swipeEditAction: {
    backgroundColor: '#1565C0',
    borderTopLeftRadius: BorderRadius.xl,
    borderBottomLeftRadius: BorderRadius.xl,
  },
  swipeDeleteAction: {
    backgroundColor: '#C62828',
    borderTopRightRadius: BorderRadius.xl,
    borderBottomRightRadius: BorderRadius.xl,
  },

  // FAB
  fab: { position: 'absolute', bottom: 24, right: 24 },
  fabGradient: {
    width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center',
    elevation: 4, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8,
  },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl, padding: Spacing.xxl, paddingBottom: 40,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  modalTitle: { fontSize: FontSize.xxl, fontWeight: '700' },
  typeToggle: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.xl },
  typeButton: {
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.full,
  },
  typeButtonText: { fontSize: FontSize.md, fontWeight: '600' },
  typeButtonTextActive: { color: '#fff' },
  dirToggle: {
    flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.xl,
  },
  dirButton: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.xs, paddingVertical: Spacing.sm + 2, borderRadius: BorderRadius.full,
  },
  dirButtonText: { fontSize: FontSize.sm, fontWeight: '600' },
  dirButtonTextActive: { color: '#fff' },
  textField: {
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.md,
    fontSize: FontSize.md, marginBottom: Spacing.lg,
  },
  iconPicker: { marginBottom: Spacing.lg },
  cardPicker: { marginBottom: Spacing.lg },
  cardOption: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full, marginRight: Spacing.sm,
  },
  cardOptionText: { fontSize: FontSize.sm, fontWeight: '600' },
  cardDot: { width: 8, height: 8, borderRadius: 4 },
  iconOption: {
    width: 40, height: 40, borderRadius: BorderRadius.md,
    alignItems: 'center', justifyContent: 'center', marginRight: Spacing.sm,
  },
  fieldLabel: {
    fontSize: FontSize.xs, fontWeight: '600',
    letterSpacing: 1, marginBottom: Spacing.sm,
  },
  amountRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: Spacing.xl },
  currencySign: { fontSize: FontSize.xxl, fontWeight: '600', marginRight: Spacing.sm },
  amountInput: { fontSize: FontSize.xxxl, fontWeight: '700', flex: 1, padding: 0 },

  // Select field (date / recurrence)
  selectField: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.md,
  },
  selectFieldText: { fontSize: FontSize.md, fontWeight: '500' },

  // Date picker inline
  datePickerWrap: {
    borderRadius: BorderRadius.md,
    padding: Spacing.md, marginTop: Spacing.sm,
  },
  datePickerNav: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: Spacing.md,
  },
  datePickerMonthText: { fontSize: FontSize.md, fontWeight: '700' },
  datePickerWeekRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: Spacing.sm },
  datePickerWeekday: { fontSize: 9, fontWeight: '600', width: 30, textAlign: 'center' },
  datePickerGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  datePickerDayCell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  datePickerDayInner: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  datePickerDayText: { fontSize: FontSize.sm },
  datePickerDayTextSelected: { color: '#fff', fontWeight: '700' },

  // Recurrence select
  recurrenceOptions: {
    borderRadius: BorderRadius.md,
    marginTop: Spacing.sm, overflow: 'hidden',
  },
  recurrenceOption: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
  },
  recurrenceOptionText: { fontSize: FontSize.md },

  // Installments
  installmentBadge: {
    paddingHorizontal: 6, paddingVertical: 1,
    borderRadius: BorderRadius.sm, marginLeft: 4,
  },
  installmentBadgeText: { fontSize: 10, fontWeight: '700' },
  installmentToggleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginTop: Spacing.lg,
  },
  installmentToggleRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  installmentToggleLabel: { fontSize: FontSize.sm, fontWeight: '500' },
  installmentFields: { marginTop: Spacing.md },
  installmentCountRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  installmentCountLabel: { fontSize: FontSize.sm, fontWeight: '500' },
  installmentCountInput: {
    width: 80, textAlign: 'center',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    fontSize: FontSize.md, fontWeight: '600',
  },
  installmentTypeToggle: { flexDirection: 'row', gap: Spacing.sm },
  installmentTypeBtn: {
    flex: 1, alignItems: 'center',
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.full,
  },
  installmentTypeBtnText: { fontSize: FontSize.sm },

  confirmButton: { borderRadius: BorderRadius.full, paddingVertical: Spacing.lg, alignItems: 'center' },
  confirmButtonText: { color: '#fff', fontSize: FontSize.lg, fontWeight: '600' },

  // Tag selector
  tagPicker: { marginBottom: Spacing.md },
  tagOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    marginRight: Spacing.sm,
    gap: Spacing.xs,
  },
  tagDot: { width: 8, height: 8, borderRadius: 4 },
  tagOptionText: { fontSize: FontSize.sm, fontWeight: '500' },
  txTagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 },
  txTagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    gap: 3,
  },
  txTagDot: { width: 6, height: 6, borderRadius: 3 },
  txTagText: { fontSize: 10, fontWeight: '600' },
});
