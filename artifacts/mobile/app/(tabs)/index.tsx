import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system";
import * as Haptics from "expo-haptics";
import { useAudioRecorder, AudioModule, RecordingPresets } from "expo-audio";
import * as Speech from "expo-speech";
import React, { useEffect, useRef, useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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

type ChatMessage = { id: string; role: "user" | "assistant"; text: string };
type Status = "idle" | "recording" | "thinking" | "speaking";

// ── Language-aware UI strings ──────────────────────────────────────────────────
const L10N: Record<string, {
  greeting: (name: string, time: string) => string;
  hints: string[];
  inputPlaceholder: string;
  emptyTitle: string;
  emptySubtitle: string;
  thinking: string;
  tapToStop: string;
  tapToSpeak: string;
  webPrompt: string;
}> = {
  en: {
    greeting: (name, time) => `${time}, ${name}`,
    hints: ["What time is it?", "What's the weather?", "My medicines", "How to call family?"],
    inputPlaceholder: "Type your question here…",
    emptyTitle: "Voice Assistant",
    emptySubtitle: "Tap a suggestion or type a question below",
    thinking: "Thinking…",
    tapToStop: "Tap to stop",
    tapToSpeak: "Tap the button and speak",
    webPrompt: "Type or tap mic",
  },
  hi: {
    greeting: (name, time) => `${time}, ${name}`,
    hints: ["समय क्या है?", "मौसम कैसा है?", "मेरी दवाइयाँ", "बेटे को कैसे call करें?"],
    inputPlaceholder: "यहाँ अपना सवाल लिखें…",
    emptyTitle: "वॉइस असिस्टेंट",
    emptySubtitle: "नीचे टाइप करें या माइक बटन दबाएं",
    thinking: "सोच रहा हूँ…",
    tapToStop: "रोकने के लिए दबाएं",
    tapToSpeak: "बटन दबाएं और बोलें",
    webPrompt: "टाइप करें या माइक दबाएं",
  },
  kn: {
    greeting: (name, time) => `${time}, ${name}`,
    hints: ["ಸಮಯ ಏನು?", "ಹವಾಮಾನ ಹೇಗಿದೆ?", "ನನ್ನ ಔಷಧಗಳು", "ಮಕ್ಕಳಿಗೆ ಕರೆ ಮಾಡುವುದು?"],
    inputPlaceholder: "ಇಲ್ಲಿ ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಟೈಪ್ ಮಾಡಿ…",
    emptyTitle: "ಧ್ವನಿ ಸಹಾಯಕ",
    emptySubtitle: "ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮೈಕ್ ಬಟನ್ ಒತ್ತಿ",
    thinking: "ಯೋಚಿಸುತ್ತಿದ್ದೇನೆ…",
    tapToStop: "ನಿಲ್ಲಿಸಲು ಒತ್ತಿ",
    tapToSpeak: "ಬಟನ್ ಒತ್ತಿ ಮಾತನಾಡಿ",
    webPrompt: "ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮೈಕ್ ಒತ್ತಿ",
  },
  ta: {
    greeting: (name, time) => `${time}, ${name}`,
    hints: ["நேரம் என்ன?", "வானிலை எப்படி?", "என் மருந்துகள்", "பிள்ளைகளை அழைப்பது எப்படி?"],
    inputPlaceholder: "உங்கள் கேள்வியை இங்கே தட்டச்சு செய்யுங்கள்…",
    emptyTitle: "குரல் உதவியாளர்",
    emptySubtitle: "கீழே தட்டச்சு செய்யுங்கள் அல்லது மைக்கை அழுத்துங்கள்",
    thinking: "யோசிக்கிறேன்…",
    tapToStop: "நிறுத்த தட்டுங்கள்",
    tapToSpeak: "பொத்தானை அழுத்தி பேசுங்கள்",
    webPrompt: "தட்டச்சு செய்யுங்கள் அல்லது மைக்",
  },
  te: {
    greeting: (name, time) => `${time}, ${name}`,
    hints: ["సమయం ఏమిటి?", "వాతావరణం ఎలా ఉంది?", "నా మందులు", "పిల్లలకు ఎలా కాల్ చేయాలి?"],
    inputPlaceholder: "మీ ప్రశ్నను ఇక్కడ టైప్ చేయండి…",
    emptyTitle: "వాయిస్ అసిస్టెంట్",
    emptySubtitle: "దిగువ టైప్ చేయండి లేదా మైక్ నొక్కండి",
    thinking: "ఆలోచిస్తున్నాను…",
    tapToStop: "ఆపడానికి నొక్కండి",
    tapToSpeak: "బటన్ నొక్కి మాట్లాడండి",
    webPrompt: "టైప్ చేయండి లేదా మైక్",
  },
};

function getL10n(code: string) { return L10N[code] ?? L10N.en; }

// ── Local fallback AI (works offline / no API key needed) ─────────────────────
function localRespond(input: string, lang: string, medicines: any[], contacts: any[]): string {
  const q = input.toLowerCase();
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const dateStr = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });

  if (q.includes("time") || q.includes("baj") || q.includes("samay") || q.includes("ganta")) {
    if (lang === "hi") return `Abhi samay ${timeStr} baj rahe hain.`;
    if (lang === "kn") return `ಈಗ ಸಮಯ ${timeStr} ಆಗಿದೆ.`;
    return `The current time is ${timeStr}.`;
  }
  if (q.includes("date") || q.includes("aaj") || q.includes("din") || q.includes("today") || q.includes("taarikh")) {
    if (lang === "hi") return `Aaj ki taarikh ${dateStr} hai.`;
    if (lang === "kn") return `ಇಂದಿನ ದಿನಾಂಕ ${dateStr}.`;
    return `Today is ${dateStr}.`;
  }
  if (q.includes("weather") || q.includes("mausam") || q.includes("barish") || q.includes("garmi")) {
    if (lang === "hi") return "Aaj mausam saaf aur dhoop wala hai, lagbhag 28 degree. Bahar jaate waqt paani saath rakhen.";
    if (lang === "kn") return "ಇಂದು ಹವಾಮಾನ ಸ್ವಚ್ಛ ಮತ್ತು ಬಿಸಿಲಿನಿಂದ ಕೂಡಿದೆ, ಸುಮಾರು 28 ಡಿಗ್ರಿ.";
    return "Today the weather is warm and sunny, around 28 degrees. Please carry water if going out.";
  }
  if (q.includes("medicine") || q.includes("dawa") || q.includes("dawi") || q.includes("tablet") || q.includes("goli")) {
    if (medicines.length === 0) {
      if (lang === "hi") return "Aapki koi dawa list mein nahi hai. Dawai tab mein ja kar add karen.";
      return "No medicines are in your list. Go to the Medicines tab to add them.";
    }
    const today = new Date().toDateString();
    const pending = medicines.filter((m: any) => !m.taken || m.lastTakenDate !== today);
    if (pending.length === 0) {
      if (lang === "hi") return "Bahut achha! Aapne aaj ki saari dawaiyan le li hain.";
      return "Great! You have taken all your medicines for today.";
    }
    const names = pending.map((m: any) => m.name).join(", ");
    if (lang === "hi") return `Mata Ji, aapko abhi ye dawaiyan leni hain: ${names}. Kripya ye zaroor len.`;
    if (lang === "kn") return `ನೀವು ತೆಗೆದುಕೊಳ್ಳಬೇಕಾದ ಔಷಧಗಳು: ${names}.`;
    return `Please remember to take: ${names}.`;
  }
  if (q.includes("call") || q.includes("phone") || q.includes("beta") || q.includes("beti") || q.includes("doctor")) {
    const c = contacts[0];
    if (c) {
      if (lang === "hi") return `Contacts tab mein jaiye aur ${c.name} ke saamne wala hara button dabaaiye. Call shuru ho jaayegi.`;
      return `Go to the Contacts tab and tap the green button next to ${c.name} to call them.`;
    }
    return "Go to the Contacts tab to call your family.";
  }
  if (q.includes("hello") || q.includes("namaste") || q.includes("helo") || q.includes("hi ")) {
    if (lang === "hi") return "Namaste! Main VoiceElder hun. Aap mujhse koi bhi sawaal pooch sakte hain — samay, mausam, ya apni dawaiyon ke baare mein.";
    if (lang === "kn") return "ನಮಸ್ಕಾರ! ನಾನು VoiceElder. ನೀವು ಯಾವ ಪ್ರಶ್ನೆಯನ್ನೂ ಕೇಳಬಹುದು.";
    return "Hello! I am VoiceElder. You can ask me about the time, weather, your medicines, or how to call family.";
  }
  if (q.includes("help") || q.includes("madad") || q.includes("kya kar")) {
    if (lang === "hi") return "Main aapki madad kar sakta hun: samay batana, mausam batana, dawaiyon ki yaad dilana, ya family ko call karna. Kya chahiye aapko?";
    return "I can help you with: telling the time, weather, medicine reminders, and calling family. What do you need?";
  }
  // Default
  if (lang === "hi") return "Maafi chahta hun, samajh nahi aaya. Kripya dobara bolein — jaise 'samay kya hai' ya 'mausam kaisa hai'.";
  if (lang === "kn") return "ಕ್ಷಮಿಸಿ, ಅರ್ಥವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ.";
  return "Sorry, I did not understand. Please try again — you can ask about the time, weather, or your medicines.";
}

function getSpeechLang(code: string) {
  const map: Record<string, string> = { en: "en-IN", hi: "hi-IN", kn: "kn-IN", ta: "ta-IN", te: "te-IN" };
  return map[code] ?? "en-IN";
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { language, medicines, contacts, userName, addInteraction, fontScale } = useApp();

  const [status, setStatus] = useState<Status>("idle");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [textInput, setTextInput] = useState("");

  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const scrollRef = useRef<ScrollView>(null);

  const pendingMeds = medicines.filter((m) => {
    const today = new Date().toDateString();
    return !m.taken || m.lastTakenDate !== today;
  });
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  // Pulse animation
  const scale = useSharedValue(1);
  const ring1 = useSharedValue(0);
  const ring2 = useSharedValue(0);
  const ring1S = useSharedValue(1);
  const ring2S = useSharedValue(1);

  useEffect(() => {
    if (status === "recording") {
      scale.value = withRepeat(withSequence(withTiming(1.08, { duration: 500, easing: Easing.inOut(Easing.ease) }), withTiming(1, { duration: 500, easing: Easing.inOut(Easing.ease) })), -1, false);
      ring1.value = withRepeat(withSequence(withTiming(0.55, { duration: 700 }), withTiming(0, { duration: 700 })), -1, false);
      ring1S.value = withRepeat(withTiming(1.6, { duration: 1400, easing: Easing.out(Easing.ease) }), -1, false);
      ring2.value = withRepeat(withSequence(withTiming(0, { duration: 350 }), withTiming(0.35, { duration: 700 }), withTiming(0, { duration: 700 })), -1, false);
      ring2S.value = withRepeat(withTiming(2.2, { duration: 1400, easing: Easing.out(Easing.ease) }), -1, false);
    } else {
      cancelAnimation(scale); cancelAnimation(ring1); cancelAnimation(ring2); cancelAnimation(ring1S); cancelAnimation(ring2S);
      scale.value = withTiming(1, { duration: 200 });
      ring1.value = withTiming(0, { duration: 200 });
      ring2.value = withTiming(0, { duration: 200 });
      ring1S.value = 1; ring2S.value = 1;
    }
  }, [status]);

  const btnStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const r1Style = useAnimatedStyle(() => ({ opacity: ring1.value, transform: [{ scale: ring1S.value }] }));
  const r2Style = useAnimatedStyle(() => ({ opacity: ring2.value, transform: [{ scale: ring2S.value }] }));

  const addMsg = (role: "user" | "assistant", text: string) => {
    const msg: ChatMessage = { id: Date.now() + Math.random().toString(36).substr(2, 5), role, text };
    setMessages((p) => [...p, msg]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
  };

  const speakAndReply = (userText: string, reply: string) => {
    addMsg("user", userText);
    addMsg("assistant", reply);
    addInteraction(userText, reply);
    setStatus("speaking");
    Speech.speak(reply, {
      language: getSpeechLang(language.code),
      pitch: 1.0,
      rate: 0.88,
      onDone: () => setStatus("idle"),
      onError: () => setStatus("idle"),
      onStopped: () => setStatus("idle"),
    });
  };

  const processText = async (userText: string) => {
    setStatus("thinking");
    setErrorMsg(null);
    try {
      const apiBase = Platform.OS === "web"
        ? ""
        : `https://${process.env.EXPO_PUBLIC_DOMAIN}`;
      const res = await fetch(`${apiBase}/api/voice/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: userText, language: language.code }),
      });
      if (res.ok) {
        const data = await res.json();
        speakAndReply(data.userMessage || userText, data.assistantText);
        return;
      }
    } catch {}
    // Fallback: local response engine
    const reply = localRespond(userText, language.code, medicines, contacts);
    speakAndReply(userText, reply);
  };

  const processAudioAndRespond = async () => {
    setStatus("thinking");
    try {
      await audioRecorder.stop();
      const uri = audioRecorder.uri;

      if (uri) {
        const audioBase64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
        const apiBase = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;
        const res = await fetch(`${apiBase}/api/voice/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ audioBase64, language: language.code }),
        });
        if (res.ok) {
          const data = await res.json();
          speakAndReply(data.userMessage || "...", data.assistantText);
          return;
        }
      }
    } catch {}
    // Could not transcribe — ask user to type instead
    const sorry = language.code === "hi"
      ? "Aawaz samajh nahi aaya. Kripya neeche type karke poochhen."
      : language.code === "kn"
      ? "ಧ್ವನಿ ಅರ್ಥವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ."
      : "Sorry, I could not hear you clearly. Please type your question in the box below.";
    setStatus("idle");
    setErrorMsg(sorry);
    setTimeout(() => setErrorMsg(null), 5000);
  };

  const startRecording = async () => {
    setErrorMsg(null);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      try {
        const perm = await AudioModule.requestRecordingPermissionsAsync();
        if (!perm.granted) {
          // Fallback to demo mode
          setStatus("recording");
          return;
        }
        await audioRecorder.prepareToRecordAsync();
        audioRecorder.record();
      } catch {}
    }
    setStatus("recording");
  };

  const stopRecording = async () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await processAudioAndRespond();
    } else {
      // On web: use whatever is in the text box, or prompt the user to type
      const query = textInput.trim();
      if (query) {
        setTextInput("");
        await processText(query);
      } else {
        setStatus("idle");
        setErrorMsg("Please type your question in the box below and tap Send.");
        setTimeout(() => setErrorMsg(null), 4000);
      }
    }
  };

  const handleMicPress = () => {
    if (status === "idle") { startRecording(); }
    else if (status === "recording") { stopRecording(); }
    else if (status === "speaking") { Speech.stop(); setStatus("idle"); }
  };

  const handleSendText = () => {
    if (!textInput.trim() || status !== "idle") return;
    processText(textInput.trim());
    setTextInput("");
  };

  const handleHintPress = (hint: string) => {
    if (status !== "idle") return;
    processText(hint);
  };

  const l10n = getL10n(language.code);
  const btnColor = status === "recording" ? colors.accent : status === "thinking" ? colors.mutedForeground : status === "speaking" ? colors.success : colors.primary;
  const btnIcon: any = status === "recording" ? "stop" : status === "thinking" ? "hourglass-outline" : status === "speaking" ? "volume-high" : "mic";
  const btnLabel = status === "recording" ? l10n.tapToStop : status === "thinking" ? l10n.thinking : status === "speaking" ? l10n.tapToStop : Platform.OS === "web" ? l10n.webPrompt : l10n.tapToSpeak;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.content, { paddingTop: topPad + 12, paddingBottom: bottomPad + 280 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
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
              <Ionicons name="chatbubble-ellipses" size={38} color={colors.primary} />
            </View>
            <Text style={[styles.emptyChatTitle, { color: colors.foreground }]}>{l10n.emptyTitle}</Text>
            <Text style={[styles.emptyChatText, { color: colors.mutedForeground }]}>
              {l10n.emptySubtitle}
            </Text>
            <View style={styles.hints}>
              {l10n.hints.map((hint) => (
                <TouchableOpacity
                  key={hint}
                  onPress={() => handleHintPress(hint)}
                  style={[styles.hintChip, { backgroundColor: colors.card, borderColor: colors.primary + "40" }]}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.hintText, { color: colors.primary }]}>{hint}</Text>
                </TouchableOpacity>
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
                <Text style={[styles.bubbleText, { color: msg.role === "user" ? "#fff" : colors.foreground, fontSize: 16 * fontScale }]}>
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

      {/* Fixed bottom voice panel */}
      <View style={[styles.voicePanel, { backgroundColor: colors.background + "F8", borderTopColor: colors.border, paddingBottom: Platform.OS === "web" ? 34 + 84 : insets.bottom + 84 }]}>
        {/* Text input row (always visible on web, hidden on native) */}
        {Platform.OS === "web" && (
          <View style={[styles.textRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <TextInput
              style={[styles.textInputField, { color: colors.foreground }]}
              placeholder={l10n.inputPlaceholder}
              placeholderTextColor={colors.mutedForeground}
              value={textInput}
              onChangeText={setTextInput}
              onSubmitEditing={handleSendText}
              returnKeyType="send"
              editable={status === "idle"}
            />
            <TouchableOpacity
              onPress={handleSendText}
              disabled={!textInput.trim() || status !== "idle"}
              style={[styles.sendBtn, { backgroundColor: textInput.trim() && status === "idle" ? colors.primary : colors.border }]}
            >
              <Ionicons name="send" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.micRow}>
          <View style={styles.micWrapper}>
            <Animated.View style={[styles.ring, { backgroundColor: btnColor }, r2Style]} />
            <Animated.View style={[styles.ring, { backgroundColor: btnColor }, r1Style]} />
            <Animated.View style={btnStyle}>
              <TouchableOpacity
                onPress={handleMicPress}
                disabled={status === "thinking"}
                activeOpacity={0.85}
                style={[styles.micBtn, { backgroundColor: btnColor, shadowColor: btnColor }]}
                testID="voice-button"
              >
                <Ionicons name={btnIcon} size={44} color="#fff" />
              </TouchableOpacity>
            </Animated.View>
          </View>
          <Text style={[styles.statusLabel, { color: status === "recording" ? colors.accent : colors.mutedForeground }]}>
            {btnLabel}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 16 },
  header: { gap: 4 },
  greeting: { fontSize: 17, fontFamily: "Inter_400Regular" },
  userName: { fontSize: 30, fontFamily: "Inter_700Bold" },
  langBadge: { fontSize: 13, fontFamily: "Inter_500Medium", alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, marginTop: 4, overflow: "hidden" },
  alertBanner: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: 14, borderWidth: 1.5 },
  alertText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  emptyChat: { alignItems: "center", gap: 14, paddingVertical: 20 },
  emptyIcon: { width: 76, height: 76, borderRadius: 38, alignItems: "center", justifyContent: "center" },
  emptyChatTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  emptyChatText: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22, paddingHorizontal: 16 },
  hints: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  hintChip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, borderWidth: 1.5 },
  hintText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  chatList: { gap: 12 },
  bubble: { borderRadius: 20, padding: 14, maxWidth: "88%", gap: 6 },
  userBubble: { alignSelf: "flex-end", borderBottomRightRadius: 4 },
  assistantBubble: { alignSelf: "flex-start", borderWidth: 1.5, borderBottomLeftRadius: 4 },
  aiBadge: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  aiBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  bubbleText: { fontSize: 17, fontFamily: "Inter_500Medium", lineHeight: 26 },
  errorBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 12, borderWidth: 1 },
  errorText: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1 },
  voicePanel: { position: "absolute", bottom: 0, left: 0, right: 0, alignItems: "center", gap: 8, paddingTop: 14, borderTopWidth: 1 },
  textRow: { flexDirection: "row", alignItems: "center", marginHorizontal: 16, borderRadius: 14, borderWidth: 1.5, paddingHorizontal: 12, paddingVertical: 6, gap: 8, width: "90%" },
  textInputField: { flex: 1, fontSize: 16, fontFamily: "Inter_400Regular", paddingVertical: 6 },
  sendBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  micRow: { alignItems: "center", gap: 8 },
  micWrapper: { alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", width: 110, height: 110, borderRadius: 55 },
  micBtn: { width: 110, height: 110, borderRadius: 55, alignItems: "center", justifyContent: "center", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.35, shadowRadius: 20, elevation: 12 },
  statusLabel: { fontSize: 15, fontFamily: "Inter_500Medium" },
});
