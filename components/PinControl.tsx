import React from "react";
import { View, Text, StyleSheet, Pressable, Platform } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  withSpring,
  useSharedValue,
} from "react-native-reanimated";
import Colors from "@/constants/colors";

interface PinControlProps {
  index: number;
  isOn: boolean;
  isLoading: boolean;
  onToggle: (index: number, newState: boolean) => void;
}

export function PinControl({ index, isOn, isLoading, onToggle }: PinControlProps) {
  const scale = useSharedValue(1);

  const handlePress = () => {
    if (isLoading) return;
    scale.value = withSpring(0.92, { damping: 10 }, () => {
      scale.value = withSpring(1, { damping: 12 });
    });
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onToggle(index, !isOn);
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const activeColor = Colors.dark.tint;

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={handlePress}
        disabled={isLoading}
        style={[
          styles.container,
          isOn && { borderColor: activeColor + "60", backgroundColor: activeColor + "12" },
        ]}
      >
        <View style={styles.topRow}>
          <View
            style={[
              styles.indicator,
              { backgroundColor: isOn ? activeColor : Colors.dark.textMuted + "40" },
            ]}
          />
          <Text style={styles.label}>OUT {index + 1}</Text>
        </View>
        <View style={[styles.iconWrap, isOn && { backgroundColor: activeColor + "20" }]}>
          <MaterialCommunityIcons
            name={isOn ? "power" : "power-off"}
            size={22}
            color={isOn ? activeColor : Colors.dark.textMuted}
          />
        </View>
        <Text style={[styles.stateText, { color: isOn ? activeColor : Colors.dark.textMuted }]}>
          {isOn ? "ON" : "OFF"}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: "center",
    gap: 8,
    minHeight: 100,
    justifyContent: "space-between",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
  },
  indicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontFamily: "SpaceGrotesk_500Medium",
    fontSize: 10,
    color: Colors.dark.textSecondary,
    letterSpacing: 0.5,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.dark.surface,
  },
  stateText: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 11,
  },
});
