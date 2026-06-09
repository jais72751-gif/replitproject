import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ContactCard from "@/components/ContactCard";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const RELATIONS = [
  "Son", "Daughter", "Wife", "Husband", "Friend",
  "Doctor", "Neighbor", "Other",
];

export default function ContactsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { contacts, addContact, updateContact, deleteContact, language } = useApp();

  const [showModal, setShowModal] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [relation, setRelation] = useState("Son");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  const handleAdd = async () => {
    if (!name.trim() || !phone.trim()) return;
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    await addContact({ name: name.trim(), phone: phone.trim(), relation });
    setName("");
    setPhone("");
    setRelation("Son");
    setShowModal(false);
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDeleteId) return;
    await deleteContact(confirmDeleteId);
    setConfirmDeleteId(null);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 16, paddingBottom: bottomPad + 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.foreground }]}>
            Family & Friends
          </Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Tap the green button to call instantly
          </Text>
        </View>

        {contacts.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={64} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Contacts Yet</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Add family members and your doctor for quick calling
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {contacts.map((c) => (
              <ContactCard
                key={c.id}
                contact={c}
                callingLabel={language.calling}
                onDelete={() => setConfirmDeleteId(c.id)}
                onEdit={(updates) => updateContact(c.id, updates)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <View
        style={[
          styles.fab,
          { bottom: Platform.OS === "web" ? 34 + 84 + 16 : insets.bottom + 84 + 16 },
        ]}
      >
        <TouchableOpacity
          onPress={() => setShowModal(true)}
          style={[styles.fabBtn, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
          activeOpacity={0.85}
          testID="add-contact-btn"
        >
          <Ionicons name="person-add" size={28} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Inline confirm delete modal */}
      <Modal
        visible={!!confirmDeleteId}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmDeleteId(null)}
      >
        <View style={styles.overlay}>
          <View style={[styles.confirmBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="person-remove-outline" size={36} color={colors.destructive} />
            <Text style={[styles.confirmTitle, { color: colors.foreground }]}>
              Remove Contact?
            </Text>
            <Text style={[styles.confirmText, { color: colors.mutedForeground }]}>
              This contact will be removed from the list.
            </Text>
            <View style={styles.confirmBtns}>
              <TouchableOpacity
                onPress={() => setConfirmDeleteId(null)}
                style={[styles.confirmCancel, { backgroundColor: colors.muted }]}
              >
                <Text style={[styles.confirmCancelText, { color: colors.foreground }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleDeleteConfirm}
                style={[styles.confirmDelete, { backgroundColor: colors.destructive }]}
              >
                <Text style={styles.confirmDeleteText}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add contact modal */}
      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={styles.modalHandle} />
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Add Contact</Text>
            <TouchableOpacity
              onPress={() => setShowModal(false)}
              style={[styles.closeBtn, { backgroundColor: colors.muted }]}
            >
              <Ionicons name="close" size={20} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
            <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
              placeholder="e.g. My Son"
              placeholderTextColor={colors.mutedForeground}
              value={name}
              onChangeText={setName}
              fontSize={18}
              autoFocus
            />

            <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Phone Number</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
              placeholder="+91 98765 43210"
              placeholderTextColor={colors.mutedForeground}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              fontSize={18}
            />

            <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Relation</Text>
            <View style={styles.relationGrid}>
              {RELATIONS.map((r) => (
                <TouchableOpacity
                  key={r}
                  onPress={() => setRelation(r)}
                  style={[
                    styles.relationChip,
                    {
                      backgroundColor: relation === r ? colors.primary : colors.card,
                      borderColor: relation === r ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.relationText, { color: relation === r ? colors.primaryForeground : colors.foreground }]}>
                    {r}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              onPress={handleAdd}
              disabled={!name.trim() || !phone.trim()}
              style={[
                styles.addBtn,
                { backgroundColor: name.trim() && phone.trim() ? colors.primary : colors.border, shadowColor: colors.primary },
              ]}
              activeOpacity={0.85}
            >
              <Ionicons name="person-add-outline" size={22} color="#fff" />
              <Text style={[styles.addBtnText, { color: "#fff" }]}>Add Contact</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 16 },
  header: { gap: 4 },
  title: { fontSize: 28, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 16, fontFamily: "Inter_400Regular" },
  list: { gap: 0 },
  empty: { alignItems: "center", gap: 12, paddingVertical: 60 },
  emptyTitle: { fontSize: 22, fontFamily: "Inter_600SemiBold" },
  emptyText: { fontSize: 16, fontFamily: "Inter_400Regular", textAlign: "center" },
  fab: { position: "absolute", right: 24 },
  fabBtn: {
    width: 62, height: 62, borderRadius: 31, alignItems: "center", justifyContent: "center",
    shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 14, elevation: 10,
  },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", padding: 24 },
  confirmBox: {
    borderRadius: 20, padding: 28, alignItems: "center", gap: 12,
    width: "100%", maxWidth: 320, borderWidth: 1.5,
    shadowColor: "#000", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 20, elevation: 12,
  },
  confirmTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  confirmText: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "center" },
  confirmBtns: { flexDirection: "row", gap: 12, marginTop: 8, width: "100%" },
  confirmCancel: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: "center" },
  confirmCancelText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  confirmDelete: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: "center" },
  confirmDeleteText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#fff" },
  modal: { flex: 1 },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: "#ccc", alignSelf: "center", marginTop: 12 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 },
  modalTitle: { fontSize: 24, fontFamily: "Inter_700Bold" },
  closeBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  modalContent: { paddingHorizontal: 20, gap: 12, paddingBottom: 40 },
  fieldLabel: { fontSize: 17, fontFamily: "Inter_600SemiBold", marginTop: 8 },
  input: { borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, fontFamily: "Inter_400Regular" },
  relationGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  relationChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24, borderWidth: 1.5 },
  relationText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  addBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 18, borderRadius: 16, marginTop: 16, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 6 },
  addBtnText: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
});
