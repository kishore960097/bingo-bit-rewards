import React from "react";
import { View, StyleSheet, Pressable, Platform } from "react-native";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { shadow } from "../utils/shadow";

export default function GobinTabBar(props: BottomTabBarProps) {
  const { state, navigation } = props;
  const activeName = state.routes[state.index]?.name;

  const go = (name: string) => navigation.navigate(name as never);

  return (
    <View style={s.wrap} pointerEvents="box-none">
      <View style={s.bar} pointerEvents="auto">
        <Pressable
          onPress={() => go("Home")}
          style={({ pressed }: { pressed: boolean }) => [
            s.item,
            activeName === "Home" && s.itemOn,
            pressed && { opacity: 0.6 }
          ]}
        >
          <Feather name="home" size={22} color={activeName === "Home" ? "#16A34A" : "#94A3B8"} />
        </Pressable>

        <Pressable
          onPress={() => go("Camera")}
          style={({ pressed }: { pressed: boolean }) => [
            s.cameraSlot,
            pressed && { opacity: 0.7 }
          ]}
          hitSlop={12}
        >
          <View style={s.cameraOuter}>
            <View style={s.cameraInner}>
              <Feather name="camera" size={22} color="#fff" />
            </View>
          </View>
        </Pressable>

        <Pressable
          onPress={() => go("Profile")}
          style={({ pressed }: { pressed: boolean }) => [
            s.item,
            activeName === "Profile" && s.itemOn,
            pressed && { opacity: 0.6 }
          ]}
        >
          <Feather name="user" size={22} color={activeName === "Profile" ? "#16A34A" : "#94A3B8"} />
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: Platform.OS === "ios" ? 18 : 12,
    alignItems: "center",
  },
  bar: {
    width: "94%" as any,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(248,250,252,0.82)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    ...shadow({ color: "#0B1220", opacity: 0.10, radius: 20, offsetY: 10, elevation: 8 }),
    ...Platform.select({
      web: {
        backdropFilter: "blur(28px)",
        WebkitBackdropFilter: "blur(28px)",
      } as any,
    }),
  },
  item: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  itemOn: { backgroundColor: "rgba(22,163,74,0.10)" },
  cameraSlot: { width: 60, height: 60, alignItems: "center", justifyContent: "center" },
  cameraOuter: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(34,197,94,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  cameraInner: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#22C55E",
    alignItems: "center",
    justifyContent: "center",
    ...shadow({ color: "#22C55E", opacity: 0.3, radius: 10, offsetY: 6, elevation: 8 }),
  },
});