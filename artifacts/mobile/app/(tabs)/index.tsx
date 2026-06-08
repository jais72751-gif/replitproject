import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayer } from "expo-audio";
import * as FileSystem from "expo-file-system";
import * as Haptics from "expo-haptics";
import { useAudioRecorder, AudioModule, RecordingPresets } from "expo-audio";
import * as Speech from "expo-speech";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

type Status = "idle" | "recording" | "thinking" | "speaking";

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { language, medicines, userName, addInteraction } = useApp();

  const [status, setStatus] = useState<Status>("idle");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const scrollRef = useRef<ScrollView>(null);
  const audioUriRef = useRef<string | null>(null);
  const playerRef = useRef<ReturnType<typeof useAudioPlayer> | null>(null);

  const pendingMeds = medicines.filter((m) => {
    const today = new Date().toDateString();
    return !m.taken || m.lastTakenDate !== today;
  });

  const hour = new Date().getHours();
  const timeGreeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  // Pulse animation values
  const scale = useSharedValue(1);
  const ring1 = useSharedValue(0);
  const ring2 = useSharedValue(0);
  const ring1S = useSharedValue(1);
  const ring2S = useSharedValue(1);

  useEffect(() => {
    if (status === "recording") {
      scale.value = withRepeat(
        withSequence(
          withTiming(1.08, { duration: 500, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 500, easing: Easing.inOut(Easing.ease) })
        ), -1, false
      );
      ring1.value = withRepeat(
        withSequence(withTiming(0.55, { duration: 700 }), withTiming(0, { duration: 700 })),
        -1, false
      );
      ring1S.value = withRepeat(withTiming(1.6, { duration: 1400, easing: Easing.out(Easing.ease) }), -1, false);
      ring2.value = withRepeat(
        withSequence(withTiming(0, { duration: 350 }), withTiming(0.35, { duration: 700 }), withTiming(0, { duration: 700 })),
        -1, false
      );
      ring2S.value = withRepeat(withTiming(2.2, { duration: 1400, easing: Easing.out(Easing.ease) }), -1, false);
    } else {
      cancelAnimation(scale); cancelAnimation(ring1); cancelAnimation(ring2);
      cancelAnimation(ring1S); cancelAnimation(ring2S);
      scale.value = withTiming(1, { duration: 200 });
      ring1.value = withTiming(0, { duration: 200 });
      ring2.value = withTiming(0, { duration: 200 });
      ring1S.value = 1; ring2S.value = 1;
    }
  }, [status]);

  const btnStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const r1Style = useAnimatedStyle(() => ({ opacity: ring1.value, transform: [{ scale: ring1S.value }] }));
  const r2Style = useAnimatedStyle(() => ({ opacity: ring2.value, transform: [{ scale: ring2S.value }] }));

  const addMessage = (role: "user" | "assistant", text: string) => {
    const msg: ChatMessage = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      role,
      text,
    };
    setMessages((prev) => [...prev, msg]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    return msg;
  };

  const startRecording = async () => {
    try {
      setErrorMsg(null);

      if (Platform.OS !== "web") {
        const status = await AudioModule.requestRecordingPermissionsAsync();
        if (!status.granted) {
          Alert.alert("Permission needed", "Please allow microphone access to use voice chat.");
          return;
        }
      }

      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        await audioRecorder.prepareToRecordAsync();
        audioRecorder.record();
      }

      setStatus("recording");
    } catch (e: any) {
      setStatus("idle");
      setErrorMsg("Could not start recording. Please check microphone permissions.");
    }
  };

  const stopAndProcess = async () => {
    if (status !== "recording") return;
    setStatus("thinking");

    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    try {
      let audioBase64: string | null = null;
      let recordedUri: string | null = null;

      if (Platform.OS !== "web") {
        await audioRecorder.stop();
        recordedUri = audioRecorder.uri ?? null;
        audioUriRef.current = recordedUri;

        if (recordedUri) {
          audioBase64 = await FileSystem.readAsStringAsync(recordedUri, {
            encoding: FileSystem.EncodingType.Base64,
          });
        }
      }

      const apiBase = Platform.OS === "web"
        ? ""
        : `https://${process.env.EXPO_PUBLIC_DOMAIN}`;

      let fetchOptions: RequestInit;

      if (audioBase64 && Platform.OS !== "web") {
        // Send as JSON with base64 audio — simpler than multipart from native
        fetchOptions = {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            audioBase64,
            language: language.code,
          }),
        };
      } else {
        // Web fallback: send a text query
        fetchOptions = {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: "Hello, how are you?", language: language.code }),
        };
      }

      const response = await fetch(`${apiBase}/api/voice/chat`, fetchOptions);

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Server error ${response.status}`);
      }

      const data = await response.json();
      const { userMessage, assistantText, audioBase64: responseAudio } = data;

      if (userMessage) addMessage("user", userMessage);
      addMessage("assistant", assistantText);
      addInteraction(userMessage || "", assistantText);

      setStatus("speaking");

      // Play the AI voice response
      if (responseAudio && Platform.OS !== "web") {
        try {
          const audioUri = `${FileSystem.cacheDirectory}ve_response_${Date.now()}.mp3`;
          await FileSystem.writeAsStringAsync(audioUri, responseAudio, {
            encoding: FileSystem.EncodingType.Base64,
          });
          // Use expo-speech as reliable fallback since expo-audio player
          // needs a hook at top level — speak the text directly
          Speech.speak(assistantText, {
            language: getSpeechLang(language.code),
            pitch: 1.0,
            rate: 0.88,
            onDone: () => setStatus("idle"),
            onError: () => setStatus("idle"),
          });
        } catch {
          Speech.speak(assistantText, {
            language: getSpeechLang(language.code),
            rate: 0.88,
            onDone: () => setStatus("idle"),
            onError: () => setStatus("idle"),
          });
        }
      } else {
        Speech.speak(assistantText, {
          language: getSpeechLang(language.code),
          rate: 0.88,
          onDone: () => setStatus("idle"),
          onError: () => setStatus("idle"),
        });
        if (Platform.OS === "web") {
          setTimeout(() => setStatus("idle"), 4000);
        }
      }
    } catch (e: any) {
      setStatus("idle");
      setErrorMsg(e?.message || "Something went wrong. Please try again.");
    }
  };

  const handleButtonPress = () => {
    if (status === "idle") {
      startRecording();
    } else if (status === "recording") {
      stopAndProcess();
    } else if (status === "speaking") {
      Speech.stop();
      setStatus("idle");
    }
  };

  const btnColor =
    status === "recording" ? colors.accent :
    status === "thinking" ? colors.mutedForeground :
    status === "speaking" ? colors.success :
    colors.primary;

  const btnIcon: any =
    status === "recording" ? "stop" :
    status === "thinking" ? "hourglass-outline" :
    status === "speaking" ? "volume-high" :
    "mic";

  const btnLabel =
    status === "recording" ? "Tap to stop & send" :
    status === "thinking" ? "Listening to AI..." :
    status === "speaking" ? "Tap to stop" :
    language.listenPrompt;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 12, paddingBottom: bottomPad + 270 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>{timeGreeting},</Text>
          <Text style={[styles.userName, { color: colors.foreground }]}>{userName}</Text>
          <Text style={[styles.langBadge, { color: colors.primary, backgroundColor: colors.primary + "18" }]}>
            {language.nativeLabel}
          </Text>
        </View>

        {pendingMeds.length > 0 && (
          <View style={[styles.alertBanner, { backgroundColor: colors.warning + "18", borderColor: colors.warning }]}>
            <Ionicons name="medical" size={20} color={colors.warning} />
            <Text style={[styles.alertText, { color: colors.warning }]}>
              {pendingMeds.length} medicine{pendingMeds.length > 1 ? "s" : ""} pending today
            </Text>
          </View>
        )}

        {messages.length === 0 ? (
          <View style={styles.emptyChat}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.primary + "12" }]}>
              <Ionicons name="chatbubble-ellipses" size={40} color={colors.primary} />
            </View>
            <Text style={[styles.emptyChatTitle, { color: colors.foreground }]}>
              Voice Assistant
            </Text>
            <Text style={[styles.emptyChatText, { color: colors.mutedForeground }]}>
              Tap the mic button below and speak naturally. I'll listen and answer.
            </Text>
            <View style={styles.hints}>
              {["What time is it?", "What's the weather?", "My medicines", "Call my son"].map((hint) => (
                <View key={hint} style={[styles.hintChip, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Text style={[styles.hintText, { color: colors.mutedForeground }]}>{hint}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <View style={styles.chatList}>
            {messages.map((msg) => (
              <View
                key={msg.id}
                style={[
                  styles.bubble,
                  msg.role === "user"
                    ? [styles.userBubble, { backgroundColor: colors.primary }]
                    : [styles.assistantBubble, { backgroundColor: colors.card, borderColor: colors.border }],
                ]}
              >
                {msg.role === "assistant" && (
                  <View style={[styles.aiBadge, { backgroundColor: colors.primary + "15" }]}>
                    <Ionicons name="sparkles" size={11} color={colors.primary} />
                    <Text style={[styles.aiBadgeText, { color: colors.primary }]}>VoiceElder</Text>
                  </View>
                )}
                <Text style={[styles.bubbleText, { color: msg.role === "user" ? "#fff" : colors.foreground }]}>
                  {msg.text}
                </Text>
              </View>
            ))}
            {status === "thinking" && (
              <View style={[styles.bubble, styles.assistantBubble, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.bubbleText, { color: colors.mutedForeground }]}>Thinking...</Text>
              </View>
            )}
          </View>
        )}

        {errorMsg && (
          <View style={[styles.errorBox, { backgroundColor: colors.destructive + "12", borderColor: colors.destructive }]}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.destructive} />
            <Text style={[styles.errorText, { color: colors.destructive }]}>{errorMsg}</Text>
          </View>
        )}
      </ScrollView>

      {/* Fixed voice panel at bottom */}
      <View style={[
        styles.voicePanel,
        {
          backgroundColor: colors.background + "F8",
          borderTopColor: colors.border,
          paddingBottom: Platform.OS === "web" ? 34 + 84 : insets.bottom + 84,
        },
      ]}>
        <View style={styles.micWrapper}>
          <Animated.View style={[styles.ring, { backgroundColor: btnColor }, r2Style]} />
          <Animated.View style={[styles.ring, { backgroundColor: btnColor }, r1Style]} />
          <Animated.View style={btnStyle}>
            <TouchableOpacity
              onPress={handleButtonPress}
              disabled={status === "thinking"}
              activeOpacity={0.85}
              style={[styles.micBtn, { backgroundColor: btnColor, shadowColor: btnColor }]}
              testID="voice-button"
            >
              <Ionicons name={btnIcon} size={48} color="#fff" />
            </TouchableOpacity>
          </Animated.View>
        </View>
        <Text style={[styles.statusLabel, { color: status === "recording" ? colors.accent : colors.mutedForeground }]}>
          {btnLabel}
        </Text>
      </View>
    </View>
  );
}

function getSpeechLang(code: string): string {
  const map: Record<string, string> = {
    en: "en-IN",
    hi: "hi-IN",
    kn: "kn-IN",
    ta: "ta-IN",
    te: "te-IN",
  };
  return map[code] ?? "en-IN";
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 16 },
  header: { gap: 4 },
  greeting: { fontSize: 17, fontFamily: "Inter_400Regular" },
  userName: { fontSize: 30, fontFamily: "Inter_700Bold" },
  langBadge: {
    fontSize: 13, fontFamily: "Inter_500Medium",
    alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 4,
    borderRadius: 20, marginTop: 4, overflow: "hidden",
  },
  alertBanner: {
    flexDirection: "row", alignItems: "center", gap: 10,
    padding: 14, borderRadius: 14, borderWidth: 1.5,
  },
  alertText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  emptyChat: { alignItems: "center", gap: 14, paddingVertical: 24 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  emptyChatTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  emptyChatText: { fontSize: 16, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 24, paddingHorizontal: 16 },
  hints: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center", marginTop: 4 },
  hintChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  hintText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  chatList: { gap: 12 },
  bubble: { borderRadius: 20, padding: 14, maxWidth: "88%", gap: 6 },
  userBubble: { alignSelf: "flex-end", borderBottomRightRadius: 4 },
  assistantBubble: { alignSelf: "flex-start", borderWidth: 1.5, borderBottomLeftRadius: 4 },
  aiBadge: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  aiBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  bubbleText: { fontSize: 17, fontFamily: "Inter_500Medium", lineHeight: 26 },
  errorBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 12, borderWidth: 1 },
  errorText: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1 },
  voicePanel: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    alignItems: "center", gap: 10, paddingTop: 16,
    borderTopWidth: 1,
  },
  micWrapper: { alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", width: 120, height: 120, borderRadius: 60 },
  micBtn: {
    width: 120, height: 120, borderRadius: 60,
    alignItems: "center", justifyContent: "center",
    shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.35, shadowRadius: 20, elevation: 12,
  },
  statusLabel: { fontSize: 15, fontFamily: "Inter_500Medium", marginBottom: 4 },
});
