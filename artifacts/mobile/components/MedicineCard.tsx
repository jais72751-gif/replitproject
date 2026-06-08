import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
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
  const checkScale = useSharedValue(1);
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

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: takenToday
            ? colors.secondary
            : colors.card,
          borderColor: takenToday ? colors.success : colors.border,
          borderWidth: 1.5,
          shadowColor: colors.primary,
        },
      ]}
    >
      <View style={styles.left}>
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
              },
            ]}
          >
            {medicine.name}
          </Text>
          <View style={styles.metaRow}>
            <Ionicons
              name="time-outline"
              size={16}
              color={colors.mutedForeground}
            />
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              {medicine.time}
            </Text>
            <Text style={[styles.dot, { color: colors.mutedForeground }]}>
              •
            </Text>
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              {medicine.dosage}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.actions}>
        <Animated.View style={checkStyle}>
          <TouchableOpacity
            onPress={handleTaken}
            style={[
              styles.checkBtn,
              {
                backgroundColor: takenToday
                  ? colors.success
                  : colors.primary,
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
          style={[styles.deleteBtn, { backgroundColor: colors.destructive + "15" }]}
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 12,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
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
    marginLeft: 8,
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
