import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { shadow } from "../utils/shadow";

export default function SplashScreen() {
  const navigation = useNavigation<any>();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.96)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 650,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 650,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      navigation.replace("SignIn");
    }, 4500);

    return () => clearTimeout(timer);
  }, [fadeAnim, navigation, scaleAnim]);

  return (
    <View style={s.screen}>
      <View style={s.wrap}>
        <Animated.View style={{ opacity: fadeAnim, transform: [{ scale: scaleAnim }] }}>
          <View style={s.brandWrap}>
            <View style={s.authLogo}>
              <LinearGradient colors={["#2ED15C", "#20B24B"]} style={s.brandIconBg}>
                <Text style={s.brandIconTxt}>B</Text>
              </LinearGradient>
            </View>
            <Text style={s.authTitle}>
              BINGO <Text style={s.authPipe}>|</Text> BIT
            </Text>
            <Text style={s.authSub}>REWARDS</Text>
          </View>
        </Animated.View>

        <View style={s.loaderWrap}>
          <ActivityIndicator size="small" color="#2CCA56" />
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  wrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 18 : 34,
    paddingBottom: 96,
  },
  brandWrap: {
    alignItems: "center",
  },
  authLogo: {
    width: 72,
    height: 72,
    borderRadius: 18,
    overflow: "hidden",
    marginBottom: 16,
    ...shadow({ color: "#28C75A", opacity: 0.28, radius: 8, offsetY: 6, elevation: 8 }),
  },
  brandIconBg: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  brandIconTxt: {
    color: "#FFFFFF",
    fontSize: 38,
    fontWeight: "900",
  },
  authTitle: {
    color: "#0F172A",
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  authPipe: {
    color: "#B7F0C6",
    fontWeight: "300",
  },
  authSub: {
    marginTop: 7,
    color: "#6B7A90",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 5.5,
  },
  loaderWrap: {
    marginTop: 32,
    minHeight: 24,
    alignItems: "center",
    justifyContent: "center",
  },
});
