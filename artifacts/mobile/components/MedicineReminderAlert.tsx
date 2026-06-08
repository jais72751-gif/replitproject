import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Speech from "expo-speech";
import React, { useCallback, useEffect, useRef } from "react";
import {
  Modal,
  Platform,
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
import { Medicine } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

interface Props {
  medicine: Medicine | null;
  langCode: string;
  onTaken: (id: string) => void;
  onDismiss: () => void;
}

function getReminderSpeech(medicine: Medicine, langCode: string): string {
  const name = medicine.name;
  // Always lead with the iconic Hindi phrase, then add native language follow-up
  switch (langCode) {
    case "hi":
      return `Mata Ji, apka dawi ka time ho gaya hai. ${name} lijiye. ${name} lijiye.`;
    case "kn":
      return `Mata Ji, apka dawi ka time ho gaya hai. ${name}. Aushadha tegandu koli.`;
    case "ta":
      return `Mata Ji, apka dawi ka time ho gaya hai. ${name}. Marundu edungal.`;
    case "te":
      return `Mata Ji, apka dawi ka time ho gaya hai. ${name}. Mandu teesukoni.`;
    default:
      return `Mata Ji, apka dawi ka time ho gaya hai. Please take your ${name} now.`;
  }
}

function getSpeechLang(code: string): string {
  const map: Record<string, string> = { en: "hi-IN", hi: "hi-IN", kn: "hi-IN", ta: "hi-IN", te: "hi-IN" };
  return map[code] ?? "hi-IN";
}

async function beepHaptics() {
  if (Platform.OS === "web") return;
  for (let i = 0; i < 3; i++) {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await new Promise((r) => setTimeout(r, 350));
  }
}

export default function MedicineReminderAlert({ medicine, langCode, onTaken, onDismiss }: Props) {
  const colors = useColors();
  const repeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Pulse ring animation
  const ring1 = useSharedValue(1);
  const ring2 = useSharedValue(1);
  const ring1Op = useSharedValue(0.6);
  const ring2Op = useSharedValue(0.4);
  const iconBounce = useSharedValue(1);

  const startAnimations = useCallback(() => {
    ring1.value = withRepeat(withTiming(1.5, { duration: 900, easing: Easing.out(Easing.ease) }), -1, false);
    ring1Op.value = withRepeat(withSequence(withTiming(0.5, { duration: 450 }), withTiming(0, { duration: 450 })), -1, false);
    ring2.value = withRepeat(withTiming(2.1, { duration: 1400, easing: Easing.out(Easing.ease) }), -1, false);
    ring2Op.value = withRepeat(withSequence(withTiming(0, { duration: 200 }), withTiming(0.35, { duration: 600 }), withTiming(0, { duration: 600 })), -1, false);
    iconBounce.value = withRepeat(withSequence(withTiming(1.1, { duration: 400 }), withTiming(1, { duration: 400 })), -1, false);
  }, []);

  const stopAnimations = useCallback(() => {
    cancelAnimation(ring1); cancelAnimation(ring2);
    cancelAnimation(ring1Op); cancelAnimation(ring2Op);
    cancelAnimation(iconBounce);
    ring1.value = 1; ring2.value = 1; ring1Op.value = 0; ring2Op.value = 0; iconBounce.value = 1;
  }, []);

  const speakReminder = useCallback(() => {
    if (!medicine) return;
    Speech.stop();
    const text = getReminderSpeech(medicine, langCode);
    Speech.speak(text, { language: getSpeechLang(langCode), pitch: 1.05, rate: 0.85 });
  }, [medicine, langCode]);

  useEffect(() => {
    if (!medicine) {
      stopAnimations();
      Speech.stop();
      if (repeatTimerRef.current) { clearInterval(repeatTimerRef.current); repeatTimerRef.current = null; }
      return;
    }

    startAnimations();
    beepHaptics();
    // Small delay then speak so haptics + animation are already going
    const t = setTimeout(() => speakReminder(), 600);

    // Repeat every 90 seconds if not dismissed
    repeatTimerRef.current = setInterval(() => {
      beepHaptics();
      setTimeout(() => speakReminder(), 600);
    }, 90_000);

    return () => {
      clearTimeout(t);
      if (repeatTimerRef.current) { clearInterval(repeatTimerRef.current); repeatTimerRef.current = null; }
    };
  }, [medicine]);

  const handleTaken = () => {
    if (!medicine) return;
    Speech.stop();
    stopAnimations();
    Speech.speak("Bahut achha, dawa le li. Dhyan rakhen.", { language: "hi-IN", pitch: 1.0, rate: 0.9 });
    onTaken(medicine.id);
  };

  const handleRemindLater = () => {
    Speech.stop();
    stopAnimations();
    onDismiss();
  };

  const r1Style = useAnimatedStyle(() => ({ opacity: ring1Op.value, transform: [{ scale: ring1.value }] }));
  const r2Style = useAnimatedStyle(() => ({ opacity: ring2Op.value, transform: [{ scale: ring2.value }] }));
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: iconBounce.value }] }));

  if (!medicine) return null;

  return (
    <Modal visible animationType="fade" transparent statusBarTranslucent onRequestClose={handleRemindLater}>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: "#F59E0B" }]}>

          {/* Pulsing rings */}
          <View style={styles.iconWrapper}>
            <Animated.View style={[styles.ring, styles.ring2, r2Style, { backgroundColor: "#F59E0B" }]} />
            <Animated.View style={[styles.ring, styles.ring1, r1Style, { backgroundColor: "#F59E0B" }]} />
            <Animated.View style={[styles.iconCircle, { backgroundColor: "#F59E0B" }, iconStyle]}>
              <Ionicons name="medical" size={44} color="#fff" />
            </Animated.View>
          </View>

          {/* Hindi phrase — always shown large */}
          <Text style={[styles.hindiPhrase, { color: "#92400E" }]}>
            🔔 Mata Ji, apka dawi{"\n"}ka time ho gaya hai!
          </Text>

          {/* Medicine name + dosage */}
          <View style={[styles.medicinePill, { backgroundColor: "#FEF3C7", borderColor: "#F59E0B" }]}>
            <Ionicons name="medkit" size={20} color="#D97706" />
            <View>
              <Text style={[styles.medicineName, { color: "#92400E" }]}>{medicine.name}</Text>
              <Text style={[styles.medicineDose, { color: "#B45309" }]}>{medicine.dosage} · {medicine.time}</Text>
            </View>
          </View>

          {/* Repeat speech button */}
          <TouchableOpacity
            onPress={speakReminder}
            style={[styles.replayBtn, { backgroundColor: "#FEF3C7", borderColor: "#F59E0B" }]}
            activeOpacity={0.75}
          >
            <Ionicons name="volume-high" size={18} color="#D97706" />
            <Text style={[styles.replayText, { color: "#D97706" }]}>Suniye phir se</Text>
          </TouchableOpacity>

          {/* Action buttons */}
          <View style={styles.buttons}>
            <TouchableOpacity
              onPress={handleRemindLater}
              style={[styles.laterBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
              activeOpacity={0.8}
            >
              <Ionicons name="time-outline" size={18} color={colors.mutedForeground} />
              <Text style={[styles.laterText, { color: colors.mutedForeground }]}>Baad mein</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleTaken}
              style={styles.takenBtn}
              activeOpacity={0.85}
            >
              <Ionicons name="checkmark-circle" size={20} color="#fff" />
              <Text style={styles.takenText}>Le li ✓</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const ICON_SIZE = 90;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.72)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    borderRadius: 28,
    padding: 28,
    alignItems: "center",
    gap: 18,
    width: "100%",
    maxWidth: 340,
    borderWidth: 2,
    shadowColor: "#F59E0B",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 28,
    elevation: 20,
  },
  iconWrapper: {
    width: ICON_SIZE * 2.4,
    height: ICON_SIZE * 2.4,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  ring: {
    position: "absolute",
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: ICON_SIZE / 2,
  },
  ring1: {},
  ring2: {},
  iconCircle: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: ICON_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#F59E0B",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 12,
  },
  hindiPhrase: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
    lineHeight: 34,
  },
  medicinePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    width: "100%",
  },
  medicineName: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  medicineDose: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    marginTop: 1,
  },
  replayBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1.5,
  },
  replayText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  buttons: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
    marginTop: 4,
  },
  laterBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  laterText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  takenBtn: {
    flex: 1.4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: "#22C55E",
    shadowColor: "#22C55E",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  takenText: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
});
