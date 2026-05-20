/**
 * Simulation Screen — Simulated execution of crisis response actions
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCrisisStore } from '@/store/crisisStore';
import type { SimulationResult } from '@/services/agents/types';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import {
  BorderRadius,
  FontSizes,
  FontWeights,
  Spacing,
} from '@/constants/theme';

const SIMULATION_STEPS = [
  {
    id: 's1',
    title: 'Traffic Rerouting',
    description: 'Updating routes to avoid flooded G-10 area via F-8 and E-11',
    duration: 2000,
    result: '4 routes updated, estimated 35% congestion reduction',
    icon: 'git-branch',
    color: '#3B82F6',
  },
  {
    id: 's2',
    title: 'Emergency Dispatch',
    description: 'Dispatching Rescue 1122 Unit 7 & Unit 12 to G-10 flooding zone',
    duration: 1500,
    result: 'Rescue 1122 Unit 7 ETA: 8min, Unit 12 ETA: 12min',
    icon: 'medkit',
    color: '#EF4444',
  },
  {
    id: 's3',
    title: 'Public Alert',
    description: 'Sending emergency flood alert to users in affected area (3km radius)',
    duration: 1800,
    result: '15,247 users alerted (English + Urdu), 89% delivery rate',
    icon: 'megaphone',
    color: '#F59E0B',
  },
  {
    id: 's4',
    title: 'Resource Deployment',
    description: 'Coordinating water pump deployment to low-lying areas of G-10',
    duration: 2200,
    result: '3 water pumps deployed, drainage capacity: 500L/min each',
    icon: 'construct',
    color: '#10B981',
  },
];

const MOCK_TICKETS = [
  {
    id: 'EMG-2024-4521',
    type: 'Water Rescue',
    priority: 1,
    unit: 'Rescue 1122 Unit 7',
    status: 'En Route',
    eta: '8 min',
    location: 'G-10/2, Street 14',
  },
  {
    id: 'EMG-2024-4522',
    type: 'Road Clearing',
    priority: 2,
    unit: 'Rescue 1122 Unit 12',
    status: 'Dispatched',
    eta: '12 min',
    location: 'G-10 Markaz, Main Blvd',
  },
];

export default function SimulationScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { crisisId } = useLocalSearchParams();

  const activeCrises = useCrisisStore((state) => state.activeCrises);
  const simulationResults = useCrisisStore((state) => state.simulationResults);

  const targetCrisis = activeCrises.find((c) => c.id === crisisId) || activeCrises[0];
  const targetSimResult = targetCrisis ? simulationResults[targetCrisis.id] : null;

  const [currentStep, setCurrentStep] = useState(-1);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [showTickets, setShowTickets] = useState(false);

  let displaySteps = SIMULATION_STEPS;
  let displayTickets = MOCK_TICKETS;
  let crisisTitle = targetCrisis ? targetCrisis.title : 'Urban Flooding — G-10 Sector';

  if (targetCrisis && targetSimResult) {
    displaySteps = targetSimResult.timeline.map((step, index) => {
      const isTraffic = step.action.toLowerCase().includes('traffic') || step.detail.toLowerCase().includes('route') || step.detail.toLowerCase().includes('diversion');
      const isRescue = step.action.toLowerCase().includes('rescue') || step.detail.toLowerCase().includes('dispatch') || step.detail.toLowerCase().includes('ambulance');
      const isAlert = step.action.toLowerCase().includes('alert') || step.detail.toLowerCase().includes('sms') || step.detail.toLowerCase().includes('notify');
      
      return {
        id: `s-${index}`,
        title: step.action,
        description: step.detail.substring(0, 80) + '...',
        duration: 1500,
        result: step.detail,
        icon: isTraffic ? 'git-branch' : isRescue ? 'medkit' : isAlert ? 'megaphone' : 'construct',
        color: isTraffic ? '#3B82F6' : isRescue ? '#EF4444' : isAlert ? '#F59E0B' : '#10B981',
      };
    });

    displayTickets = [
      {
        id: `EMG-${targetCrisis.id.substring(0, 8).toUpperCase()}-01`,
        type: targetCrisis.type === 'flood' ? 'Water Rescue' : targetCrisis.type === 'accident' ? 'Medical Assistance' : 'Resource Dispatch',
        priority: targetCrisis.severity === 'critical' || targetCrisis.severity === 'extreme' ? 1 : 2,
        unit: 'Rescue 1122 Team Alpha',
        status: 'En Route',
        eta: `${Math.round(targetSimResult.outcomeMetrics.responseTimeMinutes || 8)} min`,
        location: targetCrisis.location.name || 'G-10 Sector, Islamabad',
      }
    ];
  }

  const startSimulation = () => {
    setIsRunning(true);
    setCurrentStep(0);
    setCompletedSteps([]);
    setShowTickets(false);
  };

  useEffect(() => {
    if (currentStep >= 0 && currentStep < displaySteps.length && isRunning) {
      const step = displaySteps[currentStep];
      const timer = setTimeout(() => {
        setCompletedSteps((prev) => [...prev, step.id]);
        if (currentStep < displaySteps.length - 1) {
          setCurrentStep(currentStep + 1);
        } else {
          setIsRunning(false);
          setShowTickets(true);
        }
      }, step.duration);
      return () => clearTimeout(timer);
    }
  }, [currentStep, isRunning, displaySteps]);

  const allComplete = completedSteps.length === displaySteps.length;

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['bottom', 'left', 'right']}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={[styles.headerCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.headerRow}>
            <View style={[styles.headerIcon, { backgroundColor: '#8B5CF620' }]}>
              <Ionicons name="play-circle" size={28} color="#8B5CF6" />
            </View>
            <View style={styles.headerInfo}>
              <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
                Response Simulation
              </Text>
              <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                {crisisTitle}
              </Text>
            </View>
          </View>
          <Text style={[styles.headerDesc, { color: colors.textMuted }]}>
            Simulating coordinated crisis response actions. All dispatches and alerts are simulated — no real services are contacted.
          </Text>
        </View>

        {/* Start Button */}
        {currentStep === -1 && (
          <TouchableOpacity
            style={[styles.startButton, { backgroundColor: colors.primary }]}
            onPress={startSimulation}
          >
            <Ionicons name="play" size={24} color="#fff" />
            <Text style={styles.startButtonText}>Start Simulation</Text>
          </TouchableOpacity>
        )}

        {/* Progress */}
        {currentStep >= 0 && (
          <View style={[styles.progressBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.progressInfo}>
              <Text style={[styles.progressLabel, { color: colors.textSecondary }]}>
                {allComplete ? 'SIMULATION COMPLETE' : 'SIMULATING...'}
              </Text>
              <Text style={[styles.progressCount, { color: colors.textPrimary }]}>
                {completedSteps.length}/{displaySteps.length} steps
              </Text>
            </View>
            <View style={[styles.progressTrack, { backgroundColor: colors.surfaceElevated }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: allComplete ? '#10B981' : colors.primary,
                    width: `${displaySteps.length > 0 ? (completedSteps.length / displaySteps.length) * 100 : 0}%`,
                  },
                ]}
              />
            </View>
          </View>
        )}

        {/* Simulation Steps */}
        {currentStep >= 0 && (
          <View style={styles.stepsContainer}>
            {displaySteps.map((step, index) => {
              const isCompleted = completedSteps.includes(step.id);
              const isCurrent = currentStep === index && !isCompleted;
              const isPending = index > currentStep;

              return (
                <View
                  key={step.id}
                  style={[
                    styles.stepCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: isCurrent ? step.color : colors.border,
                      borderWidth: isCurrent ? 1.5 : 1,
                      opacity: isPending ? 0.5 : 1,
                    },
                  ]}
                >
                  <View style={styles.stepHeader}>
                    <View style={[styles.stepIcon, { backgroundColor: step.color + '20' }]}>
                      {isCompleted ? (
                        <Ionicons name="checkmark-circle" size={22} color="#10B981" />
                      ) : isCurrent ? (
                        <Ionicons name="sync" size={22} color={step.color} />
                      ) : (
                        <Ionicons name={step.icon as any} size={22} color={step.color} />
                      )}
                    </View>
                    <View style={styles.stepInfo}>
                      <Text style={[styles.stepTitle, { color: colors.textPrimary }]}>
                        {step.title}
                      </Text>
                      <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
                        {step.description}
                      </Text>
                    </View>
                    {isCurrent && (
                      <View style={[styles.runningBadge, { backgroundColor: step.color + '20' }]}>
                        <Text style={[styles.runningText, { color: step.color }]}>RUNNING</Text>
                      </View>
                    )}
                  </View>
                  {isCompleted && (
                    <View style={[styles.resultBox, { backgroundColor: colors.surfaceElevated }]}>
                      <Ionicons name="checkmark" size={14} color="#10B981" />
                      <Text style={[styles.resultText, { color: '#10B981' }]}>{step.result}</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* Emergency Tickets */}
        {showTickets && (
          <View style={styles.ticketsSection}>
            <Text style={[styles.ticketsSectionTitle, { color: colors.textSecondary }]}>
              GENERATED EMERGENCY TICKETS
            </Text>
            {displayTickets.map((ticket) => (
              <View
                key={ticket.id}
                style={[styles.ticketCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={ticket.id ? styles.ticketHeader : undefined}>
                  <Text style={[styles.ticketId, { color: colors.primary }]}>{ticket.id}</Text>
                  <View style={[styles.priorityBadge, {
                    backgroundColor: ticket.priority === 1 ? '#EF444420' : '#F59E0B20',
                  }]}>
                    <Text style={[styles.priorityText, {
                      color: ticket.priority === 1 ? '#EF4444' : '#F59E0B',
                    }]}>
                      P{ticket.priority}
                    </Text>
                  </View>
                </View>
                <View style={ticket.id ? styles.ticketBody : undefined}>
                  <TicketRow label="Type" value={ticket.type} colors={colors} />
                  <TicketRow label="Unit" value={ticket.unit} colors={colors} />
                  <TicketRow label="Status" value={ticket.status} colors={colors} valueColor="#10B981" />
                  <TicketRow label="ETA" value={ticket.eta} colors={colors} />
                  <TicketRow label="Location" value={ticket.location} colors={colors} />
                </View>
                <View style={[styles.ticketFooter, { borderTopColor: colors.border }]}>
                  <Ionicons name="time" size={12} color={colors.textMuted} />
                  <Text style={[styles.ticketTime, { color: colors.textMuted }]}>
                    Created {new Date().toLocaleTimeString()} • SIMULATED
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Restart */}
        {allComplete && (
          <TouchableOpacity
            style={[styles.restartButton, { borderColor: colors.border }]}
            onPress={startSimulation}
          >
            <Ionicons name="refresh" size={20} color={colors.primary} />
            <Text style={[styles.restartText, { color: colors.primary }]}>Re-run Simulation</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function TicketRow({ label, value, colors, valueColor }: {
  label: string; value: string; colors: any; valueColor?: string;
}) {
  return (
    <View style={styles.ticketRow}>
      <Text style={[styles.ticketLabel, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.ticketValue, { color: valueColor || colors.textPrimary }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerCard: {
    margin: Spacing.lg,
    padding: Spacing.xl,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    gap: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'center',
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: { flex: 1 },
  headerTitle: {
    fontSize: FontSizes.xxl,
    fontWeight: FontWeights.heavy,
  },
  headerSubtitle: {
    fontSize: FontSizes.md,
    marginTop: 2,
  },
  headerDesc: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
  },
  // Start Button
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: Spacing.lg,
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
  },
  startButtonText: {
    color: '#fff',
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.bold,
  },
  // Progress
  progressBar: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 1,
  },
  progressCount: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  // Steps
  stepsContainer: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  stepCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.md,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  stepIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepInfo: { flex: 1 },
  stepTitle: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
  stepDesc: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  runningBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.round,
  },
  runningText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 0.5,
  },
  resultBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  resultText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    flex: 1,
  },
  // Tickets
  ticketsSection: {
    paddingHorizontal: Spacing.lg,
    marginTop: Spacing.xxl,
    gap: Spacing.md,
  },
  ticketsSectionTitle: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 1,
  },
  ticketCard: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  ticketId: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  priorityBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.round,
  },
  priorityText: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
  },
  ticketBody: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  ticketRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  ticketLabel: {
    fontSize: FontSizes.sm,
  },
  ticketValue: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
  },
  ticketFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: Spacing.md,
    borderTopWidth: 1,
  },
  ticketTime: {
    fontSize: FontSizes.xs,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  // Restart
  restartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.xl,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  restartText: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.semibold,
  },
});
