import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  FlatList,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import MessageBubble from "@/components/MessageBubble";
import { useBluetooth } from "@/context/BluetoothContext";
import { useColors } from "@/hooks/useColors";

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { deviceId, deviceName } = useLocalSearchParams<{ deviceId: string; deviceName: string }>();
  const { messages, sendMessage, disconnectDevice, clearMessages } = useBluetooth();
  const [input, setInput] = useState("");
  const flatRef = useRef<FlatList>(null);

  const deviceMessages = (messages[deviceId] || []).slice().reverse();

  const handleSend = useCallback(() => {
    const text = input.trim();
    if (!text || !deviceId) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    sendMessage(deviceId, text);
    setInput("");
  }, [input, deviceId, sendMessage]);

  const handleDisconnect = () => {
    disconnectDevice();
    router.back();
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.chatBackground }]}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      <StatusBar barStyle="light-content" backgroundColor={colors.headerBg} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.headerBg, paddingTop: topPad + 6 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} testID="button-back">
          <Feather name="arrow-left" size={22} color="#fff" />
        </TouchableOpacity>

        <View style={[styles.avatar, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
          <Feather name="smartphone" size={18} color="#fff" />
        </View>

        <View style={styles.headerInfo}>
          <Text style={styles.headerName} numberOfLines={1}>{deviceName || "جهاز"}</Text>
          <Text style={styles.headerStatus}>
            <View style={styles.onlineDot} />
            {"  متصل عبر البلوتوث"}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => clearMessages(deviceId)}
            testID="button-clear"
          >
            <Feather name="trash-2" size={20} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIcon}
            onPress={handleDisconnect}
            testID="button-disconnect"
          >
            <Feather name="bluetooth-off" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Chat background pattern overlay */}
      <View style={[StyleSheet.absoluteFill, { top: topPad + 56, zIndex: 0 }]} pointerEvents="none">
        <View style={[styles.bgPattern]} />
      </View>

      {/* Messages */}
      <FlatList
        ref={flatRef}
        data={deviceMessages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <MessageBubble message={item} />}
        inverted
        contentContainerStyle={[
          styles.messageList,
          { paddingBottom: 10 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        scrollEnabled={!!deviceMessages.length}
        ListEmptyComponent={
          <View style={styles.emptyChat}>
            <View style={[styles.emptyBubble, { backgroundColor: "rgba(0,0,0,0.06)" }]}>
              <Feather name="lock" size={14} color="#8696A0" />
              <Text style={styles.emptyBubbleText}>
                الرسائل مشفرة ومرسلة عبر البلوتوث فقط
              </Text>
            </View>
          </View>
        }
      />

      {/* Input Bar */}
      <View
        style={[
          styles.inputBar,
          {
            backgroundColor: colors.background,
            paddingBottom: bottomPad + 6,
          },
        ]}
      >
        <View style={[styles.inputWrapper, { backgroundColor: colors.secondary }]}>
          <TouchableOpacity style={styles.inputIcon} testID="button-emoji">
            <Feather name="smile" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>
          <TextInput
            style={[styles.input, { color: colors.text }]}
            placeholder="اكتب رسالة..."
            placeholderTextColor={colors.mutedForeground}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={500}
            testID="input-message"
            textAlign="right"
          />
          <TouchableOpacity style={styles.inputIcon} testID="button-attachment">
            <Feather name="paperclip" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[
            styles.sendBtn,
            { backgroundColor: input.trim() ? colors.primary : colors.secondary },
          ]}
          onPress={handleSend}
          disabled={!input.trim()}
          testID="button-send"
          activeOpacity={0.8}
        >
          <Feather
            name={input.trim() ? "send" : "mic"}
            size={20}
            color={input.trim() ? "#fff" : colors.mutedForeground}
          />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingBottom: 10,
    zIndex: 10,
  },
  backBtn: {
    padding: 6,
    marginRight: 4,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  headerInfo: {
    flex: 1,
  },
  headerName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
  headerStatus: {
    fontSize: 12,
    color: "rgba(255,255,255,0.8)",
    flexDirection: "row",
    alignItems: "center",
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#25D366",
    marginRight: 4,
  },
  headerActions: {
    flexDirection: "row",
    gap: 4,
  },
  headerIcon: {
    padding: 6,
  },
  bgPattern: {
    flex: 1,
    opacity: 0.04,
  },
  messageList: {
    paddingHorizontal: 4,
    paddingTop: 10,
    flexGrow: 1,
    justifyContent: "flex-end",
  },
  emptyChat: {
    alignItems: "center",
    paddingVertical: 40,
    transform: [{ scaleY: -1 }],
  },
  emptyBubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
  },
  emptyBubbleText: {
    fontSize: 12,
    color: "#8696A0",
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 10,
    paddingTop: 8,
    gap: 8,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
    borderRadius: 24,
    paddingHorizontal: 6,
    paddingVertical: 6,
    gap: 4,
    minHeight: 44,
  },
  inputIcon: {
    padding: 4,
    alignSelf: "flex-end",
  },
  input: {
    flex: 1,
    fontSize: 15,
    maxHeight: 120,
    lineHeight: 20,
    paddingVertical: 4,
    paddingHorizontal: 2,
    textAlignVertical: "center",
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 0,
  },
});
