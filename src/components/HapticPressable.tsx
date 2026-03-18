import React from "react";
import {
  Pressable,
  PressableProps,
  StyleProp,
  ViewStyle,
  Text,
} from "react-native";
import {
  hapticLight,
  hapticMedium,
  hapticSelection,
  hapticSuccess,
  hapticWarning,
  hapticError,
} from "../utils/haptics";

type HapticType =
  | "light"
  | "medium"
  | "selection"
  | "success"
  | "warning"
  | "error"
  | "none";

export type HapticPressableProps = Omit<PressableProps, "style" | "onPress"> & {
  onPress?: (event?: any) => void;
  haptic?: HapticType;
  style?: StyleProp<ViewStyle>;
  title?: string; // Standard fallback for quick-buttons
  children?: React.ReactNode;
};

export default function HapticPressable({
  onPress,
  haptic = "light",
  style,
  children,
  title,
  ...rest
}: HapticPressableProps) {
  const fire = async () => {
    if (haptic === "none") return;
    if (haptic === "medium") return hapticMedium();
    if (haptic === "selection") return hapticSelection();
    if (haptic === "success") return hapticSuccess();
    if (haptic === "warning") return hapticWarning();
    if (haptic === "error") return hapticError();
    return hapticLight(); // default "light"
  };

  return (
    <Pressable
      {...rest}
      android_ripple={{ color: "#00000015" }}
      style={({ pressed }) => [
        {
          opacity: pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style as any,
      ]}
      onPress={async (e) => {
        await fire();
        onPress?.(e);
      }}
    >
      {children ? (
        children
      ) : title ? (
        <Text style={{ fontSize: 15, fontWeight: "600" }}>{title}</Text>
      ) : null}
    </Pressable>
  );
}