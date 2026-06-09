import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type Language = {
  code: string;
  label: string;
  nativeLabel: string;
  greeting: string;
  listenPrompt: string;
  medicineReminder: string;
  calling: string;
  weatherAnswer: string;
  timePrefix: string;
  datePrefix: string;
  unknownAnswer: string;
};

export const LANGUAGES: Language[] = [
  {
    code: "en",
    label: "English",
    nativeLabel: "English",
    greeting: "Hello! How can I help you today?",
    listenPrompt: "Tap the button and speak",
    medicineReminder: "Time to take your medicine",
    calling: "Calling",
    weatherAnswer: "Today is warm and sunny, around 28 degrees Celsius.",
    timePrefix: "The time is",
    datePrefix: "Today is",
    unknownAnswer: "I'm sorry, I did not understand. Please try again.",
  },
  {
    code: "kn",
    label: "Kannada",
    nativeLabel: "ಕನ್ನಡ",
    greeting: "ನಮಸ್ಕಾರ! ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?",
    listenPrompt: "ಬಟನ್ ಒತ್ತಿ ಮಾತನಾಡಿ",
    medicineReminder: "ಔಷಧ ತೆಗೆದುಕೊಳ್ಳುವ ಸಮಯ",
    calling: "ಕರೆ ಮಾಡಲಾಗುತ್ತಿದೆ",
    weatherAnswer: "ಇಂದು ಬಿಸಿಯಾಗಿ ಮತ್ತು ತಿಳಿಯಾಗಿದೆ, ಸುಮಾರು 28 ಡಿಗ್ರಿ ಸೆಲ್ಸಿಯಸ್.",
    timePrefix: "ಸಮಯ",
    datePrefix: "ಇಂದು",
    unknownAnswer: "ಕ್ಷಮಿಸಿ, ನನಗೆ ಅರ್ಥವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
  },
  {
    code: "hi",
    label: "Hindi",
    nativeLabel: "हिन्दी",
    greeting: "नमस्ते! मैं आपकी कैसे मदद कर सकता हूँ?",
    listenPrompt: "बटन दबाएं और बोलें",
    medicineReminder: "दवाई लेने का समय हो गया है",
    calling: "कॉल हो रही है",
    weatherAnswer: "आज मौसम गर्म और धूप वाला है, लगभग 28 डिग्री सेल्सियस।",
    timePrefix: "अभी समय है",
    datePrefix: "आज की तारीख है",
    unknownAnswer: "माफ कीजिए, मैं समझ नहीं पाया। कृपया फिर से कोशिश करें।",
  },
  {
    code: "ta",
    label: "Tamil",
    nativeLabel: "தமிழ்",
    greeting: "வணக்கம்! நான் உங்களுக்கு எப்படி உதவலாம்?",
    listenPrompt: "பொத்தானை அழுத்தி பேசுங்கள்",
    medicineReminder: "மருந்து எடுக்கும் நேரம் ஆகிவிட்டது",
    calling: "அழைக்கிறது",
    weatherAnswer: "இன்று வெப்பமாகவும் பொழிவாகவும் உள்ளது, சுமார் 28 டிகிரி.",
    timePrefix: "இப்போது நேரம்",
    datePrefix: "இன்று தேதி",
    unknownAnswer: "மன்னிக்கவும், புரியவில்லை. மீண்டும் முயற்சிக்கவும்.",
  },
  {
    code: "te",
    label: "Telugu",
    nativeLabel: "తెలుగు",
    greeting: "నమస్కారం! మీకు ఎలా సహాయపడగలను?",
    listenPrompt: "బటన్ నొక్కి మాట్లాడండి",
    medicineReminder: "మందు తీసుకొనే సమయం వచ్చింది",
    calling: "కాల్ చేస్తోంది",
    weatherAnswer: "ఈరోజు వెచ్చగా మరియు సన్నీగా ఉంది, దాదాపు 28 డిగ్రీలు.",
    timePrefix: "ప్రస్తుత సమయం",
    datePrefix: "ఈరోజు తేదీ",
    unknownAnswer: "క్షమించండి, అర్థం కాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.",
  },
];

export type Medicine = {
  id: string;
  name: string;
  time: string;
  dosage: string;
  taken: boolean;
  lastTakenDate: string;
};

export type Contact = {
  id: string;
  name: string;
  relation: string;
  phone: string;
};

export type Interaction = {
  id: string;
  query: string;
  response: string;
  timestamp: number;
};

type AppContextValue = {
  language: Language;
  setLanguageByCode: (code: string) => void;
  medicines: Medicine[];
  addMedicine: (m: Omit<Medicine, "id" | "taken" | "lastTakenDate">) => void;
  deleteMedicine: (id: string) => void;
  markMedicineTaken: (id: string) => void;
  contacts: Contact[];
  addContact: (c: Omit<Contact, "id">) => void;
  updateContact: (id: string, updates: Partial<Omit<Contact, "id">>) => void;
  deleteContact: (id: string) => void;
  interactions: Interaction[];
  addInteraction: (query: string, response: string) => void;
  userName: string;
  setUserName: (name: string) => void;
  fontScale: number;
  setFontScale: (scale: number) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEYS = {
  LANGUAGE: "@voiceelder/language",
  MEDICINES: "@voiceelder/medicines",
  CONTACTS: "@voiceelder/contacts",
  INTERACTIONS: "@voiceelder/interactions",
  USER_NAME: "@voiceelder/userName",
  FONT_SCALE: "@voiceelder/fontScale",
};

const DEFAULT_MEDICINES: Medicine[] = [
  {
    id: "m1",
    name: "Blood Pressure Tablet",
    time: "08:00 AM",
    dosage: "1 tablet",
    taken: false,
    lastTakenDate: "",
  },
  {
    id: "m2",
    name: "Vitamin D",
    time: "12:00 PM",
    dosage: "1 capsule",
    taken: false,
    lastTakenDate: "",
  },
];

const DEFAULT_CONTACTS: Contact[] = [
  {
    id: "c1",
    name: "My Son",
    relation: "Son",
    phone: "+91 98765 43210",
  },
  {
    id: "c2",
    name: "My Daughter",
    relation: "Daughter",
    phone: "+91 87654 32109",
  },
  {
    id: "c3",
    name: "Family Doctor",
    relation: "Doctor",
    phone: "+91 76543 21098",
  },
];

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>(LANGUAGES[0]);
  const [medicines, setMedicines] = useState<Medicine[]>(DEFAULT_MEDICINES);
  const [contacts, setContacts] = useState<Contact[]>(DEFAULT_CONTACTS);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [userName, setUserNameState] = useState("Friend");
  const [fontScale, setFontScaleState] = useState(1);

  useEffect(() => {
    const load = async () => {
      try {
        const [langCode, meds, cons, ints, name, scale] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.LANGUAGE),
          AsyncStorage.getItem(STORAGE_KEYS.MEDICINES),
          AsyncStorage.getItem(STORAGE_KEYS.CONTACTS),
          AsyncStorage.getItem(STORAGE_KEYS.INTERACTIONS),
          AsyncStorage.getItem(STORAGE_KEYS.USER_NAME),
          AsyncStorage.getItem(STORAGE_KEYS.FONT_SCALE),
        ]);
        if (langCode) {
          const found = LANGUAGES.find((l) => l.code === langCode);
          if (found) setLanguage(found);
        }
        if (meds) setMedicines(JSON.parse(meds));
        if (cons) setContacts(JSON.parse(cons));
        if (ints) setInteractions(JSON.parse(ints));
        if (name) setUserNameState(name);
        if (scale) setFontScaleState(parseFloat(scale));
      } catch {}
    };
    load();
  }, []);

  const setLanguageByCode = useCallback(async (code: string) => {
    const found = LANGUAGES.find((l) => l.code === code);
    if (found) {
      setLanguage(found);
      await AsyncStorage.setItem(STORAGE_KEYS.LANGUAGE, code);
    }
  }, []);

  const addMedicine = useCallback(
    async (m: Omit<Medicine, "id" | "taken" | "lastTakenDate">) => {
      const newMed: Medicine = {
        ...m,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        taken: false,
        lastTakenDate: "",
      };
      setMedicines((prev) => {
        const updated = [...prev, newMed];
        AsyncStorage.setItem(STORAGE_KEYS.MEDICINES, JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  const deleteMedicine = useCallback(async (id: string) => {
    setMedicines((prev) => {
      const updated = prev.filter((m) => m.id !== id);
      AsyncStorage.setItem(STORAGE_KEYS.MEDICINES, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const markMedicineTaken = useCallback(async (id: string) => {
    const today = new Date().toDateString();
    setMedicines((prev) => {
      const updated = prev.map((m) =>
        m.id === id ? { ...m, taken: true, lastTakenDate: today } : m
      );
      AsyncStorage.setItem(STORAGE_KEYS.MEDICINES, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const addContact = useCallback(
    async (c: Omit<Contact, "id">) => {
      const newContact: Contact = {
        ...c,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      };
      setContacts((prev) => {
        const updated = [...prev, newContact];
        AsyncStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  const updateContact = useCallback(
    async (id: string, updates: Partial<Omit<Contact, "id">>) => {
      setContacts((prev) => {
        const updated = prev.map((c) => (c.id === id ? { ...c, ...updates } : c));
        AsyncStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  const deleteContact = useCallback(async (id: string) => {
    setContacts((prev) => {
      const updated = prev.filter((c) => c.id !== id);
      AsyncStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const addInteraction = useCallback(
    async (query: string, response: string) => {
      const newInt: Interaction = {
        id: Date.now().toString(),
        query,
        response,
        timestamp: Date.now(),
      };
      setInteractions((prev) => {
        const updated = [newInt, ...prev].slice(0, 20);
        AsyncStorage.setItem(
          STORAGE_KEYS.INTERACTIONS,
          JSON.stringify(updated)
        );
        return updated;
      });
    },
    []
  );

  const setUserName = useCallback(async (name: string) => {
    setUserNameState(name);
    await AsyncStorage.setItem(STORAGE_KEYS.USER_NAME, name);
  }, []);

  const setFontScale = useCallback(async (scale: number) => {
    setFontScaleState(scale);
    await AsyncStorage.setItem(STORAGE_KEYS.FONT_SCALE, String(scale));
  }, []);

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguageByCode,
        medicines,
        addMedicine,
        deleteMedicine,
        markMedicineTaken,
        contacts,
        addContact,
        updateContact,
        deleteContact,
        interactions,
        addInteraction,
        userName,
        setUserName,
        fontScale,
        setFontScale,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
