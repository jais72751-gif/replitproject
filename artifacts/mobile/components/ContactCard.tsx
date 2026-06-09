import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Linking,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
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
import { Contact, useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

interface ContactCardProps {
  contact: Contact;
  callingLabel: string;
  onDelete: () => void;
  onEdit: (updates: { name: string; phone: string; relation: string }) => void;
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

const RELATIONS = ["Son", "Daughter", "Wife", "Husband", "Friend", "Doctor", "Neighbor", "Other"];

export default function ContactCard({ contact, callingLabel, onDelete, onEdit }: ContactCardProps) {
  const colors = useColors();
  const { fontScale } = useApp();
  const [calling, setCalling] = useState(false);
  const [showCallModal, setShowCallModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [editName, setEditName] = useState(contact.name);
  const [editPhone, setEditPhone] = useState(contact.phone);
  const [editRelation, setEditRelation] = useState(contact.relation);

  const btnScale = useSharedValue(1);

  const iconName: any = RELATION_ICONS[contact.relation] ?? RELATION_ICONS["default"];
  const isDoctor = contact.relation === "Doctor";
  const avatarBg = isDoctor ? "#0EA5E910" : colors.primary + "18";
  const avatarColor = isDoctor ? "#0EA5E9" : colors.primary;

  const btnStyle = useAnimatedStyle(() => ({ transform: [{ scale: btnScale.value }] }));

  const animateBtn = () => {
    btnScale.value = withSequence(
      withTiming(0.88, { duration: 80 }),
      withSpring(1, { damping: 6 })
    );
  };

  const dialNumber = async () => {
    const url = `tel:${contact.phone}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        setCalling(true);
        await Linking.openURL(url);
        setTimeout(() => setCalling(false), 5000);
      } else {
        setErrorMsg("Phone calls are not supported on this device.");
        setTimeout(() => setErrorMsg(null), 4000);
      }
    } catch {
      setErrorMsg("Could not open dialer. Please dial manually.");
      setTimeout(() => setErrorMsg(null), 4000);
    }
  };

  const handleCall = async () => {
    if (calling) return;
    animateBtn();
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await dialNumber();
    } else {
      setShowCallModal(true);
    }
  };

  const openEdit = () => {
    setEditName(contact.name);
    setEditPhone(contact.phone);
    setEditRelation(contact.relation);
    setShowEditModal(true);
  };

  const handleSaveEdit = () => {
    if (!editName.trim() || !editPhone.trim()) return;
    onEdit({ name: editName.trim(), phone: editPhone.trim(), relation: editRelation });
    setShowEditModal(false);
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: calling ? colors.success : colors.border,
          shadowColor: calling ? colors.success : "#000",
        },
      ]}
    >
      {/* Avatar */}
      <View style={[styles.avatar, { backgroundColor: avatarBg }]}>
        <Ionicons name={iconName} size={28} color={avatarColor} />
      </View>

      {/* Info */}
      <View style={styles.info}>
        <Text style={[styles.name, { color: colors.foreground, fontSize: 18 * fontScale }]}>{contact.name}</Text>
        <Text style={[styles.relation, { color: colors.mutedForeground, fontSize: 13 * fontScale }]}>{contact.relation}</Text>
        <Text style={[styles.phone, { color: colors.mutedForeground, fontSize: 13 * fontScale }]}>{contact.phone}</Text>
        {errorMsg && (
          <Text style={[styles.errorText, { color: colors.destructive }]}>{errorMsg}</Text>
        )}
      </View>

      {/* Buttons */}
      <View style={styles.right}>
        <Animated.View style={btnStyle}>
          <TouchableOpacity
            onPress={handleCall}
            activeOpacity={0.85}
            testID={`call-${contact.id}`}
            style={[
              styles.callBtn,
              { backgroundColor: calling ? colors.success : "#22C55E", shadowColor: "#22C55E" },
            ]}
          >
            <Ionicons name="call" size={28} color="#fff" />
          </TouchableOpacity>
        </Animated.View>
        {calling && (
          <Text style={[styles.callingText, { color: colors.success }]}>Calling…</Text>
        )}
        <TouchableOpacity
          onPress={openEdit}
          style={[styles.smallBtn, { backgroundColor: colors.primary + "15" }]}
          activeOpacity={0.7}
          testID={`edit-contact-${contact.id}`}
        >
          <Ionicons name="pencil-outline" size={18} color={colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onDelete}
          style={[styles.smallBtn, { backgroundColor: colors.destructive + "15" }]}
          activeOpacity={0.7}
          testID={`delete-contact-${contact.id}`}
        >
          <Ionicons name="trash-outline" size={18} color={colors.destructive} />
        </TouchableOpacity>
      </View>

      {/* Web call modal */}
      <Modal
        visible={showCallModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCallModal(false)}
      >
        <View style={styles.overlay}>
          <View style={[styles.callBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.callIconRing, { backgroundColor: "#22C55E18" }]}>
              <View style={[styles.callIconInner, { backgroundColor: "#22C55E" }]}>
                <Ionicons name="call" size={36} color="#fff" />
              </View>
            </View>
            <Text style={[styles.callingModalTitle, { color: colors.foreground }]}>
              Calling {contact.name}
            </Text>
            <Text style={[styles.callingModalRelation, { color: colors.mutedForeground }]}>
              {contact.relation}
            </Text>
            <View style={[styles.phoneRow, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <Ionicons name="call-outline" size={18} color={colors.primary} />
              <Text style={[styles.phoneNumber, { color: colors.foreground }]}>{contact.phone}</Text>
            </View>
            <Text style={[styles.callNote, { color: colors.mutedForeground }]}>
              📱 On your phone, tap the green button — it will open the dialer and call this number.
            </Text>
            <TouchableOpacity
              onPress={() => setShowCallModal(false)}
              style={[styles.closeCallBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.closeCallText, { color: "#fff" }]}>OK, Got it</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Edit contact modal */}
      <Modal
        visible={showEditModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.overlay}>
          <View style={[styles.editBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <View style={styles.editHeader}>
              <Text style={[styles.editTitle, { color: colors.foreground }]}>Edit Contact</Text>
              <TouchableOpacity
                onPress={() => setShowEditModal(false)}
                style={[styles.closeEditBtn, { backgroundColor: colors.muted }]}
              >
                <Ionicons name="close" size={20} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
              value={editName}
              onChangeText={setEditName}
              placeholder="e.g. My Son"
              placeholderTextColor={colors.mutedForeground}
              fontSize={17}
            />

            <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Phone Number</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
              value={editPhone}
              onChangeText={setEditPhone}
              placeholder="+91 98765 43210"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="phone-pad"
              fontSize={17}
            />

            <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Relation</Text>
            <View style={styles.relationGrid}>
              {RELATIONS.map((r) => (
                <TouchableOpacity
                  key={r}
                  onPress={() => setEditRelation(r)}
                  style={[
                    styles.relationChip,
                    {
                      backgroundColor: editRelation === r ? colors.primary : colors.card,
                      borderColor: editRelation === r ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.relationText, { color: editRelation === r ? "#fff" : colors.foreground }]}>
                    {r}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              onPress={handleSaveEdit}
              disabled={!editName.trim() || !editPhone.trim()}
              style={[
                styles.saveBtn,
                { backgroundColor: editName.trim() && editPhone.trim() ? colors.primary : colors.border },
              ]}
              activeOpacity={0.85}
            >
              <Ionicons name="checkmark-circle-outline" size={22} color="#fff" />
              <Text style={[styles.saveBtnText, { color: "#fff" }]}>Save Changes</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
    marginBottom: 12,
    gap: 14,
  },
  avatar: {
    width: 56, height: 56, borderRadius: 28,
    alignItems: "center", justifyContent: "center",
  },
  info: { flex: 1, gap: 2 },
  name: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  relation: { fontSize: 13, fontFamily: "Inter_500Medium" },
  phone: { fontSize: 13, fontFamily: "Inter_400Regular" },
  errorText: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  right: { alignItems: "center", gap: 6 },
  callBtn: {
    width: 58, height: 58, borderRadius: 29,
    alignItems: "center", justifyContent: "center",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,
  },
  callingText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  smallBtn: {
    width: 34, height: 34, borderRadius: 17,
    alignItems: "center", justifyContent: "center",
  },
  overlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center", justifyContent: "center", padding: 20,
  },
  // Call modal
  callBox: {
    borderRadius: 24, padding: 28, alignItems: "center", gap: 12,
    width: "100%", maxWidth: 320, borderWidth: 1.5,
    shadowColor: "#000", shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2, shadowRadius: 24, elevation: 16,
  },
  callIconRing: {
    width: 100, height: 100, borderRadius: 50,
    alignItems: "center", justifyContent: "center",
  },
  callIconInner: {
    width: 72, height: 72, borderRadius: 36,
    alignItems: "center", justifyContent: "center",
    shadowColor: "#22C55E", shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4, shadowRadius: 14, elevation: 8,
  },
  callingModalTitle: { fontSize: 22, fontFamily: "Inter_700Bold", marginTop: 4 },
  callingModalRelation: { fontSize: 15, fontFamily: "Inter_400Regular" },
  phoneRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 20, paddingVertical: 12, borderRadius: 14, borderWidth: 1.5,
    marginTop: 4,
  },
  phoneNumber: { fontSize: 20, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  callNote: {
    fontSize: 14, fontFamily: "Inter_400Regular",
    textAlign: "center", lineHeight: 20,
    paddingHorizontal: 8, marginTop: 4,
  },
  closeCallBtn: {
    paddingHorizontal: 40, paddingVertical: 14,
    borderRadius: 14, marginTop: 8, width: "100%", alignItems: "center",
  },
  closeCallText: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  // Edit modal
  editBox: {
    borderRadius: 24, padding: 24, width: "100%", maxWidth: 360,
    borderWidth: 1.5, gap: 10,
    shadowColor: "#000", shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2, shadowRadius: 24, elevation: 16,
  },
  editHeader: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4,
  },
  editTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  closeEditBtn: {
    width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center",
  },
  fieldLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginTop: 4 },
  input: {
    borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    fontFamily: "Inter_400Regular",
  },
  relationGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  relationChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5 },
  relationText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  saveBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 16, borderRadius: 14, marginTop: 8,
  },
  saveBtnText: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
});
