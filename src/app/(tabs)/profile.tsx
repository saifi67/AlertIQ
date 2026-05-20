/**
 * Profile Screen — User Settings & App Info
 */

import {
    BorderRadius,
    FontSizes,
    FontWeights,
    Spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { GEMINI_API_KEY, GEMINI_MODEL } from "@/services/api/config";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuthStore } from "@/store/authStore";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const ONBOARDING_KEY = "alertiq_seen_onboarding";

export default function ProfileScreen() {
  const { colors } = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const router = useRouter();
  const { profile, setSoftRole } = useAuthStore();
  const [notifications, setNotifications] = useState(true);
  const [autoAnalysis, setAutoAnalysis] = useState(true);
  const [mockMode, setMockMode] = useState(true);
  const [language, setLanguage] = useState<"en" | "ur">("en");

  const currentRole = profile?.role || 'operator';
  const roleTitle = currentRole === 'operator' ? 'CIRO Operator' : 'Citizen Reporter';
  const roleSubtitle = currentRole === 'operator' ? 'Crisis Response Coordinator' : 'Local Community Member';

  const obscuredKey = GEMINI_API_KEY
    ? `${GEMINI_API_KEY.substring(0, 8)}...${GEMINI_API_KEY.substring(GEMINI_API_KEY.length - 4)}`
    : "Not Set";

  const replayOnboarding = async () => {
    await AsyncStorage.removeItem(ONBOARDING_KEY);
    router.replace("/onboarding");
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top", "bottom", "left", "right"]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: tabBarHeight + Spacing.xl }}
      >
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            Settings
          </Text>
          <Text
            style={[styles.headerSubtitle, { color: colors.textSecondary }]}
          >
            Minimal controls for a calmer response workflow
          </Text>
        </View>

        <View
          style={[
            styles.userCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View
            style={[styles.avatar, { backgroundColor: colors.primaryGlow }]}
          >
            <Ionicons name="person" size={32} color={colors.primary} />
          </View>
          <View style={styles.userInfo}>
            <Text style={[styles.userName, { color: colors.textPrimary }]}>
              {roleTitle}
            </Text>
            <Text style={[styles.userRole, { color: colors.textSecondary }]}>
              {roleSubtitle}
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.editButton,
              { backgroundColor: colors.surfaceElevated },
            ]}
          >
            <Ionicons name="pencil" size={16} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            API CONFIGURATION
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <SettingRow
              icon="sparkles"
              iconColor="#F59E0B"
              label="Gemini Model"
              value={GEMINI_MODEL}
              colors={colors}
            />
            <Divider colors={colors} />
            <SettingRow
              icon="key"
              iconColor="#10B981"
              label="API Key"
              value={obscuredKey}
              colors={colors}
            />
            <Divider colors={colors} />
            <SettingToggle
              icon="flask"
              iconColor="#8B5CF6"
              label="Mock Data Mode"
              description="Use simulated data instead of live APIs"
              value={mockMode}
              onToggle={setMockMode}
              colors={colors}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            NOTIFICATIONS
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <SettingToggle
              icon="notifications"
              iconColor="#EF4444"
              label="Crisis Alerts"
              description="Receive push notifications for active crises"
              value={notifications}
              onToggle={setNotifications}
              colors={colors}
            />
            <Divider colors={colors} />
            <SettingToggle
              icon="analytics"
              iconColor="#3B82F6"
              label="Auto Analysis"
              description="Automatically run pipeline on new signals"
              value={autoAnalysis}
              onToggle={setAutoAnalysis}
              colors={colors}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            ACCOUNT ROLE
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.langOption,
                currentRole === "operator" && { backgroundColor: colors.primaryGlow },
              ]}
              onPress={async () => {
                await setSoftRole("operator");
                router.replace("/(tabs)");
              }}
            >
              <Text style={[styles.langText, { color: colors.textPrimary }]}>
                Command Operator
              </Text>
              {currentRole === "operator" && (
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={colors.primary}
                />
              )}
            </TouchableOpacity>
            <Divider colors={colors} />
            <TouchableOpacity
              style={[
                styles.langOption,
                currentRole === "citizen" && { backgroundColor: colors.primaryGlow },
              ]}
              onPress={async () => {
                await setSoftRole("citizen");
                router.replace("/(tabs)/map");
              }}
            >
              <Text style={[styles.langText, { color: colors.textPrimary }]}>
                Citizen Reporter
              </Text>
              {currentRole === "citizen" && (
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={colors.primary}
                />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            LANGUAGE / زبان
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.langOption,
                language === "en" && { backgroundColor: colors.primaryGlow },
              ]}
              onPress={() => setLanguage("en")}
            >
              <Text style={[styles.langText, { color: colors.textPrimary }]}>
                English
              </Text>
              {language === "en" && (
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={colors.primary}
                />
              )}
            </TouchableOpacity>
            <Divider colors={colors} />
            <TouchableOpacity
              style={[
                styles.langOption,
                language === "ur" && { backgroundColor: colors.primaryGlow },
              ]}
              onPress={() => setLanguage("ur")}
            >
              <Text style={[styles.langText, { color: colors.textPrimary }]}>
                اردو / Urdu
              </Text>
              {language === "ur" && (
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={colors.primary}
                />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            DATA SOURCES
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <SettingRow
              icon="rainy"
              iconColor="#06B6D4"
              label="Weather API"
              value="Connected ✓"
              colors={colors}
              valueColor="#10B981"
            />
            <Divider colors={colors} />
            <SettingRow
              icon="car"
              iconColor="#F59E0B"
              label="Traffic API"
              value="Connected ✓"
              colors={colors}
              valueColor="#10B981"
            />
            <Divider colors={colors} />
            <SettingRow
              icon="logo-reddit"
              iconColor="#FF4500"
              label="Reddit API"
              value="Mock Mode"
              colors={colors}
              valueColor="#F59E0B"
            />
            <Divider colors={colors} />
            <SettingRow
              icon="medkit"
              iconColor="#EF4444"
              label="Emergency API"
              value="Simulated"
              colors={colors}
              valueColor="#8B5CF6"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            MAP REGION
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <SettingRow
              icon="location"
              iconColor="#3B82F6"
              label="Default Region"
              value="Islamabad/Rawalpindi"
              colors={colors}
            />
            <Divider colors={colors} />
            <SettingRow
              icon="navigate"
              iconColor="#10B981"
              label="Coordinates"
              value="33.68°N, 73.04°E"
              colors={colors}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            ABOUT
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <SettingRow
              icon="shield-checkmark"
              iconColor="#3B82F6"
              label="App Version"
              value="1.0.0"
              colors={colors}
            />
            <Divider colors={colors} />
            <SettingRow
              icon="hardware-chip"
              iconColor="#8B5CF6"
              label="Powered By"
              value="Google Antigravity"
              colors={colors}
            />
            <Divider colors={colors} />
            <SettingRow
              icon="code-slash"
              iconColor="#10B981"
              label="Architecture"
              value="Multi-Agent CIRO"
              colors={colors}
            />
            <Divider colors={colors} />
            <TouchableOpacity
              style={styles.replayRow}
              onPress={replayOnboarding}
            >
              <View
                style={[
                  styles.settingIcon,
                  { backgroundColor: colors.primaryGlow },
                ]}
              >
                <Ionicons
                  name="play-outline"
                  size={18}
                  color={colors.primary}
                />
              </View>
              <View style={styles.toggleInfo}>
                <Text
                  style={[styles.settingLabel, { color: colors.textPrimary }]}
                >
                  Replay onboarding
                </Text>
                <Text style={[styles.toggleDesc, { color: colors.textMuted }]}>
                  Review the intro flow again anytime
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingRow({
  icon,
  iconColor,
  label,
  value,
  colors,
  valueColor,
}: {
  icon: string;
  iconColor: string;
  label: string;
  value: string;
  colors: any;
  valueColor?: string;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={[styles.settingIcon, { backgroundColor: iconColor + "15" }]}>
        <Ionicons name={icon as any} size={18} color={iconColor} />
      </View>
      <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
        {label}
      </Text>
      <Text
        style={[styles.settingValue, { color: valueColor || colors.textMuted }]}
      >
        {value}
      </Text>
    </View>
  );
}

function SettingToggle({
  icon,
  iconColor,
  label,
  description,
  value,
  onToggle,
  colors,
}: {
  icon: string;
  iconColor: string;
  label: string;
  description: string;
  value: boolean;
  onToggle: (v: boolean) => void;
  colors: any;
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={[styles.settingIcon, { backgroundColor: iconColor + "15" }]}>
        <Ionicons name={icon as any} size={18} color={iconColor} />
      </View>
      <View style={styles.toggleInfo}>
        <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>
          {label}
        </Text>
        <Text style={[styles.toggleDesc, { color: colors.textMuted }]}>
          {description}
        </Text>
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{
          false: colors.surfaceElevated,
          true: colors.primary + "40",
        }}
        thumbColor={value ? colors.primary : colors.textMuted}
      />
    </View>
  );
}

function Divider({ colors }: { colors: any }) {
  return <View style={[styles.divider, { backgroundColor: colors.border }]} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  headerTitle: {
    fontSize: FontSizes.hero,
    fontWeight: FontWeights.heavy,
  },
  headerSubtitle: {
    fontSize: FontSizes.sm,
    marginTop: 4,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: Spacing.xl,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  userInfo: { flex: 1 },
  userName: {
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.bold,
  },
  userRole: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  section: {
    marginTop: Spacing.xxl,
    paddingHorizontal: Spacing.xl,
  },
  sectionTitle: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  card: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  settingIcon: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  settingLabel: {
    flex: 1,
    fontSize: FontSizes.md,
    fontWeight: FontWeights.medium,
  },
  settingValue: {
    fontSize: FontSizes.sm,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  toggleInfo: { flex: 1 },
  toggleDesc: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginLeft: Spacing.lg + 32 + Spacing.md,
  },
  langOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
  },
  langText: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.medium,
  },
  replayRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    gap: Spacing.md,
  },
});
