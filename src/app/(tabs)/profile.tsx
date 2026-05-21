/**
 * Profile Screen — AlertIQ User Settings
 * Clean, professional UI with operator password protection
 */

import {
  BorderRadius,
  FontSizes,
  FontWeights,
  Spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useAuthStore, verifyOperatorPassword, OPERATOR_PASSWORD } from "@/store/authStore";
import { useReportStore } from "@/store/reportStore";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const ONBOARDING_KEY = "alertiq_seen_onboarding";

const PAKISTAN_CITIES = [
  { name: "Islamabad", latitude: 33.6844, longitude: 73.0479 },
  { name: "Rawalpindi", latitude: 33.5651, longitude: 73.0169 },
  { name: "Karachi", latitude: 24.8607, longitude: 67.0011 },
  { name: "Lahore", latitude: 31.5204, longitude: 74.3587 },
  { name: "Peshawar", latitude: 34.0151, longitude: 71.5249 },
  { name: "Quetta", latitude: 30.1798, longitude: 66.9750 },
  { name: "Multan", latitude: 30.1575, longitude: 71.5249 },
  { name: "Faisalabad", latitude: 31.4504, longitude: 73.1350 },
];

export default function ProfileScreen() {
  const { colors, isDark } = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const router = useRouter();
  const { profile, setSoftRole, setDefaultLocation, defaultLocation, logout } = useAuthStore();
  const reports = useReportStore((s) => s.reports);

  const [notifications, setNotifications] = useState(true);
  const [operatorModalVisible, setOperatorModalVisible] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const currentRole = profile?.role || "citizen";
  const isOperator = currentRole === "operator";
  const userEmail = profile?.email || (isOperator ? "operator@alertiq.pk" : "citizen@alertiq.pk");
  const userName = profile?.displayName || (isOperator ? "Command Operator" : "Citizen Reporter");
  const userReports = reports.filter((r) => !r.isMocked);

  const handleSwitchToOperator = () => {
    setPasswordInput("");
    setPasswordError("");
    setOperatorModalVisible(true);
  };

  const handleConfirmPassword = () => {
    if (verifyOperatorPassword(passwordInput)) {
      setOperatorModalVisible(false);
      setSoftRole("operator");
      setPasswordInput("");
    } else {
      setPasswordError("Incorrect password. Try: AlertIQ2024!");
    }
  };

  const handleSwitchToCitizen = () => {
    Alert.alert("Switch to Citizen", "You will lose operator access until you re-enter the password.", [
      { text: "Cancel", style: "cancel" },
      { text: "Switch", style: "destructive", onPress: () => setSoftRole("citizen") },
    ]);
  };

  const handleResetOnboarding = async () => {
    await AsyncStorage.removeItem(ONBOARDING_KEY);
    router.replace("/onboarding");
  };

  const statCards = [
    { label: "My Reports", value: userReports.length, icon: "document-text", color: colors.primary },
    { label: "Verified", value: userReports.filter((r) => r.status === "corroborated").length, icon: "shield-checkmark", color: "#10B981" },
    { label: "Pending", value: userReports.filter((r) => r.status === "verifying").length, icon: "time", color: "#F59E0B" },
  ];

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top", "left", "right"]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: tabBarHeight + 40 }}
      >
        {/* Header */}
        <View style={[styles.pageHeader, { borderBottomColor: colors.border }]}>
          <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>Settings</Text>
          <Text style={[styles.pageSub, { color: colors.textSecondary }]}>
            Manage your account and preferences
          </Text>
        </View>

        {/* User Card */}
        <View style={[styles.userCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.avatarWrap, { backgroundColor: isOperator ? "#10B98120" : colors.primaryGlow }]}>
            <Ionicons
              name={isOperator ? "shield-checkmark" : "person"}
              size={32}
              color={isOperator ? "#10B981" : colors.primary}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.userName, { color: colors.textPrimary }]}>{userName}</Text>
            <Text style={[styles.userEmail, { color: colors.textSecondary }]}>{userEmail}</Text>
            <View style={[
              styles.roleBadge,
              { backgroundColor: isOperator ? "#10B98120" : colors.primaryGlow, borderColor: isOperator ? "#10B98140" : colors.primary + "40" }
            ]}>
              <Ionicons name={isOperator ? "shield-checkmark" : "person"} size={10} color={isOperator ? "#10B981" : colors.primary} />
              <Text style={[styles.roleText, { color: isOperator ? "#10B981" : colors.primary }]}>
                {isOperator ? "CIRO Operator" : "Citizen Reporter"}
              </Text>
              {isOperator && <Ionicons name="lock-closed" size={10} color="#10B981" />}
            </View>
          </View>
        </View>

        {/* My Activity (Citizen only) */}
        {!isOperator && (
          <View style={styles.statsRow}>
            {statCards.map((card) => (
              <View
                key={card.label}
                style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.statIcon, { backgroundColor: card.color + "18" }]}>
                  <Ionicons name={card.icon as any} size={18} color={card.color} />
                </View>
                <Text style={[styles.statVal, { color: card.color }]}>{card.value}</Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>{card.label}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Location Setting */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>MY LOCATION</Text>
          <TouchableOpacity
            style={[styles.settingRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => setLocationModalVisible(true)}
          >
            <View style={[styles.settingIcon, { backgroundColor: "#3B82F618" }]}>
              <Ionicons name="location" size={18} color="#3B82F6" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingTitle, { color: colors.textPrimary }]}>Default City</Text>
              <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                {defaultLocation?.name || "Using GPS location"}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Preferences */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>PREFERENCES</Text>
          <View style={[styles.settingRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.settingIcon, { backgroundColor: "#F59E0B18" }]}>
              <Ionicons name="notifications" size={18} color="#F59E0B" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingTitle, { color: colors.textPrimary }]}>Push Notifications</Text>
              <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>Alert for your city</Text>
            </View>
            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {/* Role Switch */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>ROLE ACCESS</Text>
          {isOperator ? (
            <View>
              <View style={[styles.operatorInfoCard, { backgroundColor: "#10B98110", borderColor: "#10B98130" }]}>
                <Ionicons name="shield-checkmark" size={20} color="#10B981" />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.settingTitle, { color: "#10B981" }]}>Operator Access Active</Text>
                  <Text style={[styles.settingDesc, { color: "#10B981" + "AA" }]}>
                    Full CIRO command center access
                  </Text>
                </View>
                <Ionicons name="lock-closed" size={16} color="#10B981" />
              </View>
              <TouchableOpacity
                style={[styles.switchBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={handleSwitchToCitizen}
              >
                <Ionicons name="person-outline" size={18} color={colors.textSecondary} />
                <Text style={[styles.switchBtnText, { color: colors.textSecondary }]}>
                  Switch to Citizen Mode
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <View style={[styles.settingRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[styles.settingIcon, { backgroundColor: "#EF444418" }]}>
                  <Ionicons name="lock-closed" size={18} color="#EF4444" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.settingTitle, { color: colors.textPrimary }]}>Operator Access</Text>
                  <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                    Requires authorization password
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={[styles.switchBtn, { backgroundColor: "#10B98115", borderColor: "#10B98140" }]}
                onPress={handleSwitchToOperator}
              >
                <Ionicons name="shield-checkmark" size={18} color="#10B981" />
                <Text style={[styles.switchBtnText, { color: "#10B981" }]}>
                  Switch to Operator Mode
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* System Info */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>SYSTEM</Text>
          <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <InfoRow label="App Version" value="AlertIQ v1.0.0" colors={colors} />
            <View style={[styles.infoDivider, { backgroundColor: colors.border }]} />
            <InfoRow label="Build" value="CIRO Challenge #3 — May 2026" colors={colors} />
            <View style={[styles.infoDivider, { backgroundColor: colors.border }]} />
            <InfoRow label="Agents" value="Signal → Detection → Planning → Simulation" colors={colors} />
            <View style={[styles.infoDivider, { backgroundColor: colors.border }]} />
            <InfoRow label="Model" value="Gemini Flash 1.5 (via Google Cloud)" colors={colors} />
          </View>
        </View>

        {/* Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>ACTIONS</Text>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={handleResetOnboarding}
          >
            <Ionicons name="refresh" size={18} color={colors.primary} />
            <Text style={[styles.actionBtnText, { color: colors.primary }]}>Replay Onboarding</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: "#EF444410", borderColor: "#EF444430", marginTop: Spacing.sm }]}
            onPress={() => Alert.alert("Reset App", "This will clear all local data.", [
              { text: "Cancel" },
              { text: "Reset", style: "destructive", onPress: logout },
            ])}
          >
            <Ionicons name="trash" size={18} color="#EF4444" />
            <Text style={[styles.actionBtnText, { color: "#EF4444" }]}>Reset App Data</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Operator Password Modal */}
      <Modal
        visible={operatorModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setOperatorModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <View style={[styles.modalIcon, { backgroundColor: "#10B98120" }]}>
              <Ionicons name="shield-checkmark" size={32} color="#10B981" />
            </View>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Operator Authorization
            </Text>
            <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
              Enter the operator password to access the CIRO Command Center
            </Text>
            <View style={[styles.passwordWrap, { borderColor: passwordError ? "#EF4444" : colors.border, backgroundColor: colors.background }]}>
              <TextInput
                style={[styles.passwordInput, { color: colors.textPrimary }]}
                value={passwordInput}
                onChangeText={(t) => { setPasswordInput(t); setPasswordError(""); }}
                placeholder="Enter operator password"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? "eye-off" : "eye"} size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            {passwordError ? (
              <Text style={styles.errorText}>{passwordError}</Text>
            ) : null}
            <View style={[styles.hintBox, { backgroundColor: colors.surfaceElevated }]}>
              <Ionicons name="information-circle" size={14} color={colors.textMuted} />
              <Text style={[styles.hintText, { color: colors.textMuted }]}>
                Default: AlertIQ2024!
              </Text>
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: colors.border }]}
                onPress={() => setOperatorModalVisible(false)}
              >
                <Text style={[styles.modalCancelText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: "#10B981" }]}
                onPress={handleConfirmPassword}
              >
                <Ionicons name="shield-checkmark" size={16} color="#fff" />
                <Text style={styles.modalConfirmText}>Authorize</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* City Selection Modal */}
      <Modal
        visible={locationModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLocationModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Select Default City</Text>
            <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
              You'll see alerts and weather for this city
            </Text>
            {PAKISTAN_CITIES.map((city) => (
              <TouchableOpacity
                key={city.name}
                style={[
                  styles.cityRow,
                  {
                    backgroundColor: defaultLocation?.name === city.name ? colors.primaryGlow : colors.background,
                    borderColor: defaultLocation?.name === city.name ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => {
                  setDefaultLocation(city);
                  setLocationModalVisible(false);
                }}
              >
                <Ionicons
                  name="location"
                  size={18}
                  color={defaultLocation?.name === city.name ? colors.primary : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.cityName,
                    { color: defaultLocation?.name === city.name ? colors.primary : colors.textPrimary },
                  ]}
                >
                  {city.name}
                </Text>
                {defaultLocation?.name === city.name && (
                  <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.cityRow, { backgroundColor: colors.background, borderColor: colors.border }]}
              onPress={() => {
                setDefaultLocation({ name: "GPS (Current Location)", latitude: 0, longitude: 0 });
                setLocationModalVisible(false);
              }}
            >
              <Ionicons name="navigate" size={18} color="#10B981" />
              <Text style={[styles.cityName, { color: "#10B981" }]}>Use GPS (Auto-detect)</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalCancelBtn, { borderColor: colors.border, marginTop: Spacing.sm }]}
              onPress={() => setLocationModalVisible(false)}
            >
              <Text style={[styles.modalCancelText, { color: colors.textSecondary }]}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function InfoRow({ label, value, colors }: { label: string; value: string; colors: any }) {
  return (
    <View style={infoStyles.row}>
      <Text style={[infoStyles.label, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[infoStyles.value, { color: colors.textPrimary }]} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const infoStyles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: Spacing.sm },
  label: { fontSize: FontSizes.sm },
  value: { fontSize: FontSizes.sm, fontWeight: FontWeights.medium, flex: 1, textAlign: "right" },
});

const styles = StyleSheet.create({
  container: { flex: 1 },

  pageHeader: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
  },
  pageTitle: { fontSize: FontSizes.xxl, fontWeight: FontWeights.heavy },
  pageSub: { fontSize: FontSizes.sm, marginTop: 2 },

  userCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    margin: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
  },
  avatarWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  userName: { fontSize: FontSizes.lg, fontWeight: FontWeights.bold },
  userEmail: { fontSize: FontSizes.sm, marginTop: 2 },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    marginTop: 6,
  },
  roleText: { fontSize: 10, fontWeight: FontWeights.bold },

  statsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    gap: 4,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  statVal: { fontSize: FontSizes.xl, fontWeight: FontWeights.heavy },
  statLabel: { fontSize: 10 },

  section: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: FontWeights.bold,
    letterSpacing: 1.2,
    marginBottom: Spacing.sm,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    marginBottom: 4,
  },
  settingIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  settingTitle: { fontSize: FontSizes.md, fontWeight: FontWeights.semibold },
  settingDesc: { fontSize: FontSizes.xs, marginTop: 2 },
  operatorInfoCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  switchBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: Spacing.md,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
  },
  switchBtnText: { fontSize: FontSizes.md, fontWeight: FontWeights.semibold },

  infoCard: {
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
  },
  infoDivider: { height: 1 },

  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
  },
  actionBtnText: { fontSize: FontSizes.md, fontWeight: FontWeights.medium },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  modalCard: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  modalIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: Spacing.sm,
  },
  modalTitle: { fontSize: FontSizes.xl, fontWeight: FontWeights.heavy, textAlign: "center" },
  modalSub: { fontSize: FontSizes.sm, textAlign: "center", lineHeight: 20 },
  passwordWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  passwordInput: {
    flex: 1,
    fontSize: FontSizes.md,
    paddingVertical: Spacing.md,
  },
  errorText: { color: "#EF4444", fontSize: FontSizes.sm, textAlign: "center" },
  hintBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    alignSelf: "center",
  },
  hintText: { fontSize: FontSizes.xs },
  modalActions: { flexDirection: "row", gap: Spacing.sm, marginTop: Spacing.sm },
  modalCancelBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.xl,
    borderWidth: 1.5,
  },
  modalCancelText: { fontSize: FontSizes.md, fontWeight: FontWeights.medium },
  modalConfirmBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.xl,
  },
  modalConfirmText: { fontSize: FontSizes.md, fontWeight: FontWeights.bold, color: "#fff" },

  // City modal
  cityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: 6,
  },
  cityName: { flex: 1, fontSize: FontSizes.md, fontWeight: FontWeights.medium },
});
