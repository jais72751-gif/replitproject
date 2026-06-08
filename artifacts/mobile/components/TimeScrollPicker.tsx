import * as Haptics from "expo-haptics";
import React, { useCallback, useEffect, useRef } from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";

const ITEM_H = 58;
const VISIBLE = 5; // odd number so selection is centred
const PICKER_H = ITEM_H * VISIBLE;
const PAD = ITEM_H * Math.floor(VISIBLE / 2); // padding so first/last item can be centred

interface Props {
  times: string[];
  selected: string;
  onChange: (time: string) => void;
}

export default function TimeScrollPicker({ times, selected, onChange }: Props) {
  const colors = useColors();
  const ref = useRef<ScrollView>(null);
  const currentIdx = useRef(times.indexOf(selected));
  const isScrolling = useRef(false);

  // Scroll to initially selected time on mount
  useEffect(() => {
    const idx = times.indexOf(selected);
    if (idx < 0) return;
    const offset = idx * ITEM_H;
    // Use a short delay to let the ScrollView fully mount
    const t = setTimeout(() => {
      ref.current?.scrollTo({ y: offset, animated: false });
    }, 80);
    return () => clearTimeout(t);
  }, []);

  const snapToIndex = useCallback(
    (idx: number, animated = true) => {
      const clamped = Math.max(0, Math.min(times.length - 1, idx));
      ref.current?.scrollTo({ y: clamped * ITEM_H, animated });
      if (clamped !== currentIdx.current) {
        currentIdx.current = clamped;
        onChange(times[clamped]);
        if (Platform.OS !== "web") {
          Haptics.selectionAsync();
        }
      }
    },
    [times, onChange]
  );

  const onMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.y / ITEM_H);
    snapToIndex(idx);
    isScrolling.current = false;
  };

  const onScrollEndDrag = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    // Handles slow drag-and-stop (no momentum fired)
    if (!isScrolling.current) {
      const idx = Math.round(e.nativeEvent.contentOffset.y / ITEM_H);
      snapToIndex(idx);
    }
  };

  const onScrollBeginDrag = () => {
    isScrolling.current = true;
  };

  return (
    <View style={[styles.wrapper, { borderColor: colors.border }]}>
      {/* Top + bottom fade overlays */}
      <View
        style={[styles.fadeTop, { backgroundColor: colors.background }]}
        pointerEvents="none"
      />
      <View
        style={[styles.fadeBottom, { backgroundColor: colors.background }]}
        pointerEvents="none"
      />

      {/* Selection highlight bar */}
      <View
        style={[
          styles.selectionBar,
          { borderColor: colors.primary, backgroundColor: colors.primary + "12" },
        ]}
        pointerEvents="none"
      />

      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        onMomentumScrollEnd={onMomentumScrollEnd}
        onScrollEndDrag={onScrollEndDrag}
        onScrollBeginDrag={onScrollBeginDrag}
        contentContainerStyle={{ paddingVertical: PAD }}
        style={styles.scroll}
      >
        {times.map((t, i) => {
          const isSelected = t === selected;
          return (
            <View key={t} style={styles.item}>
              <Text
                style={[
                  styles.itemText,
                  {
                    color: isSelected ? colors.primary : colors.mutedForeground,
                    fontSize: isSelected ? 22 : 18,
                    fontFamily: isSelected ? "Inter_700Bold" : "Inter_400Regular",
                    opacity: isSelected ? 1 : 0.55,
                  },
                ]}
              >
                {t}
              </Text>
            </View>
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
  scroll: {
    flex: 1,
  },
  item: {
    height: ITEM_H,
    alignItems: "center",
    justifyContent: "center",
  },
  itemText: {
    letterSpacing: 0.5,
  },
  selectionBar: {
    position: "absolute",
    left: 0,
    right: 0,
    top: PICKER_H / 2 - ITEM_H / 2,
    height: ITEM_H,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    zIndex: 1,
  },
  fadeTop: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: PAD,
    opacity: 0.85,
    zIndex: 2,
  },
  fadeBottom: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: PAD,
    opacity: 0.85,
    zIndex: 2,
  },
});
