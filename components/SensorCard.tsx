import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  withSpring,
  withTiming,
  useSharedValue,
  withSequence,
} from "react-native-reanimated";
import Colors from "@/constants/colors";

interface SensorCardProps {
  type: "temperature" | "humidity" | "pressure";
  value: number | null;
  isLoading: boolean;
}

const config = {
  temperature: {
    icon: "thermometer" as const,
    label: "Temperature",
    unit: "\u00B0C",
    color: Colors.dark.temperature,
    decimals: 1,
  },
  humidity: {
    icon: "water-percent" as const,
    label: "Humidity",
    unit: "%",
    color: Colors.dark.humidity,
    decimals: 1,
  },
  pressure: {
    icon: "gauge" as const,
    label: "Air Pressure",
    unit: "hPa",
    color: Colors.dark.pressure,
    decimals: 1,
  },
};

export function SensorCard({ type, value, isLoading }: SensorCardProps) {
  const { icon, label, unit, color, decimals } = config[type];
  const scale = useSharedValue(1);

  React.useEffect(() => {
    if (value !== null) {
      scale.value = withSequence(
        withSpring(1.03, { damping: 8 }),
        withSpring(1, { damping: 12 })
      );
    }
  }, [value]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const pulseOpacity = useSharedValue(0.4);

  React.useEffect(() => {
    if (isLoading) {
      pulseOpacity.value = withSequence(
        withTiming(1, { duration: 600 }),
        withTiming(0.4, { duration: 600 })
      );
    }
  }, [isLoading]);

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: isLoading ? pulseOpacity.value : 1,
  }));

  return (
    <Animated.View style={[styles.card, animatedStyle]}>
      <View style={[styles.iconContainer, { backgroundColor: color + "18" }]}>
        <MaterialCommunityIcons name={icon} size={26} color={color} />
      </View>
      <Text style={styles.label}>{label}</Text>
      <Animated.View style={shimmerStyle}>
        {value !== null ? (
          <View style={styles.valueRow}>
            <Text style={[styles.value, { color }]}>
              {value.toFixed(decimals)}
            </Text>
            <Text style={[styles.unit, { color: color + "AA" }]}>{unit}</Text>
          </View>
        ) : (
          <Text style={styles.placeholder}>--</Text>
        )}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.dark.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    minHeight: 130,
    justifyContent: "space-between",
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  label: {
    fontFamily: "SpaceGrotesk_500Medium",
    fontSize: 13,
    color: Colors.dark.textSecondary,
    marginBottom: 4,
  },
  valueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 3,
  },
  value: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 28,
  },
  unit: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 14,
  },
  placeholder: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 28,
    color: Colors.dark.textMuted,
  },
});
