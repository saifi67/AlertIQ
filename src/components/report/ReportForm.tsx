/**
 * ReportForm — Multi-step crisis report form
 * Step 1: Text description, Step 2: Category, Step 3: Severity, Step 4: Location
 */

import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ViewStyle,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInRight,
  SlideOutLeft,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import { GradientButton } from '@/components/ui/GradientButton';
import { GlassCard } from '@/components/ui/GlassCard';
import { SeverityBadge } from '@/components/ui/SeverityBadge';
import {
  SeverityLevel,
  SeverityColors,
  SeverityLabels,
  FontSizes,
  FontWeights,
  Fonts,
  Spacing,
  BorderRadius,
} from '@/constants/theme';
import { CrisisTypes, CrisisTypeList } from '@/constants/crisisTypes';

export interface ReportData {
  description: string;
  categoryId: string;
  severity: SeverityLevel;
  location?: {
    latitude: number;
    longitude: number;
    address?: string;
  };
}

interface ReportFormProps {
  onSubmit: (data: ReportData) => void;
  style?: ViewStyle;
}

const TOTAL_STEPS = 4;
const SEVERITY_LEVELS: SeverityLevel[] = ['low', 'medium', 'high', 'critical', 'extreme'];

export function ReportForm({ onSubmit, style }: ReportFormProps) {
  const { colors } = useTheme();
  const [step, setStep] = useState(1);
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [severity, setSeverity] = useState<SeverityLevel>('medium');

  const canProceed = () => {
    switch (step) {
      case 1:
        return description.trim().length >= 10;
      case 2:
        return categoryId !== '';
      case 3:
        return true;
      case 4:
        return true;
      default:
        return false;
    }
  };

  const handleNext = useCallback(() => {
    if (step < TOTAL_STEPS) {
      setStep(step + 1);
    } else {
      onSubmit({
        description,
        categoryId,
        severity,
        location: {
          latitude: 33.6844,
          longitude: 73.0479,
          address: 'Islamabad, Pakistan',
        },
      });
    }
  }, [step, description, categoryId, severity, onSubmit]);

  const handleBack = useCallback(() => {
    if (step > 1) setStep(step - 1);
  }, [step]);

  const renderProgressBar = () => (
    <View style={styles.progressContainer}>
      <View style={styles.progressRow}>
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
          <React.Fragment key={i}>
            <View
              style={[
                styles.progressDot,
                {
                  backgroundColor:
                    i + 1 <= step ? colors.primary : colors.border,
                },
              ]}
            >
              {i + 1 < step ? (
                <Ionicons name="checkmark" size={10} color="#FFFFFF" />
              ) : (
                <Text
                  style={[
                    styles.progressDotText,
                    { color: i + 1 <= step ? '#FFFFFF' : colors.textMuted },
                  ]}
                >
                  {i + 1}
                </Text>
              )}
            </View>
            {i < TOTAL_STEPS - 1 && (
              <View
                style={[
                  styles.progressLine,
                  {
                    backgroundColor:
                      i + 1 < step ? colors.primary : colors.border,
                  },
                ]}
              />
            )}
          </React.Fragment>
        ))}
      </View>
      <View style={styles.progressLabels}>
        {['Description', 'Category', 'Severity', 'Location'].map((label, i) => (
          <Text
            key={i}
            style={[
              styles.progressLabel,
              { color: i + 1 <= step ? colors.textSecondary : colors.textMuted },
            ]}
          >
            {label}
          </Text>
        ))}
      </View>
    </View>
  );

  const renderStep1 = () => (
    <Animated.View entering={FadeIn} key="step1">
      <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>
        Describe the Crisis
      </Text>
      <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
        Write in English or Urdu — اردو یا انگریزی میں لکھیں
      </Text>
      <TextInput
        style={[
          styles.textInput,
          {
            backgroundColor: colors.surfaceElevated,
            color: colors.textPrimary,
            borderColor: colors.border,
          },
        ]}
        placeholder="What is happening? Describe the crisis situation..."
        placeholderTextColor={colors.textMuted}
        multiline
        numberOfLines={6}
        textAlignVertical="top"
        value={description}
        onChangeText={setDescription}
        maxLength={500}
      />
      <Text style={[styles.charCount, { color: colors.textMuted }]}>
        {description.length}/500
      </Text>
    </Animated.View>
  );

  const renderStep2 = () => (
    <Animated.View entering={FadeIn} key="step2">
      <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>
        Select Crisis Category
      </Text>
      <View style={styles.categoryGrid}>
        {CrisisTypeList.map((type) => {
          const isSelected = categoryId === type.id;
          return (
            <Pressable
              key={type.id}
              onPress={() => setCategoryId(type.id)}
              style={[
                styles.categoryItem,
                {
                  backgroundColor: isSelected
                    ? `${colors.primary}20`
                    : colors.surfaceElevated,
                  borderColor: isSelected ? colors.primary : colors.border,
                },
              ]}
            >
              <Ionicons
                name={type.icon as keyof typeof Ionicons.glyphMap}
                size={28}
                color={isSelected ? colors.primary : colors.textSecondary}
              />
              <Text
                style={[
                  styles.categoryLabel,
                  { color: isSelected ? colors.primary : colors.textSecondary },
                ]}
                numberOfLines={1}
              >
                {type.label}
              </Text>
              <Text
                style={[styles.categoryLabelUrdu, { color: colors.textMuted }]}
                numberOfLines={1}
              >
                {type.labelUrdu}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Animated.View>
  );

  const renderStep3 = () => (
    <Animated.View entering={FadeIn} key="step3">
      <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>
        Set Severity Level
      </Text>
      <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
        How urgent is this crisis?
      </Text>
      <View style={styles.severityList}>
        {SEVERITY_LEVELS.map((level) => {
          const isSelected = severity === level;
          const color = SeverityColors[level];
          return (
            <Pressable
              key={level}
              onPress={() => setSeverity(level)}
              style={[
                styles.severityOption,
                {
                  backgroundColor: isSelected ? `${color}15` : 'transparent',
                  borderColor: isSelected ? color : colors.border,
                },
              ]}
            >
              <View style={[styles.severityDot, { backgroundColor: color }]} />
              <View style={styles.severityText}>
                <Text
                  style={[
                    styles.severityName,
                    { color: isSelected ? color : colors.textPrimary },
                  ]}
                >
                  {SeverityLabels[level]}
                </Text>
              </View>
              {isSelected && (
                <Ionicons name="checkmark-circle" size={20} color={color} />
              )}
            </Pressable>
          );
        })}
      </View>
    </Animated.View>
  );

  const renderStep4 = () => (
    <Animated.View entering={FadeIn} key="step4">
      <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>
        Confirm Location
      </Text>
      <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
        Using current location or pin on map
      </Text>

      {/* Location placeholder */}
      <View
        style={[
          styles.mapPlaceholder,
          { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
        ]}
      >
        <Ionicons name="map" size={48} color={colors.textMuted} />
        <Text style={[styles.mapPlaceholderText, { color: colors.textSecondary }]}>
          📍 Islamabad, Pakistan
        </Text>
        <Text style={[styles.mapCoords, { color: colors.textMuted }]}>
          33.6844°N, 73.0479°E
        </Text>
      </View>

      <Pressable
        style={[
          styles.locationBtn,
          { borderColor: colors.primary, backgroundColor: `${colors.primary}10` },
        ]}
      >
        <Ionicons name="locate" size={18} color={colors.primary} />
        <Text style={[styles.locationBtnText, { color: colors.primary }]}>
          Use Current Location
        </Text>
      </Pressable>

      {/* Summary */}
      <GlassCard style={styles.summaryCard}>
        <Text style={[styles.summaryTitle, { color: colors.textMuted }]}>
          REPORT SUMMARY
        </Text>
        <View style={styles.summaryRow}>
          <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Category:</Text>
          <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>
            {CrisisTypes[categoryId]?.label || '—'}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Severity:</Text>
          <SeverityBadge severity={severity} size="sm" />
        </View>
        <View style={styles.summaryRow}>
          <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Description:</Text>
          <Text
            style={[styles.summaryValue, { color: colors.textSecondary }]}
            numberOfLines={2}
          >
            {description || '—'}
          </Text>
        </View>
      </GlassCard>
    </Animated.View>
  );

  return (
    <View style={[styles.container, style]}>
      {renderProgressBar()}

      <ScrollView
        style={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContentInner}
      >
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
      </ScrollView>

      {/* Navigation buttons */}
      <View style={styles.buttonRow}>
        {step > 1 && (
          <Pressable
            onPress={handleBack}
            style={[styles.backBtn, { borderColor: colors.border }]}
          >
            <Ionicons name="arrow-back" size={20} color={colors.textSecondary} />
            <Text style={[styles.backBtnText, { color: colors.textSecondary }]}>
              Back
            </Text>
          </Pressable>
        )}
        <GradientButton
          title={step === TOTAL_STEPS ? 'Submit Report' : 'Next'}
          onPress={handleNext}
          disabled={!canProceed()}
          variant={step === TOTAL_STEPS ? 'success' : 'primary'}
          icon={step === TOTAL_STEPS ? 'send' : undefined}
          iconRight={step < TOTAL_STEPS ? 'arrow-forward' : undefined}
          style={styles.nextBtn}
        />
      </View>
    </View>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progressContainer: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressDotText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
  },
  progressLine: {
    flex: 1,
    height: 2,
    maxWidth: 60,
    borderRadius: 1,
    marginHorizontal: 4,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  progressLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
    textAlign: 'center',
    width: 70,
  },
  scrollContent: {
    flex: 1,
  },
  scrollContentInner: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
  stepTitle: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.bold,
    marginBottom: Spacing.xs,
  },
  stepSubtitle: {
    fontSize: FontSizes.md,
    marginBottom: Spacing.xl,
  },
  // Step 1
  textInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    fontSize: FontSizes.lg,
    minHeight: 150,
    lineHeight: 24,
  },
  charCount: {
    fontSize: FontSizes.xs,
    textAlign: 'right',
    marginTop: Spacing.xs,
    fontFamily: Fonts.mono,
  },
  // Step 2
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  categoryItem: {
    width: (width - Spacing.xl * 2 - Spacing.md * 3) / 4,
    minWidth: 72,
    aspectRatio: 0.85,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.sm,
  },
  categoryLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
  categoryLabelUrdu: {
    fontSize: FontSizes.xs,
    textAlign: 'center',
    marginTop: 1,
  },
  // Step 3
  severityList: {
    gap: Spacing.md,
  },
  severityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
  },
  severityDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: Spacing.md,
  },
  severityText: {
    flex: 1,
  },
  severityName: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  // Step 4
  mapPlaceholder: {
    height: 180,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  mapPlaceholderText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
    marginTop: Spacing.sm,
  },
  mapCoords: {
    fontSize: FontSizes.xs,
    fontFamily: Fonts.mono,
    marginTop: Spacing.xs,
  },
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  locationBtnText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.semibold,
  },
  summaryCard: {
    marginBottom: Spacing.lg,
  },
  summaryTitle: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 1,
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  summaryLabel: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    width: 80,
  },
  summaryValue: {
    fontSize: FontSizes.sm,
    flex: 1,
  },
  // Buttons
  buttonRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    gap: Spacing.md,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: Spacing.xs,
  },
  backBtnText: {
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
  },
  nextBtn: {
    flex: 1,
  },
});
