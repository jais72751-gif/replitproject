import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Speech from "expo-speech";
import React, { useState } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { Medicine } from "@/context/AppContext";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

interface MedicineCardProps {
  medicine: Medicine;
  onTaken: () => void;
  onDelete: () => void;
}

export default function MedicineCard({
  medicine,
  onTaken,
  onDelete,
}: MedicineCardProps) {
  const colors = useColors();
  const { fontScale } = useApp();
  const checkScale = useSharedValue(1);
  const [speaking, setSpeaking] = useState(false);
  const today = new Date().toDateString();
  const takenToday = medicine.taken && medicine.lastTakenDate === today;

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const handleTaken = () => {
    if (takenToday) return;
    checkScale.value = withSequence(
      withTiming(1.3, { duration: 150 }),
      withTiming(1, { duration: 150 })
    );
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    onTaken();
  };

  const handleSpeak = async () => {
    if (speaking) {
      Speech.stop();
      setSpeaking(false);
      return;
    }
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSpeaking(true);
    const text = `Dadi Ji, apka dawi ka time ho gaya hai. ${medicine.name} lijiye. ${medicine.time} pe ${medicine.dosage} lena na bhoolein.`;
    Speech.speak(text, {
      language: "hi-IN",
      pitch: 1.0,
      rate: 0.85,
      onDone: () => setSpeaking(false),
      onError: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
    });
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: takenToday ? colors.secondary : colors.card,
          borderColor: takenToday ? colors.success : colors.border,
          borderWidth: 1.5,
          shadowColor: colors.primary,
        },
      ]}
    >
      <View style={styles.top}>
        <View
          style={[
            styles.iconBox,
            {
              backgroundColor: takenToday
                ? colors.success + "20"
                : colors.primary + "15",
            },
          ]}
        >
          <Ionicons
            name="medical"
            size={26}
            color={takenToday ? colors.success : colors.primary}
          />
        </View>
        <View style={styles.info}>
          <Text
            style={[
              styles.name,
              {
                color: colors.foreground,
                textDecorationLine: takenToday ? "line-through" : "none",
                fontSize: 17 * fontScale,
              },
            ]}
          >
            {medicine.name}
          </Text>
          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={16} color={colors.mutedForeground} />
            <Text style={[styles.meta, { color: colors.mutedForeground, fontSize: 14 * fontScale }]}>
              {medicine.time}
            </Text>
            <Text style={[styles.dot, { color: colors.mutedForeground }]}>•</Text>
            <Text style={[styles.meta, { color: colors.mutedForeground, fontSize: 14 * fontScale }]}>
              {medicine.dosage}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          onPress={handleSpeak}
          style={[
            styles.speakBtn,
            {
              backgroundColor: speaking
                ? colors.accent + "25"
                : colors.primary + "15",
              borderColor: speaking ? colors.accent : colors.primary + "40",
            },
          ]}
          activeOpacity={0.75}
          testID={`speak-medicine-${medicine.id}`}
        >
          <Ionicons
            name={speaking ? "stop-circle" : "volume-high-outline"}
            size={20}
            color={speaking ? colors.accent : colors.primary}
          />
          <Text
            style={[
              styles.speakLabel,
              { color: speaking ? colors.accent : colors.primary },
            ]}
          >
            {speaking ? "Stop" : "Remind"}
          </Text>
        </TouchableOpacity>

        <Animated.View style={checkStyle}>
          <TouchableOpacity
            onPress={handleTaken}
            style={[
              styles.checkBtn,
              {
                backgroundColor: takenToday ? colors.success : colors.primary,
              },
            ]}
            activeOpacity={0.8}
            testID={`take-medicine-${medicine.id}`}
          >
            <Ionicons
              name={takenToday ? "checkmark" : "checkmark-outline"}
              size={22}
              color="#fff"
            />
          </TouchableOpacity>
        </Animated.View>

        <TouchableOpacity
          onPress={onDelete}
          style={[
            styles.deleteBtn,
            { backgroundColor: colors.destructive + "15" },
          ]}
          activeOpacity={0.7}
          testID={`delete-medicine-${medicine.id}`}
        >
          <Ionicons name="trash-outline" size={20} color={colors.destructive} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 12,
    gap: 12,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    flexShrink: 1,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  meta: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  dot: {
    fontSize: 14,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  speakBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  speakLabel: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  checkBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
});
