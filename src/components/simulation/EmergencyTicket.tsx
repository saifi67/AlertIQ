/**
 * EmergencyTicket — Realistic emergency dispatch ticket card
 * Looks like a real dispatch system ticket
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { GlassCard } from '@/components/ui/GlassCard';
import { SeverityBadge } from '@/components/ui/SeverityBadge';
import { TimelineView, TimelineEvent } from '@/components/ui/TimelineView';
import {
  SeverityLevel,
  SeverityColors,
  FontSizes,
  FontWeights,
  Fonts,
  Spacing,
  BorderRadius,
} from '@/constants/theme';

export interface TicketData {
  ticketId: string;
  priority: SeverityLevel;
  crisisType: string;
  crisisIcon: keyof typeof Ionicons.glyphMap;
  location: string;
  assignedUnits: string[];
  reportedTime: string;
  status: string;
  description?: string;
  timeline?: TimelineEvent[];
}

interface EmergencyTicketProps {
  ticket: TicketData;
  style?: ViewStyle;
}

export function EmergencyTicket({ ticket, style }: EmergencyTicketProps) {
  const { colors } = useTheme();
  const severityColor = SeverityColors[ticket.priority];

  return (
    <GlassCard glowColor={severityColor} accentBorder style={style}>
      {/* Ticket header — looks like a dispatch form */}
      <View style={styles.ticketHeader}>
        <View style={styles.ticketIdRow}>
          <Text style={[styles.ticketLabel, { color: colors.textMuted }]}>TICKET</Text>
          <Text style={[styles.ticketId, { color: severityColor }]}>
            {ticket.ticketId}
          </Text>
        </View>
        <SeverityBadge severity={ticket.priority} size="sm" pulsing={ticket.priority === 'critical'} />
      </View>

      {/* Divider with dots */}
      <View style={styles.dividerRow}>
        <View style={[styles.dividerDot, { backgroundColor: colors.border }]} />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={[styles.dividerDot, { backgroundColor: colors.border }]} />
      </View>

      {/* Crisis info grid */}
      <View style={styles.infoGrid}>
        <InfoField
          label="CRISIS TYPE"
          icon={ticket.crisisIcon}
          iconColor={severityColor}
          value={ticket.crisisType}
          colors={colors}
        />
        <InfoField
          label="LOCATION"
          icon="location"
          iconColor="#3B82F6"
          value={ticket.location}
          colors={colors}
        />
        <InfoField
          label="REPORTED"
          icon="time"
          iconColor="#F59E0B"
          value={ticket.reportedTime}
          colors={colors}
          mono
        />
        <InfoField
          label="STATUS"
          icon="radio-button-on"
          iconColor="#10B981"
          value={ticket.status}
          colors={colors}
        />
      </View>

      {/* Description */}
      {ticket.description && (
        <View style={[styles.descriptionBox, { borderColor: colors.border }]}>
          <Text style={[styles.descLabel, { color: colors.textMuted }]}>DETAILS</Text>
          <Text style={[styles.descText, { color: colors.textSecondary }]}>
            {ticket.description}
          </Text>
        </View>
      )}

      {/* Assigned units */}
      {ticket.assignedUnits.length > 0 && (
        <View style={styles.unitsSection}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            ASSIGNED UNITS
          </Text>
          <View style={styles.unitsList}>
            {ticket.assignedUnits.map((unit, i) => (
              <View
                key={i}
                style={[styles.unitChip, { backgroundColor: `${severityColor}15`, borderColor: `${severityColor}30` }]}
              >
                <Ionicons name="shield-checkmark" size={12} color={severityColor} />
                <Text style={[styles.unitText, { color: colors.textPrimary }]}>
                  {unit}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Timeline */}
      {ticket.timeline && ticket.timeline.length > 0 && (
        <View style={styles.timelineSection}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            STATUS TIMELINE
          </Text>
          <TimelineView events={ticket.timeline} />
        </View>
      )}
    </GlassCard>
  );
}

function InfoField({
  label,
  icon,
  iconColor,
  value,
  colors,
  mono = false,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  value: string;
  colors: ReturnType<typeof useTheme>['colors'];
  mono?: boolean;
}) {
  return (
    <View style={styles.infoField}>
      <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>{label}</Text>
      <View style={styles.fieldValueRow}>
        <Ionicons name={icon} size={14} color={iconColor} />
        <Text
          style={[
            styles.fieldValue,
            { color: colors.textPrimary },
            mono && { fontFamily: Fonts.mono },
          ]}
          numberOfLines={1}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ticketIdRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.sm,
  },
  ticketLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 1,
  },
  ticketId: {
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.heavy,
    fontFamily: Fonts.mono,
    letterSpacing: 1,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.md,
  },
  dividerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  divider: {
    flex: 1,
    height: 1,
    borderStyle: 'dashed',
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  infoField: {
    width: '46%',
  },
  fieldLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  fieldValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  fieldValue: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
    flex: 1,
  },
  descriptionBox: {
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  descLabel: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 0.8,
    marginBottom: Spacing.xs,
  },
  descText: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
  },
  unitsSection: {
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  unitsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  unitChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    gap: Spacing.xs,
  },
  unitText: {
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
  },
  timelineSection: {
    marginTop: Spacing.sm,
  },
});
