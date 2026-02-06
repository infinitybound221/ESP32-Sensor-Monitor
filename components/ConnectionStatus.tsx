import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  withRepeat,
  withTiming,
  useSharedValue,
} from "react-native-reanimated";
import Colors from "@/constants/colors";

interface ConnectionStatusProps {
  isConnected: boolean;
  isLoading: boolean;
  ip: string;
  lastUpdate: number | null;
  onSettingsPress: () => void;
}

function timeAgo(timestamp: number): string {
  const diff = Math.floor((Date.now() - timestamp) / 1000);
  if (diff < 5) return "just now";
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

export function ConnectionStatus({
  isConnected,
  isLoading,
  ip,
  lastUpdate,
  onSettingsPress,
}: ConnectionStatusProps) {
  const pulseScale = useSharedValue(1);

  React.useEffect(() => {
    if (isConnected) {
      pulseScale.value = withRepeat(
        withTiming(1.4, { duration: 1500 }),
        -1,
        true
      );
    } else {
      pulseScale.value = 1;
    }
  }, [isConnected]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: 2 - pulseScale.value,
  }));

  const dotColor = isLoading
    ? Colors.dark.warning
    : isConnected
    ? Colors.dark.success
    : Colors.dark.error;

  const statusText = isLoading
    ? "Connecting..."
    : isConnected
    ? "Connected"
    : "Disconnected";

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <View style={styles.dotWrapper}>
          {isConnected && (
            <Animated.View
              style={[styles.pulse, { backgroundColor: dotColor }, pulseStyle]}
            />
          )}
          <View style={[styles.dot, { backgroundColor: dotColor }]} />
        </View>
        <View>
          <Text style={styles.status}>{statusText}</Text>
          <Text style={styles.ip}>{ip}</Text>
        </View>
      </View>
      <View style={styles.right}>
        {lastUpdate && (
          <Text style={styles.lastUpdate}>{timeAgo(lastUpdate)}</Text>
        )}
        <Pressable
          onPress={onSettingsPress}
          hitSlop={12}
        >
          <MaterialCommunityIcons
            name="cog-outline"
            size={22}
            color={Colors.dark.textSecondary}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: Colors.dark.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dotWrapper: {
    width: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    position: "absolute",
  },
  pulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    position: "absolute",
  },
  status: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 13,
    color: Colors.dark.text,
  },
  ip: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 11,
    color: Colors.dark.textMuted,
    marginTop: 1,
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  lastUpdate: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 11,
    color: Colors.dark.textMuted,
  },
});
