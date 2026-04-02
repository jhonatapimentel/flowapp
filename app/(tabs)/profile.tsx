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
  KeyboardAvoidingView,
  Platform,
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
import { useDebtors, Debtor, DebtorPayment } from '../../src/context/DebtorContext';
import { usePlannedPurchases, PlannedPurchase, PlannedPurchaseDeposit } from '../../src/context/PlannedPurchaseContext';
import { usePlanner, Planner, PlannerItem } from '../../src/context/PlannerContext';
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

const PURCHASE_ICONS: { icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }[] = [
  { icon: 'tv-outline', color: '#1565c0', bg: '#e3f2fd' },
  { icon: 'phone-portrait-outline', color: '#7b1fa2', bg: '#f3e5f5' },
  { icon: 'car-outline', color: '#c62828', bg: '#ffebee' },
  { icon: 'home-outline', color: '#2e7d32', bg: '#e8f5e9' },
  { icon: 'laptop-outline', color: '#00838f', bg: '#e0f7fa' },
  { icon: 'bicycle-outline', color: '#e65100', bg: '#fff3e0' },
  { icon: 'game-controller-outline', color: '#ad1457', bg: '#fce4ec' },
  { icon: 'camera-outline', color: '#283593', bg: '#e8eaf6' },
];

const DEBTOR_ICONS: { icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }[] = [
  { icon: 'person-outline', color: '#1565c0', bg: '#e3f2fd' },
  { icon: 'people-outline', color: '#2e7d32', bg: '#e8f5e9' },
  { icon: 'business-outline', color: '#e65100', bg: '#fff3e0' },
  { icon: 'home-outline', color: '#7b1fa2', bg: '#f3e5f5' },
  { icon: 'car-outline', color: '#c62828', bg: '#ffebee' },
  { icon: 'construct-outline', color: '#00838f', bg: '#e0f7fa' },
  { icon: 'cash-outline', color: '#2e7d32', bg: '#e8f5e9' },
  { icon: 'restaurant-outline', color: '#e65100', bg: '#fff3e0' },
];

const PLANNER_ICONS: { icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }[] = [
  { icon: 'airplane-outline', color: '#1565c0', bg: '#e3f2fd' },
  { icon: 'gift-outline', color: '#7b1fa2', bg: '#f3e5f5' },
  { icon: 'home-outline', color: '#2e7d32', bg: '#e8f5e9' },
  { icon: 'car-outline', color: '#c62828', bg: '#ffebee' },
  { icon: 'restaurant-outline', color: '#e65100', bg: '#fff3e0' },
  { icon: 'school-outline', color: '#00838f', bg: '#e0f7fa' },
  { icon: 'calendar-outline', color: '#283593', bg: '#e8eaf6' },
  { icon: 'cart-outline', color: '#ad1457', bg: '#fce4ec' },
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
    homeVisibleSections,
    setHomeVisibleSections,
  } = useUser();
  const c = useThemeColors();
  const { t } = useTranslation();
  const { goals, addGoal, updateGoal, deleteGoal } = useSavings();
  const { cards, addCard, updateCard, deleteCard } = useCards();
  const { tags, addTag, updateTag, deleteTag } = useTags();
  const {
    debtors, addDebtor, updateDebtor, deleteDebtor,
    addPayment, deletePayment, getPaidAmount, getRemainingAmount,
    isSettled, getPaymentsForDebtor,
  } = useDebtors();

  const {
    purchases, addPurchase, updatePurchase, deletePurchase,
    addDeposit, deleteDeposit, getDepositedAmount,
    getRemainingAmount: getPurchaseRemaining, isReady,
    getDepositsForPurchase,
  } = usePlannedPurchases();

  const {
    planners, addPlanner: addPlannerCtx, updatePlanner: updatePlannerCtx, deletePlanner: deletePlannerCtx,
    addItem: addPlannerItem, updateItem: updatePlannerItem, deleteItem: deletePlannerItem,
    markAsPaid, getEstimatedTotal, getActualTotal, getPaidCount, getItemCount, getItemsForPlanner,
    getHomePlannerCount,
  } = usePlanner();

  // Purchases modal state
  const [purchasesModalVisible, setPurchasesModalVisible] = useState(false);
  const [purchaseFormMode, setPurchaseFormMode] = useState<'list' | 'form' | 'detail' | 'deposit'>('list');
  const [editingPurchase, setEditingPurchase] = useState<PlannedPurchase | null>(null);
  const [selectedPurchase, setSelectedPurchase] = useState<PlannedPurchase | null>(null);
  const [purchaseNameInput, setPurchaseNameInput] = useState('');
  const [purchaseAmountInput, setPurchaseAmountInput] = useState('');
  const [purchaseDescInput, setPurchaseDescInput] = useState('');
  const [purchaseIconIdx, setPurchaseIconIdx] = useState(0);
  const [depositAmountInput, setDepositAmountInput] = useState('');
  const [depositNoteInput, setDepositNoteInput] = useState('');

  // Debtors modal state
  const [debtorsModalVisible, setDebtorsModalVisible] = useState(false);
  const [debtorFormMode, setDebtorFormMode] = useState<'list' | 'form' | 'detail' | 'payment'>('list');
  const [editingDebtor, setEditingDebtor] = useState<Debtor | null>(null);
  const [selectedDebtor, setSelectedDebtor] = useState<Debtor | null>(null);
  const [debtorNameInput, setDebtorNameInput] = useState('');
  const [debtorAmountInput, setDebtorAmountInput] = useState('');
  const [debtorDescInput, setDebtorDescInput] = useState('');
  const [debtorIconIdx, setDebtorIconIdx] = useState(0);
  const [paymentAmountInput, setPaymentAmountInput] = useState('');
  const [paymentNoteInput, setPaymentNoteInput] = useState('');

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

  // Home settings modal state
  const [homeSettingsVisible, setHomeSettingsVisible] = useState(false);

  // Planner modal state
  const [plannerModalVisible, setPlannerModalVisible] = useState(false);
  const [plannerFormMode, setPlannerFormMode] = useState<'list' | 'form' | 'detail' | 'itemForm' | 'payForm'>('list');
  const [editingPlanner, setEditingPlanner] = useState<Planner | null>(null);
  const [selectedPlanner, setSelectedPlanner] = useState<Planner | null>(null);
  const [plannerNameInput, setPlannerNameInput] = useState('');
  const [plannerIconIdx, setPlannerIconIdx] = useState(0);
  const [editingItem, setEditingItem] = useState<PlannerItem | null>(null);
  const [selectedItem, setSelectedItem] = useState<PlannerItem | null>(null);
  const [itemNameInput, setItemNameInput] = useState('');
  const [itemAmountInput, setItemAmountInput] = useState('');
  const [itemNoteInput, setItemNoteInput] = useState('');
  const [payAmountInput, setPayAmountInput] = useState('');
  const [payNoteInput, setPayNoteInput] = useState('');
  const [payCreateTx, setPayCreateTx] = useState(false);
  const [plannerDeadline, setPlannerDeadline] = useState<string | undefined>(undefined);
  const [plannerShowOnHome, setPlannerShowOnHome] = useState(false);
  const [showDeadlinePicker, setShowDeadlinePicker] = useState(false);
  const [deadlineYear, setDeadlineYear] = useState(new Date().getFullYear());
  const [deadlineMonth, setDeadlineMonth] = useState(new Date().getMonth());
  const [deadlineDay, setDeadlineDay] = useState<number | null>(null);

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

  // Debtor handlers
  function openDebtors() {
    setDebtorsModalVisible(true);
    setDebtorFormMode('list');
    setEditingDebtor(null);
    setSelectedDebtor(null);
  }

  function openDebtorForm(debtor?: Debtor) {
    if (debtor) {
      setEditingDebtor(debtor);
      setDebtorNameInput(debtor.name);
      setDebtorAmountInput(String(debtor.totalAmount));
      setDebtorDescInput(debtor.description);
      const idx = DEBTOR_ICONS.findIndex((o) => o.icon === debtor.icon);
      setDebtorIconIdx(idx >= 0 ? idx : 0);
    } else {
      setEditingDebtor(null);
      setDebtorNameInput('');
      setDebtorAmountInput('');
      setDebtorDescInput('');
      setDebtorIconIdx(0);
    }
    setDebtorFormMode('form');
  }

  function openDebtorDetail(debtor: Debtor) {
    setSelectedDebtor(debtor);
    setDebtorFormMode('detail');
  }

  function openPaymentForm() {
    setPaymentAmountInput('');
    setPaymentNoteInput('');
    setDebtorFormMode('payment');
  }

  async function handleSaveDebtor() {
    const parsed = parseFloat(debtorAmountInput.replace(',', '.'));
    if (!debtorNameInput.trim() || isNaN(parsed) || parsed <= 0) return;
    const iconOpt = DEBTOR_ICONS[debtorIconIdx];
    if (editingDebtor) {
      await updateDebtor(editingDebtor.id, {
        name: debtorNameInput.trim(),
        totalAmount: parsed,
        description: debtorDescInput.trim(),
        icon: iconOpt.icon,
        iconBg: iconOpt.bg,
      });
    } else {
      const today = new Date();
      const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      await addDebtor({
        name: debtorNameInput.trim(),
        totalAmount: parsed,
        description: debtorDescInput.trim(),
        date: dateStr,
        icon: iconOpt.icon,
        iconBg: iconOpt.bg,
      });
    }
    setDebtorFormMode('list');
    setEditingDebtor(null);
  }

  function handleDeleteDebtor(debtor: Debtor) {
    Alert.alert(t('deleteDebtor'), t('confirmDeleteDebtor'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('deleteDebtor'),
        style: 'destructive',
        onPress: async () => {
          await deleteDebtor(debtor.id);
          setDebtorFormMode('list');
          setSelectedDebtor(null);
        },
      },
    ]);
  }

  async function handleSavePayment() {
    if (!selectedDebtor) return;
    const parsed = parseFloat(paymentAmountInput.replace(',', '.'));
    if (isNaN(parsed) || parsed <= 0) return;
    const remaining = getRemainingAmount(selectedDebtor.id);
    if (parsed > remaining) {
      Alert.alert(t('paymentExceedsDebt'));
      return;
    }
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    await addPayment({
      debtorId: selectedDebtor.id,
      amount: parsed,
      date: dateStr,
      note: paymentNoteInput.trim(),
    }, t('debtorPayment', { name: selectedDebtor.name }));
    setDebtorFormMode('detail');
  }

  function handleDeletePayment(payment: DebtorPayment) {
    Alert.alert(t('deleteTransaction'), payment.note || t('registerPayment'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('deleteTransaction'), style: 'destructive', onPress: () => deletePayment(payment.id) },
    ]);
  }

  // Purchase handlers
  function openPurchases() {
    setPurchasesModalVisible(true);
    setPurchaseFormMode('list');
    setEditingPurchase(null);
    setSelectedPurchase(null);
  }

  function openPurchaseForm(purchase?: PlannedPurchase) {
    if (purchase) {
      setEditingPurchase(purchase);
      setPurchaseNameInput(purchase.name);
      setPurchaseAmountInput(String(purchase.targetAmount));
      setPurchaseDescInput(purchase.description);
      const idx = PURCHASE_ICONS.findIndex((o) => o.icon === purchase.icon);
      setPurchaseIconIdx(idx >= 0 ? idx : 0);
    } else {
      setEditingPurchase(null);
      setPurchaseNameInput('');
      setPurchaseAmountInput('');
      setPurchaseDescInput('');
      setPurchaseIconIdx(0);
    }
    setPurchaseFormMode('form');
  }

  function openPurchaseDetail(purchase: PlannedPurchase) {
    setSelectedPurchase(purchase);
    setPurchaseFormMode('detail');
  }

  function openDepositForm() {
    setDepositAmountInput('');
    setDepositNoteInput('');
    setPurchaseFormMode('deposit');
  }

  async function handleSavePurchase() {
    const parsed = parseFloat(purchaseAmountInput.replace(',', '.'));
    if (!purchaseNameInput.trim() || isNaN(parsed) || parsed <= 0) return;
    const iconOpt = PURCHASE_ICONS[purchaseIconIdx];
    if (editingPurchase) {
      await updatePurchase(editingPurchase.id, {
        name: purchaseNameInput.trim(),
        targetAmount: parsed,
        description: purchaseDescInput.trim(),
        icon: iconOpt.icon,
        iconBg: iconOpt.bg,
      });
    } else {
      const today = new Date();
      const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      await addPurchase({
        name: purchaseNameInput.trim(),
        targetAmount: parsed,
        description: purchaseDescInput.trim(),
        date: dateStr,
        icon: iconOpt.icon,
        iconBg: iconOpt.bg,
      });
    }
    setPurchaseFormMode('list');
    setEditingPurchase(null);
  }

  function handleDeletePurchase(purchase: PlannedPurchase) {
    Alert.alert(t('deletePurchase'), t('confirmDeletePurchase'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('deletePurchase'),
        style: 'destructive',
        onPress: async () => {
          await deletePurchase(purchase.id);
          setPurchaseFormMode('list');
          setSelectedPurchase(null);
        },
      },
    ]);
  }

  async function handleSaveDeposit() {
    if (!selectedPurchase) return;
    const parsed = parseFloat(depositAmountInput.replace(',', '.'));
    if (isNaN(parsed) || parsed <= 0) return;
    const remaining = getPurchaseRemaining(selectedPurchase.id);
    if (parsed > remaining) {
      Alert.alert(t('depositExceedsTarget'));
      return;
    }
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    await addDeposit({
      purchaseId: selectedPurchase.id,
      amount: parsed,
      date: dateStr,
      note: depositNoteInput.trim(),
    }, t('purchaseDeposit', { name: selectedPurchase.name }));
    setPurchaseFormMode('detail');
  }

  function handleDeleteDeposit(deposit: PlannedPurchaseDeposit) {
    Alert.alert(t('deleteTransaction'), deposit.note || t('registerDeposit'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('deleteTransaction'), style: 'destructive', onPress: () => deleteDeposit(deposit.id) },
    ]);
  }

  // Planner handlers
  function openPlanner() {
    setPlannerModalVisible(true);
    setPlannerFormMode('list');
    setEditingPlanner(null);
    setSelectedPlanner(null);
  }

  function openPlannerForm(planner?: Planner) {
    if (planner) {
      setEditingPlanner(planner);
      setPlannerNameInput(planner.name);
      const idx = PLANNER_ICONS.findIndex((o) => o.icon === planner.icon);
      setPlannerIconIdx(idx >= 0 ? idx : 0);
      setPlannerShowOnHome(planner.showOnHome);
      if (planner.deadline) {
        const [y, m, d] = planner.deadline.split('-').map(Number);
        setDeadlineYear(y);
        setDeadlineMonth(m - 1);
        setDeadlineDay(d);
        setPlannerDeadline(planner.deadline);
      } else {
        setDeadlineYear(new Date().getFullYear());
        setDeadlineMonth(new Date().getMonth());
        setDeadlineDay(null);
        setPlannerDeadline(undefined);
      }
    } else {
      setEditingPlanner(null);
      setPlannerNameInput('');
      setPlannerIconIdx(0);
      setPlannerShowOnHome(false);
      setPlannerDeadline(undefined);
      setDeadlineYear(new Date().getFullYear());
      setDeadlineMonth(new Date().getMonth());
      setDeadlineDay(null);
    }
    setShowDeadlinePicker(false);
    setPlannerFormMode('form');
  }

  function openPlannerDetail(planner: Planner) {
    setSelectedPlanner(planner);
    setPlannerFormMode('detail');
  }

  async function handleSavePlanner() {
    if (!plannerNameInput.trim()) return;
    const iconOpt = PLANNER_ICONS[plannerIconIdx];
    if (editingPlanner) {
      await updatePlannerCtx(editingPlanner.id, {
        name: plannerNameInput.trim(),
        icon: iconOpt.icon,
        iconBg: iconOpt.bg,
        showOnHome: plannerShowOnHome,
        deadline: plannerDeadline,
      });
      const updated = {
        ...editingPlanner,
        name: plannerNameInput.trim(),
        icon: iconOpt.icon,
        iconBg: iconOpt.bg,
        showOnHome: plannerShowOnHome,
        deadline: plannerDeadline,
      };
      if (selectedPlanner?.id === editingPlanner.id) {
        setSelectedPlanner(updated);
      }
      setPlannerFormMode('detail');
    } else {
      await addPlannerCtx({
        name: plannerNameInput.trim(),
        icon: iconOpt.icon,
        iconBg: iconOpt.bg,
        showOnHome: plannerShowOnHome,
        deadline: plannerDeadline,
      });
      setPlannerFormMode('list');
    }
    setEditingPlanner(null);
  }

  function handleDeletePlanner(planner: Planner) {
    Alert.alert(t('deletePlanner'), t('confirmDeletePlanner'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('deletePlanner'),
        style: 'destructive',
        onPress: async () => {
          await deletePlannerCtx(planner.id);
          setPlannerFormMode('list');
        },
      },
    ]);
  }

  function openItemForm(item?: PlannerItem) {
    if (item) {
      setEditingItem(item);
      setItemNameInput(item.name);
      setItemAmountInput(String(item.estimatedAmount));
      setItemNoteInput(item.note || '');
    } else {
      setEditingItem(null);
      setItemNameInput('');
      setItemAmountInput('');
      setItemNoteInput('');
    }
    setPlannerFormMode('itemForm');
  }

  async function handleSaveItem() {
    const parsed = parseFloat(itemAmountInput.replace(',', '.'));
    if (!itemNameInput.trim() || isNaN(parsed) || parsed <= 0) return;
    if (!selectedPlanner) return;
    if (editingItem) {
      await updatePlannerItem(editingItem.id, {
        name: itemNameInput.trim(),
        estimatedAmount: parsed,
        note: itemNoteInput.trim() || undefined,
      });
    } else {
      await addPlannerItem({
        plannerId: selectedPlanner.id,
        name: itemNameInput.trim(),
        estimatedAmount: parsed,
        note: itemNoteInput.trim() || undefined,
      });
    }
    setPlannerFormMode('detail');
    setEditingItem(null);
  }

  function handleDeleteItem(item: PlannerItem) {
    Alert.alert(t('deleteItem'), t('confirmDeleteItem'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('deleteItem'),
        style: 'destructive',
        onPress: () => deletePlannerItem(item.id),
      },
    ]);
  }

  function openPayForm(item: PlannerItem) {
    setSelectedItem(item);
    setPayAmountInput(String(item.estimatedAmount));
    setPayNoteInput(item.note || '');
    setPayCreateTx(false);
    setPlannerFormMode('payForm');
  }

  async function handleMarkAsPaid() {
    if (!selectedItem) return;
    const parsed = parseFloat(payAmountInput.replace(',', '.'));
    if (isNaN(parsed) || parsed <= 0) return;
    await markAsPaid(selectedItem.id, parsed, payCreateTx, t('plannerTransaction', { name: selectedItem.name }));
    setSelectedItem(null);
    setPlannerFormMode('detail');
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
            icon="people-outline"
            title={t('debtors')}
            subtitle={t('debtorsDesc')}
            onPress={openDebtors}
            colors={c}
          />
          <View style={[styles.settingDivider, { backgroundColor: c.surfaceContainerLow }]} />
          <SettingItem
            icon="bag-outline"
            title={t('plannedPurchases')}
            subtitle={t('plannedPurchasesDesc')}
            onPress={openPurchases}
            colors={c}
          />
          <View style={[styles.settingDivider, { backgroundColor: c.surfaceContainerLow }]} />
          <SettingItem
            icon="clipboard-outline"
            title={t('planner')}
            subtitle={t('plannerDesc')}
            onPress={openPlanner}
            colors={c}
          />
          <View style={[styles.settingDivider, { backgroundColor: c.surfaceContainerLow }]} />
          <SettingItem
            icon="home-outline"
            title={t('homeScreen')}
            subtitle={t('homeScreenDesc')}
            onPress={() => setHomeSettingsVisible(true)}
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
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
        </KeyboardAvoidingView>
      </Modal>

      {/* ===== Notification Settings Modal ===== */}
      <Modal
        visible={notifModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setNotifModalVisible(false)}
      >
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
        </KeyboardAvoidingView>
      </Modal>

      {/* ===== Account / Edit Profile Modal ===== */}
      <Modal
        visible={accountModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setAccountModalVisible(false)}
      >
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
        </KeyboardAvoidingView>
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
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
        </KeyboardAvoidingView>
      </Modal>

      {/* Tags Modal */}
      <Modal visible={tagsModalVisible} animationType="slide" transparent onRequestClose={() => {
        if (tagFormMode === 'form') setTagFormMode('list');
        else setTagsModalVisible(false);
      }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
                            <Text style={[styles.defaultBadgeText, { color: c.primary }]}>{t('defaultTag')}</Text>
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
        </KeyboardAvoidingView>
      </Modal>

      {/* Debtors Modal */}
      <Modal visible={debtorsModalVisible} animationType="slide" transparent onRequestClose={() => {
        if (debtorFormMode === 'form' || debtorFormMode === 'detail') setDebtorFormMode('list');
        else if (debtorFormMode === 'payment') setDebtorFormMode('detail');
        else setDebtorsModalVisible(false);
      }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => {
                if (debtorFormMode === 'form' || debtorFormMode === 'detail') setDebtorFormMode('list');
                else if (debtorFormMode === 'payment') setDebtorFormMode('detail');
                else setDebtorsModalVisible(false);
              }}>
                <Ionicons name={debtorFormMode === 'list' ? 'close' : 'arrow-back'} size={24} color={c.onSurface} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: c.onSurface }]}>
                {debtorFormMode === 'form'
                  ? (editingDebtor ? t('editDebtor') : t('addDebtor'))
                  : debtorFormMode === 'detail'
                    ? selectedDebtor?.name ?? ''
                    : debtorFormMode === 'payment'
                      ? t('registerPayment')
                      : t('manageDebtors')}
              </Text>
              <View style={{ width: 24 }} />
            </View>

            {/* LIST VIEW */}
            {debtorFormMode === 'list' && (
              <ScrollView showsVerticalScrollIndicator={false}>
                {debtors.length === 0 ? (
                  <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>{t('noDebtors')}</Text>
                ) : (
                  debtors.map((debtor) => {
                    const paid = getPaidAmount(debtor.id);
                    const total = debtor.totalAmount;
                    const progress = total > 0 ? paid / total : 0;
                    const settled = isSettled(debtor.id);
                    return (
                      <TouchableOpacity
                        key={debtor.id}
                        style={styles.debtorListItem}
                        onPress={() => openDebtorDetail(debtor)}
                        activeOpacity={0.6}
                      >
                        <View style={[styles.debtorIcon, { backgroundColor: debtor.iconBg }]}>
                          <Ionicons name={debtor.icon as keyof typeof Ionicons.glyphMap} size={20} color={DEBTOR_ICONS.find((o) => o.icon === debtor.icon)?.color || c.onSurface} />
                        </View>
                        <View style={styles.debtorInfo}>
                          <View style={styles.debtorNameRow}>
                            <Text style={[styles.debtorName, { color: c.onSurface }]}>{debtor.name}</Text>
                            {settled && (
                              <View style={[styles.settledBadge, { backgroundColor: c.primaryTint }]}>
                                <Text style={[styles.settledBadgeText, { color: c.primary }]}>{t('settled')}</Text>
                              </View>
                            )}
                          </View>
                          <View style={[styles.progressBarBg, { backgroundColor: c.surfaceContainerHigh }]}>
                            <View style={[styles.progressBarFill, { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: c.primary }]} />
                          </View>
                          <Text style={[styles.debtorAmountText, { color: c.onSurfaceVariant }]}>
                            R$ {paid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} / R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={c.onSurfaceVariant} />
                      </TouchableOpacity>
                    );
                  })
                )}
                <TouchableOpacity
                  style={[styles.addButton, { borderColor: c.primary }]}
                  onPress={() => openDebtorForm()}
                >
                  <Ionicons name="add" size={20} color={c.primary} />
                  <Text style={[styles.addButtonText, { color: c.primary }]}>{t('addDebtor')}</Text>
                </TouchableOpacity>
              </ScrollView>
            )}

            {/* FORM VIEW */}
            {debtorFormMode === 'form' && (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('debtorName')}</Text>
                <TextInput
                  style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                  value={debtorNameInput}
                  onChangeText={setDebtorNameInput}
                  placeholder={t('debtorNamePlaceholder')}
                  placeholderTextColor={c.onSurfaceVariant}
                />

                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('description')}</Text>
                <TextInput
                  style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                  value={debtorDescInput}
                  onChangeText={setDebtorDescInput}
                  placeholder={t('descriptionPlaceholder')}
                  placeholderTextColor={c.onSurfaceVariant}
                />

                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('selectIcon')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.iconPicker}>
                  {DEBTOR_ICONS.map((opt, idx) => (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => setDebtorIconIdx(idx)}
                      style={[
                        styles.iconOption,
                        { backgroundColor: opt.bg },
                        debtorIconIdx === idx && { borderWidth: 2, borderColor: c.primary },
                      ]}
                    >
                      <Ionicons name={opt.icon} size={20} color={opt.color} />
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('totalDebt')}</Text>
                <View style={styles.amountRow}>
                  <Text style={[styles.currencySign, { color: c.onSurfaceVariant }]}>R$</Text>
                  <TextInput
                    style={[styles.amountInput, { color: c.onSurface }]}
                    value={debtorAmountInput}
                    onChangeText={setDebtorAmountInput}
                    keyboardType="decimal-pad"
                    placeholder="0,00"
                    placeholderTextColor={c.onSurfaceVariant}
                  />
                </View>

                <TouchableOpacity activeOpacity={0.8} onPress={handleSaveDebtor} style={{ marginTop: Spacing.xl }}>
                  <LinearGradient
                    colors={[c.gradient.start, c.gradient.end]}
                    style={styles.confirmButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.confirmButtonText}>{t('save')}</Text>
                  </LinearGradient>
                </TouchableOpacity>

                {editingDebtor && (
                  <TouchableOpacity
                    style={[styles.deleteButton, { borderColor: c.expenseRed }]}
                    onPress={() => handleDeleteDebtor(editingDebtor)}
                  >
                    <Text style={[styles.deleteButtonText, { color: c.expenseRed }]}>{t('deleteDebtor')}</Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
            )}

            {/* DETAIL VIEW */}
            {debtorFormMode === 'detail' && selectedDebtor && (() => {
              const paid = getPaidAmount(selectedDebtor.id);
              const remaining = getRemainingAmount(selectedDebtor.id);
              const total = selectedDebtor.totalAmount;
              const progress = total > 0 ? paid / total : 0;
              const settled = isSettled(selectedDebtor.id);
              const debtorPayments = getPaymentsForDebtor(selectedDebtor.id);
              return (
                <ScrollView showsVerticalScrollIndicator={false}>
                  <GlassCard style={{ marginBottom: Spacing.lg }}>
                    <View style={styles.detailHeader}>
                      <View style={[styles.debtorIcon, { backgroundColor: selectedDebtor.iconBg }]}>
                        <Ionicons name={selectedDebtor.icon as keyof typeof Ionicons.glyphMap} size={24} color={DEBTOR_ICONS.find((o) => o.icon === selectedDebtor.icon)?.color || c.onSurface} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.debtorNameRow}>
                          <Text style={[styles.detailName, { color: c.onSurface }]}>{selectedDebtor.name}</Text>
                          {settled && (
                            <View style={[styles.settledBadge, { backgroundColor: c.primaryTint }]}>
                              <Text style={[styles.settledBadgeText, { color: c.primary }]}>{t('settled')}</Text>
                            </View>
                          )}
                        </View>
                        {selectedDebtor.description ? (
                          <Text style={[styles.detailDesc, { color: c.onSurfaceVariant }]}>{selectedDebtor.description}</Text>
                        ) : null}
                      </View>
                      <TouchableOpacity onPress={() => openDebtorForm(selectedDebtor)}>
                        <Ionicons name="pencil-outline" size={20} color={c.onSurfaceVariant} />
                      </TouchableOpacity>
                    </View>

                    <View style={[styles.progressBarBg, { backgroundColor: c.surfaceContainerHigh }]}>
                      <View style={[styles.progressBarFill, { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: c.primary }]} />
                    </View>

                    <View style={styles.detailAmounts}>
                      <View>
                        <Text style={[styles.detailAmountLabel, { color: c.onSurfaceVariant }]}>{t('paidAmount')}</Text>
                        <Text style={[styles.detailAmountValue, { color: c.incomeGreen }]}>
                          R$ {paid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </Text>
                      </View>
                      <View>
                        <Text style={[styles.detailAmountLabel, { color: c.onSurfaceVariant }]}>{t('remainingAmount')}</Text>
                        <Text style={[styles.detailAmountValue, { color: c.expenseRed }]}>
                          R$ {remaining.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </Text>
                      </View>
                      <View>
                        <Text style={[styles.detailAmountLabel, { color: c.onSurfaceVariant }]}>{t('totalDebt')}</Text>
                        <Text style={[styles.detailAmountValue, { color: c.onSurface }]}>
                          R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </Text>
                      </View>
                    </View>
                  </GlassCard>

                  {!settled && (
                    <TouchableOpacity activeOpacity={0.8} onPress={openPaymentForm} style={{ marginBottom: Spacing.lg }}>
                      <LinearGradient
                        colors={[c.gradient.start, c.gradient.end]}
                        style={styles.confirmButton}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      >
                        <Text style={styles.confirmButtonText}>{t('registerPayment')}</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  )}

                  <Text style={[styles.sectionLabel, { color: c.onSurfaceVariant }]}>{t('paymentHistory')}</Text>
                  {debtorPayments.length === 0 ? (
                    <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>{t('noPayments')}</Text>
                  ) : (
                    debtorPayments.map((payment) => (
                      <Swipeable
                        key={payment.id}
                        renderRightActions={() => (
                          <TouchableOpacity
                            style={[styles.swipeAction, styles.swipeDeleteAction]}
                            onPress={() => handleDeletePayment(payment)}
                          >
                            <Ionicons name="trash-outline" size={22} color="#fff" />
                          </TouchableOpacity>
                        )}
                        overshootRight={false}
                      >
                        <GlassCard style={styles.paymentCard}>
                          <View style={styles.paymentRow}>
                            <View>
                              <Text style={[styles.paymentAmount, { color: c.incomeGreen }]}>
                                +R$ {payment.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </Text>
                              {payment.note ? (
                                <Text style={[styles.paymentNote, { color: c.onSurfaceVariant }]}>{payment.note}</Text>
                              ) : null}
                            </View>
                            <Text style={[styles.paymentDate, { color: c.onSurfaceVariant }]}>
                              {payment.date.split('-').reverse().join('/')}
                            </Text>
                          </View>
                        </GlassCard>
                      </Swipeable>
                    ))
                  )}
                </ScrollView>
              );
            })()}

            {/* PAYMENT FORM VIEW */}
            {debtorFormMode === 'payment' && (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('amount')}</Text>
                <View style={styles.amountRow}>
                  <Text style={[styles.currencySign, { color: c.onSurfaceVariant }]}>R$</Text>
                  <TextInput
                    style={[styles.amountInput, { color: c.onSurface }]}
                    value={paymentAmountInput}
                    onChangeText={setPaymentAmountInput}
                    keyboardType="decimal-pad"
                    placeholder="0,00"
                    placeholderTextColor={c.onSurfaceVariant}
                  />
                </View>

                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('paymentNote')}</Text>
                <TextInput
                  style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                  value={paymentNoteInput}
                  onChangeText={setPaymentNoteInput}
                  placeholder={t('paymentNotePlaceholder')}
                  placeholderTextColor={c.onSurfaceVariant}
                />

                <TouchableOpacity activeOpacity={0.8} onPress={handleSavePayment} style={{ marginTop: Spacing.xl }}>
                  <LinearGradient
                    colors={[c.gradient.start, c.gradient.end]}
                    style={styles.confirmButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.confirmButtonText}>{t('registerPayment')}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ===== Planned Purchases Modal ===== */}
      <Modal visible={purchasesModalVisible} animationType="slide" transparent onRequestClose={() => {
        if (purchaseFormMode === 'form' || purchaseFormMode === 'detail') setPurchaseFormMode('list');
        else if (purchaseFormMode === 'deposit') setPurchaseFormMode('detail');
        else setPurchasesModalVisible(false);
      }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => {
                if (purchaseFormMode === 'form' || purchaseFormMode === 'detail') setPurchaseFormMode('list');
                else if (purchaseFormMode === 'deposit') setPurchaseFormMode('detail');
                else setPurchasesModalVisible(false);
              }}>
                <Ionicons name={purchaseFormMode === 'list' ? 'close' : 'arrow-back'} size={24} color={c.onSurface} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: c.onSurface }]}>
                {purchaseFormMode === 'form'
                  ? (editingPurchase ? t('editPurchase') : t('addPurchase'))
                  : purchaseFormMode === 'detail'
                    ? selectedPurchase?.name ?? ''
                    : purchaseFormMode === 'deposit'
                      ? t('registerDeposit')
                      : t('managePurchases')}
              </Text>
              <View style={{ width: 24 }} />
            </View>

            {/* LIST VIEW */}
            {purchaseFormMode === 'list' && (
              <ScrollView showsVerticalScrollIndicator={false}>
                {purchases.length === 0 ? (
                  <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>{t('noPurchases')}</Text>
                ) : (
                  purchases.map((purchase) => {
                    const deposited = getDepositedAmount(purchase.id);
                    const total = purchase.targetAmount;
                    const progress = total > 0 ? deposited / total : 0;
                    const ready = isReady(purchase.id);
                    return (
                      <TouchableOpacity
                        key={purchase.id}
                        style={styles.debtorListItem}
                        onPress={() => openPurchaseDetail(purchase)}
                        activeOpacity={0.6}
                      >
                        <View style={[styles.debtorIcon, { backgroundColor: purchase.iconBg }]}>
                          <Ionicons name={purchase.icon as keyof typeof Ionicons.glyphMap} size={20} color={PURCHASE_ICONS.find((o) => o.icon === purchase.icon)?.color || c.onSurface} />
                        </View>
                        <View style={styles.debtorInfo}>
                          <View style={styles.debtorNameRow}>
                            <Text style={[styles.debtorName, { color: c.onSurface }]}>{purchase.name}</Text>
                            {ready && (
                              <View style={[styles.settledBadge, { backgroundColor: c.primaryTint }]}>
                                <Text style={[styles.settledBadgeText, { color: c.primary }]}>{t('readyToBuy')}</Text>
                              </View>
                            )}
                          </View>
                          <View style={[styles.progressBarBg, { backgroundColor: c.surfaceContainerHigh }]}>
                            <View style={[styles.progressBarFill, { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: c.primary }]} />
                          </View>
                          <Text style={[styles.debtorAmountText, { color: c.onSurfaceVariant }]}>
                            R$ {deposited.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} / R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={c.onSurfaceVariant} />
                      </TouchableOpacity>
                    );
                  })
                )}
                <TouchableOpacity
                  style={[styles.addButton, { borderColor: c.primary }]}
                  onPress={() => openPurchaseForm()}
                >
                  <Ionicons name="add" size={20} color={c.primary} />
                  <Text style={[styles.addButtonText, { color: c.primary }]}>{t('addPurchase')}</Text>
                </TouchableOpacity>
              </ScrollView>
            )}

            {/* FORM VIEW */}
            {purchaseFormMode === 'form' && (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('purchaseName')}</Text>
                <TextInput
                  style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                  value={purchaseNameInput}
                  onChangeText={setPurchaseNameInput}
                  placeholder={t('purchaseNamePlaceholder')}
                  placeholderTextColor={c.onSurfaceVariant}
                />

                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('description')}</Text>
                <TextInput
                  style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                  value={purchaseDescInput}
                  onChangeText={setPurchaseDescInput}
                  placeholder={t('descriptionPlaceholder')}
                  placeholderTextColor={c.onSurfaceVariant}
                />

                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('selectIcon')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.iconPicker}>
                  {PURCHASE_ICONS.map((opt, idx) => (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => setPurchaseIconIdx(idx)}
                      style={[
                        styles.iconOption,
                        { backgroundColor: opt.bg },
                        purchaseIconIdx === idx && { borderWidth: 2, borderColor: c.primary },
                      ]}
                    >
                      <Ionicons name={opt.icon} size={20} color={opt.color} />
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('targetValue')}</Text>
                <View style={styles.amountRow}>
                  <Text style={[styles.currencySign, { color: c.onSurfaceVariant }]}>R$</Text>
                  <TextInput
                    style={[styles.amountInput, { color: c.onSurface }]}
                    value={purchaseAmountInput}
                    onChangeText={setPurchaseAmountInput}
                    keyboardType="decimal-pad"
                    placeholder="0,00"
                    placeholderTextColor={c.onSurfaceVariant}
                  />
                </View>

                <TouchableOpacity activeOpacity={0.8} onPress={handleSavePurchase} style={{ marginTop: Spacing.xl }}>
                  <LinearGradient
                    colors={[c.gradient.start, c.gradient.end]}
                    style={styles.confirmButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.confirmButtonText}>{t('save')}</Text>
                  </LinearGradient>
                </TouchableOpacity>

                {editingPurchase && (
                  <TouchableOpacity
                    style={[styles.deleteButton, { borderColor: c.expenseRed }]}
                    onPress={() => handleDeletePurchase(editingPurchase)}
                  >
                    <Text style={[styles.deleteButtonText, { color: c.expenseRed }]}>{t('deletePurchase')}</Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
            )}

            {/* DETAIL VIEW */}
            {purchaseFormMode === 'detail' && selectedPurchase && (() => {
              const deposited = getDepositedAmount(selectedPurchase.id);
              const remaining = getPurchaseRemaining(selectedPurchase.id);
              const total = selectedPurchase.targetAmount;
              const progress = total > 0 ? deposited / total : 0;
              const ready = isReady(selectedPurchase.id);
              const purchaseDeposits = getDepositsForPurchase(selectedPurchase.id);
              return (
                <ScrollView showsVerticalScrollIndicator={false}>
                  <GlassCard style={{ marginBottom: Spacing.lg }}>
                    <View style={styles.detailHeader}>
                      <View style={[styles.debtorIcon, { backgroundColor: selectedPurchase.iconBg }]}>
                        <Ionicons name={selectedPurchase.icon as keyof typeof Ionicons.glyphMap} size={24} color={PURCHASE_ICONS.find((o) => o.icon === selectedPurchase.icon)?.color || c.onSurface} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.debtorNameRow}>
                          <Text style={[styles.detailName, { color: c.onSurface }]}>{selectedPurchase.name}</Text>
                          {ready && (
                            <View style={[styles.settledBadge, { backgroundColor: c.primaryTint }]}>
                              <Text style={[styles.settledBadgeText, { color: c.primary }]}>{t('readyToBuy')}</Text>
                            </View>
                          )}
                        </View>
                        {selectedPurchase.description ? (
                          <Text style={[styles.detailDesc, { color: c.onSurfaceVariant }]}>{selectedPurchase.description}</Text>
                        ) : null}
                      </View>
                      <TouchableOpacity onPress={() => openPurchaseForm(selectedPurchase)}>
                        <Ionicons name="pencil-outline" size={20} color={c.onSurfaceVariant} />
                      </TouchableOpacity>
                    </View>

                    <View style={[styles.progressBarBg, { backgroundColor: c.surfaceContainerHigh }]}>
                      <View style={[styles.progressBarFill, { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: c.primary }]} />
                    </View>

                    <View style={styles.detailAmounts}>
                      <View>
                        <Text style={[styles.detailAmountLabel, { color: c.onSurfaceVariant }]}>{t('depositedAmount')}</Text>
                        <Text style={[styles.detailAmountValue, { color: c.incomeGreen }]}>
                          R$ {deposited.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </Text>
                      </View>
                      <View>
                        <Text style={[styles.detailAmountLabel, { color: c.onSurfaceVariant }]}>{t('remainingAmount')}</Text>
                        <Text style={[styles.detailAmountValue, { color: c.expenseRed }]}>
                          R$ {remaining.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </Text>
                      </View>
                      <View>
                        <Text style={[styles.detailAmountLabel, { color: c.onSurfaceVariant }]}>{t('targetValue')}</Text>
                        <Text style={[styles.detailAmountValue, { color: c.onSurface }]}>
                          R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </Text>
                      </View>
                    </View>
                  </GlassCard>

                  {!ready && (
                    <TouchableOpacity activeOpacity={0.8} onPress={openDepositForm} style={{ marginBottom: Spacing.lg }}>
                      <LinearGradient
                        colors={[c.gradient.start, c.gradient.end]}
                        style={styles.confirmButton}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      >
                        <Text style={styles.confirmButtonText}>{t('registerDeposit')}</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  )}

                  <Text style={[styles.sectionLabel, { color: c.onSurfaceVariant }]}>{t('depositHistory')}</Text>
                  {purchaseDeposits.length === 0 ? (
                    <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>{t('noDeposits')}</Text>
                  ) : (
                    purchaseDeposits.map((deposit) => (
                      <Swipeable
                        key={deposit.id}
                        renderRightActions={() => (
                          <TouchableOpacity
                            style={[styles.swipeAction, styles.swipeDeleteAction]}
                            onPress={() => handleDeleteDeposit(deposit)}
                          >
                            <Ionicons name="trash-outline" size={22} color="#fff" />
                          </TouchableOpacity>
                        )}
                        overshootRight={false}
                      >
                        <GlassCard style={styles.paymentCard}>
                          <View style={styles.paymentRow}>
                            <View>
                              <Text style={[styles.paymentAmount, { color: c.incomeGreen }]}>
                                +R$ {deposit.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </Text>
                              {deposit.note ? (
                                <Text style={[styles.paymentNote, { color: c.onSurfaceVariant }]}>{deposit.note}</Text>
                              ) : null}
                            </View>
                            <Text style={[styles.paymentDate, { color: c.onSurfaceVariant }]}>
                              {deposit.date.split('-').reverse().join('/')}
                            </Text>
                          </View>
                        </GlassCard>
                      </Swipeable>
                    ))
                  )}
                </ScrollView>
              );
            })()}

            {/* DEPOSIT FORM VIEW */}
            {purchaseFormMode === 'deposit' && (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('amount')}</Text>
                <View style={styles.amountRow}>
                  <Text style={[styles.currencySign, { color: c.onSurfaceVariant }]}>R$</Text>
                  <TextInput
                    style={[styles.amountInput, { color: c.onSurface }]}
                    value={depositAmountInput}
                    onChangeText={setDepositAmountInput}
                    keyboardType="decimal-pad"
                    placeholder="0,00"
                    placeholderTextColor={c.onSurfaceVariant}
                  />
                </View>

                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('depositNote')}</Text>
                <TextInput
                  style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                  value={depositNoteInput}
                  onChangeText={setDepositNoteInput}
                  placeholder={t('depositNotePlaceholder')}
                  placeholderTextColor={c.onSurfaceVariant}
                />

                <TouchableOpacity activeOpacity={0.8} onPress={handleSaveDeposit} style={{ marginTop: Spacing.xl }}>
                  <LinearGradient
                    colors={[c.gradient.start, c.gradient.end]}
                    style={styles.confirmButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.confirmButtonText}>{t('registerDeposit')}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Planner Modal */}
      <Modal visible={plannerModalVisible} animationType="slide" transparent onRequestClose={() => {
        if (plannerFormMode === 'form') setPlannerFormMode(editingPlanner ? 'detail' : 'list');
        else if (plannerFormMode === 'detail') setPlannerFormMode('list');
        else if (plannerFormMode === 'itemForm' || plannerFormMode === 'payForm') setPlannerFormMode('detail');
        else setPlannerModalVisible(false);
      }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => {
                if (plannerFormMode === 'form') setPlannerFormMode(editingPlanner ? 'detail' : 'list');
                else if (plannerFormMode === 'detail') setPlannerFormMode('list');
                else if (plannerFormMode === 'itemForm' || plannerFormMode === 'payForm') setPlannerFormMode('detail');
                else setPlannerModalVisible(false);
              }}>
                <Ionicons name={plannerFormMode === 'list' ? 'close' : 'arrow-back'} size={24} color={c.onSurface} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: c.onSurface }]}>
                {plannerFormMode === 'form'
                  ? (editingPlanner ? t('editPlanner') : t('addPlanner'))
                  : plannerFormMode === 'detail'
                    ? selectedPlanner?.name ?? ''
                    : plannerFormMode === 'itemForm'
                      ? (editingItem ? t('editItem') : t('addItem'))
                      : plannerFormMode === 'payForm'
                        ? t('markAsPaid')
                        : t('managePlanner')}
              </Text>
              <View style={{ width: 24 }} />
            </View>

            {/* PLANNER LIST */}
            {plannerFormMode === 'list' && (
              <ScrollView showsVerticalScrollIndicator={false}>
                {planners.length === 0 ? (
                  <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>{t('noPlanners')}</Text>
                ) : (
                  planners.map((planner) => {
                    const estimated = getEstimatedTotal(planner.id);
                    const paidCount = getPaidCount(planner.id);
                    const itemCount = getItemCount(planner.id);
                    return (
                      <TouchableOpacity
                        key={planner.id}
                        style={styles.debtorListItem}
                        onPress={() => openPlannerDetail(planner)}
                        activeOpacity={0.6}
                      >
                        <View style={[styles.debtorIcon, { backgroundColor: planner.iconBg }]}>
                          <Ionicons name={planner.icon as keyof typeof Ionicons.glyphMap} size={20} color={PLANNER_ICONS.find((o) => o.icon === planner.icon)?.color || c.onSurface} />
                        </View>
                        <View style={styles.debtorInfo}>
                          <Text style={[styles.debtorName, { color: c.onSurface }]}>{planner.name}</Text>
                          <Text style={[styles.debtorAmountText, { color: c.onSurfaceVariant }]}>
                            R$ {estimated.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} {t('estimatedTotal').toLowerCase()}
                          </Text>
                          <Text style={[styles.debtorAmountText, { color: c.onSurfaceVariant }]}>
                            {paidCount} / {itemCount} {t('itemsPaid')}
                          </Text>
                          {planner.deadline && (
                            <Text style={[styles.debtorAmountText, { color: c.onSurfaceVariant }]}>
                              {t('plannerDeadline')}: {planner.deadline.split('-').reverse().join('/')}
                            </Text>
                          )}
                        </View>
                        {planner.showOnHome && (
                          <Ionicons name="home" size={14} color={c.primary} style={{ marginRight: 8 }} />
                        )}
                        <Ionicons name="chevron-forward" size={18} color={c.onSurfaceVariant} />
                      </TouchableOpacity>
                    );
                  })
                )}
                <TouchableOpacity
                  style={[styles.addButton, { borderColor: c.primary }]}
                  onPress={() => openPlannerForm()}
                >
                  <Ionicons name="add" size={20} color={c.primary} />
                  <Text style={[styles.addButtonText, { color: c.primary }]}>{t('addPlanner')}</Text>
                </TouchableOpacity>
              </ScrollView>
            )}

            {/* PLANNER FORM */}
            {plannerFormMode === 'form' && (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('plannerName')}</Text>
                <TextInput
                  style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                  value={plannerNameInput}
                  onChangeText={setPlannerNameInput}
                  placeholder={t('plannerNamePlaceholder')}
                  placeholderTextColor={c.onSurfaceVariant}
                />

                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('selectIcon')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.iconPicker}>
                  {PLANNER_ICONS.map((opt, idx) => (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => setPlannerIconIdx(idx)}
                      style={[
                        styles.iconOption,
                        { backgroundColor: opt.bg },
                        plannerIconIdx === idx && { borderWidth: 2, borderColor: c.primary },
                      ]}
                    >
                      <Ionicons name={opt.icon} size={20} color={opt.color} />
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {/* Deadline */}
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('plannerDeadline')}</Text>
                <TouchableOpacity
                  style={[styles.textField, { backgroundColor: c.surfaceContainerLow, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                  onPress={() => setShowDeadlinePicker(!showDeadlinePicker)}
                >
                  <Text style={{ color: plannerDeadline ? c.onSurface : c.onSurfaceVariant, fontSize: 15 }}>
                    {plannerDeadline
                      ? `${String(deadlineDay).padStart(2, '0')}/${String(deadlineMonth + 1).padStart(2, '0')}/${deadlineYear}`
                      : t('plannerDeadlinePlaceholder')}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    {plannerDeadline && (
                      <TouchableOpacity onPress={() => { setPlannerDeadline(undefined); setDeadlineDay(null); }}>
                        <Ionicons name="close-circle" size={20} color={c.onSurfaceVariant} />
                      </TouchableOpacity>
                    )}
                    <Ionicons name={showDeadlinePicker ? 'chevron-up' : 'calendar-outline'} size={18} color={c.onSurfaceVariant} />
                  </View>
                </TouchableOpacity>

                {showDeadlinePicker && (
                  <View style={{ padding: 12, borderRadius: 12, marginTop: 8, backgroundColor: c.surfaceContainerLow }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <TouchableOpacity onPress={() => {
                        if (deadlineMonth === 0) { setDeadlineMonth(11); setDeadlineYear(deadlineYear - 1); }
                        else setDeadlineMonth(deadlineMonth - 1);
                      }}>
                        <Ionicons name="chevron-back" size={20} color={c.onSurface} />
                      </TouchableOpacity>
                      <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: '600' }}>
                        {new Date(deadlineYear, deadlineMonth).toLocaleString(locale === 'pt' ? 'pt-BR' : 'en-US', { month: 'long' })} {deadlineYear}
                      </Text>
                      <TouchableOpacity onPress={() => {
                        if (deadlineMonth === 11) { setDeadlineMonth(0); setDeadlineYear(deadlineYear + 1); }
                        else setDeadlineMonth(deadlineMonth + 1);
                      }}>
                        <Ionicons name="chevron-forward" size={20} color={c.onSurface} />
                      </TouchableOpacity>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                      {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
                        <Text key={i} style={{ width: '14.28%', textAlign: 'center', color: c.onSurfaceVariant, fontSize: 12, marginBottom: 4 }}>{d}</Text>
                      ))}
                      {(() => {
                        const firstDay = new Date(deadlineYear, deadlineMonth, 1).getDay();
                        const daysInMonth = new Date(deadlineYear, deadlineMonth + 1, 0).getDate();
                        const cells: (number | null)[] = [];
                        for (let i = 0; i < firstDay; i++) cells.push(null);
                        for (let d = 1; d <= daysInMonth; d++) cells.push(d);
                        return cells.map((d, i) => (
                          <TouchableOpacity
                            key={i}
                            style={{ width: '14.28%', aspectRatio: 1, justifyContent: 'center', alignItems: 'center' }}
                            disabled={!d}
                            onPress={() => {
                              if (d) {
                                setDeadlineDay(d);
                                const iso = `${deadlineYear}-${String(deadlineMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                                setPlannerDeadline(iso);
                                setShowDeadlinePicker(false);
                              }
                            }}
                          >
                            {d ? (
                              <View style={[
                                { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
                                d === deadlineDay && { backgroundColor: c.primary },
                              ]}>
                                <Text style={[{ color: c.onSurface, fontSize: 14 }, d === deadlineDay && { color: '#fff', fontWeight: '600' }]}>{d}</Text>
                              </View>
                            ) : null}
                          </TouchableOpacity>
                        ));
                      })()}
                    </View>
                  </View>
                )}

                {/* Show on Home toggle */}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing.lg }}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant, marginBottom: 0 }]}>{t('showOnHomeToggle')}</Text>
                    {!plannerShowOnHome && getHomePlannerCount() >= 2 && (
                      <Text style={{ color: c.expenseRed, fontSize: 12, marginTop: 2 }}>{t('maxPlannersOnHome')}</Text>
                    )}
                  </View>
                  <Switch
                    value={plannerShowOnHome}
                    onValueChange={(val) => {
                      if (val && getHomePlannerCount() >= 2 && !(editingPlanner?.showOnHome)) return;
                      setPlannerShowOnHome(val);
                    }}
                    disabled={!plannerShowOnHome && getHomePlannerCount() >= 2 && !(editingPlanner?.showOnHome)}
                    trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
                    thumbColor={plannerShowOnHome ? c.primary : c.onSurfaceVariant}
                  />
                </View>

                <TouchableOpacity activeOpacity={0.8} onPress={handleSavePlanner} style={{ marginTop: Spacing.xl }}>
                  <LinearGradient
                    colors={[c.gradient.start, c.gradient.end]}
                    style={styles.confirmButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.confirmButtonText}>{t('save')}</Text>
                  </LinearGradient>
                </TouchableOpacity>

                {editingPlanner && (
                  <TouchableOpacity
                    style={[styles.deleteButton, { borderColor: c.expenseRed }]}
                    onPress={() => handleDeletePlanner(editingPlanner)}
                  >
                    <Text style={[styles.deleteButtonText, { color: c.expenseRed }]}>{t('deletePlanner')}</Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
            )}

            {/* PLANNER DETAIL */}
            {plannerFormMode === 'detail' && selectedPlanner && (() => {
              const estimated = getEstimatedTotal(selectedPlanner.id);
              const actual = getActualTotal(selectedPlanner.id);
              const paidCount = getPaidCount(selectedPlanner.id);
              const itemCount = getItemCount(selectedPlanner.id);
              const plannerItems = getItemsForPlanner(selectedPlanner.id);
              return (
                <ScrollView showsVerticalScrollIndicator={false}>
                  <GlassCard style={{ marginBottom: Spacing.lg }}>
                    <View style={styles.detailHeader}>
                      <View style={[styles.debtorIcon, { backgroundColor: selectedPlanner.iconBg }]}>
                        <Ionicons name={selectedPlanner.icon as keyof typeof Ionicons.glyphMap} size={24} color={PLANNER_ICONS.find((o) => o.icon === selectedPlanner.icon)?.color || c.onSurface} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.detailName, { color: c.onSurface }]}>{selectedPlanner.name}</Text>
                        <Text style={[styles.debtorAmountText, { color: c.onSurfaceVariant }]}>
                          {paidCount} / {itemCount} {t('itemsPaid')}
                        </Text>
                      </View>
                      <TouchableOpacity onPress={() => openPlannerForm(selectedPlanner)}>
                        <Ionicons name="pencil-outline" size={20} color={c.onSurfaceVariant} />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.detailAmounts}>
                      <View>
                        <Text style={[styles.detailAmountLabel, { color: c.onSurfaceVariant }]}>{t('estimatedTotal')}</Text>
                        <Text style={[styles.detailAmountValue, { color: c.onSurface }]}>
                          R$ {estimated.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </Text>
                      </View>
                      <View>
                        <Text style={[styles.detailAmountLabel, { color: c.onSurfaceVariant }]}>{t('actualTotal')}</Text>
                        <Text style={[styles.detailAmountValue, { color: actual > estimated ? c.expenseRed : c.incomeGreen }]}>
                          R$ {actual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </Text>
                      </View>
                    </View>
                  </GlassCard>

                  {plannerItems.length === 0 ? (
                    <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>{t('noItems')}</Text>
                  ) : (
                    plannerItems.map((item) => (
                      <TouchableOpacity
                        key={item.id}
                        activeOpacity={0.6}
                        onPress={() => !item.isPaid ? openPayForm(item) : undefined}
                        onLongPress={() => {
                          Alert.alert(item.name, undefined, [
                            { text: t('editItem'), onPress: () => openItemForm(item) },
                            { text: t('deleteItem'), onPress: () => handleDeleteItem(item), style: 'destructive' },
                            { text: t('cancel'), style: 'cancel' },
                          ]);
                        }}
                      >
                        <GlassCard style={styles.paymentCard}>
                          <View style={styles.paymentRow}>
                            <View style={{ flex: 1 }}>
                              <View style={styles.debtorNameRow}>
                                <Text style={[styles.debtorName, { color: c.onSurface }]}>{item.name}</Text>
                                {item.isPaid && (
                                  <View style={[styles.settledBadge, { backgroundColor: c.primaryTint }]}>
                                    <Text style={[styles.settledBadgeText, { color: c.primary }]}>{t('paid')}</Text>
                                  </View>
                                )}
                              </View>
                              {item.isPaid && item.actualAmount != null ? (
                                <Text style={[styles.debtorAmountText, { color: c.onSurfaceVariant }]}>
                                  {t('estimatedAmount')}: R$ {item.estimatedAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} → {t('actualAmount')}: R$ {item.actualAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </Text>
                              ) : (
                                <Text style={[styles.debtorAmountText, { color: c.onSurfaceVariant }]}>
                                  R$ {item.estimatedAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </Text>
                              )}
                              {item.note ? (
                                <Text style={[styles.paymentNote, { color: c.onSurfaceVariant }]}>{item.note}</Text>
                              ) : null}
                            </View>
                            {!item.isPaid && (
                              <Ionicons name="chevron-forward" size={18} color={c.onSurfaceVariant} />
                            )}
                          </View>
                        </GlassCard>
                      </TouchableOpacity>
                    ))
                  )}

                  <TouchableOpacity
                    style={[styles.addButton, { borderColor: c.primary }]}
                    onPress={() => openItemForm()}
                  >
                    <Ionicons name="add" size={20} color={c.primary} />
                    <Text style={[styles.addButtonText, { color: c.primary }]}>{t('addItem')}</Text>
                  </TouchableOpacity>
                </ScrollView>
              );
            })()}

            {/* ITEM FORM */}
            {plannerFormMode === 'itemForm' && (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('itemName')}</Text>
                <TextInput
                  style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                  value={itemNameInput}
                  onChangeText={setItemNameInput}
                  placeholder={t('itemNamePlaceholder')}
                  placeholderTextColor={c.onSurfaceVariant}
                />

                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('estimatedAmount')}</Text>
                <View style={styles.amountRow}>
                  <Text style={[styles.currencySign, { color: c.onSurfaceVariant }]}>R$</Text>
                  <TextInput
                    style={[styles.amountInput, { color: c.onSurface }]}
                    value={itemAmountInput}
                    onChangeText={setItemAmountInput}
                    keyboardType="decimal-pad"
                    placeholder="0,00"
                    placeholderTextColor={c.onSurfaceVariant}
                  />
                </View>

                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('itemNote')}</Text>
                <TextInput
                  style={[styles.textField, { backgroundColor: c.surfaceContainerLow, color: c.onSurface }]}
                  value={itemNoteInput}
                  onChangeText={setItemNoteInput}
                  placeholder={t('itemNotePlaceholder')}
                  placeholderTextColor={c.onSurfaceVariant}
                />

                <TouchableOpacity activeOpacity={0.8} onPress={handleSaveItem} style={{ marginTop: Spacing.xl }}>
                  <LinearGradient
                    colors={[c.gradient.start, c.gradient.end]}
                    style={styles.confirmButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.confirmButtonText}>{t('save')}</Text>
                  </LinearGradient>
                </TouchableOpacity>

                {editingItem && (
                  <TouchableOpacity
                    style={[styles.deleteButton, { borderColor: c.expenseRed }]}
                    onPress={() => handleDeleteItem(editingItem)}
                  >
                    <Text style={[styles.deleteButtonText, { color: c.expenseRed }]}>{t('deleteItem')}</Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
            )}

            {/* PAY FORM */}
            {plannerFormMode === 'payForm' && selectedItem && (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <GlassCard style={{ marginBottom: Spacing.lg }}>
                  <Text style={[styles.detailName, { color: c.onSurface }]}>{selectedItem.name}</Text>
                  <Text style={[styles.debtorAmountText, { color: c.onSurfaceVariant }]}>
                    {t('estimatedAmount')}: R$ {selectedItem.estimatedAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </Text>
                </GlassCard>

                <Text style={[styles.fieldLabel, { color: c.onSurfaceVariant }]}>{t('actualAmount')}</Text>
                <View style={styles.amountRow}>
                  <Text style={[styles.currencySign, { color: c.onSurfaceVariant }]}>R$</Text>
                  <TextInput
                    style={[styles.amountInput, { color: c.onSurface }]}
                    value={payAmountInput}
                    onChangeText={setPayAmountInput}
                    keyboardType="decimal-pad"
                    placeholder="0,00"
                    placeholderTextColor={c.onSurfaceVariant}
                  />
                </View>

                <View style={[styles.toggleItem, { marginTop: Spacing.lg }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.toggleLabel, { color: c.onSurface }]}>{t('createTransaction')}</Text>
                    <Text style={[{ fontSize: FontSize.sm, color: c.onSurfaceVariant }]}>{t('createTransactionDesc')}</Text>
                  </View>
                  <Switch
                    value={payCreateTx}
                    onValueChange={setPayCreateTx}
                    trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
                    thumbColor={payCreateTx ? c.primary : c.onSurfaceVariant}
                  />
                </View>

                <TouchableOpacity activeOpacity={0.8} onPress={handleMarkAsPaid} style={{ marginTop: Spacing.xl }}>
                  <LinearGradient
                    colors={[c.gradient.start, c.gradient.end]}
                    style={styles.confirmButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.confirmButtonText}>{t('markAsPaid')}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Home Settings Modal */}
      <Modal visible={homeSettingsVisible} animationType="slide" transparent onRequestClose={() => setHomeSettingsVisible(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: c.surfaceContainerLowest }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setHomeSettingsVisible(false)}>
                <Ionicons name="close" size={24} color={c.onSurface} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: c.onSurface }]}>{t('homeScreen')}</Text>
              <View style={{ width: 24 }} />
            </View>

            <View style={styles.toggleItem}>
              <Text style={[styles.toggleLabel, { color: c.onSurface }]}>{t('showSavingsHome')}</Text>
              <Switch
                value={homeVisibleSections.savings !== false}
                onValueChange={(val) => setHomeVisibleSections({ ...homeVisibleSections, savings: val })}
                trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
                thumbColor={homeVisibleSections.savings !== false ? c.primary : c.onSurfaceVariant}
              />
            </View>
            <View style={styles.toggleItem}>
              <Text style={[styles.toggleLabel, { color: c.onSurface }]}>{t('showDebtorsHome')}</Text>
              <Switch
                value={homeVisibleSections.debtors !== false}
                onValueChange={(val) => setHomeVisibleSections({ ...homeVisibleSections, debtors: val })}
                trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
                thumbColor={homeVisibleSections.debtors !== false ? c.primary : c.onSurfaceVariant}
              />
            </View>
            <View style={styles.toggleItem}>
              <Text style={[styles.toggleLabel, { color: c.onSurface }]}>{t('showPurchasesHome')}</Text>
              <Switch
                value={homeVisibleSections.purchases !== false}
                onValueChange={(val) => setHomeVisibleSections({ ...homeVisibleSections, purchases: val })}
                trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
                thumbColor={homeVisibleSections.purchases !== false ? c.primary : c.onSurfaceVariant}
              />
            </View>
            <View style={styles.toggleItem}>
              <Text style={[styles.toggleLabel, { color: c.onSurface }]}>{t('showPlannerHome')}</Text>
              <Switch
                value={homeVisibleSections.planner !== false}
                onValueChange={(val) => setHomeVisibleSections({ ...homeVisibleSections, planner: val })}
                trackColor={{ false: c.surfaceContainerHigh, true: c.primaryTint }}
                thumbColor={homeVisibleSections.planner !== false ? c.primary : c.onSurfaceVariant}
              />
            </View>
          </View>
        </View>
        </KeyboardAvoidingView>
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

  // Debtor modal
  debtorListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  debtorIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  debtorInfo: { flex: 1 },
  debtorNameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  debtorName: { fontSize: FontSize.lg, fontWeight: '600' },
  debtorAmountText: { fontSize: FontSize.sm, marginTop: 4 },
  settledBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  settledBadgeText: { fontSize: FontSize.xs, fontWeight: '700' },
  progressBarBg: {
    height: 6,
    backgroundColor: 'rgba(0,0,0,0.08)',
    borderRadius: 3,
    marginTop: Spacing.sm,
    overflow: 'hidden',
  },
  progressBarFill: { height: 6, borderRadius: 3 },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  detailName: { fontSize: FontSize.xl, fontWeight: '700' },
  detailDesc: { fontSize: FontSize.sm, marginTop: 2 },
  detailAmounts: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
  },
  detailAmountLabel: { fontSize: FontSize.xs, fontWeight: '500' },
  detailAmountValue: { fontSize: FontSize.lg, fontWeight: '700', marginTop: 2 },
  paymentCard: { marginBottom: Spacing.sm, padding: Spacing.md },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paymentAmount: { fontSize: FontSize.lg, fontWeight: '700' },
  paymentNote: { fontSize: FontSize.sm, marginTop: 2 },
  paymentDate: { fontSize: FontSize.sm },
  deleteButton: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderWidth: 1.5,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.lg,
  },
  deleteButtonText: { fontSize: FontSize.md, fontWeight: '600' },
  iconPicker: { marginBottom: Spacing.lg },
  iconOption: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  currencySign: { fontSize: FontSize.lg, fontWeight: '600', marginRight: Spacing.sm },
  amountInput: {
    flex: 1,
    fontSize: FontSize.lg,
    fontWeight: '600',
    paddingVertical: Spacing.md,
  },
  toggleItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  toggleLabel: { fontSize: FontSize.lg, fontWeight: '500' },
});
