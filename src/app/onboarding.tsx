import {
    BorderRadius,
    FontSizes,
    FontWeights,
    Shadows,
    Spacing
} from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
    Dimensions,
    NativeScrollEvent,
    NativeSyntheticEvent,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const ONBOARDING_KEY = "alertiq_seen_onboarding";

const slides = [
  {
    key: "signal",
    eyebrow: "Signal awareness",
    title: "See the city before it becomes a crisis.",
    description:
      "Track weather, traffic, social chatter, and citizen reports in one calm, readable command center.",
    icon: "radio-outline" as const,
    accent: "#06B6D4",
    bullets: ["Live weather", "Traffic anomalies", "Citizen reports"],
  },
  {
    key: "verify",
    eyebrow: "Fast corroboration",
    title: "Verify reports with evidence, not noise.",
    description:
      "Antigravity checks nearby signals, location context, and live conditions before marking a report as trusted.",
    icon: "shield-checkmark-outline" as const,
    accent: "#10B981",
    bullets: ["AI trace log", "Nearby confirmation", "Partial verdicts"],
  },
  {
    key: "act",
    eyebrow: "Action ready",
    title: "Turn a signal into a response plan.",
    description:
      "Move from alert to action with crisis cards, route guidance, and clear response status in a minimal flow.",
    icon: "flash-outline" as const,
    accent: "#F59E0B",
    bullets: ["Map-ready pins", "Response plans", "Simple status updates"],
  },
] as const;

async function markOnboardingComplete() {
  await AsyncStorage.setItem(ONBOARDING_KEY, "1");
}

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isCompleting, setIsCompleting] = useState(false);

  useEffect(() => {
    (async () => {
      const seen = await AsyncStorage.getItem(ONBOARDING_KEY);
      if (seen === "1") {
        router.replace("/(tabs)");
      }
    })();
  }, [router]);

  const activeSlide = slides[activeIndex];

  const stats = useMemo(
    () => [
      { label: "GPS aware", value: "On" },
      { label: "Urdu + English", value: "Yes" },
      { label: "Traceable", value: "Always" },
    ],
    [],
  );

  const completeWithRole = async (role: 'citizen' | 'operator') => {
    if (isCompleting) return;
    setIsCompleting(true);
    try {
      await useAuthStore.getState().setSoftRole(role);
      await markOnboardingComplete();
      router.replace("/(tabs)");
    } finally {
      setIsCompleting(false);
    }
  };

  const goNext = () => {
    if (activeIndex < slides.length - 1) {
      scrollRef.current?.scrollTo({
        x: SCREEN_WIDTH * (activeIndex + 1),
        animated: true,
      });
    }
  };

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setActiveIndex(index);
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top", "bottom"]}
    >
      <View style={styles.backdropCircleTop} />
      <View style={styles.backdropCircleBottom} />

      <View style={styles.topBar}>
        <View>
          <Text style={[styles.brand, { color: colors.textPrimary }]}>
            AlertIQ
          </Text>
          <Text style={[styles.tagline, { color: colors.textSecondary }]}>
            Citizen intelligence, made calm.
          </Text>
        </View>
        <TouchableOpacity onPress={() => completeWithRole('citizen')}>
          <Text style={[styles.skipText, { color: colors.textSecondary }]}>
            Skip
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        style={styles.carousel}
        contentContainerStyle={styles.carouselContent}
      >
        {slides.map((slide) => (
          <View key={slide.key} style={styles.slide}>
            <View
              style={[
                styles.heroCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.heroIconWrap,
                  { backgroundColor: `${slide.accent}1F` },
                ]}
              >
                <Ionicons name={slide.icon} size={28} color={slide.accent} />
              </View>
              <Text style={[styles.eyebrow, { color: slide.accent }]}>
                {slide.eyebrow}
              </Text>
              <Text style={[styles.slideTitle, { color: colors.textPrimary }]}>
                {slide.title}
              </Text>
              <Text
                style={[
                  styles.slideDescription,
                  { color: colors.textSecondary },
                ]}
              >
                {slide.description}
              </Text>

              <View style={styles.bulletRow}>
                {slide.bullets.map((bullet) => (
                  <View
                    key={bullet}
                    style={[
                      styles.bulletChip,
                      {
                        backgroundColor: colors.surfaceElevated,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.bulletText, { color: colors.textPrimary }]}
                    >
                      {bullet}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {slides.map((slide, index) => (
            <View
              key={slide.key}
              style={[
                styles.dot,
                {
                  width: index === activeIndex ? 24 : 8,
                  backgroundColor:
                    index === activeIndex ? activeSlide.accent : colors.border,
                },
              ]}
            />
          ))}
        </View>

        <View
          style={[
            styles.statsCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {stats.map((stat) => (
            <View key={stat.label} style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                {stat.value}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {stat.label}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.actionRow}>
          {activeIndex === slides.length - 1 ? (
            <View style={styles.roleSelectionContainer}>
              <Text style={[styles.roleSelectionTitle, { color: colors.textPrimary }]}>Choose your role to start</Text>
              <View style={styles.roleButtonsRow}>
                <TouchableOpacity
                  style={[
                    styles.roleButton,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => completeWithRole('citizen')}
                  disabled={isCompleting}
                >
                  <Ionicons name="person" size={24} color={colors.textPrimary} />
                  <Text style={[styles.roleButtonText, { color: colors.textPrimary }]}>Citizen</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.roleButton,
                    styles.roleButtonPrimary,
                    { backgroundColor: activeSlide.accent },
                  ]}
                  onPress={() => completeWithRole('operator')}
                  disabled={isCompleting}
                >
                  <Ionicons name="shield-checkmark" size={24} color="#fff" />
                  <Text style={[styles.roleButtonText, { color: '#fff' }]}>Operator</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <TouchableOpacity
                style={[
                  styles.secondaryButton,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
                onPress={goNext}
              >
                <Text
                  style={[
                    styles.secondaryButtonText,
                    { color: colors.textPrimary },
                  ]}
                >
                  Skip info
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  { backgroundColor: activeSlide.accent },
                ]}
                onPress={goNext}
                disabled={isCompleting}
              >
                <Text style={styles.primaryButtonText}>
                  Continue
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color="#fff"
                />
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: "hidden",
  },
  backdropCircleTop: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: "rgba(59,130,246,0.08)",
    top: -90,
    right: -90,
  },
  backdropCircleBottom: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(139,92,246,0.08)",
    bottom: 40,
    left: -90,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  brand: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.heavy,
    letterSpacing: -0.4,
  },
  tagline: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  skipText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  carousel: {
    flex: 1,
  },
  carouselContent: {
    alignItems: "center",
  },
  slide: {
    width: SCREEN_WIDTH,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
  },
  heroCard: {
    minHeight: 420,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    padding: Spacing.xl,
    justifyContent: "center",
    ...Shadows.md,
  },
  heroIconWrap: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.xl,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  eyebrow: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  slideTitle: {
    fontSize: FontSizes.display,
    fontWeight: FontWeights.heavy,
    lineHeight: 40,
    letterSpacing: -0.8,
  },
  slideDescription: {
    fontSize: FontSizes.md,
    lineHeight: 24,
    marginTop: Spacing.md,
  },
  bulletRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  bulletChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
  },
  bulletText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
    gap: Spacing.md,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  statsCard: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  statValue: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
  },
  statLabel: {
    fontSize: FontSizes.xs,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  actionRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  secondaryButton: {
    flex: 1,
    height: 56,
    borderRadius: BorderRadius.round,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  secondaryButtonText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  primaryButton: {
    flex: 1.4,
    height: 56,
    borderRadius: BorderRadius.round,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  primaryButtonText: {
    color: "#fff",
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
  },
  roleSelectionContainer: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.md,
  },
  roleSelectionTitle: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  roleButtonsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
  },
  roleButton: {
    flex: 1,
    height: 72,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  roleButtonPrimary: {
    borderWidth: 0,
  },
  roleButtonText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
  }
});
