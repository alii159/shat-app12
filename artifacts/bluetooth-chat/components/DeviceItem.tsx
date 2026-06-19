import { Feather } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";
import type { BluetoothDevice } from "@/context/BluetoothContext";

function SignalBars({ rssi }: { rssi: number }) {
  const colors = useColors();
  const strength = rssi > -60 ? 3 : rssi > -75 ? 2 : 1;
  return (
    <View style={styles.signalContainer}>
      {[1, 2, 3].map((bar) => (
        <View
          key={bar}
          style={[
            styles.signalBar,
            { height: bar * 5 + 4 },
            {
              backgroundColor:
                bar <= strength ? colors.primary : colors.border,
            },
          ]}
        />
      ))}
    </View>
  );
}

interface Props {
  device: BluetoothDevice;
  onPress: () => void;
  isConnecting?: boolean;
}

export default function DeviceItem({ device, onPress, isConnecting }: Props) {
  const colors = useColors();

  return (
    <TouchableOpacity
      style={[styles.container, { borderBottomColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.7}
      testID={`device-item-${device.id}`}
    >
      <View
        style={[
          styles.avatar,
          { backgroundColor: device.connected ? colors.primary : colors.secondary },
        ]}
      >
        <Feather
          name="smartphone"
          size={22}
          color={device.connected ? colors.primaryForeground : colors.mutedForeground}
        />
      </View>

      <View style={styles.info}>
        <Text style={[styles.name, { color: colors.text }]}>{device.name}</Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]}>
          {device.connected
            ? "متصل"
            : `قوة الإشارة: ${device.rssi} dBm`}
        </Text>
      </View>

      <View style={styles.right}>
        {isConnecting ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : device.connected ? (
          <View style={[styles.connectedBadge, { backgroundColor: colors.primary }]}>
            <Text style={styles.connectedText}>متصل</Text>
          </View>
        ) : (
          <SignalBars rssi={device.rssi} />
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 3,
  },
  sub: {
    fontSize: 13,
  },
  right: {
    marginLeft: 8,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 50,
  },
  signalContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
  },
  signalBar: {
    width: 5,
    borderRadius: 2,
  },
  connectedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  connectedText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
});
