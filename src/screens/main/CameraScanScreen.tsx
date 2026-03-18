import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Alert, Platform } from "react-native";
import { CameraView, useCameraPermissions, BarcodeScanningResult } from "expo-camera";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useApp, POINTS_PER_SCAN, MAX_SCANS_PER_DAY } from "../../context/AppContext";
import { showToast } from "../../utils";

export default function CameraScanScreen() {
  const nav = useNavigation<any>();
  const { scansToday, addScan, profile } = useApp();
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [torch, setTorch] = useState(false);
  const [popupState, setPopupState] = useState<'none' | 'go' | 'no'>('none');

  if (!permission) return <View style={s.centered}><ActivityIndicator color="#22C55E" /></View>;
  if (!permission.granted) {
    return (
      <View style={s.centered}>
        <Text style={s.permTxt}>Camera access needed to scan barcodes</Text>
        <Pressable style={s.permBtn} onPress={requestPermission}>
          <Text style={s.permBtnTxt}>GRANT PERMISSION</Text>
        </Pressable>
      </View>
    );
  }

  const fetchProductInfo = async (barcode: string) => {
    try {
      const res = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
      const json = await res.json();
      if (json.status === 1) {
        return {
          name: json.product.product_name || "Unknown Item",
          brand: json.product.brands || "Generic",
          exists: true
        };
      }
      return { name: "Snack Item", brand: "Generic", exists: false };
    } catch (e) {
      return { name: "Snack Item", brand: "Generic", exists: false };
    }
  };

  const onScanned = async (res: BarcodeScanningResult) => {
    if (busy) return;
    setBusy(true);

    const code = String(res.data || "");
    const product = await fetchProductInfo(code);
    const out = await addScan(code, product);

    if (out.ok) {
      setPopupState('go');
      setTimeout(() => setPopupState('none'), 2000); // Hide boom after 2s
    } else {
      let msg = "Scan failed";
      if (out.reason === 'ALREADY_SCANNED') msg = "It is already exist! 🔄";
      else if (out.reason === 'DAILY_LIMIT_REACHED') msg = `Daily limit of ${MAX_SCANS_PER_DAY} reached! 🎯`;
      else if (out.reason === 'AUTH_REQUIRED' || out.reason === 'Unauthorized') msg = "Session expired. Please re-login.";
      else if (out.reason === 'Network Error') msg = "Network error. Check your internet.";
      else msg = out.reason || "Invalid barcode";

      showToast(msg, "error");
      setPopupState('no');
      setTimeout(() => setPopupState('none'), 2000);
      setTimeout(() => setBusy(false), 500); // Allow retry after 500ms
    }

    setTimeout(() => setBusy(false), 1500); // Wait bit longer before allowing another scan after success
  };

  const scansLeft = MAX_SCANS_PER_DAY - (scansToday || 0);

  if (scansLeft <= 0) {
    return (
      <View style={s.container}>
        <View style={s.header}>
          <Pressable onPress={() => nav.goBack()} style={s.iconBtn}>
            <Feather name="arrow-left" size={24} color="#fff" />
          </Pressable>
          <View style={s.limitBox}>
            <Text style={s.limitTxt}>0 LEFT TODAY</Text>
          </View>
        </View>
        <View style={s.taskCompleteBox}>
          <Text style={s.taskCompleteEmoji}>😎</Text>
          <Text style={s.taskCompleteTxt}>Day task is completed!</Text>
          <Text style={s.taskCompleteSub}>Come back tomorrow for more scans.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        onBarcodeScanned={onScanned}
        enableTorch={torch}
        autofocus="on"
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "upc_a"],
        }}
      />
      <View style={s.maskOverlay}>
        <View style={s.maskHole}>
          <View style={s.finder}>
            <View style={s.cornerTL} />
            <View style={s.cornerTR} />
            <View style={s.cornerBL} />
            <View style={s.cornerBR} />
          </View>
        </View>
      </View>

      <View style={[StyleSheet.absoluteFill, { pointerEvents: "box-none" }]}>
        <View style={s.header}>
          <Pressable onPress={() => nav.goBack()} style={s.iconBtn}>
            <Feather name="arrow-left" size={24} color="#fff" />
          </Pressable>
          <View style={s.limitBox}>
            <Text style={s.limitTxt}>{MAX_SCANS_PER_DAY - (scansToday || 0)} LEFT TODAY</Text>
          </View>
          <Pressable onPress={() => setTorch(!torch)} style={s.iconBtn}>
            <Feather name="zap" size={24} color={torch ? "#FACC15" : "#fff"} />
          </Pressable>
        </View>

        {popupState === 'go' && (
          <View style={s.boomOverlay}>
            <Text style={s.boomEmoji}>🚀</Text>
            <Text style={s.boomTxt}>Scan said go</Text>
          </View>
        )}

        {popupState === 'no' && (
          <View style={s.boomOverlay}>
            <Text style={s.boomEmoji}>🚷</Text>
            <Text style={s.boomTxt}>Scan said no</Text>
          </View>
        )}

        <View style={s.footer}>
          <Text style={s.instr}>Scan food barcode to earn BINGO Rewards</Text>
          <Pressable
            onPress={() => nav.navigate('ManualBarcode' as never)}
            style={s.manualBtn}
          >
            <Text style={s.manualBtnTxt}>Enter manually</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#0B1220", padding: 40 },
  permTxt: { color: "#94A3B8", textAlign: "center", fontSize: 16, marginBottom: 24, userSelect: "none" } as any,
  permBtn: { backgroundColor: "#22C55E", paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12 },
  permBtnTxt: { color: "#0B1220", fontWeight: "900", letterSpacing: 1, userSelect: "none" } as any,
  maskOverlay: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", pointerEvents: "none" },
  maskHole: { width: 2280, height: 2280, borderWidth: 1000, borderColor: "rgba(0,0,0,0.75)", borderRadius: 1048, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 24, paddingTop: 60, zIndex: 10 },
  iconBtn: { width: 44, height: 44, backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 22, alignItems: "center", justifyContent: "center" },
  limitBox: { backgroundColor: "rgba(34, 197, 94, 0.9)", paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20 },
  limitTxt: { color: "#0B1220", fontWeight: "900", fontSize: 12, userSelect: "none" } as any,
  finder: { width: 280, height: 280, backgroundColor: "transparent" },
  cornerTL: { position: "absolute", top: 0, left: 0, width: 64, height: 64, borderLeftWidth: 6, borderTopWidth: 6, borderColor: "#22C55E", borderTopLeftRadius: 48 },
  cornerTR: { position: "absolute", top: 0, right: 0, width: 64, height: 64, borderRightWidth: 6, borderTopWidth: 6, borderColor: "#22C55E", borderTopRightRadius: 48 },
  cornerBL: { position: "absolute", bottom: 0, left: 0, width: 64, height: 64, borderLeftWidth: 6, borderBottomWidth: 6, borderColor: "#22C55E", borderBottomLeftRadius: 48 },
  cornerBR: { position: "absolute", bottom: 0, right: 0, width: 64, height: 64, borderRightWidth: 6, borderBottomWidth: 6, borderColor: "#22C55E", borderBottomRightRadius: 48 },
  footer: { position: "absolute", bottom: 100, left: 0, right: 0, alignItems: "center" },
  instr: { color: "#fff", fontWeight: "700", letterSpacing: 1, textShadowColor: "#000", textShadowRadius: 4, userSelect: "none" } as any,
  boomOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.6)" },
  boomEmoji: { fontSize: 80 },
  boomTxt: { color: "#fff", fontWeight: "900", fontSize: 32, marginTop: 10, letterSpacing: 1, textShadowColor: "#000", textShadowRadius: 10, userSelect: "none" } as any,
  taskCompleteBox: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  taskCompleteEmoji: { fontSize: 80, marginBottom: 20 },
  taskCompleteTxt: { color: "#22C55E", fontSize: 28, fontWeight: "900", textAlign: "center", marginBottom: 12, userSelect: "none" } as any,
  taskCompleteSub: { color: "#94A3B8", fontSize: 16, textAlign: "center", fontWeight: "600", userSelect: "none" } as any,
  manualBtn: {
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  manualBtnTxt: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 13,
    letterSpacing: 1,
    userSelect: 'none',
  } as any,
});