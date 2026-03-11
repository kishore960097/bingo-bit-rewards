import React from "react";
import {
  Pressable,
  PressableProps,
  StyleProp,
  ViewStyle,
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

type Props = Omit<PressableProps, "style" | "onPress"> & {
  onPress?: () => void;
  haptic?: HapticType;
  style?: StyleProp<ViewStyle>;
};

export default function HapticPressable({
  onPress,
  haptic = "light",
  style,
  children,
  ...rest
}: Props) {
  const fire = async () => {
    if (haptic === "none") return;
    if (haptic === "light") return hapticLight();
    if (haptic === "medium") return hapticMedium();
    if (haptic === "selection") return hapticSelection();
    if (haptic === "success") return hapticSuccess();
    if (haptic === "warning") return hapticWarning();
    if (haptic === "error") return hapticError();
  };

  return (
    <Pressable
      {...rest}
      android_ripple={{ color: "#00000022" }}
      style={({ pressed }) => [
        {
          opacity: pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.99 : 1 }],
        },
        style as any,
      ]}
      onPress={async () => {
        await fire();
        onPress?.();
      }}
    >
      {children}
    </Pressable>
  );
}