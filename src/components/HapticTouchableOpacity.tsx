import React from "react";
import { TouchableOpacity, TouchableOpacityProps } from "react-native";
import { hapticLight } from "../utils/haptics";

export default function HapticTouchableOpacity(props: TouchableOpacityProps) {
  const { onPress, ...rest } = props;

  return (
    <TouchableOpacity
      {...rest}
      activeOpacity={0.85}
      onPress={async (e) => {
        await hapticLight();
        onPress?.(e);
      }}
    />
  );
}