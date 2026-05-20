/**
 * RouteOverlay — Shows original and rerouted paths as Polylines
 * Red/dashed for original, green/solid for rerouted
 */

import React from 'react';
import { StyleSheet, ViewStyle } from 'react-native';
import { Polyline } from 'react-native-maps';

export interface Coordinate {
  latitude: number;
  longitude: number;
}

interface RouteOverlayProps {
  originalRoute: Coordinate[];
  reroutedRoute?: Coordinate[];
  showBoth?: boolean;
  style?: ViewStyle;
}

export function RouteOverlay({
  originalRoute,
  reroutedRoute,
  showBoth = true,
}: RouteOverlayProps) {
  return (
    <>
      {/* Original route — red dashed */}
      {showBoth && originalRoute.length > 1 && (
        <Polyline
          coordinates={originalRoute}
          strokeColor="#EF444499"
          strokeWidth={4}
          lineDashPattern={[10, 8]}
          lineJoin="round"
          lineCap="round"
        />
      )}

      {/* Rerouted path — green solid */}
      {reroutedRoute && reroutedRoute.length > 1 && (
        <>
          {/* Glow effect: wider semi-transparent line behind */}
          <Polyline
            coordinates={reroutedRoute}
            strokeColor="#10B98130"
            strokeWidth={10}
            lineJoin="round"
            lineCap="round"
          />
          <Polyline
            coordinates={reroutedRoute}
            strokeColor="#10B981"
            strokeWidth={4}
            lineJoin="round"
            lineCap="round"
          />
        </>
      )}
    </>
  );
}
