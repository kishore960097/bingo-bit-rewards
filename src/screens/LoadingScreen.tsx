import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

export default function LoadingScreen() {
  const orbitAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(orbitAnim, {
        toValue: 1,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim, orbitAnim]);

  const rotation = orbitAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View style={styles.container}>
      <LinearGradient colors={["#041321", "#081b2d", "#020617"]} style={StyleSheet.absoluteFill} />

      <Animated.View style={[styles.main, { opacity: fadeAnim }]}>
        <View style={styles.logoContainer}>
          <Animated.View style={[styles.orbitPath, { transform: [{ rotate: rotation }] }]}>
            <View style={styles.orangeDot} />
          </Animated.View>
          <View style={styles.innerRing} />
          <View style={styles.iconBox}>
            <LinearGradient colors={["#22C55E", "#16A34A"]} style={styles.iconGradient}>
              <Text style={styles.iconB}>B</Text>
            </LinearGradient>
          </View>
        </View>

        <View style={styles.titleRow}>
          <Text style={styles.bingo}>BINGO </Text>
          <Text style={styles.pipe}>|</Text>
          <Text style={styles.bit}> BIT</Text>
        </View>
        <Text style={styles.rewards}>REWARDS</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#041321",
    alignItems: "center",
    justifyContent: "center",
  },
  main: {
    alignItems: "center",
    justifyContent: "center",
  },
  logoContainer: {
    width: 220,
    height: 220,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  orbitPath: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.4)",
    justifyContent: "center",
  },
  orangeDot: {
    width: 10,
    height: 10,
    backgroundColor: "#F97316",
    borderRadius: 5,
    position: "absolute",
    right: -5,
    shadowColor: "#F97316",
    shadowRadius: 5,
    shadowOpacity: 0.8,
    elevation: 5,
  },
  innerRing: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.1)",
  },
  iconBox: {
    width: 90,
    height: 90,
    borderRadius: 24,
    backgroundColor: "#041321",
    padding: 4,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    shadowColor: "#22C55E",
    shadowRadius: 20,
    shadowOpacity: 0.3,
    elevation: 10,
  },
  iconGradient: {
    flex: 1,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  iconB: {
    fontSize: 42,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },
  bingo: {
    fontSize: 48,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 2,
  },
  pipe: {
    fontSize: 40,
    color: "#22C55E",
    fontWeight: "300",
    marginHorizontal: 5,
  },
  bit: {
    fontSize: 40,
    fontWeight: "300",
    color: "#22C55E",
    letterSpacing: 4,
  },
  rewards: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#94A3B8",
    letterSpacing: 12,
    marginTop: -5,
  },
});
