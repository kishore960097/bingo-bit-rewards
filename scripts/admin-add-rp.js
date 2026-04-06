const fs = require("fs");
const path = require("path");
const readline = require("readline");
const { initializeApp, getApps, getApp } = require("firebase/app");
const { getAuth, signInWithEmailAndPassword } = require("firebase/auth");
const { getFirestore, doc, getDoc, query, where, collection, getDocs, writeBatch, serverTimestamp } = require("firebase/firestore");

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  content.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) return;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  });
}

function parseArgs(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) {
      result[key] = "true";
      continue;
    }
    result[key] = next;
    i += 1;
  }
  return result;
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function normalizeRollNo(value) {
  const normalized = String(value || "").trim().toUpperCase();
  return normalized === "TEMP" ? "" : normalized;
}

function getStoredWallet(data) {
  return Number(
    data?.rp ??
    data?.walletRP ??
    data?.walletRp ??
    data?.reward_points ??
    data?.rewardPoints ??
    0
  ) || 0;
}

function walletPatch(value) {
  const normalized = Math.max(0, Number(value) || 0);
  return {
    rp: normalized,
    walletRP: normalized,
    walletRp: normalized,
    reward_points: normalized,
    rewardPoints: normalized,
  };
}

async function prompt(question, { silent = false } = {}) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  if (!silent) {
    return new Promise((resolve) => {
      rl.question(question, (answer) => {
        rl.close();
        resolve(answer);
      });
    });
  }

  return new Promise((resolve) => {
    const stdin = process.stdin;
    const stdout = process.stdout;
    let answer = "";

    function onData(char) {
      const text = char.toString("utf8");
      if (text === "\r" || text === "\n") {
        stdout.write("\n");
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        rl.close();
        resolve(answer);
        return;
      }
      if (text === "\u0003") {
        process.exit(1);
      }
      if (text === "\u0008" || text === "\u007f") {
        answer = answer.slice(0, -1);
        return;
      }
      answer += text;
    }

    stdout.write(question);
    stdin.resume();
    stdin.setRawMode(true);
    stdin.on("data", onData);
  });
}

async function resolveStudent(db, input) {
  const byUid = String(input.uid || "").trim();
  const byEmail = normalizeEmail(input.email);

  if (byUid) {
    const [studentSnap, userSnap] = await Promise.all([
      getDoc(doc(db, "students", byUid)),
      getDoc(doc(db, "users", byUid)),
    ]);
    if (studentSnap.exists() || userSnap.exists()) {
      return {
        uid: byUid,
        studentSnap,
        userSnap,
      };
    }
  }

  if (!byEmail) {
    throw new Error("Provide --uid or --email.");
  }

  const studentQueries = await Promise.all([
    getDocs(query(collection(db, "students"), where("email", "==", byEmail))),
    getDocs(query(collection(db, "students"), where("campusEmail", "==", byEmail))),
  ]);

  let studentDoc = studentQueries.flatMap((snap) => snap.docs)[0] || null;
  if (!studentDoc) {
    const userSnap = await getDocs(query(collection(db, "users"), where("email", "==", byEmail)));
    const userDoc = userSnap.docs[0] || null;
    if (!userDoc) {
      throw new Error(`No student found for ${byEmail}.`);
    }
    const linkedStudentSnap = await getDoc(doc(db, "students", userDoc.id));
    return {
      uid: userDoc.id,
      studentSnap: linkedStudentSnap,
      userSnap: userDoc,
    };
  }

  const userSnap = await getDoc(doc(db, "users", studentDoc.id));
  return {
    uid: studentDoc.id,
    studentSnap: studentDoc,
    userSnap,
  };
}

async function main() {
  const rootDir = path.resolve(__dirname, "..");
  loadEnvFile(path.join(rootDir, ".env"));
  loadEnvFile(path.join(rootDir, ".env.local"));

  const args = parseArgs(process.argv.slice(2));
  const adminEmail = normalizeEmail(args["admin-email"] || process.env.ADMIN_EMAIL || "");
  const adminPassword = String(args["admin-password"] || process.env.ADMIN_PASSWORD || "");
  const amountDelta = Number(args.amount);
  const reason = String(args.reason || "Manual local RP adjustment").trim();

  if (!adminEmail) {
    throw new Error("Missing admin email. Pass --admin-email.");
  }
  const password = adminPassword || await prompt("Admin password: ", { silent: true });
  if (!password) {
    throw new Error("Missing admin password.");
  }
  if (!Number.isFinite(amountDelta) || amountDelta === 0) {
    throw new Error("Pass a non-zero --amount value.");
  }

  const firebaseConfig = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL || undefined,
  };

  const missingConfig = Object.entries(firebaseConfig)
    .filter(([key, value]) => key !== "databaseURL" && !String(value || "").trim())
    .map(([key]) => key);
  if (missingConfig.length) {
    throw new Error(`Missing Firebase config: ${missingConfig.join(", ")}`);
  }

  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  await signInWithEmailAndPassword(auth, adminEmail, password);

  const resolved = await resolveStudent(db, {
    uid: args.uid,
    email: args.email,
  });

  const studentData = resolved.studentSnap && typeof resolved.studentSnap.data === "function"
    ? (resolved.studentSnap.exists() ? resolved.studentSnap.data() || {} : {})
    : {};
  const userData = resolved.userSnap && typeof resolved.userSnap.data === "function"
    ? (resolved.userSnap.exists() ? resolved.userSnap.data() || {} : {})
    : {};

  const currentWallet = Math.max(getStoredWallet(studentData), getStoredWallet(userData));
  const nextWallet = Math.max(0, currentWallet + amountDelta);
  const scanDerivedRp = Number(studentData.monthly_rp_earned ?? studentData.monthlyRpEarned ?? 0) || 0;
  const manualAdjustment = nextWallet - scanDerivedRp;
  const email = normalizeEmail(userData.email || studentData.email || studentData.campusEmail);
  const displayName = String(userData.displayName || studentData.fullName || studentData.name || email || "Student");

  const batch = writeBatch(db);
  batch.set(doc(db, "users", resolved.uid), {
    id: resolved.uid,
    email,
    emailNormalized: email,
    displayName,
    role: "student",
    status: String(userData.status || studentData.status || studentData.accountStatus || "active").trim().toLowerCase(),
    dept: String(userData.dept || studentData.dept || studentData.department || "").trim(),
    year: userData.year ?? studentData.year ?? "",
    rollNo: normalizeRollNo(userData.rollNo || studentData.rollNo || studentData.roll_no),
    mentorName: String(userData.mentorName || studentData.mentorName || "").trim(),
    mentorEmail: normalizeEmail(userData.mentorEmail || studentData.mentorEmail),
    mentorEmailNormalized: normalizeEmail(userData.mentorEmailNormalized || userData.mentorEmail || studentData.mentorEmailNormalized || studentData.mentorEmail),
    ...walletPatch(nextWallet),
    updatedAt: serverTimestamp(),
    lastAuthAt: serverTimestamp(),
  }, { merge: true });

  batch.set(doc(db, "students", resolved.uid), {
    id: resolved.uid,
    authUid: resolved.uid,
    email,
    campusEmail: email,
    fullName: String(studentData.fullName || studentData.name || displayName),
    name: String(studentData.name || studentData.fullName || displayName),
    role: "student",
    accountStatus: String(studentData.accountStatus || studentData.status || "active").trim().toLowerCase(),
    status: String(studentData.status || studentData.accountStatus || "active").trim().toLowerCase(),
    ...walletPatch(nextWallet),
    manual_rp_adjustment: manualAdjustment,
    manualRpAdjustment: manualAdjustment,
    updatedAt: serverTimestamp(),
  }, { merge: true });

  if (email) {
    batch.set(doc(db, "approvedUsers", email), {
      email,
      emailNormalized: email,
      role: "student",
      status: String(studentData.status || studentData.accountStatus || userData.status || "active").trim().toLowerCase(),
      fullName: String(studentData.fullName || studentData.name || displayName),
      displayName,
      rollNo: normalizeRollNo(studentData.rollNo || studentData.roll_no || userData.rollNo),
      department: String(studentData.dept || studentData.department || userData.dept || "").trim().toUpperCase(),
      batch: String(studentData.batch || userData.batch || "").trim(),
      year: studentData.year ?? userData.year ?? "",
      mentorName: String(studentData.mentorName || userData.mentorName || "").trim(),
      mentorEmail: normalizeEmail(studentData.mentorEmail || userData.mentorEmail),
      mentorEmailNormalized: normalizeEmail(studentData.mentorEmailNormalized || studentData.mentorEmail || userData.mentorEmailNormalized || userData.mentorEmail),
      authUid: resolved.uid,
      updatedAt: serverTimestamp(),
      source: "local-admin-script",
    }, { merge: true });
  }

  await batch.commit();

  console.log("RP update applied.");
  console.log(`Student UID: ${resolved.uid}`);
  console.log(`Email: ${email || "(missing email)"}`);
  console.log(`Reason: ${reason}`);
  console.log(`Wallet before: ${currentWallet}`);
  console.log(`Wallet after: ${nextWallet}`);
  console.log(`Delta: ${amountDelta >= 0 ? "+" : ""}${amountDelta}`);
}

main().catch((error) => {
  console.error("admin-add-rp failed:", error?.message || error);
  process.exitCode = 1;
});
