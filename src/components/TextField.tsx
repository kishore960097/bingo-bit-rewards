// src/components/TextField.tsx
import React, { useState, forwardRef } from "react";
import { View, TextInput, Pressable, StyleSheet, Text, TextInputProps } from "react-native";
import { Feather } from "@expo/vector-icons";

type Props = TextInputProps & {
    label?: string;
    isPassword?: boolean;
};

const TextField = forwardRef<TextInput, Props>(({ label, isPassword, style, ...rest }, ref) => {
    const [show, setShow] = useState(false);

    return (
        <View style={s.wrap}>
            {!!label && <Text style={s.label}>{label}</Text>}
            <View style={s.row}>
                <TextInput
                    ref={ref}
                    {...rest}
                    secureTextEntry={isPassword && !show}
                    style={[s.input, style]}
                    placeholderTextColor="#94A3B8"
                />
                {isPassword && (
                    <Pressable onPress={() => setShow((v) => !v)} style={s.eye}>
                        <Feather name={show ? "eye" : "eye-off"} size={18} color="#94A3B8" />
                    </Pressable>
                )}
            </View>
        </View>
    );
});

export default TextField;

const s = StyleSheet.create({
    wrap: { marginBottom: 12 },
    label: { color: "#94A3B8", fontWeight: "900", letterSpacing: 2, fontSize: 11, marginBottom: 6, marginLeft: 4 },
    row: { flexDirection: "row", alignItems: "center", backgroundColor: "#F3F6FB", borderRadius: 18, borderWidth: 1, borderColor: "#EEF2F6", paddingHorizontal: 16 },
    input: { flex: 1, height: 52, fontWeight: "800", color: "#0B1220", fontSize: 15 },
    eye: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
