import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LANGUAGES, useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const FONT_SIZES = [
  { label: "Normal", value: 1 },
  { label: "Large", value: 1.2 },
  { label: "Extra Large", value: 1.4 },
];

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { language, setLanguageByCode, userName, setUserName } = useApp();

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(userName);
  const [fontScale, setFontScale] = useState(1);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  const handleSaveName = async () => {
    if (nameInput.trim()) {
      await setUserName(nameInput.trim());
    }
    setEditingName(false);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPad + 16, paddingBottom: bottomPad + 120 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: colors.foreground }]}>Settings</Text>

      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="person-circle-outline" size={24} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Your Name
          </Text>
        </View>
        {editingName ? (
          <View style={styles.nameEdit}>
            <TextInput
              style={[
                styles.nameInput,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.primary,
                  color: colors.foreground,
                },
              ]}
              value={nameInput}
              onChangeText={setNameInput}
              fontSize={18}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSaveName}
            />
            <TouchableOpacity
              onPress={handleSaveName}
              style={[styles.saveBtn, { backgroundColor: colors.primary }]}
            >
              <Ionicons name="checkmark" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            onPress={() => {
              setNameInput(userName);
              setEditingName(true);
            }}
            style={styles.nameRow}
          >
            <Text style={[styles.nameValue, { color: colors.foreground }]}>
              {userName}
            </Text>
            <Ionicons name="pencil-outline" size={20} color={colors.mutedForeground} />
          </TouchableOpacity>
        )}
      </View>

      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="language-outline" size={24} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Language
          </Text>
        </View>
        <View style={styles.langGrid}>
          {LANGUAGES.map((lang) => {
            const selected = lang.code === language.code;
            return (
              <TouchableOpacity
                key={lang.code}
                onPress={() => setLanguageByCode(lang.code)}
                style={[
                  styles.langChip,
                  {
                    backgroundColor: selected ? colors.primary : colors.background,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
                testID={`lang-${lang.code}`}
              >
                <Text
                  style={[
                    styles.langNative,
                    { color: selected ? colors.primaryForeground : colors.foreground },
                  ]}
                >
                  {lang.nativeLabel}
                </Text>
                <Text
                  style={[
                    styles.langLabel,
                    {
                      color: selected
                        ? colors.primaryForeground + "CC"
                        : colors.mutedForeground,
                    },
                  ]}
                >
                  {lang.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="text-outline" size={24} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Text Size
          </Text>
        </View>
        <View style={styles.fontRow}>
          {FONT_SIZES.map((f) => (
            <TouchableOpacity
              key={f.value}
              onPress={() => setFontScale(f.value)}
              style={[
                styles.fontChip,
                {
                  backgroundColor:
                    fontScale === f.value ? colors.primary : colors.background,
                  borderColor:
                    fontScale === f.value ? colors.primary : colors.border,
                  flex: 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.fontChipText,
                  {
                    color:
                      fontScale === f.value
                        ? colors.primaryForeground
                        : colors.foreground,
                    fontSize: 14 * f.value,
                  },
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="information-circle-outline" size={24} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            About
          </Text>
        </View>
        <Text style={[styles.aboutText, { color: colors.mutedForeground }]}>
          VoiceElder is a friendly voice assistant designed for elderly users. It supports medicine reminders, one-tap family calling, and simple questions — all in your own language.
        </Text>
        <View style={styles.aboutRow}>
          <Ionicons name="heart" size={16} color={colors.primary} />
          <Text style={[styles.aboutSmall, { color: colors.mutedForeground }]}>
            Designed for 100 million elderly people in India
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.tipCard,
          { backgroundColor: colors.secondary, borderColor: colors.primary + "40" },
        ]}
      >
        <Ionicons name="bulb-outline" size={24} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.tipTitle, { color: colors.primary }]}>Tip</Text>
          <Text style={[styles.tipText, { color: colors.secondaryForeground }]}>
            Use the voice button on the home screen and speak naturally. Say "Call my son", "What time is it?", or "My medicines".
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 16 },
  title: { fontSize: 28, fontFamily: "Inter_700Bold" },
  section: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1.5,
    gap: 14,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  nameValue: {
    fontSize: 20,
    fontFamily: "Inter_500Medium",
  },
  nameEdit: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  nameInput: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontFamily: "Inter_400Regular",
  },
  saveBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  langGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  langChip: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: "center",
    minWidth: "40%",
    flex: 1,
  },
  langNative: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  langLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  fontRow: {
    flexDirection: "row",
    gap: 10,
  },
  fontChip: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: "center",
  },
  fontChipText: {
    fontFamily: "Inter_500Medium",
  },
  aboutText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
  aboutRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  aboutSmall: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  tipCard: {
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    gap: 12,
    borderWidth: 1.5,
  },
  tipTitle: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
  tipText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
});
