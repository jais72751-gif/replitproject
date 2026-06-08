import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect } from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";

interface VoiceButtonProps {
  isListening: boolean;
  onPress: () => void;
  label: string;
}

export default function VoiceButton({
  isListening,
  onPress,
  label,
}: VoiceButtonProps) {
  const colors = useColors();
  const scale = useSharedValue(1);
  const ring1Opacity = useSharedValue(0);
  const ring1Scale = useSharedValue(1);
  const ring2Opacity = useSharedValue(0);
  const ring2Scale = useSharedValue(1);

  useEffect(() => {
    if (isListening) {
      scale.value = withRepeat(
        withSequence(
          withTiming(1.06, { duration: 600, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 600, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
      ring1Opacity.value = withRepeat(
        withSequence(
          withTiming(0.6, { duration: 800 }),
          withTiming(0, { duration: 800 })
        ),
        -1,
        false
      );
      ring1Scale.value = withRepeat(
        withSequence(
          withTiming(1.5, { duration: 1600, easing: Easing.out(Easing.ease) })
        ),
        -1,
        false
      );
      ring2Opacity.value = withRepeat(
        withSequence(
          withTiming(0, { duration: 400 }),
          withTiming(0.4, { duration: 800 }),
          withTiming(0, { duration: 800 })
        ),
        -1,
        false
      );
      ring2Scale.value = withRepeat(
        withSequence(
          withTiming(2, { duration: 1600, easing: Easing.out(Easing.ease) })
        ),
        -1,
        false
      );
    } else {
      cancelAnimation(scale);
      cancelAnimation(ring1Opacity);
      cancelAnimation(ring1Scale);
      cancelAnimation(ring2Opacity);
      cancelAnimation(ring2Scale);
      scale.value = withTiming(1, { duration: 200 });
      ring1Opacity.value = withTiming(0, { duration: 200 });
      ring2Opacity.value = withTiming(0, { duration: 200 });
    }
  }, [isListening]);

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const ring1Style = useAnimatedStyle(() => ({
    opacity: ring1Opacity.value,
    transform: [{ scale: ring1Scale.value }],
  }));

  const ring2Style = useAnimatedStyle(() => ({
    opacity: ring2Opacity.value,
    transform: [{ scale: ring2Scale.value }],
  }));

  const handlePress = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onPress();
  };

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.ring,
          { backgroundColor: isListening ? colors.primary : "transparent" },
          ring2Style,
        ]}
      />
      <Animated.View
        style={[
          styles.ring,
          { backgroundColor: isListening ? colors.primary : "transparent" },
          ring1Style,
        ]}
      />
      <Animated.View style={buttonStyle}>
        <TouchableOpacity
          onPress={handlePress}
          activeOpacity={0.85}
          style={[
            styles.button,
            {
              backgroundColor: isListening ? colors.accent : colors.primary,
              shadowColor: isListening ? colors.accent : colors.primary,
            },
          ]}
          testID="voice-button"
        >
          <Ionicons
            name={isListening ? "radio" : "mic"}
            size={52}
            color={colors.primaryForeground}
          />
        </TouchableOpacity>
      </Animated.View>
      <Text
        style={[
          styles.label,
          { color: isListening ? colors.accent : colors.mutedForeground },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
  },
  ring: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  button: {
    width: 140,
    height: 140,
    borderRadius: 70,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 12,
  },
  label: {
    fontSize: 18,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
    marginTop: 8,
  },
});
