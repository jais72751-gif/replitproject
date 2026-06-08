import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import VoiceButton from "@/components/VoiceButton";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

type ResponseType = "greeting" | "weather" | "time" | "date" | "medicine" | "calling" | "unknown";

function classifyQuery(query: string): ResponseType {
  const q = query.toLowerCase();
  if (q.includes("weather") || q.includes("rain") || q.includes("sun") || q.includes("hot") || q.includes("cold") || q.includes("temperature") || q.includes("celsius")) return "weather";
  if (q.includes("time") || q.includes("clock") || q.includes("hour")) return "time";
  if (q.includes("date") || q.includes("day") || q.includes("today") || q.includes("month") || q.includes("year")) return "date";
  if (q.includes("medicine") || q.includes("tablet") || q.includes("pill") || q.includes("dose") || q.includes("drug")) return "medicine";
  if (q.includes("call") || q.includes("phone") || q.includes("dial")) return "calling";
  if (q.includes("hello") || q.includes("hi") || q.includes("namaste") || q.includes("help")) return "greeting";
  return "unknown";
}

const SIMULATED_QUERIES = [
  "What is the weather today?",
  "What time is it?",
  "What is today's date?",
  "Call my son",
  "Remind me about my medicine",
  "Hello, how are you?",
];

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { language, medicines, contacts, interactions, addInteraction, userName } = useApp();
  const [isListening, setIsListening] = useState(false);
  const [response, setResponse] = useState<string | null>(null);
  const [queryIndex, setQueryIndex] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pendingMeds = medicines.filter((m) => {
    const today = new Date().toDateString();
    return !m.taken || m.lastTakenDate !== today;
  });

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const buildResponse = (type: ResponseType): string => {
    const lang = language;
    switch (type) {
      case "greeting":
        return lang.greeting;
      case "weather":
        return lang.weatherAnswer;
      case "time": {
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        return `${lang.timePrefix} ${timeStr}.`;
      }
      case "date": {
        const now = new Date();
        const dateStr = now.toLocaleDateString([], { weekday: "long", year: "numeric", month: "long", day: "numeric" });
        return `${lang.datePrefix} ${dateStr}.`;
      }
      case "medicine": {
        if (pendingMeds.length === 0) return lang.greeting;
        const names = pendingMeds.map((m) => m.name).join(", ");
        return `${lang.medicineReminder}: ${names}`;
      }
      case "calling": {
        const c = contacts[0];
        if (c) return `${lang.calling} ${c.name} (${c.phone})...`;
        return lang.unknownAnswer;
      }
      default:
        return lang.unknownAnswer;
    }
  };

  const handleVoicePress = () => {
    if (isListening) {
      setIsListening(false);
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }
    setIsListening(true);
    setResponse(null);
    timerRef.current = setTimeout(() => {
      const simulatedQuery = SIMULATED_QUERIES[queryIndex % SIMULATED_QUERIES.length];
      setQueryIndex((i) => i + 1);
      const type = classifyQuery(simulatedQuery);
      const resp = buildResponse(type);
      setIsListening(false);
      setResponse(resp);
      addInteraction(simulatedQuery, resp);
    }, 2000);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  const hour = new Date().getHours();
  const timeGreeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPad + 16, paddingBottom: bottomPad + 120 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
          {timeGreeting},
        </Text>
        <Text style={[styles.userName, { color: colors.foreground }]}>
          {userName}
        </Text>
        <Text style={[styles.langBadge, { color: colors.primary, backgroundColor: colors.primary + "18" }]}>
          {language.nativeLabel}
        </Text>
      </View>

      {pendingMeds.length > 0 && (
        <View
          style={[
            styles.alertBanner,
            {
              backgroundColor: colors.warning + "18",
              borderColor: colors.warning,
            },
          ]}
        >
          <Ionicons name="medical" size={22} color={colors.warning} />
          <Text style={[styles.alertText, { color: colors.warning }]}>
            {pendingMeds.length} medicine{pendingMeds.length > 1 ? "s" : ""} pending today
          </Text>
        </View>
      )}

      <View style={styles.voiceSection}>
        <VoiceButton
          isListening={isListening}
          onPress={handleVoicePress}
          label={
            isListening
              ? "Listening..."
              : language.listenPrompt
          }
        />
      </View>

      {response && (
        <View
          style={[
            styles.responseBox,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              shadowColor: colors.primary,
            },
          ]}
        >
          <View style={styles.responseHeader}>
            <Ionicons name="volume-high" size={20} color={colors.primary} />
            <Text style={[styles.responseLabel, { color: colors.primary }]}>
              Response
            </Text>
          </View>
          <Text style={[styles.responseText, { color: colors.foreground }]}>
            {response}
          </Text>
        </View>
      )}

      {interactions.length > 0 && (
        <View style={styles.historySection}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Recent
          </Text>
          {interactions.slice(0, 4).map((item) => (
            <View
              key={item.id}
              style={[
                styles.historyItem,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.historyRow}>
                <Ionicons name="mic-outline" size={16} color={colors.mutedForeground} />
                <Text
                  style={[styles.historyQuery, { color: colors.mutedForeground }]}
                  numberOfLines={1}
                >
                  {item.query}
                </Text>
              </View>
              <Text
                style={[styles.historyResponse, { color: colors.foreground }]}
                numberOfLines={2}
              >
                {item.response}
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    gap: 24,
  },
  header: {
    gap: 4,
  },
  greeting: {
    fontSize: 18,
    fontFamily: "Inter_400Regular",
  },
  userName: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
  },
  langBadge: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 4,
    overflow: "hidden",
  },
  alertBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  alertText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  voiceSection: {
    alignItems: "center",
    paddingVertical: 32,
  },
  responseBox: {
    padding: 18,
    borderRadius: 18,
    borderWidth: 1.5,
    gap: 10,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  responseHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  responseLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  responseText: {
    fontSize: 20,
    fontFamily: "Inter_500Medium",
    lineHeight: 30,
  },
  historySection: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
  historyItem: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  historyQuery: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  historyResponse: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    lineHeight: 22,
  },
});
