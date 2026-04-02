import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GlassCard from '../../src/components/GlassCard';
import DonutChart from '../../src/components/DonutChart';
import DraggableSections from '../../src/components/DraggableSections';
import { useTranslation } from '../../src/i18n';
import { useTransactions } from '../../src/context/TransactionContext';
import { useSavings, SavingsGoal } from '../../src/context/SavingsContext';
import { useUser } from '../../src/context/UserContext';
import { useDebtors, Debtor } from '../../src/context/DebtorContext';
import { usePlannedPurchases, PlannedPurchase } from '../../src/context/PlannedPurchaseContext';
import { usePlanner } from '../../src/context/PlannerContext';
import { Spacing, BorderRadius, FontSize } from '../../src/constants/theme';
import { useThemeColors } from '../../src/hooks/useThemeColors';

const MONTHS_KEYS = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
] as const;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { transactions, addTransaction, getTransactionsForMonth, getTransactionsForYear } = useTransactions();
  const { goals, updateGoal } = useSavings();
  const { profilePhoto, homeVisibleSections, homeSectionOrder, setHomeSectionOrder } = useUser();
  const c = useThemeColors();
  const {
    debtors, addPayment: addDebtorPayment,
    getPaidAmount: getDebtorPaidAmount,
    getRemainingAmount: getDebtorRemaining,
    isSettled: isDebtorSettled,
  } = useDebtors();
  const {
    purchases, addDeposit: addPurchaseDeposit,
    getDepositedAmount,
    getRemainingAmount: getPurchaseRemaining,
    isReady: isPurchaseReady,
  } = usePlannedPurchases();
  const {
    planners, getEstimatedTotal: getPlannerEstimated,
    getActualTotal: getPlannerActual,
    getPaidCount: getPlannerPaidCount,
    getItemCount: getPlannerItemCount,
  } = usePlanner();

  const today = new Date();
  const [periodMode, setPeriodMode] = useState<'month' | 'year'>('month');
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());

  // Deposit modal state
  const [depositModalVisible, setDepositModalVisible] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<SavingsGoal | null>(null);
  const [depositAmount, setDepositAmount] = useState('');

  // Debtor payment modal
  const [debtorPayModalVisible, setDebtorPayModalVisible] = useState(false);
  const [selectedDebtor, setSelectedDebtor] = useState<Debtor | null>(null);
  const [debtorPayAmount, setDebtorPayAmount] = useState('');
  const [debtorPayNote, setDebtorPayNote] = useState('');

  // Purchase deposit modal
  const [purchaseDepositModalVisible, setPurchaseDepositModalVisible] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<PlannedPurchase | null>(null);
  const [purchaseDepositAmount, setPurchaseDepositAmount] = useState('');
  const [purchaseDepositNote, setPurchaseDepositNote] = useState('');

  // Get filtered transactions based on period
  const filteredTx = useMemo(() => {
    return periodMode === 'month'
      ? getTransactionsForMonth(currentYear, currentMonth)
      : getTransactionsForYear(currentYear);
  }, [periodMode, currentYear, currentMonth, getTransactionsForMonth, getTransactionsForYear]);

  // Calculate confirmed (efetivado) totals
  const { confirmedIncome, confirmedExpenses } = useMemo(() => {
    let inc = 0, exp = 0;
    for (const tx of filteredTx) {
      if (tx.confirmed) {
        if (tx.amount >= 0) inc += tx.amount;
        else exp += Math.abs(tx.amount);
      }
    }
    return { confirmedIncome: inc, confirmedExpenses: exp };
  }, [filteredTx]);

  // Calculate pending (previsto) totals
  const { pendingIncome, pendingExpenses } = useMemo(() => {
    let inc = 0, exp = 0;
    for (const tx of filteredTx) {
      if (!tx.confirmed) {
        if (tx.amount >= 0) inc += tx.amount;
        else exp += Math.abs(tx.amount);
      }
    }
    return { pendingIncome: inc, pendingExpenses: exp };
  }, [filteredTx]);

  const confirmedBalance = confirmedIncome - confirmedExpenses;
  const pendingBalance = pendingIncome - pendingExpenses;
  const totalIncome = confirmedIncome + pendingIncome;
  const totalExpenses = confirmedExpenses + pendingExpenses;
  const balance = totalIncome - totalExpenses;
  const spendingPercent = totalIncome > 0
    ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 100)
    : 100;

  function goToPrev() {
    if (periodMode === 'month') {
      if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear(currentYear - 1); }
      else setCurrentMonth(currentMonth - 1);
    } else {
      setCurrentYear(currentYear - 1);
    }
  }

  function goToNext() {
    if (periodMode === 'month') {
      if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear(currentYear + 1); }
      else setCurrentMonth(currentMonth + 1);
    } else {
      setCurrentYear(currentYear + 1);
    }
  }

  function openDepositModal(goal: SavingsGoal) {
    setSelectedGoal(goal);
    setDepositAmount('');
    setDepositModalVisible(true);
  }

  async function handleDeposit() {
    if (!selectedGoal) return;
    const parsed = parseFloat(depositAmount.replace(',', '.'));
    if (isNaN(parsed) || parsed <= 0) return;
    await updateGoal(selectedGoal.id, { currentAmount: selectedGoal.currentAmount + parsed });
    const todayDate = new Date();
    const dateStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;
    await addTransaction({
      name: `${t('savingsDeposit')} - ${selectedGoal.name}`,
      description: `${selectedGoal.icon} ${selectedGoal.name}`,
      amount: -parsed,
      date: dateStr,
      icon: 'trending-up-outline',
      iconBg: '#e8f5e9',
      recurrence: 'none',
      confirmed: true,
    });
    setDepositModalVisible(false);
  }

  function openDebtorPayModal(debtor: Debtor) {
    setSelectedDebtor(debtor);
    setDebtorPayAmount('');
    setDebtorPayNote('');
    setDebtorPayModalVisible(true);
  }

  async function handleDebtorPayment() {
    if (!selectedDebtor) return;
    const parsed = parseFloat(debtorPayAmount.replace(',', '.'));
    if (isNaN(parsed) || parsed <= 0) return;
    const remaining = getDebtorRemaining(selectedDebtor.id);
    if (parsed > remaining) return;
    const todayDate = new Date();
    const dateStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;
    await addDebtorPayment({
      debtorId: selectedDebtor.id,
      amount: parsed,
      date: dateStr,
      note: debtorPayNote.trim(),
    }, t('debtorPayment', { name: selectedDebtor.name }));
    setDebtorPayModalVisible(false);
  }

  function openPurchaseDepositModal(purchase: PlannedPurchase) {
    setSelectedPurchase(purchase);
    setPurchaseDepositAmount('');
    setPurchaseDepositNote('');
    setPurchaseDepositModalVisible(true);
  }

  async function handlePurchaseDeposit() {
    if (!selectedPurchase) return;
    const parsed = parseFloat(purchaseDepositAmount.replace(',', '.'));
    if (isNaN(parsed) || parsed <= 0) return;
    const remaining = getPurchaseRemaining(selectedPurchase.id);
    if (parsed > remaining) return;
    const todayDate = new Date();
    const dateStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;
    await addPurchaseDeposit({
      purchaseId: selectedPurchase.id,
      amount: parsed,
      date: dateStr,
      note: purchaseDepositNote.trim(),
    }, t('purchaseDeposit', { name: selectedPurchase.name }));
    setPurchaseDepositModalVisible(false);
  }

  const periodLabel = periodMode === 'month'
    ? `${t(MONTHS_KEYS[currentMonth])} ${currentYear}`
    : `${currentYear}`;

  // --- Section renderers ---

  function renderBalance() {
    return (
      <GlassCard style={styles.balanceCard}>
        <Text style={[styles.balanceLabel, { color: c.onSurfaceVariant }]}>{t('totalBalance')}</Text>
        <Text style={[styles.balanceAmount, { color: c.onSurface }]}>
          R$ {confirmedBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
        </Text>
      </GlassCard>
    );
  }

  function renderIncomeExpenses() {
    return (
      <View style={styles.cardsRow}>
        <GlassCard style={styles.miniCard}>
          <View style={styles.miniCardHeader}>
            <View style={[styles.miniCardIcon, { backgroundColor: c.primaryTint }]}>
              <Ionicons name="arrow-down-outline" size={16} color={c.incomeGreen} />
            </View>
            <Text style={[styles.miniCardLabel, { color: c.onSurfaceVariant }]}>{t('income')}</Text>
            <Ionicons name="checkmark-circle" size={14} color={c.incomeGreen} />
          </View>
          <Text style={[styles.miniCardValue, { color: c.incomeGreen }]}>
            R$ {confirmedIncome.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </Text>
        </GlassCard>
        <GlassCard style={styles.miniCard}>
          <View style={styles.miniCardHeader}>
            <View style={[styles.miniCardIcon, { backgroundColor: 'rgba(164, 51, 55, 0.1)' }]}>
              <Ionicons name="arrow-up-outline" size={16} color={c.expenseRed} />
            </View>
            <Text style={[styles.miniCardLabel, { color: c.onSurfaceVariant }]}>{t('expenses')}</Text>
            <Ionicons name="checkmark-circle" size={14} color={c.incomeGreen} />
          </View>
          <Text style={[styles.miniCardValue, { color: c.expenseRed }]}>
            R$ {confirmedExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </Text>
        </GlassCard>
      </View>
    );
  }

  function renderForecast() {
    return (
      <GlassCard style={styles.forecastCard}>
        <View style={styles.forecastHeader}>
          <Ionicons name="ellipse-outline" size={12} color={c.onSurfaceVariant} />
          <Text style={[styles.forecastTitle, { color: c.onSurfaceVariant }]}>{t('forecast')}</Text>
        </View>
        <View style={styles.forecastRow}>
          <View style={styles.forecastItem}>
            <Text style={[styles.forecastItemLabel, { color: c.onSurfaceVariant }]}>{t('income')}</Text>
            <Text style={[styles.forecastItemValue, { color: c.incomeGreen }]}>
              +R$ {pendingIncome.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </Text>
          </View>
          <View style={[styles.forecastDivider, { backgroundColor: c.surfaceContainerLow }]} />
          <View style={styles.forecastItem}>
            <Text style={[styles.forecastItemLabel, { color: c.onSurfaceVariant }]}>{t('expenses')}</Text>
            <Text style={[styles.forecastItemValue, { color: c.expenseRed }]}>
              -R$ {pendingExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </Text>
          </View>
          <View style={[styles.forecastDivider, { backgroundColor: c.surfaceContainerLow }]} />
          <View style={styles.forecastItem}>
            <Text style={[styles.forecastItemLabel, { color: c.onSurfaceVariant }]}>{t('totalBalance')}</Text>
            <Text style={[styles.forecastItemValue, { color: pendingBalance >= 0 ? c.incomeGreen : c.expenseRed }]}>
              R$ {pendingBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </Text>
          </View>
        </View>
      </GlassCard>
    );
  }

  function renderAnalysis() {
    return (
      <GlassCard style={styles.analysisCard}>
        <Text style={[styles.sectionTitle, { color: c.onSurface }]}>{t('spendingAnalysis')}</Text>
        <View style={styles.analysisContent}>
          <DonutChart
            percentage={Math.max(0, Math.min(100, spendingPercent))}
            centerSub={t('remaining')}
          />
          <View style={styles.analysisBars}>
            <View style={styles.barItem}>
              <View style={styles.barLabelRow}>
                <View style={styles.barLabelLeft}>
                  <View style={[styles.barDot, { backgroundColor: c.incomeGreen }]} />
                  <Text style={[styles.barLabel, { color: c.onSurfaceVariant }]}>{t('income')}</Text>
                </View>
                <Text style={[styles.barValue, { color: c.incomeGreen }]}>
                  R$ {totalIncome.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </Text>
              </View>
              <View style={[styles.barTrack, { backgroundColor: c.surfaceContainerLow }]}>
                <LinearGradient
                  colors={[c.gradient.start, c.gradient.end]}
                  style={[styles.barFill, { width: totalIncome > 0 ? '100%' : '0%' }]}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                />
              </View>
            </View>
            <View style={styles.barItem}>
              <View style={styles.barLabelRow}>
                <View style={styles.barLabelLeft}>
                  <View style={[styles.barDot, { backgroundColor: c.expenseRed }]} />
                  <Text style={[styles.barLabel, { color: c.onSurfaceVariant }]}>{t('expenses')}</Text>
                </View>
                <Text style={[styles.barValue, { color: c.expenseRed }]}>
                  R$ {totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </Text>
              </View>
              <View style={[styles.barTrack, { backgroundColor: c.surfaceContainerLow }]}>
                <View style={[styles.barFillExpense, {
                  backgroundColor: c.expenseRed,
                  width: totalIncome > 0 ? `${Math.min(100, (totalExpenses / totalIncome) * 100)}%` : '0%',
                }]} />
              </View>
            </View>
            <View style={[styles.balanceSummary, { borderTopColor: c.surfaceContainerLow }]}>
              <Text style={[styles.balanceSummaryLabel, { color: c.onSurfaceVariant }]}>{t('totalBalance')}</Text>
              <Text style={[styles.balanceSummaryValue, { color: balance >= 0 ? c.incomeGreen : c.expenseRed }]}>
                R$ {balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </Text>
            </View>
          </View>
        </View>
      </GlassCard>
    );
  }

  function renderSavings() {
    return (
      <View>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderLeft}>
            <Text style={styles.cofrinhoIcon}>🐷</Text>
            <Text style={[styles.sectionTitleInline, { color: c.onSurface }]}>{t('savingsGoals')}</Text>
          </View>
        </View>
        {goals.length > 0 ? (
          goals.map((goal) => {
            const progress = goal.targetAmount > 0
              ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
              : 0;
            return (
              <TouchableOpacity key={goal.id} activeOpacity={0.7} onPress={() => openDepositModal(goal)}>
                <GlassCard style={styles.goalCard}>
                  <View style={styles.goalHeader}>
                    <Text style={styles.goalIcon}>{goal.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.goalName, { color: c.onSurface }]}>{goal.name}</Text>
                      <View style={[styles.progressBarBg, { backgroundColor: c.surfaceContainerHigh }]}>
                        <LinearGradient
                          colors={[c.gradient.start, c.gradient.end]}
                          style={[styles.progressBarFill, { width: `${progress}%` }]}
                          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        />
                      </View>
                      <Text style={[styles.goalAmounts, { color: c.onSurfaceVariant }]}>
                        R$ {goal.currentAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} {t('of')} R$ {goal.targetAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </Text>
                    </View>
                    <Text style={[styles.goalPercent, { color: c.primary }]}>{progress}%</Text>
                  </View>
                </GlassCard>
              </TouchableOpacity>
            );
          })
        ) : (
          <GlassCard style={styles.goalCard}>
            <Text style={[styles.emptyGoals, { color: c.onSurfaceVariant }]}>{t('noGoals')}</Text>
          </GlassCard>
        )}
      </View>
    );
  }

  function renderDebtors() {
    if (debtors.length === 0) return null;
    return (
      <View>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="people-outline" size={24} color={c.primary} />
            <Text style={[styles.sectionTitleInline, { color: c.onSurface }]}>{t('debtors')}</Text>
          </View>
        </View>
        {debtors.map((debtor) => {
          const paid = getDebtorPaidAmount(debtor.id);
          const total = debtor.totalAmount;
          const progress = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
          const settled = isDebtorSettled(debtor.id);
          return (
            <TouchableOpacity key={debtor.id} activeOpacity={0.7} onPress={() => !settled && openDebtorPayModal(debtor)}>
              <GlassCard style={styles.goalCard}>
                <View style={styles.goalHeader}>
                  <View style={[styles.sectionItemIcon, { backgroundColor: debtor.iconBg }]}>
                    <Ionicons name={debtor.icon as keyof typeof Ionicons.glyphMap} size={20} color={c.onSurface} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.itemNameRow}>
                      <Text style={[styles.goalName, { color: c.onSurface }]}>{debtor.name}</Text>
                      {settled && (
                        <View style={[styles.statusBadge, { backgroundColor: c.primaryTint }]}>
                          <Text style={[styles.statusBadgeText, { color: c.primary }]}>{t('settled')}</Text>
                        </View>
                      )}
                    </View>
                    <View style={[styles.progressBarBg, { backgroundColor: c.surfaceContainerHigh }]}>
                      <LinearGradient
                        colors={[c.gradient.start, c.gradient.end]}
                        style={[styles.progressBarFill, { width: `${progress}%` }]}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      />
                    </View>
                    <Text style={[styles.goalAmounts, { color: c.onSurfaceVariant }]}>
                      R$ {paid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} {t('of')} R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </Text>
                  </View>
                  <Text style={[styles.goalPercent, { color: c.primary }]}>{progress}%</Text>
                </View>
              </GlassCard>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  }

  function renderPurchases() {
    if (purchases.length === 0) return null;
    return (
      <View>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="bag-outline" size={24} color={c.primary} />
            <Text style={[styles.sectionTitleInline, { color: c.onSurface }]}>{t('plannedPurchases')}</Text>
          </View>
        </View>
        {purchases.map((purchase) => {
          const deposited = getDepositedAmount(purchase.id);
          const total = purchase.targetAmount;
          const progress = total > 0 ? Math.min(100, Math.round((deposited / total) * 100)) : 0;
          const ready = isPurchaseReady(purchase.id);
          return (
            <TouchableOpacity key={purchase.id} activeOpacity={0.7} onPress={() => !ready && openPurchaseDepositModal(purchase)}>
              <GlassCard style={styles.goalCard}>
                <View style={styles.goalHeader}>
                  <View style={[styles.sectionItemIcon, { backgroundColor: purchase.iconBg }]}>
                    <Ionicons name={purchase.icon as keyof typeof Ionicons.glyphMap} size={20} color={c.onSurface} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.itemNameRow}>
                      <Text style={[styles.goalName, { color: c.onSurface }]}>{purchase.name}</Text>
                      {ready && (
                        <View style={[styles.statusBadge, { backgroundColor: c.primaryTint }]}>
                          <Text style={[styles.statusBadgeText, { color: c.primary }]}>{t('readyToBuy')}</Text>
                        </View>
                      )}
                    </View>
                    <View style={[styles.progressBarBg, { backgroundColor: c.surfaceContainerHigh }]}>
                      <LinearGradient
                        colors={[c.gradient.start, c.gradient.end]}
                        style={[styles.progressBarFill, { width: `${progress}%` }]}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      />
                    </View>
                    <Text style={[styles.goalAmounts, { color: c.onSurfaceVariant }]}>
                      R$ {deposited.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} {t('of')} R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </Text>
                  </View>
                  <Text style={[styles.goalPercent, { color: c.primary }]}>{progress}%</Text>
                </View>
              </GlassCard>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  }

  function renderPlanner() {
    const homePlanners = planners.filter((p) => p.showOnHome);
    if (homePlanners.length === 0) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return (
      <View>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="clipboard-outline" size={24} color={c.primary} />
            <Text style={[styles.sectionTitleInline, { color: c.onSurface }]}>{t('planner')}</Text>
          </View>
        </View>
        {homePlanners.map((planner) => {
          const estimated = getPlannerEstimated(planner.id);
          const actual = getPlannerActual(planner.id);
          const paidCount = getPlannerPaidCount(planner.id);
          const itemCount = getPlannerItemCount(planner.id);
          const progress = itemCount > 0 ? Math.round((paidCount / itemCount) * 100) : 0;
          const isOverdue = planner.deadline && new Date(planner.deadline + 'T00:00:00') < today && paidCount < itemCount;
          return (
            <GlassCard key={planner.id} style={styles.goalCard}>
              <View style={styles.goalHeader}>
                <View style={[styles.sectionItemIcon, { backgroundColor: planner.iconBg }]}>
                  <Ionicons name={planner.icon as keyof typeof Ionicons.glyphMap} size={20} color={c.onSurface} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.goalName, { color: c.onSurface }]}>{planner.name}</Text>
                  <View style={[styles.progressBarBg, { backgroundColor: c.surfaceContainerHigh }]}>
                    <LinearGradient
                      colors={[c.gradient.start, c.gradient.end]}
                      style={[styles.progressBarFill, { width: `${progress}%` }]}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    />
                  </View>
                  {planner.deadline && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                      <Ionicons name="calendar-outline" size={12} color={isOverdue ? c.expenseRed : c.onSurfaceVariant} />
                      <Text style={[styles.goalAmounts, { color: isOverdue ? c.expenseRed : c.onSurfaceVariant, marginLeft: 4 }]}>
                        {planner.deadline.split('-').reverse().join('/')}
                      </Text>
                      {isOverdue && (
                        <View style={{ backgroundColor: c.expenseRed, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 1, marginLeft: 6 }}>
                          <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>{t('overdue')}</Text>
                        </View>
                      )}
                    </View>
                  )}
                  <Text style={[styles.goalAmounts, { color: c.onSurfaceVariant }]}>
                    R$ {actual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} / R$ {estimated.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </Text>
                </View>
                <Text style={[styles.goalPercent, { color: c.primary }]}>{paidCount}/{itemCount}</Text>
              </View>
            </GlassCard>
          );
        })}
      </View>
    );
  }

  // --- Section config for DraggableSections ---

  const ALWAYS_VISIBLE = ['balance', 'incomeExpenses', 'forecast', 'analysis', 'planner'];

  const sectionRenderers: Record<string, () => React.ReactNode> = {
    balance: renderBalance,
    incomeExpenses: renderIncomeExpenses,
    forecast: renderForecast,
    analysis: renderAnalysis,
    savings: renderSavings,
    debtors: renderDebtors,
    purchases: renderPurchases,
    planner: renderPlanner,
  };

  const visibleSections = homeSectionOrder.filter((id) => {
    if (ALWAYS_VISIBLE.includes(id)) return true;
    return homeVisibleSections[id] !== false;
  });

  const sectionConfigs = visibleSections
    .map((id) => ({ id, render: sectionRenderers[id] }))
    .filter((s) => s.render);

  return (
    <View style={[styles.container, { backgroundColor: c.surface, paddingTop: insets.top }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {profilePhoto ? (
              <Image source={{ uri: profilePhoto }} style={styles.avatar} />
            ) : (
              <LinearGradient colors={[c.gradient.start, c.gradient.end]} style={styles.avatar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <Ionicons name="wallet-outline" size={18} color="#fff" />
              </LinearGradient>
            )}
            <Text style={[styles.headerTitle, { color: c.onSurface }]}>{t('appName')}</Text>
          </View>
          {/* Period Toggle */}
          <View style={[styles.periodToggle, { backgroundColor: c.surfaceContainerLow }]}>
            <TouchableOpacity
              style={[styles.periodBtn, periodMode === 'month' && { backgroundColor: c.surfaceContainerLowest }]}
              onPress={() => setPeriodMode('month')}
            >
              <Text style={[styles.periodBtnText, { color: c.onSurfaceVariant }, periodMode === 'month' && { color: c.onSurface }]}>
                {t('monthView')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.periodBtn, periodMode === 'year' && { backgroundColor: c.surfaceContainerLowest }]}
              onPress={() => setPeriodMode('year')}
            >
              <Text style={[styles.periodBtnText, { color: c.onSurfaceVariant }, periodMode === 'year' && { color: c.onSurface }]}>
                {t('yearView')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Period Navigation */}
        <View style={styles.periodNav}>
          <TouchableOpacity onPress={goToPrev}>
            <Ionicons name="chevron-back" size={20} color={c.onSurfaceVariant} />
          </TouchableOpacity>
          <Text style={[styles.periodLabel, { color: c.onSurface }]}>{periodLabel}</Text>
          <TouchableOpacity onPress={goToNext}>
            <Ionicons name="chevron-forward" size={20} color={c.onSurfaceVariant} />
          </TouchableOpacity>
        </View>

        <DraggableSections
          sections={sectionConfigs}
          order={visibleSections}
          onReorder={setHomeSectionOrder}
        />

        <View style={{ height: Spacing.xl }} />
      </ScrollView>

      {/* Deposit Modal */}
      <Modal visible={depositModalVisible} animationType="slide" transparent onRequestClose={() => setDepositModalVisible(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.onSurface }]}>{t('addToGoal')}</Text>
              <TouchableOpacity onPress={() => setDepositModalVisible(false)}>
                <Ionicons name="close" size={24} color={c.onSurface} />
              </TouchableOpacity>
            </View>
            {selectedGoal && (
              <>
                <View style={[styles.depositGoalInfo, { backgroundColor: c.surfaceContainerLow }]}>
                  <Text style={styles.depositGoalIcon}>{selectedGoal.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.depositGoalName, { color: c.onSurface }]}>{selectedGoal.name}</Text>
                    <View style={[styles.depositProgressBg, { backgroundColor: c.surfaceContainerHigh }]}>
                      <LinearGradient
                        colors={[c.gradient.start, c.gradient.end]}
                        style={[styles.depositProgressFill, {
                          width: `${selectedGoal.targetAmount > 0 ? Math.min(100, Math.round((selectedGoal.currentAmount / selectedGoal.targetAmount) * 100)) : 0}%`,
                        }]}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      />
                    </View>
                    <Text style={[styles.depositGoalAmounts, { color: c.onSurfaceVariant }]}>
                      R$ {selectedGoal.currentAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} {t('of')} R$ {selectedGoal.targetAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('depositAmount')}</Text>
                <View style={styles.depositAmountRow}>
                  <Text style={[styles.depositCurrency, { color: c.onSurfaceVariant }]}>R$</Text>
                  <TextInput
                    style={[styles.depositAmountInput, { color: c.onSurface }]}
                    value={depositAmount} onChangeText={setDepositAmount}
                    keyboardType="decimal-pad" placeholder="0,00"
                    placeholderTextColor={c.onSurfaceVariant} autoFocus
                  />
                </View>
                <TouchableOpacity activeOpacity={0.8} onPress={handleDeposit}>
                  <LinearGradient colors={[c.gradient.start, c.gradient.end]} style={styles.depositButton} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <Ionicons name="trending-up-outline" size={20} color="#fff" />
                    <Text style={styles.depositButtonText}>{t('deposit')}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Debtor Payment Modal */}
      <Modal visible={debtorPayModalVisible} animationType="slide" transparent onRequestClose={() => setDebtorPayModalVisible(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.onSurface }]}>{t('registerPayment')}</Text>
              <TouchableOpacity onPress={() => setDebtorPayModalVisible(false)}>
                <Ionicons name="close" size={24} color={c.onSurface} />
              </TouchableOpacity>
            </View>
            {selectedDebtor && (
              <>
                <View style={[styles.depositGoalInfo, { backgroundColor: c.surfaceContainerLow }]}>
                  <View style={[styles.sectionItemIcon, { backgroundColor: selectedDebtor.iconBg, marginRight: Spacing.md }]}>
                    <Ionicons name={selectedDebtor.icon as keyof typeof Ionicons.glyphMap} size={20} color={c.onSurface} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.depositGoalName, { color: c.onSurface }]}>{selectedDebtor.name}</Text>
                    <Text style={[styles.depositGoalAmounts, { color: c.onSurfaceVariant }]}>
                      {t('remainingAmount')}: R$ {getDebtorRemaining(selectedDebtor.id).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('amount')}</Text>
                <View style={styles.depositAmountRow}>
                  <Text style={[styles.depositCurrency, { color: c.onSurfaceVariant }]}>R$</Text>
                  <TextInput
                    style={[styles.depositAmountInput, { color: c.onSurface }]}
                    value={debtorPayAmount} onChangeText={setDebtorPayAmount}
                    keyboardType="decimal-pad" placeholder="0,00"
                    placeholderTextColor={c.onSurfaceVariant} autoFocus
                  />
                </View>
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('paymentNote')}</Text>
                <TextInput
                  style={[styles.noteInput, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                  value={debtorPayNote} onChangeText={setDebtorPayNote}
                  placeholder={t('paymentNotePlaceholder')}
                  placeholderTextColor={c.onSurfaceVariant}
                />
                <TouchableOpacity activeOpacity={0.8} onPress={handleDebtorPayment}>
                  <LinearGradient colors={[c.gradient.start, c.gradient.end]} style={styles.depositButton} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <Ionicons name="cash-outline" size={20} color="#fff" />
                    <Text style={styles.depositButtonText}>{t('registerPayment')}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Purchase Deposit Modal */}
      <Modal visible={purchaseDepositModalVisible} animationType="slide" transparent onRequestClose={() => setPurchaseDepositModalVisible(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.onSurface }]}>{t('registerDeposit')}</Text>
              <TouchableOpacity onPress={() => setPurchaseDepositModalVisible(false)}>
                <Ionicons name="close" size={24} color={c.onSurface} />
              </TouchableOpacity>
            </View>
            {selectedPurchase && (
              <>
                <View style={[styles.depositGoalInfo, { backgroundColor: c.surfaceContainerLow }]}>
                  <View style={[styles.sectionItemIcon, { backgroundColor: selectedPurchase.iconBg, marginRight: Spacing.md }]}>
                    <Ionicons name={selectedPurchase.icon as keyof typeof Ionicons.glyphMap} size={20} color={c.onSurface} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.depositGoalName, { color: c.onSurface }]}>{selectedPurchase.name}</Text>
                    <Text style={[styles.depositGoalAmounts, { color: c.onSurfaceVariant }]}>
                      {t('remainingAmount')}: R$ {getPurchaseRemaining(selectedPurchase.id).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('amount')}</Text>
                <View style={styles.depositAmountRow}>
                  <Text style={[styles.depositCurrency, { color: c.onSurfaceVariant }]}>R$</Text>
                  <TextInput
                    style={[styles.depositAmountInput, { color: c.onSurface }]}
                    value={purchaseDepositAmount} onChangeText={setPurchaseDepositAmount}
                    keyboardType="decimal-pad" placeholder="0,00"
                    placeholderTextColor={c.onSurfaceVariant} autoFocus
                  />
                </View>
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('depositNote')}</Text>
                <TextInput
                  style={[styles.noteInput, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                  value={purchaseDepositNote} onChangeText={setPurchaseDepositNote}
                  placeholder={t('depositNotePlaceholder')}
                  placeholderTextColor={c.onSurfaceVariant}
                />
                <TouchableOpacity activeOpacity={0.8} onPress={handlePurchaseDeposit}>
                  <LinearGradient colors={[c.gradient.start, c.gradient.end]} style={styles.depositButton} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <Ionicons name="cart-outline" size={20} color="#fff" />
                    <Text style={styles.depositButtonText}>{t('registerDeposit')}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xxxl },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: Spacing.lg, marginBottom: Spacing.lg,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  avatar: { width: 36, height: 36, borderRadius: BorderRadius.full, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: FontSize.xl, fontWeight: '700' },

  // Period toggle (same pill style as profile theme)
  periodToggle: { flexDirection: 'row', borderRadius: BorderRadius.sm, padding: 2 },
  periodBtn: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs + 2, borderRadius: BorderRadius.sm - 2 },
  periodBtnText: { fontSize: FontSize.xs, fontWeight: '600' },

  // Period navigation
  periodNav: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    gap: Spacing.lg, marginBottom: Spacing.lg,
  },
  periodLabel: { fontSize: FontSize.lg, fontWeight: '700' },

  // Balance
  balanceCard: { marginBottom: Spacing.md },
  balanceLabel: { fontSize: FontSize.xs, fontWeight: '600', letterSpacing: 1 },
  balanceAmount: { fontSize: FontSize.xxxl, fontWeight: '700', marginTop: Spacing.xs },

  // Mini cards row
  cardsRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.md },
  miniCard: { flex: 1 },
  miniCardHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginBottom: Spacing.sm },
  miniCardIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  miniCardLabel: { fontSize: FontSize.sm, fontWeight: '500', flex: 1 },
  miniCardValue: { fontSize: FontSize.lg, fontWeight: '700' },

  // Forecast compact
  forecastCard: { marginBottom: Spacing.lg, paddingVertical: Spacing.md, paddingHorizontal: Spacing.lg },
  forecastHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginBottom: Spacing.sm },
  forecastTitle: { fontSize: FontSize.xs, fontWeight: '600', letterSpacing: 0.5 },
  forecastRow: { flexDirection: 'row', alignItems: 'center' },
  forecastItem: { flex: 1, alignItems: 'center' },
  forecastItemLabel: { fontSize: FontSize.xs, marginBottom: 2 },
  forecastItemValue: { fontSize: FontSize.sm, fontWeight: '700' },
  forecastDivider: { width: 1, height: 28, marginHorizontal: Spacing.xs },

  // Analysis
  sectionTitle: { fontSize: FontSize.lg, fontWeight: '700', marginBottom: Spacing.md },
  analysisCard: { marginBottom: Spacing.lg },
  analysisContent: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg },
  analysisBars: { flex: 1, gap: Spacing.lg },
  barItem: { gap: Spacing.xs },
  barLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  barLabelLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  barDot: { width: 8, height: 8, borderRadius: 4 },
  barLabel: { fontSize: FontSize.sm, fontWeight: '500' },
  barValue: { fontSize: FontSize.sm, fontWeight: '700' },
  barTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  barFillExpense: { height: 6, borderRadius: 3, opacity: 0.8 },
  balanceSummary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, paddingTop: Spacing.sm },
  balanceSummaryLabel: { fontSize: FontSize.xs, fontWeight: '600', letterSpacing: 0.5 },
  balanceSummaryValue: { fontSize: FontSize.md, fontWeight: '800' },

  // Section headers & items
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.md },
  sectionHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  cofrinhoIcon: { fontSize: 28 },
  sectionTitleInline: { fontSize: FontSize.lg, fontWeight: '700' },
  sectionItemIcon: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  itemNameRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.xs,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm, paddingVertical: 2, borderRadius: BorderRadius.full,
  },
  statusBadgeText: { fontSize: FontSize.xs, fontWeight: '700' },
  goalCard: { marginBottom: Spacing.md },
  goalHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  goalIcon: { fontSize: 24 },
  goalName: { fontSize: FontSize.md, fontWeight: '600', marginBottom: Spacing.xs },
  progressBarBg: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: 6, borderRadius: 3 },
  goalAmounts: { fontSize: FontSize.xs, marginTop: Spacing.xs },
  goalPercent: { fontSize: FontSize.md, fontWeight: '700' },
  emptyGoals: { textAlign: 'center', fontSize: FontSize.md },

  // Deposit Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: BorderRadius.xl, borderTopRightRadius: BorderRadius.xl, padding: Spacing.xxl, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.xxl },
  modalTitle: { fontSize: FontSize.xxl, fontWeight: '700' },
  depositGoalInfo: { flexDirection: 'row', alignItems: 'center', borderRadius: BorderRadius.lg, padding: Spacing.lg, marginBottom: Spacing.xxl },
  depositGoalIcon: { fontSize: 32, marginRight: Spacing.md },
  depositGoalName: { fontSize: FontSize.md, fontWeight: '700', marginBottom: Spacing.xs },
  depositProgressBg: { height: 5, borderRadius: 3, overflow: 'hidden' },
  depositProgressFill: { height: 5, borderRadius: 3 },
  depositGoalAmounts: { fontSize: FontSize.xs, marginTop: Spacing.xs },
  fieldLabel: { fontSize: FontSize.xs, fontWeight: '600', letterSpacing: 1, marginBottom: Spacing.sm },
  depositAmountRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: Spacing.xxl },
  depositCurrency: { fontSize: FontSize.xxl, fontWeight: '600', marginRight: Spacing.sm },
  depositAmountInput: { fontSize: FontSize.xxxl, fontWeight: '700', flex: 1, padding: 0 },
  depositButton: { borderRadius: BorderRadius.full, paddingVertical: Spacing.lg, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: Spacing.sm },
  depositButtonText: { fontSize: FontSize.lg, fontWeight: '600', color: '#fff' },
  noteInput: {
    borderRadius: BorderRadius.md, padding: Spacing.md,
    fontSize: FontSize.md, marginBottom: Spacing.xxl,
  },
});
