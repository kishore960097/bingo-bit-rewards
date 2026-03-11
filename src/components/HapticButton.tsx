import React from "react";
import { Pressable, Text, ViewStyle, StyleProp } from "react-native";
import * as Haptics from "expo-haptics";

type Props = {
  title?: string; // optional quick title button
  children?: React.ReactNode; // ✅ IMPORTANT
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  haptic?: "light" | "medium" | "heavy" | "selection" | "success" | "warning" | "error";
};

export default function HapticButton({
  title,
  children,
  onPress,
  style,
  haptic = "light",
}: Props) {
  const trigger = async () => {
    try {
      if (haptic === "selection") return await Haptics.selectionAsync();

      if (haptic === "success")
        return await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (haptic === "warning")
        return await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      if (haptic === "error")
        return await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

      const map = {
        light: Haptics.ImpactFeedbackStyle.Light,
        medium: Haptics.ImpactFeedbackStyle.Medium,
        heavy: Haptics.ImpactFeedbackStyle.Heavy,
      } as const;

      return await Haptics.impactAsync(map[haptic]);
    } catch {}
  };

  return (
    <Pressable
      onPress={async () => {
        await trigger();
        onPress();
      }}
      android_ripple={{ color: "#00000020" }}
      style={({ pressed }) => [
        {
          opacity: pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {children ? children : (
        <Text style={{ fontSize: 16, fontWeight: "600" }}>{title ?? "Button"}</Text>
      )}
    </Pressable>
  );
}