import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import type { Message } from "@/context/BluetoothContext";

function formatTime(ts: number) {
  const d = new Date(ts);
  const h = d.getHours().toString().padStart(2, "0");
  const m = d.getMinutes().toString().padStart(2, "0");
  return `${h}:${m}`;
}

function TickIcon({ status }: { status: Message["status"] }) {
  const colors = useColors();
  if (status === "sending") {
    return <Feather name="clock" size={11} color={colors.timestamp} />;
  }
  if (status === "sent") {
    return <Feather name="check" size={11} color={colors.timestamp} />;
  }
  return (
    <View style={{ flexDirection: "row" }}>
      <Feather name="check" size={11} color="#53BDEB" style={{ marginRight: -6 }} />
      <Feather name="check" size={11} color="#53BDEB" />
    </View>
  );
}

export default function MessageBubble({ message }: { message: Message }) {
  const colors = useColors();
  const isSent = message.sent;

  return (
    <View
      style={[
        styles.wrapper,
        isSent ? styles.sentWrapper : styles.receivedWrapper,
      ]}
    >
      <View
        style={[
          styles.bubble,
          isSent
            ? [styles.sentBubble, { backgroundColor: colors.sentBubble }]
            : [styles.receivedBubble, { backgroundColor: colors.receivedBubble }],
        ]}
      >
        <Text style={[styles.text, { color: colors.sentText }]}>{message.text}</Text>
        <View style={styles.meta}>
          <Text style={[styles.time, { color: colors.timestamp }]}>
            {formatTime(message.timestamp)}
          </Text>
          {isSent && <TickIcon status={message.status} />}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 10,
    marginVertical: 2,
  },
  sentWrapper: {
    alignItems: "flex-end",
  },
  receivedWrapper: {
    alignItems: "flex-start",
  },
  bubble: {
    maxWidth: "75%",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 4,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  sentBubble: {
    borderTopRightRadius: 2,
  },
  receivedBubble: {
    borderTopLeftRadius: 2,
  },
  text: {
    fontSize: 15,
    lineHeight: 20,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 3,
    marginTop: 2,
  },
  time: {
    fontSize: 11,
  },
});
