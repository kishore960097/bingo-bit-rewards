import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator, TextInput } from "react-native";
import { CameraView, useCameraPermissions, BarcodeScanningResult, BarcodeType } from "expo-camera";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { MAX_SCANS_PER_DAY, useApp } from "../../context/AppContext";
import { showToast } from "../../utils";

type Stage = "scan-bin" | "verify-bin" | "scan-item" | "success";

type SuccessInfo = {
  binName: string;
  earnedIp: number;
  earnedRp: number;
  rewardPoints: number;
  dailyScanCount: number;
  scansRemaining: number;
};

const BIN_SCANNER_TYPES: BarcodeType[] = ["qr"];
const ITEM_SCANNER_TYPES: BarcodeType[] = [
  "ean13",
  "ean8",
  "upc_a",
  "upc_e",
  "code128",
  "code39",
  "code93",
  "codabar",
  "itf14",
];

function normalizeId(value: string) {
  return String(value || "").trim().toUpperCase();
}

function normalizeBinScanValue(value: string) {
  const raw = String(value || "").trim();
  const normalized = raw
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/^qr:/, "")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/^bin-?/, "")
    .replace(/^bitbin-?/, "")
    .replace(/^campusbin-?/, "");

  return normalized;
}

function resolveScannedBinId(value: string) {
  const raw = String(value || "").trim();
  const normalized = normalizeBinScanValue(raw);
  console.log("RAW SCAN:", raw);
  console.log("NORMALIZED:", normalized);

  if (!normalized) {
    console.log("FINAL BIN:", "bin-default");
    return "bin-default";
  }

  const directMap: Record<string, string> = {
    "1": "Bin A",
    "01": "Bin A",
    "001": "Bin A",
    a: "Bin A",
    bina: "Bin A",
    x4r: "Bin A",
    "2": "Bin B",
    "02": "Bin B",
    "002": "Bin B",
    b: "Bin B",
    binb: "Bin B",
    m7k: "Bin B",
    "3": "Bin C",
    "03": "Bin C",
    "003": "Bin C",
    c: "Bin C",
    binc: "Bin C",
    q2j: "Bin C",
    "4": "Bin D",
    "04": "Bin D",
    "004": "Bin D",
    d: "Bin D",
    bind: "Bin D",
    w9p: "Bin D",
    "5": "Bin E",
    "05": "Bin E",
    "005": "Bin E",
    e: "Bin E",
    bine: "Bin E",
    z6t: "Bin E",
  };

  const compact = normalized.replace(/-/g, "");
  const resolved = directMap[normalized] || directMap[compact] || raw || "bin-default";
  console.log("FINAL BIN:", resolved);
  return resolved;
}

function mapRejectMessage(reason?: string) {
  switch (reason) {
    case "BARCODE_ALREADY_USED":
      return "This item already scanned";
    case "INVALID_BIN_QR":
      return "Invalid Campus Bin QR";
    case "INVALID_BARCODE":
      return "Invalid snack barcode";
    case "R4":
      return "Bin already used 2 times, use another bin";
    case "R5":
      return "Daily scan limit reached.";
    case "EMPTY_SCAN":
      return "Empty scan.";
    case "AUTH_REQUIRED":
    case "Unauthorized":
      return "Session expired. Please re-login.";
    case "ACCOUNT_INACTIVE":
      return "Your account is inactive. Please contact admin.";
    case "MAINTENANCE_ACTIVE":
      return "Maintenance mode is active. Please try again later.";
    case "STUDENT_ACCESS_WINDOW_CLOSED":
      return "Student access is allowed only from 08:40 AM to 04:30 PM, Monday to Saturday.";
    case "PROFILE_MISSING":
      return "Your student profile is missing. Please contact admin.";
    default:
      return reason || "Scan failed.";
  }
}

export default function CameraScanScreen() {
  const nav = useNavigation<any>();
  const { scansToday, addScan, maintenanceState } = useApp();
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [torch, setTorch] = useState(false);
  const [stage, setStage] = useState<Stage>("scan-bin");
  const [scannedBinId, setScannedBinId] = useState("");
  const [manualBinId, setManualBinId] = useState("");
  const [verifiedBinName, setVerifiedBinName] = useState("");
  const [successInfo, setSuccessInfo] = useState<SuccessInfo | null>(null);
  const scanLockRef = React.useRef(false);
  const lastItemBarcodeRef = React.useRef("");
  const lastItemBarcodeAtRef = React.useRef(0);
  const successRedirectTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const scanningCooldownRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const scansLeft = MAX_SCANS_PER_DAY - (scansToday || 0);

  const isScannerActive = stage === "scan-bin" || stage === "scan-item";

  const resetFlow = () => {
    if (successRedirectTimerRef.current) {
      clearTimeout(successRedirectTimerRef.current);
      successRedirectTimerRef.current = null;
    }
    setStage("scan-bin");
    setScannedBinId("");
    setManualBinId("");
    setVerifiedBinName("");
    setSuccessInfo(null);
    setIsScanning(false);
    lastItemBarcodeRef.current = "";
    lastItemBarcodeAtRef.current = 0;
  };

  const startScanCooldown = () => {
    setIsScanning(true);
    if (scanningCooldownRef.current) {
      clearTimeout(scanningCooldownRef.current);
    }
    scanningCooldownRef.current = setTimeout(() => {
      setIsScanning(false);
      scanningCooldownRef.current = null;
    }, 2000);
  };

  const resetScanner = () => {
    resetFlow();
    setBusy(true);
    scanLockRef.current = true;
    setTimeout(() => {
      setBusy(false);
      scanLockRef.current = false;
    }, 500);
  };

  useEffect(() => {
    if (!maintenanceState.active) return;
    resetScanner();
    showToast(maintenanceState.reason || "Student access is temporarily unavailable.", "error");
  }, [maintenanceState.active, maintenanceState.reason]);

  useEffect(() => {
    return () => {
      if (successRedirectTimerRef.current) {
        clearTimeout(successRedirectTimerRef.current);
      }
      if (scanningCooldownRef.current) {
        clearTimeout(scanningCooldownRef.current);
      }
    };
  }, []);

  const verifyBinCode = () => {
    const enteredCode = resolveScannedBinId(manualBinId);
    if (!enteredCode) {
      showToast("Bin code mismatch", "error");
      return;
    }
    if (enteredCode !== scannedBinId) {
      showToast("Bin code mismatch", "error");
      return;
    }

    scanLockRef.current = true;
    setBusy(true);
    setVerifiedBinName(scannedBinId);
    setStage("scan-item");
    setTimeout(() => {
      setBusy(false);
      scanLockRef.current = false;
    }, 400);
  };

  const onScanned = async ({ data }: BarcodeScanningResult) => {
    if (busy || isScanning || maintenanceState.active || scanLockRef.current) return;

    if (stage === "scan-bin") {
      const code = resolveScannedBinId(String(data || ""));
      if (!code) return;
      startScanCooldown();
      console.log("Scanned BIN:", code);
      scanLockRef.current = true;
      setBusy(true);
      setScannedBinId(code);
      setManualBinId("");
      setVerifiedBinName("");
      setStage("verify-bin");
      setTimeout(() => {
        setBusy(false);
        scanLockRef.current = false;
      }, 400);
      return;
    }

    if (stage !== "scan-item") return;

    const rawBarcode = String(data || "")
      .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, "")
      .trim();
    const cleanBarcode = rawBarcode.replace(/[^0-9]/g, "");
    startScanCooldown();
    console.log("Cleaned Barcode:", cleanBarcode);
    const now = Date.now();
    if (!cleanBarcode || cleanBarcode.length < 8 || cleanBarcode.length > 14) {
      console.warn("snack.scan.invalid", { rawValue: rawBarcode });
      showToast(mapRejectMessage("INVALID_BARCODE"), "error");
      return;
    }
    if (lastItemBarcodeRef.current === cleanBarcode && now - lastItemBarcodeAtRef.current < 1000) {
      return;
    }
    lastItemBarcodeRef.current = cleanBarcode;
    lastItemBarcodeAtRef.current = now;

    scanLockRef.current = true;
    setBusy(true);
    const out = await addScan({
      binId: scannedBinId,
      barcodeId: cleanBarcode,
    });

    if (out.ok) {
      const nextSuccessInfo: SuccessInfo = {
        binName: out.binName || scannedBinId,
        earnedIp: Number(out.earnedIp || 0),
        earnedRp: Number(out.earnedRp || 0),
        rewardPoints: Number(out.rewardPoints || 0),
        dailyScanCount: Number(out.dailyScanCount || 0),
        scansRemaining: Number(out.scansRemaining || 0),
      };
      setSuccessInfo(nextSuccessInfo);
      setStage("success");
      setBusy(false);
      scanLockRef.current = false;
      successRedirectTimerRef.current = setTimeout(() => {
        resetFlow();
        nav.navigate("Home");
      }, 2200);
      console.log("Saved Scan Successfully");
      return;
    }

    showToast(mapRejectMessage(out.reason), "error");
    resetScanner();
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
          <Text style={s.taskCompleteEmoji}>LIMIT</Text>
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
        onBarcodeScanned={isScannerActive ? onScanned : undefined}
        enableTorch={torch}
        autofocus="on"
        zoom={stage === "scan-item" ? 0.03 : 0.02}
        barcodeScannerSettings={{
          barcodeTypes: stage === "scan-bin" ? BIN_SCANNER_TYPES : ITEM_SCANNER_TYPES,
        }}
      />

      <View style={s.maskOverlay} pointerEvents="none">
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
        <View style={s.topPanelWrap}>
          {stage === "scan-bin" && (
            <View style={s.overlayCard}>
              <Text style={s.overlayKicker}>STEP 1</Text>
              <Text style={s.overlayTitle}>Scan Campus Bin QR</Text>
              <Text style={s.overlaySub}>
                Keep the QR inside the frame. Once it is read, you will verify the printed bin ID before scanning the item.
              </Text>
            </View>
          )}

          {stage === "verify-bin" && (
            <View style={s.overlayCard}>
              <Text style={s.overlayKicker}>STEP 2</Text>
              <Text style={s.overlayTitle}>Verify Bin ID</Text>
              <Text style={s.overlaySub}>QR read: {scannedBinId}</Text>
              <TextInput
                value={manualBinId}
                onChangeText={setManualBinId}
                placeholder="e.g. BIT-BIN-M7K"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="characters"
                autoCorrect={false}
                style={s.input}
              />
              <Text style={s.helpText}>
                Type the label printed above the QR exactly as shown on the bin.
              </Text>
              <View style={s.actionRow}>
                <Pressable style={[s.actionBtn, s.secondaryBtn]} onPress={resetFlow}>
                  <Text style={s.secondaryBtnTxt}>RESCAN</Text>
                </Pressable>
                <Pressable style={[s.actionBtn, s.primaryBtn]} onPress={verifyBinCode}>
                  <Text style={s.primaryBtnTxt}>VERIFY</Text>
                </Pressable>
              </View>
            </View>
          )}

          {stage === "scan-item" && (
            <View style={s.overlayCard}>
              <Text style={s.overlayKicker}>STEP 3</Text>
              <Text style={s.overlayTitle}>Scan Waste Barcode</Text>
              <Text style={s.overlaySub}>
                {verifiedBinName || scannedBinId} verified. Keep the item barcode inside the frame and hold steady.
              </Text>
            </View>
          )}
        </View>

        <View style={s.footer}>
          <Text style={s.instr}>
            {stage === "scan-bin"
              ? "Step 1: scan the campus bin QR"
              : stage === "verify-bin"
                ? "Step 2: enter the printed bin code"
              : stage === "scan-item"
                ? "Step 3: scan the waste item barcode"
                : "Scan saved. Returning to home..."}
          </Text>
        </View>
      </View>

      {stage === "success" && successInfo && (
        <View style={s.successScreen}>
          <View style={s.successGlowTop} />
          <View style={s.successGlowBottom} />
          <View style={s.successCard}>
            <Text style={s.successKicker}>SCAN SAVED</Text>
            <Text style={s.successTitle}>Great job</Text>
            <Text style={s.successSub}>
              {successInfo.binName} recorded successfully. Returning to home in a moment.
            </Text>

            <View style={s.successMetrics}>
              <View style={s.successMetric}>
                <Text style={s.successMetricLabel}>TODAY IP</Text>
                <Text style={s.successMetricValue}>+{successInfo.earnedIp}</Text>
              </View>
              <View style={s.successMetric}>
                <Text style={s.successMetricLabel}>TODAY RP</Text>
                <Text style={s.successMetricValue}>{successInfo.rewardPoints}</Text>
              </View>
            </View>

            <View style={s.successSummary}>
              <Text style={s.successSummaryLine}>Scans used today: {successInfo.dailyScanCount}</Text>
              <Text style={s.successSummaryLine}>Scans left today: {successInfo.scansRemaining}</Text>
              <Text style={s.successSummaryLine}>Earned now: +{successInfo.earnedIp} IP, +{successInfo.earnedRp} RP</Text>
              <Text style={s.successSummaryLine}>Total RP balance: {successInfo.rewardPoints}</Text>
            </View>

            <Pressable
              style={s.successBtn}
              onPress={() => {
                resetFlow();
                nav.navigate("Home");
              }}
            >
              <Text style={s.successBtnTxt}>GO HOME NOW</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#0B1220", padding: 40 },
  permTxt: { color: "#94A3B8", textAlign: "center", fontSize: 16, marginBottom: 24, userSelect: "none" } as any,
  permBtn: { backgroundColor: "#22C55E", paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12 },
  permBtnTxt: { color: "#0B1220", fontWeight: "900", letterSpacing: 1, userSelect: "none" } as any,
  maskOverlay: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
  maskHole: {
    width: 2280,
    height: 2280,
    borderWidth: 1000,
    borderColor: "rgba(0,0,0,0.75)",
    borderRadius: 1048,
    alignItems: "center",
    justifyContent: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 8,
    zIndex: 10,
  },
  iconBtn: {
    width: 44,
    height: 44,
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  limitBox: { backgroundColor: "rgba(34,197,94,0.92)", paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20 },
  limitTxt: { color: "#0B1220", fontWeight: "900", fontSize: 12, userSelect: "none" } as any,
  topPanelWrap: {
    position: "absolute",
    top: 124,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    zIndex: 8,
  },
  finder: { width: 280, height: 280, backgroundColor: "transparent", borderRadius: 44 },
  cornerTL: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 64,
    height: 64,
    borderLeftWidth: 6,
    borderTopWidth: 6,
    borderColor: "#22C55E",
    borderTopLeftRadius: 44,
  },
  cornerTR: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 64,
    height: 64,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderColor: "#22C55E",
    borderTopRightRadius: 44,
  },
  cornerBL: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 64,
    height: 64,
    borderLeftWidth: 6,
    borderBottomWidth: 6,
    borderColor: "#22C55E",
    borderBottomLeftRadius: 44,
  },
  cornerBR: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 64,
    height: 64,
    borderRightWidth: 6,
    borderBottomWidth: 6,
    borderColor: "#22C55E",
    borderBottomRightRadius: 44,
  },
  footer: { position: "absolute", bottom: 96, left: 0, right: 0, alignItems: "center", paddingHorizontal: 24 },
  instr: {
    color: "#fff",
    fontWeight: "700",
    letterSpacing: 1,
    textShadowColor: "#000",
    textShadowRadius: 4,
    userSelect: "none",
    textAlign: "center",
  } as any,
  overlayCard: {
    padding: 18,
    borderRadius: 24,
    backgroundColor: "rgba(11,18,32,0.92)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    shadowColor: "#000",
    shadowOpacity: 0.24,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  overlayKicker: { color: "#22C55E", fontWeight: "900", letterSpacing: 2, fontSize: 11, userSelect: "none" } as any,
  overlayTitle: { color: "#FFFFFF", fontWeight: "900", fontSize: 22, marginTop: 8, userSelect: "none" } as any,
  overlaySub: { color: "#CBD5E1", fontWeight: "700", marginTop: 8, lineHeight: 20, userSelect: "none" } as any,
  input: {
    marginTop: 14,
    minHeight: 54,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    color: "#0B1220",
    paddingHorizontal: 18,
    fontWeight: "800",
    fontSize: 16,
  },
  helpText: { color: "#94A3B8", fontWeight: "700", marginTop: 12, lineHeight: 20, userSelect: "none" } as any,
  actionRow: { flexDirection: "row", gap: 12, marginTop: 16 },
  actionBtn: {
    flex: 1,
    minHeight: 52,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtn: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  secondaryBtnTxt: { color: "#FFFFFF", fontWeight: "900", letterSpacing: 1, userSelect: "none" } as any,
  primaryBtn: { backgroundColor: "#22C55E" },
  primaryBtnTxt: { color: "#0B1220", fontWeight: "900", letterSpacing: 1, userSelect: "none" } as any,
  successScreen: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(5,12,22,0.96)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  successGlowTop: {
    position: "absolute",
    top: -120,
    right: -40,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: "rgba(34,197,94,0.18)",
  },
  successGlowBottom: {
    position: "absolute",
    bottom: -120,
    left: -40,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(34,197,94,0.14)",
  },
  successCard: {
    width: "100%",
    borderRadius: 34,
    padding: 26,
    backgroundColor: "rgba(11,18,32,0.94)",
    borderWidth: 1,
    borderColor: "rgba(34,197,94,0.28)",
    alignItems: "center",
  },
  successKicker: { color: "#22C55E", fontSize: 12, fontWeight: "900", letterSpacing: 4, textAlign: "center", userSelect: "none" } as any,
  successTitle: { color: "#FFFFFF", fontWeight: "900", fontSize: 30, marginTop: 14, textAlign: "center", userSelect: "none" } as any,
  successSub: { color: "#CBD5E1", fontWeight: "700", marginTop: 12, lineHeight: 22, textAlign: "center", userSelect: "none" } as any,
  successMetrics: { width: "100%", flexDirection: "row", gap: 12, marginTop: 24 },
  successMetric: {
    flex: 1,
    borderRadius: 22,
    padding: 18,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  successMetricLabel: { color: "#94A3B8", fontWeight: "900", letterSpacing: 2, fontSize: 11, userSelect: "none" } as any,
  successMetricValue: { color: "#FFFFFF", fontWeight: "900", fontSize: 28, marginTop: 8, userSelect: "none" } as any,
  successSummary: {
    width: "100%",
    marginTop: 18,
    borderRadius: 20,
    padding: 16,
    backgroundColor: "rgba(34,197,94,0.08)",
    borderWidth: 1,
    borderColor: "rgba(34,197,94,0.16)",
  },
  successSummaryLine: { color: "#E2E8F0", fontWeight: "800", marginTop: 2, textAlign: "center", userSelect: "none" } as any,
  successBtn: {
    marginTop: 22,
    minHeight: 54,
    width: "100%",
    borderRadius: 18,
    backgroundColor: "#22C55E",
    alignItems: "center",
    justifyContent: "center",
  },
  successBtnTxt: { color: "#0B1220", fontWeight: "900", letterSpacing: 2, userSelect: "none" } as any,
  taskCompleteBox: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  taskCompleteEmoji: { color: "#22C55E", fontSize: 16, fontWeight: "900", letterSpacing: 6, marginBottom: 20, userSelect: "none" } as any,
  taskCompleteTxt: { color: "#22C55E", fontSize: 28, fontWeight: "900", textAlign: "center", marginBottom: 12, userSelect: "none" } as any,
  taskCompleteSub: { color: "#94A3B8", fontSize: 16, textAlign: "center", fontWeight: "600", userSelect: "none" } as any,
});
