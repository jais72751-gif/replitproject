import { Ionicons, MaterialIcons } from "@expo/vector-icons";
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
  withTiming,
} from "react-native-reanimated";
import { Contact } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

interface ContactCardProps {
  contact: Contact;
  callingLabel: string;
  onDelete: () => void;
}

const RELATION_ICONS: Record<string, string> = {
  Son: "person",
  Daughter: "person",
  Doctor: "medkit",
  Wife: "heart",
  Husband: "heart",
  Friend: "people",
  Neighbor: "home",
  default: "person",
};

const RELATION_COLORS: Record<string, string> = {
  Doctor: "#0EA5E9",
  default: "",
};

export default function ContactCard({
  contact,
  callingLabel,
  onDelete,
}: ContactCardProps) {
  const colors = useColors();
  const [calling, setCalling] = useState(false);
  const scale = useSharedValue(1);

  const iconName =
    (RELATION_ICONS[contact.relation] as any) || RELATION_ICONS["default"];

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handleCall = async () => {
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
    scale.value = withSequence(
      withTiming(0.95, { duration: 100 }),
      withTiming(1, { duration: 100 })
    );
    setCalling(true);
    const url = `tel:${contact.phone.replace(/\s/g, "")}`;
    if (Platform.OS !== "web") {
      Linking.openURL(url).catch(() => {});
    } else {
      Alert.alert(`${callingLabel} ${contact.name}`, contact.phone);
    }
    setTimeout(() => setCalling(false), 3000);
  };

  return (
    <Animated.View style={cardStyle}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: calling ? colors.primary : colors.border,
            borderWidth: 1.5,
            shadowColor: colors.primary,
          },
        ]}
      >
        <View
          style={[
            styles.avatar,
            {
              backgroundColor:
                contact.relation === "Doctor"
                  ? "#0EA5E9" + "20"
                  : colors.primary + "15",
            },
          ]}
        >
          <Ionicons
            name={iconName as any}
            size={28}
            color={
              contact.relation === "Doctor" ? "#0EA5E9" : colors.primary
            }
          />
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
        <View style={styles.actions}>
          <TouchableOpacity
            onPress={handleCall}
            style={[
              styles.callBtn,
              {
                backgroundColor: calling ? colors.success : colors.primary,
              },
            ]}
            activeOpacity={0.85}
            testID={`call-${contact.id}`}
          >
            <Ionicons
              name={calling ? "call" : "call-outline"}
              size={24}
              color="#fff"
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onDelete}
            style={[
              styles.deleteBtn,
              { backgroundColor: colors.destructive + "15" },
            ]}
            activeOpacity={0.7}
            testID={`delete-contact-${contact.id}`}
          >
            <Ionicons name="trash-outline" size={20} color={colors.destructive} />
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 12,
    gap: 12,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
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
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  phone: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  callBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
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
