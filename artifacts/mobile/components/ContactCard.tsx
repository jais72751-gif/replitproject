import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  Linking,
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
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Contact } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

interface ContactCardProps {
  contact: Contact;
  callingLabel: string;
  onDelete: () => void;
}

const RELATION_ICONS: Record<string, keyof typeof import("@expo/vector-icons").Ionicons.glyphMap> = {
  Son: "person",
  Daughter: "person",
  Doctor: "medkit",
  Wife: "heart",
  Husband: "heart",
  Friend: "people",
  Neighbor: "home",
  default: "person",
};

export default function ContactCard({
  contact,
  callingLabel,
  onDelete,
}: ContactCardProps) {
  const colors = useColors();
  const [calling, setCalling] = useState(false);
  const btnScale = useSharedValue(1);

  const iconName: any =
    RELATION_ICONS[contact.relation] ?? RELATION_ICONS["default"];

  const isDoctor = contact.relation === "Doctor";
  const avatarBg = isDoctor ? "#0EA5E9" + "20" : colors.primary + "18";
  const avatarColor = isDoctor ? "#0EA5E9" : colors.primary;

  const btnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: btnScale.value }],
  }));

  const handleCall = async () => {
    if (calling) return;

    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
    btnScale.value = withSequence(
      withTiming(0.9, { duration: 80 }),
      withSpring(1, { damping: 6 })
    );

    const cleanPhone = contact.phone.replace(/[\s\-()]/g, "");
    const url = `tel:${cleanPhone}`;

    if (Platform.OS !== "web") {
      try {
        const supported = await Linking.canOpenURL(url);
        if (supported) {
          await Linking.openURL(url);
          setCalling(true);
          setTimeout(() => setCalling(false), 4000);
        } else {
          Alert.alert("Cannot Call", "Your device doesn't support phone calls.");
        }
      } catch {
        Alert.alert("Cannot Call", "Unable to make the call. Please try manually.");
      }
    } else {
      Alert.alert(
        `${callingLabel} ${contact.name}`,
        `📞 ${contact.phone}\n\nOn a real phone, this will open the dialer automatically.`,
        [{ text: "OK" }]
      );
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: calling ? colors.primary : colors.border,
          borderWidth: 1.5,
          shadowColor: calling ? colors.primary : "#000",
        },
      ]}
    >
      <View style={[styles.avatar, { backgroundColor: avatarBg }]}>
        <Ionicons name={iconName} size={28} color={avatarColor} />
      </View>

      <View style={styles.info}>
        <Text style={[styles.name, { color: colors.foreground }]}>
          {contact.name}
        </Text>
        <Text style={[styles.relation, { color: colors.mutedForeground }]}>
          {contact.relation}
        </Text>
        <Text style={[styles.phone, { color: colors.mutedForeground }]}>
          {contact.phone}
        </Text>
      </View>

      <View style={styles.right}>
        <Animated.View style={btnStyle}>
          <TouchableOpacity
            onPress={handleCall}
            activeOpacity={0.85}
            testID={`call-${contact.id}`}
            style={[
              styles.callBtn,
              {
                backgroundColor: calling ? colors.success : colors.primary,
                shadowColor: calling ? colors.success : colors.primary,
              },
            ]}
          >
            <Ionicons
              name={calling ? "call" : "call"}
              size={28}
              color="#fff"
            />
          </TouchableOpacity>
        </Animated.View>
        {calling && (
          <Text style={[styles.callingText, { color: colors.success }]}>
            Calling…
          </Text>
        )}
        <TouchableOpacity
          onPress={onDelete}
          style={[styles.deleteBtn, { backgroundColor: colors.destructive + "15" }]}
          activeOpacity={0.7}
          testID={`delete-contact-${contact.id}`}
        >
          <Ionicons name="trash-outline" size={18} color={colors.destructive} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
    marginBottom: 12,
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
  },
  relation: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  phone: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  right: {
    alignItems: "center",
    gap: 6,
  },
  callBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  callingText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  deleteBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
});
