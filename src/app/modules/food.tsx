import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { PORTION_PRESETS } from '@/constants/defaults';
import { ModuleHeader } from '@/components/ui/ModuleHeader';
import {
  Card,
  Chip,
  EmptyState,
  PrimaryButton,
  ScreenContainer,
  SectionTitle,
  ThemedInput,
} from '@/components/ui/Primitives';
import { answerPersonalQuestion } from '@/features/insights/insightEngine';
import { getTranslations } from '@/localization/translations';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';
import { FoodItem, MealLog, MealType } from '@/types';
import { sumMealMacros } from '@/utils/calculations';
import { estimateNutritionFromFoodName } from '@/utils/foodEstimator';

const MEAL_SLOTS: { key: MealType; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'evening', label: 'Evening' },
  { key: 'dinner', label: 'Dinner' },
];

export default function FoodTrackerScreen() {
  const { theme } = useMyAITheme();
  const c = theme.colors;

  const profile = useMyAIStore((s) => s.profile);
  const todayKey = useMyAIStore((s) => s.todayKey);
  const todayWaterMl = useMyAIStore((s) => s.todayWaterMl);
  const yesterdayWaterMl = useMyAIStore((s) => s.yesterdayWaterMl);
  const weeklyHydration = useMyAIStore((s) => s.weeklyHydration);
  const foodItems = useMyAIStore((s) => s.foodItems);
  const todayMeals = useMyAIStore((s) => s.todayMeals);
  const weekMeals = useMyAIStore((s) => s.weekMeals);
  const weightLogs = useMyAIStore((s) => s.weightLogs);
  const medicinesToday = useMyAIStore((s) => s.medicinesToday);
  const medicineHistory = useMyAIStore((s) => s.medicineHistory);
  const sleepLogs = useMyAIStore((s) => s.sleepLogs);
  const todayMovement = useMyAIStore((s) => s.todayMovement);
  const habitsToday = useMyAIStore((s) => s.habitsToday);
  const tasks = useMyAIStore((s) => s.tasks);

  const logFoodItem = useMyAIStore((s) => s.logFoodItem);
  const logCustomFood = useMyAIStore((s) => s.logCustomFood);
  const updateMealLog = useMyAIStore((s) => s.updateMealLog);
  const deleteMealLog = useMyAIStore((s) => s.deleteMealLog);
  const toggleFavoriteFood = useMyAIStore((s) => s.toggleFavoriteFood);
  const repeatMeal = useMyAIStore((s) => s.repeatMeal);

  const t = getTranslations(profile?.language ?? 'tanglish');

  const [activeMealType, setActiveMealType] = useState<MealType>('breakfast');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'recommended' | 'favorites' | 'recent' | 'all'>(
    'recommended'
  );
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [portionLabel, setPortionLabel] = useState('1 serving');
  const [quantityText, setQuantityText] = useState('1');
  const [isHomemade, setIsHomemade] = useState(true);
  const [mealNotes, setMealNotes] = useState('');

  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customPortion, setCustomPortion] = useState('1 serving');
  const [customHomemade, setCustomHomemade] = useState(true);
  const [showManualMacroOverride, setShowManualMacroOverride] = useState(false);
  const [manualCal, setManualCal] = useState('');
  const [manualCarbs, setManualCarbs] = useState('');
  const [manualProtein, setManualProtein] = useState('');
  const [manualFat, setManualFat] = useState('');
  const [manualFiber, setManualFiber] = useState('');
  const [saveToLib, setSaveToLib] = useState(true);

  const autoEstimated = useMemo(
    () => estimateNutritionFromFoodName(customName, customPortion, customHomemade),
    [customName, customPortion, customHomemade]
  );

  const [editingLog, setEditingLog] = useState<MealLog | null>(null);
  const [editQty, setEditQty] = useState('1');
  const [editCal, setEditCal] = useState('0');
  const [editNotes, setEditNotes] = useState('');

  const [qaReply, setQaReply] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const macros = useMemo(() => sumMealMacros(todayMeals), [todayMeals]);

  const filteredFoods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return foodItems.filter((item) => {
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.nameTanglish?.toLowerCase().includes(q) ?? false);
      if (!matchesSearch) return false;
      if (filterMode === 'favorites') return item.isFavorite;
      if (filterMode === 'recent') return item.useCount > 0;
      if (filterMode === 'recommended') {
        return item.category === activeMealType || item.category === 'any';
      }
      return true;
    });
  }, [foodItems, searchQuery, filterMode, activeMealType]);

  const openQuickLogSheet = (item: FoodItem) => {
    setSelectedFood(item);
    setPortionLabel(item.defaultPortionLabel);
    setQuantityText('1');
    setIsHomemade(item.isHomemade);
    setMealNotes('');
  };

  const handleConfirmFoodLog = async () => {
    if (!selectedFood) return;
    const qty = Number.parseFloat(quantityText) || 1;
    await logFoodItem({
      food: selectedFood,
      mealType: activeMealType,
      portionLabel,
      quantity: qty,
      isHomemade,
      notes: mealNotes,
    });
    setSelectedFood(null);
    setBannerMsg(`Added ${selectedFood.name} to ${activeMealType}.`);
  };

  const handleRepeatPrevious = async () => {
    const count = await repeatMeal(activeMealType);
    setBannerMsg(
      count > 0
        ? `Repeated ${count} item(s) from your previous ${activeMealType}.`
        : `No previous ${activeMealType} log found to repeat yet.`
    );
  };

  const handleSaveCustomFood = async () => {
    if (!customName.trim()) return;
    const cal =
      showManualMacroOverride && manualCal.trim()
        ? Number.parseFloat(manualCal) || autoEstimated.caloriesEst
        : autoEstimated.caloriesEst;
    const carbs =
      showManualMacroOverride && manualCarbs.trim()
        ? Number.parseFloat(manualCarbs) || autoEstimated.carbsGEst
        : autoEstimated.carbsGEst;
    const protein =
      showManualMacroOverride && manualProtein.trim()
        ? Number.parseFloat(manualProtein) || autoEstimated.proteinGEst
        : autoEstimated.proteinGEst;
    const fat =
      showManualMacroOverride && manualFat.trim()
        ? Number.parseFloat(manualFat) || autoEstimated.fatGEst
        : autoEstimated.fatGEst;
    const fiber =
      showManualMacroOverride && manualFiber.trim()
        ? Number.parseFloat(manualFiber) || autoEstimated.fiberGEst
        : autoEstimated.fiberGEst;

    await logCustomFood({
      foodName: customName,
      mealType: activeMealType,
      portionLabel: customPortion,
      quantity: 1,
      caloriesEst: cal,
      carbsGEst: carbs,
      proteinGEst: protein,
      fatGEst: fat,
      fiberGEst: fiber,
      isHomemade: customHomemade,
      saveToLibrary: saveToLib,
    });
    setCustomModalOpen(false);
    setCustomName('');
    setShowManualMacroOverride(false);
    setManualCal('');
    setManualCarbs('');
    setManualProtein('');
    setManualFat('');
    setManualFiber('');
    setBannerMsg(`Added ${customName.trim()} (~${cal} kcal est.).`);
  };

  const handleAskFoodQuestion = (q: string) => {
    if (!profile) return;
    const answer = answerPersonalQuestion(q, {
      profile,
      todayKey,
      todayWaterMl,
      yesterdayWaterMl,
      todayMeals,
      weekMeals,
      weightLogs,
      medicinesToday,
      medicineHistoryCount: medicineHistory.length,
      sleepLogs,
      todayMovement,
      habitsToday,
      tasks,
      weeklyWaterTotalMl: weeklyHydration.reduce((a, b) => a + b.totalMl, 0),
      weeklyWaterDaysLogged: weeklyHydration.filter((d) => d.totalMl > 0).length,
      medicineHistorySummary: [],
    });
    setQaReply(answer);
  };

  const openEditLog = (log: MealLog) => {
    setEditingLog(log);
    setEditQty(String(log.quantity));
    setEditCal(String(log.caloriesEst));
    setEditNotes(log.notes ?? '');
  };

  const handleSaveEditLog = async () => {
    if (!editingLog) return;
    const qty = Number.parseFloat(editQty) || 1;
    const cal = Number.parseFloat(editCal) || editingLog.caloriesEst;
    await updateMealLog(editingLog.id, {
      quantity: qty,
      caloriesEst: cal,
      notes: editNotes.trim() || null,
    });
    setEditingLog(null);
  };

  return (
    <ScreenContainer>
      <ModuleHeader
        title="Food & Nutrition"
        subtitle="Quick Indian meal logging — values are household estimates"
        rightNode={
          <PrimaryButton
            label="+ Custom"
            compact
            onPress={() => setCustomModalOpen(true)}
          />
        }
      />

      {bannerMsg ? (
        <View style={[styles.banner, { backgroundColor: c.primarySoft, borderColor: c.primary }]}>
          <Text style={[styles.bannerText, { color: c.text }]}>{bannerMsg}</Text>
        </View>
      ) : null}

      {/* Daily Summary Card */}
      <Card elevated>
        <SectionTitle
          title="Today's Estimated Intake"
          subtitle={t.common.estimateNotice}
        />
        <View style={styles.macroRow}>
          <View style={[styles.macroBox, { backgroundColor: c.foodSoft }]}>
            <Text style={[styles.macroNum, { color: c.text }]}>~{macros.caloriesEst}</Text>
            <Text style={[styles.macroLbl, { color: c.textSecondary }]}>kcal est.</Text>
          </View>
          <View style={[styles.macroBox, { backgroundColor: c.backgroundSecondary }]}>
            <Text style={[styles.macroNum, { color: c.text }]}>{macros.carbsGEst}g</Text>
            <Text style={[styles.macroLbl, { color: c.textSecondary }]}>Carbs</Text>
          </View>
          <View style={[styles.macroBox, { backgroundColor: c.backgroundSecondary }]}>
            <Text style={[styles.macroNum, { color: c.text }]}>{macros.proteinGEst}g</Text>
            <Text style={[styles.macroLbl, { color: c.textSecondary }]}>Protein</Text>
          </View>
          <View style={[styles.macroBox, { backgroundColor: c.backgroundSecondary }]}>
            <Text style={[styles.macroNum, { color: c.text }]}>{macros.fatGEst}g</Text>
            <Text style={[styles.macroLbl, { color: c.textSecondary }]}>Fat</Text>
          </View>
          <View style={[styles.macroBox, { backgroundColor: c.backgroundSecondary }]}>
            <Text style={[styles.macroNum, { color: c.text }]}>{macros.fiberGEst}g</Text>
            <Text style={[styles.macroLbl, { color: c.textSecondary }]}>Fiber</Text>
          </View>
        </View>
      </Card>

      {/* Step 1: Select Meal */}
      <Card>
        <SectionTitle
          title="1. Select Meal & Quick Pick"
          rightAction={
            <Pressable onPress={handleRepeatPrevious}>
              <Text style={[styles.repeatText, { color: c.primary }]}>Repeat Previous</Text>
            </Pressable>
          }
        />
        <View style={styles.chipRow}>
          {MEAL_SLOTS.map((slot) => (
            <Chip
              key={slot.key}
              label={slot.label}
              selected={activeMealType === slot.key}
              onPress={() => setActiveMealType(slot.key)}
            />
          ))}
        </View>

        <View style={styles.spacer} />
        <ThemedInput
          placeholder="Search idli, dosa, chapathi, sambar, fish..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        <View style={styles.chipRow}>
          <Chip
            label={MEAL_SLOTS.find((m) => m.key === activeMealType)?.label ?? 'Meal'}
            selected={filterMode === 'recommended'}
            onPress={() => setFilterMode('recommended')}
          />
          <Chip
            label="Favorites"
            selected={filterMode === 'favorites'}
            onPress={() => setFilterMode('favorites')}
          />
          <Chip
            label="Recents"
            selected={filterMode === 'recent'}
            onPress={() => setFilterMode('recent')}
          />
          <Chip
            label="All Foods"
            selected={filterMode === 'all'}
            onPress={() => setFilterMode('all')}
          />
        </View>

        <View style={styles.foodList}>
          {filteredFoods.slice(0, 18).map((item) => (
            <Pressable
              key={item.id}
              onPress={() => openQuickLogSheet(item)}
              style={[styles.foodRow, { backgroundColor: c.backgroundSecondary }]}
            >
              <View style={styles.foodInfo}>
                <Text style={[styles.foodName, { color: c.text }]}>{item.name}</Text>
                <Text style={[styles.foodMeta, { color: c.textSecondary }]}>
                  {item.defaultPortionLabel} • ~{item.caloriesEst} kcal •{' '}
                  {item.isHomemade ? t.common.homemade : t.common.outsideFood}
                </Text>
              </View>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  toggleFavoriteFood(item.id);
                }}
                hitSlop={8}
              >
                <Ionicons
                  name={item.isFavorite ? 'heart' : 'heart-outline'}
                  size={20}
                  color={item.isFavorite ? c.cycle : c.textMuted}
                />
              </Pressable>
            </Pressable>
          ))}
        </View>
      </Card>

      {/* Today's Logged Meals */}
      <Card>
        <SectionTitle
          title="Today's Food Log"
          subtitle={`${todayMeals.length} entries recorded`}
        />
        {todayMeals.length === 0 ? (
          <View style={styles.spacer}>
            <EmptyState title="No meals logged yet" message={t.common.emptyStateGentle} />
          </View>
        ) : (
          <View style={styles.foodList}>
            {todayMeals.map((log) => (
              <View
                key={log.id}
                style={[styles.logRow, { backgroundColor: c.backgroundSecondary }]}
              >
                <View style={styles.foodInfo}>
                  <Text style={[styles.foodName, { color: c.text }]}>
                    {log.foodName} ({log.quantity} × {log.portionLabel})
                  </Text>
                  <Text style={[styles.foodMeta, { color: c.textSecondary }]}>
                    {log.mealType.toUpperCase()} • ~{Math.round(log.caloriesEst)} kcal •{' '}
                    {log.isHomemade ? t.common.homemade : t.common.outsideFood}
                  </Text>
                  {log.notes ? (
                    <Text style={[styles.logNotes, { color: c.textMuted }]}>{log.notes}</Text>
                  ) : null}
                </View>
                <View style={styles.rowActions}>
                  <Pressable onPress={() => openEditLog(log)} hitSlop={8}>
                    <Ionicons name="create-outline" size={18} color={c.primary} />
                  </Pressable>
                  <Pressable onPress={() => deleteMealLog(log.id)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={18} color={c.danger} />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </Card>

      {/* On-demand balanced food Q&A */}
      <Card>
        <SectionTitle
          title="Gentle Food Check-in"
          subtitle="Grounded in your logged meals only"
        />
        <View style={styles.qaBtnCol}>
          <PrimaryButton
            label="How was my food today?"
            variant="secondary"
            compact
            onPress={() => handleAskFoodQuestion('How was my food today?')}
          />
          <PrimaryButton
            label="What can I eat tomorrow to make my meals more balanced?"
            variant="secondary"
            compact
            onPress={() =>
              handleAskFoodQuestion('What can I eat tomorrow to make my meals more balanced?')
            }
          />
        </View>
        {qaReply ? (
          <View style={[styles.qaBox, { backgroundColor: c.backgroundSecondary }]}>
            <Text style={[styles.qaText, { color: c.text }]}>{qaReply}</Text>
          </View>
        ) : null}
      </Card>

      {/* Quick Portion Log Modal */}
      <Modal
        visible={Boolean(selectedFood)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedFood(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.modalTitle, { color: c.text }]}>
              {selectedFood?.name} ({activeMealType})
            </Text>
            <Text style={[styles.foodMeta, { color: c.textSecondary }]}>
              Est. ~{selectedFood?.caloriesEst} kcal per {selectedFood?.defaultPortionLabel}
            </Text>

            <View style={styles.chipRow}>
              {PORTION_PRESETS.map((p) => (
                <Chip
                  key={p.label}
                  label={p.label}
                  selected={portionLabel === p.label}
                  onPress={() => {
                    setPortionLabel(p.label);
                    setQuantityText(String(p.multiplier));
                  }}
                />
              ))}
            </View>

            <ThemedInput
              label="Quantity Multiplier"
              keyboardType="decimal-pad"
              value={quantityText}
              onChangeText={setQuantityText}
            />

            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: c.text }]}>
                {isHomemade ? t.common.homemade : t.common.outsideFood}
              </Text>
              <Switch value={isHomemade} onValueChange={setIsHomemade} />
            </View>

            <ThemedInput
              label="Meal Notes (optional)"
              placeholder="e.g. with extra sambar"
              value={mealNotes}
              onChangeText={setMealNotes}
            />

            <View style={styles.modalBtns}>
              <PrimaryButton
                label="Cancel"
                variant="ghost"
                onPress={() => setSelectedFood(null)}
                style={styles.flexOne}
              />
              <PrimaryButton
                label="Save Entry"
                onPress={handleConfirmFoodLog}
                style={styles.flexOne}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Custom Food Modal (Auto-Calculated Nutrition) */}
      <Modal
        visible={customModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCustomModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.modalTitle, { color: c.text }]}>Add Custom Food</Text>
            <Text style={[styles.foodMeta, { color: c.textSecondary }]}>
              Just type the food name — calories & macros auto-estimate for you!
            </Text>
            <ThemedInput
              label="Food Name"
              value={customName}
              onChangeText={setCustomName}
              placeholder="e.g. Paneer Butter Masala, Egg Omelette, Poha"
            />
            <View style={styles.chipRow}>
              {PORTION_PRESETS.map((p) => (
                <Chip
                  key={`cust-${p.label}`}
                  label={p.label}
                  selected={customPortion === p.label}
                  onPress={() => setCustomPortion(p.label)}
                />
              ))}
            </View>
            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: c.text }]}>
                {customHomemade ? t.common.homemade : t.common.outsideFood}
              </Text>
              <Switch value={customHomemade} onValueChange={setCustomHomemade} />
            </View>

            <View style={[styles.autoPreviewBox, { backgroundColor: c.foodSoft, borderColor: c.borderSubtle }]}>
              <Text style={[styles.autoPreviewTitle, { color: c.food }]}>
                Auto-Estimated Nutrition ({customPortion})
              </Text>
              <Text style={[styles.autoPreviewNums, { color: c.text }]}>
                ~{autoEstimated.caloriesEst} kcal • C {autoEstimated.carbsGEst}g • P {autoEstimated.proteinGEst}g • F {autoEstimated.fatGEst}g • Fiber {autoEstimated.fiberGEst}g
              </Text>
            </View>

            <Pressable onPress={() => setShowManualMacroOverride((prev) => !prev)}>
              <Text style={[styles.repeatText, { color: c.primary }]}>
                {showManualMacroOverride
                  ? 'Hide manual adjustment'
                  : 'Fine-tune numbers manually (optional)'}
              </Text>
            </Pressable>

            {showManualMacroOverride && (
              <>
                <View style={styles.twoCol}>
                  <View style={styles.flexOne}>
                    <ThemedInput
                      label="Calories"
                      keyboardType="numeric"
                      value={manualCal}
                      onChangeText={setManualCal}
                      placeholder={String(autoEstimated.caloriesEst)}
                    />
                  </View>
                  <View style={styles.flexOne}>
                    <ThemedInput
                      label="Carbs (g)"
                      keyboardType="numeric"
                      value={manualCarbs}
                      onChangeText={setManualCarbs}
                      placeholder={String(autoEstimated.carbsGEst)}
                    />
                  </View>
                </View>
                <View style={styles.twoCol}>
                  <View style={styles.flexOne}>
                    <ThemedInput
                      label="Protein (g)"
                      keyboardType="numeric"
                      value={manualProtein}
                      onChangeText={setManualProtein}
                      placeholder={String(autoEstimated.proteinGEst)}
                    />
                  </View>
                  <View style={styles.flexOne}>
                    <ThemedInput
                      label="Fat (g)"
                      keyboardType="numeric"
                      value={manualFat}
                      onChangeText={setManualFat}
                      placeholder={String(autoEstimated.fatGEst)}
                    />
                  </View>
                  <View style={styles.flexOne}>
                    <ThemedInput
                      label="Fiber (g)"
                      keyboardType="numeric"
                      value={manualFiber}
                      onChangeText={setManualFiber}
                      placeholder={String(autoEstimated.fiberGEst)}
                    />
                  </View>
                </View>
              </>
            )}

            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: c.text }]}>
                Save to food library for quick reuse
              </Text>
              <Switch value={saveToLib} onValueChange={setSaveToLib} />
            </View>
            <View style={styles.modalBtns}>
              <PrimaryButton
                label="Cancel"
                variant="ghost"
                onPress={() => setCustomModalOpen(false)}
                style={styles.flexOne}
              />
              <PrimaryButton
                label="Save & Log"
                onPress={handleSaveCustomFood}
                style={styles.flexOne}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Meal Log Modal */}
      <Modal
        visible={Boolean(editingLog)}
        transparent
        animationType="slide"
        onRequestClose={() => setEditingLog(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.modalTitle, { color: c.text }]}>
              Edit {editingLog?.foodName}
            </Text>
            <ThemedInput
              label="Quantity"
              keyboardType="decimal-pad"
              value={editQty}
              onChangeText={setEditQty}
            />
            <ThemedInput
              label="Estimated Calories"
              keyboardType="numeric"
              value={editCal}
              onChangeText={setEditCal}
            />
            <ThemedInput label="Notes" value={editNotes} onChangeText={setEditNotes} />
            <View style={styles.modalBtns}>
              <PrimaryButton
                label="Cancel"
                variant="ghost"
                onPress={() => setEditingLog(null)}
                style={styles.flexOne}
              />
              <PrimaryButton
                label="Update"
                onPress={handleSaveEditLog}
                style={styles.flexOne}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  banner: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  bannerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  macroRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 12,
  },
  macroBox: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 12,
    alignItems: 'center',
  },
  macroNum: {
    fontSize: 14,
    fontWeight: '800',
  },
  macroLbl: {
    fontSize: 10,
    marginTop: 2,
  },
  repeatText: {
    fontSize: 13,
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  spacer: {
    height: 10,
  },
  foodList: {
    gap: 8,
    marginTop: 12,
  },
  foodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    gap: 10,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    gap: 10,
  },
  foodInfo: {
    flex: 1,
    gap: 2,
  },
  foodName: {
    fontSize: 14,
    fontWeight: '700',
  },
  foodMeta: {
    fontSize: 12,
  },
  logNotes: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  rowActions: {
    flexDirection: 'row',
    gap: 12,
  },
  qaBtnCol: {
    gap: 8,
    marginTop: 10,
  },
  qaBox: {
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
  },
  qaText: {
    fontSize: 13,
    lineHeight: 20,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderWidth: 1,
    gap: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  flexOne: {
    flex: 1,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 8,
  },
  autoPreviewBox: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  autoPreviewTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  autoPreviewNums: {
    fontSize: 13,
    fontWeight: '700',
  },
});
