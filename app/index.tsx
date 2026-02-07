import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Platform,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn } from "react-native-reanimated";
import Colors from "@/constants/colors";
import { SensorCard } from "@/components/SensorCard";
import { ReadingLogItem } from "@/components/ReadingLogItem";
import { ConnectionStatus } from "@/components/ConnectionStatus";
import { PinControl } from "@/components/PinControl";
import { ButtonStatus } from "@/components/ButtonStatus";
import {
  fetchAllData,
  setOutputPin,
  saveReading,
  getReadingsLog,
  clearReadingsLog,
  getEsp32Ip,
  setEsp32Ip,
  OUTPUT_PIN_COUNT,
  BUTTON_PIN_COUNT,
  type SensorReading,
  type PinStates,
} from "@/lib/esp32";

const AUTO_REFRESH_INTERVALS = [
  { label: "5s", value: 5000 },
  { label: "10s", value: 10000 },
  { label: "30s", value: 30000 },
  { label: "1m", value: 60000 },
  { label: "Off", value: 0 },
];

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const [currentReading, setCurrentReading] = useState<SensorReading | null>(null);
  const [log, setLog] = useState<SensorReading[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ip, setIp] = useState("192.168.1.164");
  const [showSettings, setShowSettings] = useState(false);
  const [settingsIp, setSettingsIp] = useState("");
  const [autoRefreshInterval, setAutoRefreshInterval] = useState(10000);
  const [refreshing, setRefreshing] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [pinStates, setPinStates] = useState<PinStates>({
    outputs: Array(OUTPUT_PIN_COUNT).fill(false),
    buttons: Array(BUTTON_PIN_COUNT).fill(false),
  });
  const [togglingPin, setTogglingPin] = useState<number | null>(null);

  useEffect(() => {
    loadStoredData();
  }, []);

  const loadStoredData = async () => {
    const storedIp = await getEsp32Ip();
    setIp(storedIp);
    const storedLog = await getReadingsLog();
    setLog(storedLog);
    if (storedLog.length > 0) {
      setCurrentReading(storedLog[0]);
      setLastUpdate(storedLog[0].timestamp);
    }
  };

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchAllData(ip);
      setCurrentReading(data.sensor);
      setPinStates(data.pins);
      setIsConnected(true);
      setLastUpdate(Date.now());
      await saveReading(data.sensor);
      setLog((prev) => [data.sensor, ...prev].slice(0, 200));
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (err: any) {
      setIsConnected(false);
      setError(err.message || "Failed to fetch data");
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } finally {
      setIsLoading(false);
    }
  }, [ip]);

  useEffect(() => {
    fetchData();
  }, [ip]);

  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (autoRefreshInterval > 0) {
      intervalRef.current = setInterval(fetchData, autoRefreshInterval);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoRefreshInterval, fetchData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleTogglePin = async (index: number, newState: boolean) => {
    setTogglingPin(index);
    setPinStates((prev) => {
      const newOutputs = [...prev.outputs];
      newOutputs[index] = newState;
      return { ...prev, outputs: newOutputs };
    });
    try {
      const updatedPins = await setOutputPin(index, newState, ip);
      setPinStates(updatedPins);
    } catch (err: any) {
      setPinStates((prev) => {
        const revertedOutputs = [...prev.outputs];
        revertedOutputs[index] = !newState;
        return { ...prev, outputs: revertedOutputs };
      });
      Alert.alert("Pin Error", err.message || "Failed to toggle pin");
    } finally {
      setTogglingPin(null);
    }
  };

  const handleSaveSettings = async () => {
    const trimmed = settingsIp.trim();
    if (!trimmed) return;
    const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (!ipRegex.test(trimmed)) {
      Alert.alert("Invalid IP", "Please enter a valid IP address (e.g. 192.168.1.164)");
      return;
    }
    await setEsp32Ip(trimmed);
    setIp(trimmed);
    setShowSettings(false);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  };

  const handleClearLog = () => {
    Alert.alert("Clear Log", "Remove all logged readings?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: async () => {
          await clearReadingsLog();
          setLog([]);
          if (Platform.OS !== "web") {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          }
        },
      },
    ]);
  };

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const renderHeader = () => (
    <View style={styles.headerContent}>
      <ConnectionStatus
        isConnected={isConnected}
        isLoading={isLoading}
        ip={ip}
        lastUpdate={lastUpdate}
        onSettingsPress={() => {
          setSettingsIp(ip);
          setShowSettings(true);
        }}
      />

      {error && (
        <Animated.View entering={FadeIn.duration(300)} style={styles.errorBanner}>
          <MaterialCommunityIcons name="wifi-off" size={16} color={Colors.dark.error} />
          <Text style={styles.errorText} numberOfLines={2}>
            {error}
          </Text>
          <Pressable onPress={fetchData} hitSlop={8}>
            <Feather name="refresh-cw" size={16} color={Colors.dark.tint} />
          </Pressable>
        </Animated.View>
      )}

      <View style={styles.cardsRow}>
        <SensorCard
          type="temperature"
          value={currentReading?.temperature ?? null}
          isLoading={isLoading && !currentReading}
        />
        <SensorCard
          type="humidity"
          value={currentReading?.humidity ?? null}
          isLoading={isLoading && !currentReading}
        />
      </View>

      <View style={styles.pressureRow}>
        <SensorCard
          type="pressure"
          value={currentReading?.pressure ?? null}
          isLoading={isLoading && !currentReading}
        />
      </View>

      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <MaterialCommunityIcons
            name="electric-switch"
            size={18}
            color={Colors.dark.tint}
          />
          <Text style={styles.sectionTitle}>Output Pins</Text>
        </View>
        <Text style={styles.sectionHint}>Tap to toggle</Text>
      </View>

      <View style={styles.pinGrid}>
        {pinStates.outputs.map((isOn, i) => (
          <View key={`out-${i}`} style={styles.pinCell}>
            <PinControl
              index={i}
              isOn={isOn}
              isLoading={togglingPin === i}
              onToggle={handleTogglePin}
            />
          </View>
        ))}
      </View>

      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <MaterialCommunityIcons
            name="gesture-tap-button"
            size={18}
            color={Colors.dark.warning}
          />
          <Text style={styles.sectionTitle}>Button Inputs</Text>
        </View>
        <Text style={styles.sectionHint}>Physical switches</Text>
      </View>

      <View style={styles.buttonGrid}>
        {pinStates.buttons.map((isPressed, i) => (
          <View key={`btn-${i}`} style={styles.buttonCell}>
            <ButtonStatus index={i} isPressed={isPressed} />
          </View>
        ))}
      </View>

      <View style={styles.refreshRow}>
        {AUTO_REFRESH_INTERVALS.map((interval) => (
          <Pressable
            key={interval.value}
            onPress={() => {
              setAutoRefreshInterval(interval.value);
              if (Platform.OS !== "web") {
                Haptics.selectionAsync();
              }
            }}
            style={[
              styles.intervalChip,
              autoRefreshInterval === interval.value && styles.intervalChipActive,
            ]}
          >
            <Text
              style={[
                styles.intervalText,
                autoRefreshInterval === interval.value && styles.intervalTextActive,
              ]}
            >
              {interval.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.logHeader}>
        <View style={styles.logTitleRow}>
          <MaterialCommunityIcons
            name="chart-timeline-variant"
            size={18}
            color={Colors.dark.textSecondary}
          />
          <Text style={styles.logTitle}>Readings Log</Text>
          <Text style={styles.logCount}>{log.length}</Text>
        </View>
        {log.length > 0 && (
          <Pressable onPress={handleClearLog} hitSlop={8}>
            <Feather name="trash-2" size={16} color={Colors.dark.textMuted} />
          </Pressable>
        )}
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <MaterialCommunityIcons
        name="database-outline"
        size={40}
        color={Colors.dark.textMuted}
      />
      <Text style={styles.emptyText}>No readings recorded yet</Text>
      <Text style={styles.emptySubtext}>
        Pull down to refresh or wait for auto-refresh
      </Text>
    </View>
  );

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + webTopInset,
        },
      ]}
    >
      <View style={styles.titleBar}>
        <Text style={styles.appTitle}>SensorHub</Text>
        <Pressable
          onPress={fetchData}
          disabled={isLoading}
          hitSlop={8}
          style={({ pressed }) => [
            styles.refreshButton,
            pressed && { opacity: 0.7 },
          ]}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color={Colors.dark.tint} />
          ) : (
            <Feather name="refresh-cw" size={20} color={Colors.dark.tint} />
          )}
        </Pressable>
      </View>

      <FlatList
        data={log}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ReadingLogItem reading={item} />}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + webBottomInset + 20 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.dark.tint}
            colors={[Colors.dark.tint]}
            progressBackgroundColor={Colors.dark.surface}
          />
        }
      />

      <Modal
        visible={showSettings}
        animationType="slide"
        transparent
        onRequestClose={() => setShowSettings(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              { paddingBottom: insets.bottom + webBottomInset + 20 },
            ]}
          >
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Settings</Text>
              <Pressable onPress={() => setShowSettings(false)} hitSlop={12}>
                <Feather name="x" size={24} color={Colors.dark.text} />
              </Pressable>
            </View>

            <Text style={styles.inputLabel}>ESP32 IP Address</Text>
            <TextInput
              style={styles.input}
              value={settingsIp}
              onChangeText={setSettingsIp}
              placeholder="192.168.1.164"
              placeholderTextColor={Colors.dark.textMuted}
              keyboardType="numeric"
              autoFocus
              selectTextOnFocus
            />
            <Text style={styles.inputHint}>
              Make sure your phone is connected to the same Wi-Fi network as the ESP32.
            </Text>

            <Pressable
              onPress={handleSaveSettings}
              style={({ pressed }) => [
                styles.saveButton,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text style={styles.saveButtonText}>Save</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  titleBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  appTitle: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 26,
    color: Colors.dark.text,
  },
  refreshButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    paddingHorizontal: 16,
  },
  headerContent: {
    gap: 12,
    marginBottom: 12,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.dark.error + "15",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Colors.dark.error + "30",
  },
  errorText: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 12,
    color: Colors.dark.error,
    flex: 1,
  },
  cardsRow: {
    flexDirection: "row",
    gap: 12,
  },
  pressureRow: {
    flexDirection: "row",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sectionTitle: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 15,
    color: Colors.dark.text,
  },
  sectionHint: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 11,
    color: Colors.dark.textMuted,
  },
  pinGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  pinCell: {
    width: "18.5%" as any,
    flexGrow: 1,
    flexBasis: "18%",
    maxWidth: "20%",
  },
  buttonGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  buttonCell: {
    width: "18.5%" as any,
    flexGrow: 1,
    flexBasis: "18%",
    maxWidth: "20%",
  },
  refreshRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 4,
    marginTop: 4,
  },
  intervalChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  intervalChipActive: {
    backgroundColor: Colors.dark.tint + "20",
    borderColor: Colors.dark.tint + "50",
  },
  intervalText: {
    fontFamily: "SpaceGrotesk_500Medium",
    fontSize: 13,
    color: Colors.dark.textMuted,
  },
  intervalTextActive: {
    color: Colors.dark.tint,
  },
  logHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  logTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  logTitle: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 15,
    color: Colors.dark.textSecondary,
  },
  logCount: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 12,
    color: Colors.dark.textMuted,
    backgroundColor: Colors.dark.surface,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    overflow: "hidden",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 50,
    gap: 10,
  },
  emptyText: {
    fontFamily: "SpaceGrotesk_500Medium",
    fontSize: 15,
    color: Colors.dark.textSecondary,
  },
  emptySubtext: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 13,
    color: Colors.dark.textMuted,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: Colors.dark.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.dark.textMuted,
    alignSelf: "center",
    marginBottom: 16,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  modalTitle: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 22,
    color: Colors.dark.text,
  },
  inputLabel: {
    fontFamily: "SpaceGrotesk_500Medium",
    fontSize: 13,
    color: Colors.dark.textSecondary,
    marginBottom: 8,
  },
  input: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 16,
    color: Colors.dark.text,
    backgroundColor: Colors.dark.background,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  inputHint: {
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 12,
    color: Colors.dark.textMuted,
    marginTop: 8,
    lineHeight: 18,
  },
  saveButton: {
    backgroundColor: Colors.dark.tint,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 24,
  },
  saveButtonText: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 16,
    color: "#0A1628",
  },
});
