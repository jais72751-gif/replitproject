import * as Haptics from "expo-haptics";
import React, { useEffect, useRef } from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";

const ITEM_H = 60;
const VISIBLE = 5; // odd — selected item is always in the middle
const PICKER_H = ITEM_H * VISIBLE;
const PAD = ITEM_H * Math.floor(VISIBLE / 2);

interface Props {
  times: string[];
  selected: string;
  onChange: (time: string) => void;
}

export default function TimeScrollPicker({ times, selected, onChange }: Props) {
  const colors = useColors();
  const ref = useRef<ScrollView>(null);
  const settling = useRef(false);

  const scrollToIndex = (idx: number, animated = true) => {
    const clamped = Math.max(0, Math.min(times.length - 1, idx));
    ref.current?.scrollTo({ y: clamped * ITEM_H, animated });
  };

  // Scroll to selected on mount and whenever selected changes
  useEffect(() => {
    const idx = times.indexOf(selected);
    if (idx < 0) return;
    const t = setTimeout(() => scrollToIndex(idx, false), 60);
    return () => clearTimeout(t);
  }, [selected]);

  // Tap an item → instantly select + scroll to centre
  const handleTap = (t: string, i: number) => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    onChange(t);
    scrollToIndex(i);
  };

  // Scroll-snap: after scroll stops, snap to nearest item
  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (settling.current) return;
    settling.current = true;
    const idx = Math.round(e.nativeEvent.contentOffset.y / ITEM_H);
    const clamped = Math.max(0, Math.min(times.length - 1, idx));
    scrollToIndex(clamped);
    onChange(times[clamped]);
    if (Platform.OS !== "web") Haptics.selectionAsync();
    setTimeout(() => { settling.current = false; }, 200);
  };

  return (
    <View style={[styles.wrapper, { borderColor: colors.border }]}>
      {/* Top fade */}
      <View style={[styles.fadeTop, { backgroundColor: colors.background }]} pointerEvents="none" />
      {/* Bottom fade */}
      <View style={[styles.fadeBottom, { backgroundColor: colors.background }]} pointerEvents="none" />
      {/* Selection highlight */}
      <View
        style={[styles.selectionBar, { borderColor: colors.primary, backgroundColor: colors.primary + "14" }]}
        pointerEvents="none"
      />

      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={handleScrollEnd}
        contentContainerStyle={{ paddingVertical: PAD }}
        style={styles.scroll}
        scrollEventThrottle={16}
      >
        {times.map((t, i) => {
          const isSelected = t === selected;
          return (
            <TouchableOpacity
              key={t}
              activeOpacity={0.7}
              onPress={() => handleTap(t, i)}
              style={styles.item}
            >
              <Text
                style={[
                  styles.itemText,
                  {
                    color: isSelected ? colors.primary : colors.mutedForeground,
                    fontSize: isSelected ? 22 : 17,
                    fontFamily: isSelected ? "Inter_700Bold" : "Inter_400Regular",
                    opacity: isSelected ? 1 : 0.5,
                  },
                ]}
              >
                {t}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    height: PICKER_H,
    borderRadius: 20,
    borderWidth: 1.5,
    overflow: "hidden",
    position: "relative",
  },
  scroll: { flex: 1 },
  item: {
    height: ITEM_H,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  itemText: { letterSpacing: 0.4 },
  selectionBar: {
    position: "absolute",
    left: 0,
    right: 0,
    top: PICKER_H / 2 - ITEM_H / 2,
    height: ITEM_H,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    zIndex: 1,
    pointerEvents: "none",
  } as any,
  fadeTop: {
    position: "absolute",
    left: 0, right: 0, top: 0,
    height: PAD,
    opacity: 0.88,
    zIndex: 2,
    pointerEvents: "none",
  } as any,
  fadeBottom: {
    position: "absolute",
    left: 0, right: 0, bottom: 0,
    height: PAD,
    opacity: 0.88,
    zIndex: 2,
    pointerEvents: "none",
  } as any,
});
