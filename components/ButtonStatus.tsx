import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Colors from "@/constants/colors";

interface ButtonStatusProps {
  index: number;
  isPressed: boolean;
}

export function ButtonStatus({ index, isPressed }: ButtonStatusProps) {
  const activeColor = Colors.dark.warning;

  return (
    <View
      style={[
        styles.container,
        isPressed && { borderColor: activeColor + "60", backgroundColor: activeColor + "12" },
      ]}
    >
      <View style={styles.topRow}>
        <View
          style={[
            styles.indicator,
            { backgroundColor: isPressed ? activeColor : Colors.dark.textMuted + "40" },
          ]}
        />
        <Text style={styles.label}>BTN {index + 1}</Text>
      </View>
      <MaterialCommunityIcons
        name={isPressed ? "gesture-tap" : "gesture-tap-button"}
        size={20}
        color={isPressed ? activeColor : Colors.dark.textMuted}
      />
      <Text style={[styles.stateText, { color: isPressed ? activeColor : Colors.dark.textMuted }]}>
        {isPressed ? "ON" : "OFF"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: "center",
    gap: 6,
    minHeight: 85,
    justifyContent: "space-between",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
  },
  indicator: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  label: {
    fontFamily: "SpaceGrotesk_500Medium",
    fontSize: 9,
    color: Colors.dark.textSecondary,
    letterSpacing: 0.5,
  },
  stateText: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 10,
  },
});
