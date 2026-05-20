import { View, type ViewProps } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
  type?: keyof ReturnType<typeof useTheme>['colors'];
};

export function ThemedView({ style, lightColor, darkColor, type, ...otherProps }: ThemedViewProps) {
  const { colors } = useTheme();

  return <View style={[{ backgroundColor: colors[type ?? 'background'] as string }, style]} {...otherProps} />;
}
