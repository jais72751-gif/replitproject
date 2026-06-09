import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Speech from "expo-speech";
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

const LANG_CONFIRM: Record<string, { text: string; voice: string }> = {
  en: { text: "Language changed to English.", voice: "en-IN" },
  hi: { text: "भाषा हिन्दी में बदल गई है। नमस्ते!", voice: "hi-IN" },
  kn: { text: "ಭಾಷೆ ಕನ್ನಡಕ್ಕೆ ಬದಲಾಗಿದೆ. ನಮಸ್ಕಾರ!", voice: "kn-IN" },
  ta: { text: "மொழி தமிழுக்கு மாற்றப்பட்டது. வணக்கம்!", voice: "ta-IN" },
  te: { text: "భాష తెలుగుకు మారింది. నమస్కారం!", voice: "te-IN" },
};

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { language, setLanguageByCode, userName, setUserName } = useApp();

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(userName);
  const [fontScale, setFontScale] = useState(1);
  const [langChanging, setLangChanging] = useState<string | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  const handleSaveName = async () => {
    if (nameInput.trim()) {
      await setUserName(nameInput.trim());
    }
    setEditingName(false);
  };

  const handleLangSelect = async (code: string) => {
    if (code === language.code) return;
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setLangChanging(code);
    await setLanguageByCode(code);
    // Speak confirmation in the new language
    const confirm = LANG_CONFIRM[code] ?? LANG_CONFIRM.en;
    Speech.stop();
    Speech.speak(confirm.text, {
      language: confirm.voice,
      pitch: 1.0,
      rate: 0.88,
      onDone: () => setLangChanging(null),
      onError: () => setLangChanging(null),
    });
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

      {/* ── Name ── */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="person-circle-outline" size={24} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Your Name</Text>
        </View>
        {editingName ? (
          <View style={styles.nameEdit}>
            <TextInput
              style={[styles.nameInput, { backgroundColor: colors.background, borderColor: colors.primary, color: colors.foreground }]}
              value={nameInput}
              onChangeText={setNameInput}
              fontSize={18}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSaveName}
            />
            <TouchableOpacity onPress={handleSaveName} style={[styles.saveBtn, { backgroundColor: colors.primary }]}>
              <Ionicons name="checkmark" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            onPress={() => { setNameInput(userName); setEditingName(true); }}
            style={styles.nameRow}
          >
            <Text style={[styles.nameValue, { color: colors.foreground }]}>{userName}</Text>
            <Ionicons name="pencil-outline" size={20} color={colors.mutedForeground} />
          </TouchableOpacity>
        )}
      </View>

      {/* ── Language ── */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="language-outline" size={24} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Language / भाषा</Text>
        </View>

        {/* Current language banner */}
        <View style={[styles.currentLangBanner, { backgroundColor: colors.primary + "14", borderColor: colors.primary }]}>
          <Ionicons name="volume-high-outline" size={16} color={colors.primary} />
          <Text style={[styles.currentLangText, { color: colors.primary }]}>
            {langChanging
              ? "Changing language…"
              : `Active: ${language.nativeLabel} (${language.label})`}
          </Text>
        </View>

        <View style={styles.langGrid}>
          {LANGUAGES.map((lang) => {
            const isSelected = lang.code === language.code;
            const isChanging = lang.code === langChanging;
            return (
              <TouchableOpacity
                key={lang.code}
                onPress={() => handleLangSelect(lang.code)}
                activeOpacity={0.75}
                style={[
                  styles.langChip,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.background,
                    borderColor: isSelected ? colors.primary : colors.border,
                    opacity: isChanging ? 0.7 : 1,
                  },
                ]}
                testID={`lang-${lang.code}`}
              >
                {isSelected && (
                  <View style={styles.checkDot}>
                    <Ionicons name="checkmark-circle" size={16} color="#fff" />
                  </View>
                )}
                <Text style={[styles.langNative, { color: isSelected ? "#fff" : colors.foreground }]}>
                  {lang.nativeLabel}
                </Text>
                <Text style={[styles.langLabel, { color: isSelected ? "#ffffff99" : colors.mutedForeground }]}>
                  {lang.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.langHint, { color: colors.mutedForeground }]}>
          Tap a language — the assistant will speak a confirmation in that language.
        </Text>
      </View>

      {/* ── Text Size ── */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="text-outline" size={24} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Text Size</Text>
        </View>
        <View style={styles.fontRow}>
          {FONT_SIZES.map((f) => (
            <TouchableOpacity
              key={f.value}
              onPress={() => setFontScale(f.value)}
              style={[
                styles.fontChip,
                {
                  backgroundColor: fontScale === f.value ? colors.primary : colors.background,
                  borderColor: fontScale === f.value ? colors.primary : colors.border,
                  flex: 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.fontChipText,
                  { color: fontScale === f.value ? "#fff" : colors.foreground, fontSize: 14 * f.value },
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* ── About ── */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="information-circle-outline" size={24} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>About</Text>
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

      <View style={[styles.tipCard, { backgroundColor: colors.secondary, borderColor: colors.primary + "40" }]}>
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
  section: { borderRadius: 18, padding: 18, borderWidth: 1.5, gap: 14 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  nameRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  nameValue: { fontSize: 20, fontFamily: "Inter_500Medium" },
  nameEdit: { flexDirection: "row", alignItems: "center", gap: 10 },
  nameInput: { flex: 1, borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontFamily: "Inter_400Regular" },
  saveBtn: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  currentLangBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5,
  },
  currentLangText: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1 },
  langGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  langChip: {
    paddingHorizontal: 16, paddingVertical: 14, borderRadius: 14,
    borderWidth: 1.5, alignItems: "center", minWidth: "44%", flex: 1, gap: 4,
  },
  checkDot: { position: "absolute", top: 8, right: 8 },
  langNative: { fontSize: 18, fontFamily: "Inter_700Bold" },
  langLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  langHint: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  fontRow: { flexDirection: "row", gap: 10 },
  fontChip: { paddingVertical: 12, paddingHorizontal: 8, borderRadius: 12, borderWidth: 1.5, alignItems: "center" },
  fontChipText: { fontFamily: "Inter_500Medium" },
  aboutText: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22 },
  aboutRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  aboutSmall: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  tipCard: { borderRadius: 16, padding: 16, flexDirection: "row", gap: 12, borderWidth: 1.5 },
  tipTitle: { fontSize: 15, fontFamily: "Inter_700Bold", marginBottom: 4 },
  tipText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
});
