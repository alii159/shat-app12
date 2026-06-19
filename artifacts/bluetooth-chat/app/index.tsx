import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  FlatList,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import DeviceItem from "@/components/DeviceItem";
import { useBluetooth, type BluetoothDevice } from "@/context/BluetoothContext";
import { useColors } from "@/hooks/useColors";

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isScanning, isDemoMode, bleState, devices, startScan, stopScan, connectDevice } = useBluetooth();
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    if (isScanning) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.15, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.stopAnimation();
      Animated.timing(pulseAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    }
  }, [isScanning, pulseAnim]);

  const handleScan = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (isScanning) stopScan();
    else startScan();
  };

  const handleConnect = async (device: BluetoothDevice) => {
    if (connectingId) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setConnectingId(device.id);
    await connectDevice(device);
    setConnectingId(null);
    router.push({ pathname: "/chat", params: { deviceId: device.id, deviceName: device.name } });
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" backgroundColor={colors.headerBg} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.headerBg, paddingTop: topPad + 10 }]}>
        <Text style={styles.headerTitle}>بلوتوث شات</Text>
        <View style={styles.headerIcons}>
          <TouchableOpacity style={styles.headerIcon}>
            <Feather name="search" size={22} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerIcon}>
            <Feather name="more-vertical" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* BLE Status Banner */}
      <View style={[
        styles.modeBanner,
        { backgroundColor: isDemoMode ? "#FFF3CD" : "#D4EDDA" }
      ]}>
        <Feather
          name={isDemoMode ? "alert-circle" : "bluetooth"}
          size={14}
          color={isDemoMode ? "#856404" : "#155724"}
        />
        <Text style={[styles.modeText, { color: isDemoMode ? "#856404" : "#155724" }]}>
          {isDemoMode
            ? "وضع العرض التجريبي — لبلوتوث حقيقي ثبّت APK"
            : `بلوتوث حقيقي جاهز · الحالة: ${bleState}`}
        </Text>
      </View>

      {/* Scan Button Area */}
      <View style={styles.scanArea}>
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <TouchableOpacity
            style={[
              styles.scanBtn,
              { backgroundColor: isScanning ? "#EF4444" : colors.primary },
            ]}
            onPress={handleScan}
            activeOpacity={0.85}
          >
            <Feather
              name={isScanning ? "x-circle" : "bluetooth"}
              size={28}
              color="#fff"
            />
          </TouchableOpacity>
        </Animated.View>
        <Text style={[styles.scanLabel, { color: colors.mutedForeground }]}>
          {isScanning
            ? "جارٍ البحث..."
            : devices.length > 0
            ? `تم العثور على ${devices.length} جهاز`
            : "اضغط للبحث عن الأجهزة القريبة"}
        </Text>
        {isScanning && (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 8 }} />
        )}
      </View>

      {/* Device List */}
      {devices.length > 0 ? (
        <View style={styles.listContainer}>
          <Text style={[styles.listHeader, { color: colors.mutedForeground }]}>
            الأجهزة المتاحة ({devices.length})
          </Text>
          <FlatList
            data={devices}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <DeviceItem
                device={item}
                onPress={() => handleConnect(item)}
                isConnecting={connectingId === item.id}
              />
            )}
            showsVerticalScrollIndicator={false}
          />
        </View>
      ) : (
        !isScanning && (
          <View style={styles.emptyState}>
            <Feather name="bluetooth" size={48} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.mutedForeground }]}>
              لم يتم اكتشاف أجهزة
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.border }]}>
              تأكد من تشغيل البلوتوث على الأجهزة المجاورة
            </Text>
          </View>
        )
      )}

      {/* Info Banner */}
      <View style={[
        styles.infoBanner,
        {
          backgroundColor: colors.secondary,
          marginBottom: Platform.OS === "web" ? 34 : insets.bottom + 12,
        },
      ]}>
        <Feather name="info" size={14} color={colors.mutedForeground} />
        <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
          يعمل عبر البلوتوث المنخفض الطاقة (BLE) · مدى 10–30 متر
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  headerTitle: { fontSize: 20, fontWeight: "700", color: "#fff" },
  headerIcons: { flexDirection: "row", gap: 4 },
  headerIcon: { padding: 6 },
  modeBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  modeText: { fontSize: 12, flex: 1 },
  scanArea: {
    alignItems: "center",
    paddingVertical: 32,
    paddingHorizontal: 24,
  },
  scanBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  scanLabel: { marginTop: 14, fontSize: 14, textAlign: "center" },
  listContainer: { flex: 1 },
  listHeader: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyTitle: { fontSize: 16, fontWeight: "600" },
  emptySubtitle: { fontSize: 13, textAlign: "center", lineHeight: 18 },
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    padding: 12,
    borderRadius: 10,
  },
  infoText: { fontSize: 12, flex: 1 },
});
