import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Platform, TextInput } from "react-native";
import { CameraView, useCameraPermissions, BarcodeScanningResult } from "expo-camera";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { doc, getDoc } from "firebase/firestore";
import {
  GPS_RADIUS_METERS,
  MAX_SCANS_PER_DAY,
  POINTS_PER_SCAN,
  useApp,
} from "../../context/AppContext";
import { db } from "../../services/firebase";
import { showToast } from "../../utils";

type Stage = "scan-bin" | "verify-bin" | "scan-item" | "success";

function normalizeId(value: string) {
  return String(value || "").trim().toUpperCase();
}

function isValidBarcode(barcode: string) {
  return /^\d{12,13}$/.test(String(barcode || "").trim());
}

function getDistanceInMeters(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371000;
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function mapRejectMessage(reason?: string) {
  switch (reason) {
    case "R1":
      return "Bin ID does not match. Please re-read the label on the bin.";
    case "R2":
      return "Invalid bin. Please scan a registered campus bin.";
    case "R3":
      return "You are not near this bin. Please go to the bin and scan again.";
    case "R4":
      return "You have already scanned this bin 2 times today. Try another bin.";
    case "R5":
      return "Daily limit of 6 scans reached. Come back tomorrow.";
    case "R6":
      return "Monthly reward cap of 180 RP reached. Resets on 1st of next month.";
    case "R7":
      return "Invalid barcode. Please scan the barcode on your waste item.";
    case "R8":
      return "Location access required. Please allow location permission and try again.";
    case "AUTH_REQUIRED":
    case "Unauthorized":
      return "Session expired. Please re-login.";
    default:
      return reason || "Scan failed.";
  }
}

async function getCurrentPositionAsync() {
  return new Promise<{ lat: number; lng: number }>((resolve, reject) => {
    if (!globalThis?.navigator?.geolocation) {
      reject(new Error("R8"));
      return;
    }

    globalThis.navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        }),
      () => reject(new Error("R8")),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  });
}

export default function CameraScanScreen() {
  const nav = useNavigation<any>();
  const { scansToday, addScan } = useApp();
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [torch, setTorch] = useState(false);
  const [stage, setStage] = useState<Stage>("scan-bin");
  const [scannedBinId, setScannedBinId] = useState("");
  const [manualBinId, setManualBinId] = useState("");
  const [verifiedBinName, setVerifiedBinName] = useState("");
  const [locationCoords, setLocationCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    binName: string;
    earnedIp: number;
    earnedRp: number;
    rewardPoints: number;
    scansRemaining: number;
  } | null>(null);

  const scansLeft = MAX_SCANS_PER_DAY - (scansToday || 0);

  const scannerTypes = useMemo(() => {
    if (stage === "scan-bin") return ["qr"];
    if (stage === "scan-item") return ["ean13", "upc_a"];
    return [];
  }, [stage]);

  const resetFlow = () => {
    setStage("scan-bin");
    setScannedBinId("");
    setManualBinId("");
    setVerifiedBinName("");
    setLocationCoords(null);
    setSuccessInfo(null);
    setBusy(false);
  };

  const onScanned = async (res: BarcodeScanningResult) => {
    if (busy) return;

    if (stage === "scan-bin") {
      const code = normalizeId(String(res.data || ""));
      if (!code) return;
      setBusy(true);
      setScannedBinId(code);
      setManualBinId("");
      setStage("verify-bin");
      setTimeout(() => setBusy(false), 400);
      return;
    }

    if (stage !== "scan-item") return;

    const barcodeId = String(res.data || "").trim();
    if (!isValidBarcode(barcodeId)) {
      showToast(mapRejectMessage("R7"), "error");
      return;
    }
    if (!locationCoords) {
      showToast(mapRejectMessage("R8"), "error");
      setStage("verify-bin");
      return;
    }

    setBusy(true);
    const out = await addScan({
      binId: scannedBinId,
      manualBinId: normalizeId(manualBinId),
      barcodeId,
      studentLat: locationCoords.lat,
      studentLng: locationCoords.lng,
    });

    if (out.ok) {
      setSuccessInfo({
        binName: out.binName || verifiedBinName || scannedBinId,
        earnedIp: out.earnedIp || POINTS_PER_SCAN,
        earnedRp: out.earnedRp || 0,
        rewardPoints: out.rewardPoints || 0,
        scansRemaining: out.scansRemaining ?? Math.max(0, scansLeft - 1),
      });
      setStage("success");
      setTimeout(() => resetFlow(), 2600);
    } else {
      showToast(mapRejectMessage(out.reason), "error");
      setStage("scan-item");
      setBusy(false);
    }
  };

  const onVerifyBin = async () => {
    const typedId = normalizeId(manualBinId);
    if (typedId !== scannedBinId) {
      showToast(mapRejectMessage("R1"), "error");
      return;
    }

    setBusy(true);
    try {
      const binSnap = await getDoc(doc(db, "bins", scannedBinId));
      if (!binSnap.exists() || binSnap.data()?.isActive === false) {
        showToast(mapRejectMessage("R2"), "error");
        setBusy(false);
        return;
      }

      const coords = await getCurrentPositionAsync();
      const binData: any = binSnap.data();
      const distance = getDistanceInMeters(
        coords.lat,
        coords.lng,
        Number(binData?.location?.lat),
        Number(binData?.location?.lng)
      );

      if (!Number.isFinite(distance) || distance > GPS_RADIUS_METERS) {
        showToast(mapRejectMessage("R3"), "error");
        setBusy(false);
        return;
      }

      setLocationCoords(coords);
      setVerifiedBinName(String(binData?.name || scannedBinId));
      setStage("scan-item");
      setBusy(false);
    } catch (error: any) {
      showToast(mapRejectMessage(error?.message), "error");
      setBusy(false);
    }
  };

  if (!permission) return <View style={s.centered}><ActivityIndicator color="#22C55E" /></View>;
  if (!permission.granted) {
    return (
      <View style={s.centered}>
        <Text style={s.permTxt}>Camera access is required to scan bin QR and item barcode.</Text>
        <Pressable style={s.permBtn} onPress={requestPermission}>
          <Text style={s.permBtnTxt}>GRANT PERMISSION</Text>
        </Pressable>
      </View>
    );
  }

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
          <Text style={s.taskCompleteTxt}>Daily scan limit reached</Text>
          <Text style={s.taskCompleteSub}>Come back tomorrow for more campus scans.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        onBarcodeScanned={scannerTypes.length ? onScanned : undefined}
        enableTorch={torch}
        autofocus="on"
        barcodeScannerSettings={{ barcodeTypes: scannerTypes as any }}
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
            <Text style={s.limitTxt}>{scansLeft} LEFT TODAY</Text>
          </View>
          <Pressable onPress={() => setTorch(!torch)} style={s.iconBtn}>
            <Feather name="zap" size={24} color={torch ? "#FACC15" : "#fff"} />
          </Pressable>
        </View>

        {stage === "verify-bin" && (
          <View style={s.overlayCard}>
            <Text style={s.overlayKicker}>STEP 2</Text>
            <Text style={s.overlayTitle}>Verify Bin ID</Text>
            <Text style={s.overlaySub}>QR read: {scannedBinId}</Text>
            <TextInput
              value={manualBinId}
              onChangeText={setManualBinId}
              placeholder="e.g. BIN_001"
              placeholderTextColor="#9CA3AF"
              autoCapitalize="characters"
              style={s.overlayInput}
            />
            <Text style={s.overlayHelp}>
              Look at the label printed above the QR code on the bin and type it here exactly.
            </Text>
            <View style={s.overlayActions}>
              <Pressable style={s.secondaryBtn} onPress={resetFlow} disabled={busy}>
                <Text style={s.secondaryBtnTxt}>RESCAN</Text>
              </Pressable>
              <Pressable style={s.primaryBtn} onPress={onVerifyBin} disabled={busy}>
                {busy ? <ActivityIndicator color="#0B1220" /> : <Text style={s.primaryBtnTxt}>VERIFY</Text>}
              </Pressable>
            </View>
          </View>
        )}

        {stage === "scan-item" && (
          <View style={s.overlayCard}>
            <Text style={s.overlayKicker}>STEP 3</Text>
            <Text style={s.overlayTitle}>Scan Waste Barcode</Text>
            <Text style={s.overlaySub}>
              {verifiedBinName || scannedBinId} verified. Now scan the item barcode.
            </Text>
          </View>
        )}

        {stage === "success" && successInfo && (
          <View style={s.overlayCard}>
            <Text style={s.successEmoji}>🎉</Text>
            <Text style={s.overlayTitle}>{successInfo.binName}</Text>
            <Text style={s.successLine}>+{successInfo.earnedIp} Impact Points</Text>
            <Text style={s.successLine}>+{successInfo.earnedRp} Reward Point</Text>
            <Text style={s.overlaySub}>
              Total RP this month: {successInfo.rewardPoints} / 180
            </Text>
            <Text style={s.overlaySub}>
              Scans remaining today: {successInfo.scansRemaining}
            </Text>
          </View>
        )}

        <View style={s.footer}>
          <Text style={s.instr}>
            {stage === "scan-bin"
              ? "Step 1: scan the campus bin QR"
              : stage === "scan-item"
                ? "Step 4: scan the waste item barcode"
                : "Campus scan in progress"}
          </Text>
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
  footer: { position: "absolute", bottom: 96, left: 0, right: 0, alignItems: "center", paddingHorizontal: 24 },
  instr: { color: "#fff", fontWeight: "700", letterSpacing: 1, textShadowColor: "#000", textShadowRadius: 4, userSelect: "none", textAlign: "center" } as any,
  overlayCard: {
    marginTop: 130,
    marginHorizontal: 20,
    padding: 18,
    borderRadius: 24,
    backgroundColor: "rgba(11,18,32,0.92)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  overlayKicker: { color: "#22C55E", fontWeight: "900", letterSpacing: 2, fontSize: 11, userSelect: "none" } as any,
  overlayTitle: { color: "#FFFFFF", fontWeight: "900", fontSize: 22, marginTop: 8, userSelect: "none" } as any,
  overlaySub: { color: "#CBD5E1", fontWeight: "700", marginTop: 8, lineHeight: 20, userSelect: "none" } as any,
  overlayInput: {
    marginTop: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    minHeight: 50,
    paddingHorizontal: 14,
    color: "#0B1220",
    fontWeight: "800",
    outlineStyle: "none",
  } as any,
  overlayHelp: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 6,
    marginLeft: 2,
    userSelect: "none",
  } as any,
  overlayActions: { flexDirection: "row", gap: 10, marginTop: 14 },
  secondaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnTxt: { color: "#E2E8F0", fontWeight: "900", letterSpacing: 1, userSelect: "none" } as any,
  primaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: "#22C55E",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnTxt: { color: "#0B1220", fontWeight: "900", letterSpacing: 1, userSelect: "none" } as any,
  successEmoji: { fontSize: 52, textAlign: "center" },
  successLine: { color: "#FFFFFF", fontWeight: "900", fontSize: 16, marginTop: 10, textAlign: "center", userSelect: "none" } as any,
  taskCompleteBox: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  taskCompleteEmoji: { fontSize: 80, marginBottom: 20 },
  taskCompleteTxt: { color: "#22C55E", fontSize: 28, fontWeight: "900", textAlign: "center", marginBottom: 12, userSelect: "none" } as any,
  taskCompleteSub: { color: "#94A3B8", fontSize: 16, textAlign: "center", fontWeight: "600", userSelect: "none" } as any,
});
