import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import type { SensorReading } from "@/lib/esp32";

interface ReadingLogItemProps {
  reading: SensorReading;
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  const seconds = date.getSeconds().toString().padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[date.getMonth()]} ${date.getDate()}`;
}

export function ReadingLogItem({ reading }: ReadingLogItemProps) {
  return (
    <View style={styles.container}>
      <View style={styles.timeColumn}>
        <Text style={styles.time}>{formatTime(reading.timestamp)}</Text>
        <Text style={styles.date}>{formatDate(reading.timestamp)}</Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.readingsRow}>
        <View style={styles.metric}>
          <MaterialCommunityIcons
            name="thermometer"
            size={14}
            color={Colors.dark.temperature}
          />
          <Text style={[styles.metricValue, { color: Colors.dark.temperature }]}>
            {reading.temperature.toFixed(1)}\u00B0
          </Text>
        </View>

        <View style={styles.metric}>
          <MaterialCommunityIcons
            name="water-percent"
            size={14}
            color={Colors.dark.humidity}
          />
          <Text style={[styles.metricValue, { color: Colors.dark.humidity }]}>
            {reading.humidity.toFixed(1)}%
          </Text>
        </View>

        <View style={styles.metric}>
          <MaterialCommunityIcons
            name="gauge"
            size={14}
            color={Colors.dark.pressure}
          />
          <Text style={[styles.metricValue, { color: Colors.dark.pressure }]}>
            {reading.pressure.toFixed(0)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: Colors.dark.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    marginBottom: 8,
  },
  timeColumn: {
    width: 65,
  },
  time: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 14,
    color: Colors.dark.text,
  },
  date: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 11,
    color: Colors.dark.textMuted,
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 30,
    backgroundColor: Colors.dark.border,
    marginHorizontal: 14,
  },
  readingsRow: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-around",
  },
  metric: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metricValue: {
    fontFamily: "SpaceGrotesk_500Medium",
    fontSize: 13,
  },
});
