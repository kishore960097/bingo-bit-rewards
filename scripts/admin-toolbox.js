const fs = require("fs");
const path = require("path");
const readline = require("readline");
const { initializeApp, getApps, getApp, deleteApp } = require("firebase/app");
const {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  deleteUser,
} = require("firebase/auth");
const {
  getFirestore,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  collection,
  writeBatch,
  serverTimestamp,
} = require("firebase/firestore");

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  content.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) return;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) process.env[key] = value;
  });
}

function parseArgs(argv) {
  const args = {};
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) {
      positional.push(token);
      continue;
    }
    const key = token.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) {
      args[key] = "true";
      continue;
    }
    args[key] = next;
    i += 1;
  }
  return { args, positional };
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function normalizeStatus(value) {
  return String(value || "active").trim().toLowerCase() === "inactive" ? "inactive" : "active";
}

function normalizeRollNo(value) {
  const normalized = String(value || "").trim().toUpperCase();
  return normalized === "TEMP" ? "" : normalized;
}

function normalizeMentorName(value) {
  return String(value || "").trim();
}

function normalizeYear(value) {
  const parsed = Number(String(value || "").replace(/[^0-9]/g, ""));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function asYearString(value) {
  return `y${normalizeYear(value)}`;
}

function normalizeDept(value) {
  return String(value || "").trim().toLowerCase();
}

function walletValue(data) {
  return Number(data?.rp ?? data?.walletRP ?? data?.walletRp ?? data?.reward_points ?? data?.rewardPoints ?? 0) || 0;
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

function pad2(value) {
  return String(value).padStart(2, "0");
}

function getTodayKey(value = Date.now()) {
  const shifted = new Date((typeof value === "number" ? value : value.getTime()) + 330 * 60 * 1000);
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`;
}

function getCurrentMonthKey(value = Date.now()) {
  return getTodayKey(value).slice(0, 7);
}

function campusTimestampFromParts(dateText, timeText) {
  const dateValue = String(dateText || "").trim();
  const timeValue = String(timeText || "").trim();
  if (!dateValue || !timeValue) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(timeValue);
  if (!match || !timeMatch) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);
  if (!year || !month || !day) return null;
  return Date.UTC(year, month - 1, day, hours - 5, minutes - 30, 0, 0);
}

function timestampMs(value) {
  if (!value) return 0;
  if (typeof value?.toMillis === "function") return Number(value.toMillis()) || 0;
  if (typeof value?.toDate === "function") return value.toDate().getTime();
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

async function prompt(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

function buildFirebaseConfig() {
  return {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL || undefined,
  };
}

function ensureConfig(config) {
  const missing = Object.entries(config)
    .filter(([key, value]) => key !== "databaseURL" && !String(value || "").trim())
    .map(([key]) => key);
  if (missing.length) throw new Error(`Missing Firebase config: ${missing.join(", ")}`);
}

async function initAdminSession(inputArgs) {
  const rootDir = path.resolve(__dirname, "..");
  loadEnvFile(path.join(rootDir, ".env"));
  loadEnvFile(path.join(rootDir, ".env.local"));

  const config = buildFirebaseConfig();
  ensureConfig(config);

  const app = getApps().length ? getApp() : initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const adminEmail = normalizeEmail(inputArgs["admin-email"]);
  if (!adminEmail) throw new Error("Pass --admin-email.");
  const password = String(inputArgs["admin-password"] || "") || await prompt("Admin password: ");
  if (!password) throw new Error("Missing admin password.");
  await signInWithEmailAndPassword(auth, adminEmail, password);
  return { app, auth, db, adminEmail, config };
}

async function resolveStudent(db, input) {
  const uid = String(input.uid || "").trim();
  const email = normalizeEmail(input.email);
  if (uid) {
    const [studentSnap, userSnap] = await Promise.all([
      getDoc(doc(db, "students", uid)),
      getDoc(doc(db, "users", uid)),
    ]);
    if (studentSnap.exists() || userSnap.exists()) return { uid, studentSnap, userSnap };
  }
  if (!email) throw new Error("Provide --uid or --email.");
  const [studentByEmail, studentByCampusEmail, userByEmail] = await Promise.all([
    getDocs(query(collection(db, "students"), where("email", "==", email))),
    getDocs(query(collection(db, "students"), where("campusEmail", "==", email))),
    getDocs(query(collection(db, "users"), where("email", "==", email))),
  ]);
  const studentDoc = studentByEmail.docs[0] || studentByCampusEmail.docs[0] || null;
  const userDoc = userByEmail.docs[0] || null;
  if (!studentDoc && !userDoc) throw new Error(`No student found for ${email}.`);
  const targetUid = studentDoc?.id || userDoc.id;
  return {
    uid: targetUid,
    studentSnap: studentDoc || await getDoc(doc(db, "students", targetUid)),
    userSnap: userDoc || await getDoc(doc(db, "users", targetUid)),
  };
}

function buildApprovedUserPayload(input) {
  return {
    email: input.email,
    emailNormalized: input.email,
    role: "student",
    status: normalizeStatus(input.status || "active"),
    fullName: String(input.fullName || "").trim(),
    displayName: String(input.displayName || input.fullName || "").trim(),
    rollNo: normalizeRollNo(input.rollNo),
    department: String(input.department || "").trim().toUpperCase(),
    batch: String(input.batch || "").trim(),
    year: input.year ?? "",
    mentorName: normalizeMentorName(input.mentorName),
    mentorEmail: normalizeEmail(input.mentorEmail),
    mentorEmailNormalized: normalizeEmail(input.mentorEmail),
    authUid: String(input.authUid || "").trim(),
    source: String(input.source || "local-admin-toolbox").trim(),
    pendingCredentialSetup: input.pendingCredentialSetup === true,
    passwordEnabled: input.passwordEnabled !== false,
    updatedAt: serverTimestamp(),
  };
}

function buildStudentProfilePayload(input) {
  return {
    id: input.uid,
    authUid: input.uid,
    fullName: input.name,
    name: input.name,
    email: input.email,
    campusEmail: input.email,
    dept: input.dept,
    department: input.dept,
    year: input.year,
    yearStr: `y${input.year}`,
    rollNo: input.rollNo,
    roll_no: input.rollNo,
    rollNumber: input.rollNo,
    studentCode: input.rollNo,
    mentorName: input.mentorName,
    mentorEmail: input.mentorEmail,
    mentorEmailNormalized: input.mentorEmail,
    ...walletPatch(input.rp),
    impact_points: 0,
    monthImpact: 0,
    total_impact_points: 0,
    daily_scan_count: 0,
    current_month: getCurrentMonthKey(),
    last_scan_date: "",
    bin_scan_counts: {},
    impactPoints: 0,
    totalImpactPoints: 0,
    monthly_rp_earned: 0,
    monthlyRpEarned: 0,
    manual_rp_adjustment: Math.max(0, Number(input.rp) || 0),
    manualRpAdjustment: Math.max(0, Number(input.rp) || 0),
    scansToday: 0,
    streakDays: 0,
    totalScans: 0,
    totalItemsLogged: 0,
    totalCo2Saved: 0,
    role: "student",
    accountStatus: "active",
    status: "active",
    isDisabled: false,
    isOnline: false,
    presenceStatus: "offline",
    presenceState: "offline",
    lastSeen: null,
    lastHeartbeatAt: null,
    presenceUpdatedAt: serverTimestamp(),
    sessionVersion: 1,
    forcePasswordChange: false,
    color: "#0055cc",
    barcode: `BC2026${input.uid.slice(0, 4).toUpperCase()}`,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    source: "local-admin-toolbox",
    passwordResetByAdmin: false,
    passwordResetMessage: "",
    createdAtIso: new Date().toISOString(),
  };
}

function buildUserProfilePayload(input) {
  return {
    id: input.uid,
    email: input.email,
    emailNormalized: input.email,
    displayName: String(input.displayName || "").trim(),
    ...walletPatch(input.rp || 0),
    role: "student",
    status: normalizeStatus(input.status || "active"),
    dept: String(input.dept || "").trim(),
    year: input.year ?? "",
    rollNo: normalizeRollNo(input.rollNo),
    mentorName: normalizeMentorName(input.mentorName),
    mentorEmail: normalizeEmail(input.mentorEmail),
    mentorEmailNormalized: normalizeEmail(input.mentorEmail),
    updatedAt: serverTimestamp(),
    lastAuthAt: serverTimestamp(),
  };
}

async function applyWalletDelta(db, target, amountDelta, reason, adminEmail) {
  const student = target.studentSnap.exists() ? (target.studentSnap.data() || {}) : {};
  const user = target.userSnap.exists() ? (target.userSnap.data() || {}) : {};
  const currentWallet = Math.max(walletValue(student), walletValue(user));
  const nextWallet = Math.max(0, currentWallet + amountDelta);
  const scanDerivedRp = Number(student.monthly_rp_earned ?? student.monthlyRpEarned ?? 0) || 0;
  const manualAdjustment = nextWallet - scanDerivedRp;
  const email = normalizeEmail(user.email || student.email || student.campusEmail);
  const status = normalizeStatus(user.status || student.status || student.accountStatus || "active");
  const name = String(user.displayName || student.fullName || student.name || email || "Student");

  const batch = writeBatch(db);
  batch.set(doc(db, "users", target.uid), buildUserProfilePayload({
    uid: target.uid,
    email,
    displayName: name,
    rp: nextWallet,
    status,
    dept: String(user.dept || student.dept || student.department || "").trim(),
    year: user.year ?? student.year ?? "",
    rollNo: normalizeRollNo(user.rollNo || student.rollNo || student.roll_no),
    mentorName: normalizeMentorName(user.mentorName || student.mentorName),
    mentorEmail: normalizeEmail(user.mentorEmail || student.mentorEmail),
  }), { merge: true });
  batch.set(doc(db, "students", target.uid), {
    id: target.uid,
    authUid: target.uid,
    email,
    campusEmail: email,
    fullName: String(student.fullName || student.name || name),
    name: String(student.name || student.fullName || name),
    role: "student",
    accountStatus: status,
    status,
    ...walletPatch(nextWallet),
    manual_rp_adjustment: manualAdjustment,
    manualRpAdjustment: manualAdjustment,
    updatedAt: serverTimestamp(),
  }, { merge: true });
  if (email) {
    batch.set(doc(db, "approvedUsers", email), buildApprovedUserPayload({
      email,
      status,
      fullName: String(student.fullName || student.name || name),
      displayName: name,
      rollNo: normalizeRollNo(student.rollNo || student.roll_no || user.rollNo),
      department: String(student.dept || student.department || user.dept || "").trim(),
      batch: String(student.batch || user.batch || "").trim(),
      year: student.year ?? user.year ?? "",
      mentorName: normalizeMentorName(student.mentorName || user.mentorName),
      mentorEmail: normalizeEmail(student.mentorEmail || user.mentorEmail),
      authUid: target.uid,
    }), { merge: true });
  }
  batch.set(doc(collection(db, "rpAdjustments")), {
    userId: target.uid,
    email,
    amount: amountDelta,
    type: "local-admin-toolbox",
    reason: String(reason || "Local admin toolbox wallet adjustment.").trim(),
    balanceBefore: currentWallet,
    balanceAfter: nextWallet,
    createdAt: serverTimestamp(),
    createdAtIso: new Date().toISOString(),
    triggeredByEmail: adminEmail,
  });
  await batch.commit();
  return { uid: target.uid, email, before: currentWallet, after: nextWallet, delta: amountDelta };
}

async function cmdAddRp(ctx, args) {
  const amount = Number(args.amount);
  if (!Number.isFinite(amount) || amount === 0) throw new Error("Pass a non-zero --amount.");
  const target = await resolveStudent(ctx.db, { uid: args.uid, email: args.email });
  return applyWalletDelta(ctx.db, target, amount, args.reason || "Local admin toolbox RP change.", ctx.adminEmail);
}

async function cmdFindStudent(ctx, args) {
  const term = String(args.term || args.email || args.uid || args["roll-no"] || args.rollNo || "").trim().toLowerCase();
  if (!term) throw new Error("Pass --term with uid, email, roll number, or student name.");
  const studentsSnap = await getDocs(collection(ctx.db, "students"));
  const matches = studentsSnap.docs
    .map((studentDoc) => {
      const data = studentDoc.data() || {};
      const email = normalizeEmail(data.email || data.campusEmail);
      const name = String(data.fullName || data.name || "").trim();
      const rollNo = normalizeRollNo(data.rollNo || data.roll_no || data.rollNumber || data.studentCode);
      const uid = String(studentDoc.id || "");
      const haystack = [uid, email, name.toLowerCase(), rollNo.toLowerCase()].join(" ");
      return {
        uid,
        email,
        name,
        rollNo,
        dept: String(data.dept || data.department || "").trim(),
        year: asYearString(data.year || data.yearStr),
        status: normalizeStatus(data.status || data.accountStatus || "active"),
        matched: haystack.includes(term),
      };
    })
    .filter((entry) => entry.matched)
    .slice(0, 20)
    .map(({ matched, ...entry }) => entry);
  if (!matches.length) throw new Error(`No student matched "${term}".`);
  return { count: matches.length, students: matches };
}

async function cmdBulkRp(ctx, args) {
  const amount = Number(args.amount);
  if (!Number.isFinite(amount) || amount === 0) throw new Error("Pass a non-zero --amount.");
  const mode = String(args.mode || "add").trim().toLowerCase() === "remove" ? "remove" : "add";
  const signedAmount = mode === "remove" ? -Math.abs(amount) : Math.abs(amount);
  const deptFilter = normalizeDept(args.dept || "all");
  const yearFilter = String(args.year || "all").trim().toLowerCase();
  const studentsSnap = await getDocs(collection(ctx.db, "students"));
  const targets = studentsSnap.docs.filter((studentDoc) => {
    const data = studentDoc.data() || {};
    const dept = normalizeDept(data.dept || data.department);
    const year = asYearString(data.year || data.yearStr);
    const status = normalizeStatus(data.status || data.accountStatus || "active");
    if (status !== "active") return false;
    if (deptFilter !== "all" && dept !== deptFilter) return false;
    if (yearFilter !== "all" && year !== asYearString(yearFilter)) return false;
    return true;
  });
  if (!targets.length) throw new Error("No students matched the selected filters.");
  const results = [];
  for (const studentDoc of targets) {
    const target = await resolveStudent(ctx.db, { uid: studentDoc.id });
    results.push(await applyWalletDelta(ctx.db, target, signedAmount, args.reason || "Local admin toolbox bulk RP policy.", ctx.adminEmail));
  }
  return { count: results.length, deltaEach: signedAmount };
}

async function createStudentAuthUser(config, email, password, name) {
  const appName = `admin-toolbox-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const secondaryApp = initializeApp(config, appName);
  const secondaryAuth = getAuth(secondaryApp);
  try {
    const credential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
    if (credential.user && name) {
      await updateProfile(credential.user, { displayName: name });
    }
    return { secondaryApp, secondaryAuth, user: credential.user };
  } catch (error) {
    await deleteApp(secondaryApp).catch(() => undefined);
    throw error;
  }
}

async function cmdAddStudent(ctx, args) {
  const name = String(args.name || "").trim();
  const email = normalizeEmail(args.email);
  const password = String(args.password || "").trim();
  const dept = normalizeDept(args.dept);
  const year = normalizeYear(args.year);
  const rp = Math.max(0, Number(args.rp || 0) || 0);
  const rollNo = normalizeRollNo(args["roll-no"] || args.rollNo);
  const mentorName = normalizeMentorName(args["mentor-name"] || args.mentorName);
  const mentorEmail = normalizeEmail(args["mentor-email"] || args.mentorEmail);
  if (!name || !email || !password || !dept) throw new Error("Pass --name --email --password --dept --year.");

  const existing = await resolveStudent(ctx.db, { email }).catch(() => null);
  if (existing) throw new Error(`A student already exists for ${email}.`);

  const created = await createStudentAuthUser(ctx.config, email, password, name);
  try {
    const batch = writeBatch(ctx.db);
    batch.set(doc(ctx.db, "students", created.user.uid), buildStudentProfilePayload({
      uid: created.user.uid,
      name,
      email,
      dept,
      year,
      rp,
      rollNo,
      mentorName,
      mentorEmail,
    }), { merge: true });
    batch.set(doc(ctx.db, "users", created.user.uid), buildUserProfilePayload({
      uid: created.user.uid,
      email,
      displayName: name,
      rp,
      status: "active",
      dept,
      year,
      rollNo,
      mentorName,
      mentorEmail,
    }), { merge: true });
    batch.set(doc(ctx.db, "approvedUsers", email), {
      ...buildApprovedUserPayload({
        email,
        status: "active",
        fullName: name,
        displayName: name,
        rollNo,
        department: dept,
        year,
        mentorName,
        mentorEmail,
        authUid: created.user.uid,
      }),
      createdAt: serverTimestamp(),
    }, { merge: true });
    batch.set(doc(collection(ctx.db, "authEvents")), {
      userId: created.user.uid,
      email,
      fullName: name,
      type: "local-admin-created",
      createdAt: serverTimestamp(),
      createdAtIso: new Date().toISOString(),
      triggeredByEmail: ctx.adminEmail,
    });
    if (rp > 0) {
      batch.set(doc(collection(ctx.db, "rpAdjustments")), {
        userId: created.user.uid,
        email,
        amount: rp,
        type: "local-admin-seed",
        reason: "Student account created with opening RP.",
        createdAt: serverTimestamp(),
        createdAtIso: new Date().toISOString(),
        triggeredByEmail: ctx.adminEmail,
      });
    }
    await batch.commit();
  } catch (error) {
    if (created.secondaryAuth.currentUser) {
      await deleteUser(created.secondaryAuth.currentUser).catch(() => undefined);
    }
    throw error;
  } finally {
    await signOut(created.secondaryAuth).catch(() => undefined);
    await deleteApp(created.secondaryApp).catch(() => undefined);
  }
  return { uid: created.user.uid, email, rp };
}

async function cmdUpdateStudent(ctx, args) {
  const target = await resolveStudent(ctx.db, { uid: args.uid, email: args.email });
  const student = target.studentSnap.exists() ? (target.studentSnap.data() || {}) : {};
  const user = target.userSnap.exists() ? (target.userSnap.data() || {}) : {};
  const currentEmail = normalizeEmail(student.email || student.campusEmail || user.email);
  const nextEmail = normalizeEmail(args.email || currentEmail);
  if (nextEmail && currentEmail && nextEmail !== currentEmail) {
    throw new Error("Temporary toolbox cannot change an existing student's auth email. Keep --email unchanged.");
  }
  const name = String(args.name || student.fullName || student.name || user.displayName || "").trim() || "Student";
  const dept = normalizeDept(args.dept || student.dept || student.department || user.dept);
  const year = normalizeYear(args.year || student.year || student.yearStr || user.year);
  const rollNo = normalizeRollNo(args["roll-no"] || args.rollNo || student.rollNo || student.roll_no || user.rollNo);
  const mentorName = normalizeMentorName(args["mentor-name"] || args.mentorName || student.mentorName || user.mentorName);
  const mentorEmail = normalizeEmail(args["mentor-email"] || args.mentorEmail || student.mentorEmail || user.mentorEmail);
  const status = normalizeStatus(student.status || student.accountStatus || user.status || "active");
  const email = nextEmail || currentEmail;

  const batch = writeBatch(ctx.db);
  batch.set(doc(ctx.db, "students", target.uid), {
    fullName: name,
    name,
    email,
    campusEmail: email,
    dept,
    department: dept,
    year,
    yearStr: `y${year}`,
    rollNo,
    roll_no: rollNo,
    rollNumber: rollNo,
    studentCode: rollNo,
    mentorName,
    mentorEmail,
    mentorEmailNormalized: mentorEmail,
    accountStatus: status,
    status,
    isDisabled: status === "inactive",
    updatedAt: serverTimestamp(),
  }, { merge: true });
  batch.set(doc(ctx.db, "users", target.uid), buildUserProfilePayload({
    uid: target.uid,
    email,
    displayName: name,
    rp: Math.max(walletValue(student), walletValue(user)),
    status,
    dept,
    year,
    rollNo,
    mentorName,
    mentorEmail,
  }), { merge: true });
  batch.set(doc(ctx.db, "approvedUsers", email), buildApprovedUserPayload({
    email,
    status,
    fullName: name,
    displayName: name,
    rollNo,
    department: dept,
    batch: String(student.batch || user.batch || "").trim(),
    year,
    mentorName,
    mentorEmail,
    authUid: target.uid,
  }), { merge: true });
  batch.set(doc(collection(ctx.db, "authEvents")), {
    userId: target.uid,
    email,
    fullName: name,
    type: "local-admin-updated-student-profile",
    createdAt: serverTimestamp(),
    createdAtIso: new Date().toISOString(),
    triggeredByEmail: ctx.adminEmail,
  });
  await batch.commit();

  const rpDelta = Number(args["rp-delta"] || 0);
  if (Number.isFinite(rpDelta) && rpDelta !== 0) {
    await applyWalletDelta(ctx.db, await resolveStudent(ctx.db, { uid: target.uid }), rpDelta, args.reason || "Local admin toolbox RP change during profile update.", ctx.adminEmail);
  }
  return { uid: target.uid, email, name };
}

async function cmdSetStatus(ctx, args) {
  const target = await resolveStudent(ctx.db, { uid: args.uid, email: args.email });
  const student = target.studentSnap.exists() ? (target.studentSnap.data() || {}) : {};
  const user = target.userSnap.exists() ? (target.userSnap.data() || {}) : {};
  const status = normalizeStatus(args.status);
  const email = normalizeEmail(student.email || student.campusEmail || user.email);
  const name = String(student.fullName || student.name || user.displayName || email || "Student");
  const sessionVersion = Number(student.sessionVersion || 1) + 1;
  const isInactive = status === "inactive";
  const batch = writeBatch(ctx.db);
  batch.set(doc(ctx.db, "students", target.uid), {
    accountStatus: status,
    status,
    isDisabled: isInactive,
    isOnline: false,
    presenceStatus: "offline",
    presenceState: "offline",
    sessionVersion,
    updatedAt: serverTimestamp(),
    lastStatusChangedAt: serverTimestamp(),
    lastStatusChangedByEmail: ctx.adminEmail,
  }, { merge: true });
  batch.set(doc(ctx.db, "users", target.uid), {
    status,
    updatedAt: serverTimestamp(),
    lastAuthAt: serverTimestamp(),
  }, { merge: true });
  if (email) {
    batch.set(doc(ctx.db, "approvedUsers", email), buildApprovedUserPayload({
      email,
      status,
      fullName: name,
      displayName: name,
      rollNo: normalizeRollNo(student.rollNo || student.roll_no || user.rollNo),
      department: String(student.dept || student.department || user.dept || "").trim(),
      batch: String(student.batch || user.batch || "").trim(),
      year: student.year ?? user.year ?? "",
      mentorName: normalizeMentorName(student.mentorName || user.mentorName),
      mentorEmail: normalizeEmail(student.mentorEmail || user.mentorEmail),
      authUid: target.uid,
    }), { merge: true });
  }
  batch.set(doc(collection(ctx.db, "authEvents")), {
    userId: target.uid,
    email,
    fullName: name,
    type: isInactive ? "local-admin-inactivated-account" : "local-admin-reactivated-account",
    createdAt: serverTimestamp(),
    createdAtIso: new Date().toISOString(),
    triggeredByEmail: ctx.adminEmail,
  });
  await batch.commit();
  return {
    uid: target.uid,
    status,
    note: "Firestore status was updated. Existing Firebase Auth sessions are not forcibly revoked in the temporary toolbox.",
  };
}

async function cmdBroadcast(ctx, args) {
  const message = String(args.message || "").trim();
  if (!message) throw new Error("Pass --message.");
  const ref = doc(collection(ctx.db, "notifications"));
  const batch = writeBatch(ctx.db);
  batch.set(ref, {
    icon: "!",
    title: "System Broadcast",
    desc: message,
    message,
    body: message,
    type: "info",
    unread: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    source: "local-admin-toolbox",
    createdByEmail: ctx.adminEmail,
  });
  await batch.commit();
  return { notificationId: ref.id, message };
}

async function cmdMaintenance(ctx, args) {
  const manualEnabled = String(args.manual || "false").trim().toLowerCase() === "true";
  const scheduleEnabled = String(args.schedule || "false").trim().toLowerCase() === "true";
  const scheduleDate = String(args.date || "").trim();
  const startTime = String(args.start || "").trim();
  const endTime = String(args.end || "").trim();
  const message = String(args.message || "").trim();
  const rpFreezeEnabled = String(args["rp-freeze"] || args.rpFreeze || "false").trim().toLowerCase() === "true";
  const startMs = scheduleEnabled ? campusTimestampFromParts(scheduleDate, startTime) : null;
  const endMs = scheduleEnabled ? campusTimestampFromParts(scheduleDate, endTime) : null;
  if (scheduleEnabled && (!startMs || !endMs || endMs <= startMs)) {
    throw new Error("For scheduled maintenance pass valid --date --start --end values with end after start.");
  }
  const batch = writeBatch(ctx.db);
  batch.set(doc(ctx.db, "system", "maintenance"), {
    maintenanceManualEnabled: manualEnabled,
    maintenanceScheduleEnabled: scheduleEnabled,
    maintenanceStartAt: startMs ? new Date(startMs) : null,
    maintenanceEndAt: endMs ? new Date(endMs) : null,
    scheduleDate,
    startTime,
    endTime,
    maintenanceMessage: message,
    rpFreezeEnabled,
    enabled: manualEnabled,
    message,
    rpFreeze: rpFreezeEnabled,
    updatedAt: serverTimestamp(),
    updatedByEmail: ctx.adminEmail,
  }, { merge: true });
  await batch.commit();
  return { manualEnabled, scheduleEnabled, scheduleDate, startTime, endTime };
}

async function cmdMarkAllRead(ctx) {
  const notificationsSnap = await getDocs(collection(ctx.db, "notifications"));
  const unreadDocs = notificationsSnap.docs.filter((notificationDoc) => notificationDoc.data().unread !== false);
  if (!unreadDocs.length) return { count: 0 };
  const batch = writeBatch(ctx.db);
  unreadDocs.forEach((notificationDoc) => {
    batch.update(notificationDoc.ref, {
      unread: false,
      updatedAt: serverTimestamp(),
    });
  });
  await batch.commit();
  return { count: unreadDocs.length };
}

function getTodayBinCounts(scans, today) {
  const counts = {};
  scans.filter((scan) => scan.date === today).forEach((scan) => {
    const key = String(scan.binId || "unknown");
    counts[key] = Number(counts[key] || 0) + 1;
  });
  return counts;
}

function getStreakDays(scans, today) {
  const dates = new Set(scans.map((scan) => String(scan.date || "")).filter(Boolean));
  let streak = 0;
  let current = today;
  while (dates.has(current)) {
    streak += 1;
    const date = new Date(`${current}T00:00:00+05:30`);
    date.setDate(date.getDate() - 1);
    current = getTodayKey(date.getTime() - 330 * 60 * 1000);
  }
  return streak;
}

async function cmdSyncRp(ctx) {
  const [studentsSnap, scansSnap] = await Promise.all([
    getDocs(collection(ctx.db, "students")),
    getDocs(collection(ctx.db, "scans")),
  ]);
  const today = getTodayKey();
  const currentMonth = getCurrentMonthKey();
  const scansByStudent = new Map();
  scansSnap.docs.forEach((scanDoc) => {
    const scan = scanDoc.data() || {};
    const ownerId = String(scan.studentId || scan.userId || "").trim();
    if (!ownerId) return;
    const list = scansByStudent.get(ownerId) || [];
    list.push({
      rpEarned: Number(scan.rpEarned || scan.rp_earned || 0) || 0,
      ipEarned: Number(scan.ipEarned ?? scan.points ?? 0) || 0,
      date: String(scan.date || getTodayKey(timestampMs(scan.scannedAt || scan.timestamp || Date.now()))),
      binId: String(scan.binId || ""),
      timeMs: timestampMs(scan.scannedAt || scan.timestamp || scan.createdAt || Date.now()),
    });
    scansByStudent.set(ownerId, list);
  });

  let syncedStudents = 0;
  for (const studentDoc of studentsSnap.docs) {
    const current = studentDoc.data() || {};
    const scans = (scansByStudent.get(studentDoc.id) || []).sort((a, b) => b.timeMs - a.timeMs);
    const todayScans = scans.filter((scan) => scan.date === today);
    const currentMonthScans = scans.filter((scan) => scan.date.startsWith(currentMonth));
    const totalScanRp = scans.reduce((sum, scan) => sum + Number(scan.rpEarned || 0), 0);
    const currentMonthScanRp = currentMonthScans.reduce((sum, scan) => sum + Number(scan.rpEarned || 0), 0);
    const totalImpactPoints = scans.reduce((sum, scan) => sum + Number(scan.ipEarned || 0), 0);
    const storedWallet = walletValue(current);
    const manualAdjustment = Number(current.manual_rp_adjustment ?? current.manualRpAdjustment ?? (storedWallet - totalScanRp)) || 0;
    const wallet = Math.max(0, totalScanRp + manualAdjustment);
    const batch = writeBatch(ctx.db);
    batch.set(studentDoc.ref, {
      ...walletPatch(wallet),
      monthly_rp_earned: currentMonthScanRp,
      monthlyRpEarned: currentMonthScanRp,
      manual_rp_adjustment: manualAdjustment,
      manualRpAdjustment: manualAdjustment,
      impact_points: totalImpactPoints,
      impactPoints: totalImpactPoints,
      total_impact_points: totalImpactPoints,
      totalImpactPoints: totalImpactPoints,
      daily_scan_count: todayScans.length,
      scansToday: todayScans.length,
      totalScans: scans.length,
      totalItemsLogged: scans.length,
      last_scan_date: scans[0]?.date || "",
      lastScanDate: scans[0]?.date || "",
      current_month: currentMonth,
      bin_scan_counts: getTodayBinCounts(scans, today),
      streakDays: getStreakDays(scans, today),
      updatedAt: serverTimestamp(),
      lastRpSyncAt: serverTimestamp(),
    }, { merge: true });
    batch.set(doc(ctx.db, "users", studentDoc.id), {
      ...walletPatch(wallet),
      updatedAt: serverTimestamp(),
      lastAuthAt: serverTimestamp(),
    }, { merge: true });
    await batch.commit();
    syncedStudents += 1;
  }

  const batch = writeBatch(ctx.db);
  batch.set(doc(ctx.db, "system", "sync"), {
    lastGlobalSyncAt: serverTimestamp(),
    lastRpSyncAt: serverTimestamp(),
    lastGlobalSyncAtIso: new Date().toISOString(),
    lastGlobalSyncCount: syncedStudents,
    updatedByEmail: ctx.adminEmail,
  }, { merge: true });
  await batch.commit();

  return { syncedStudents };
}

async function clearCollectionInBatches(db, collectionName) {
  let deleted = 0;
  while (true) {
    const snapshot = await getDocs(collection(db, collectionName));
    if (snapshot.empty) break;
    const docs = snapshot.docs.slice(0, 400);
    const batch = writeBatch(db);
    docs.forEach((docSnap) => batch.delete(docSnap.ref));
    await batch.commit();
    deleted += docs.length;
    if (snapshot.docs.length <= docs.length) break;
  }
  return deleted;
}

function buildStudentResetPayload() {
  return {
    ...walletPatch(0),
    manual_rp_adjustment: 0,
    manualRpAdjustment: 0,
    impact_points: 0,
    impactPoints: 0,
    total_impact_points: 0,
    totalImpactPoints: 0,
    monthly_rp_earned: 0,
    monthlyRpEarned: 0,
    daily_scan_count: 0,
    scansToday: 0,
    totalScans: 0,
    totalItemsLogged: 0,
    totalCo2Saved: 0,
    streakDays: 0,
    bin_scan_counts: {},
    last_scan_date: "",
    lastScanDate: "",
    current_month: "",
    updatedAt: serverTimestamp(),
    lastRpSyncAt: serverTimestamp(),
  };
}

async function cmdResetTestData(ctx) {
  const collectionsToClear = [
    "scans",
    "binUsage",
    "rpAdjustments",
    "analytics",
    "monthlyReports",
    "reports",
  ];

  const clearedCollections = {};
  for (const collectionName of collectionsToClear) {
    clearedCollections[collectionName] = await clearCollectionInBatches(ctx.db, collectionName);
  }

  const [studentsSnap, usersSnap] = await Promise.all([
    getDocs(collection(ctx.db, "students")),
    getDocs(collection(ctx.db, "users")),
  ]);

  for (let i = 0; i < studentsSnap.docs.length; i += 400) {
    const batch = writeBatch(ctx.db);
    studentsSnap.docs.slice(i, i + 400).forEach((studentDoc) => {
      batch.set(studentDoc.ref, buildStudentResetPayload(), { merge: true });
    });
    await batch.commit();
  }

  for (let i = 0; i < usersSnap.docs.length; i += 400) {
    const batch = writeBatch(ctx.db);
    usersSnap.docs.slice(i, i + 400).forEach((userDoc) => {
      batch.set(userDoc.ref, {
        ...walletPatch(0),
        updatedAt: serverTimestamp(),
        lastAuthAt: serverTimestamp(),
      }, { merge: true });
    });
    await batch.commit();
  }

  const batch = writeBatch(ctx.db);
  batch.set(doc(ctx.db, "system", "sync"), {
    lastGlobalSyncAt: serverTimestamp(),
    lastRpSyncAt: serverTimestamp(),
    lastGlobalSyncAtIso: new Date().toISOString(),
    lastGlobalSyncCount: 0,
    updatedByEmail: ctx.adminEmail,
  }, { merge: true });
  await batch.commit();

  return {
    clearedCollections,
    resetStudents: studentsSnap.size,
    resetUsers: usersSnap.size,
  };
}

function printHelp() {
  console.log(`Temporary admin toolbox

Commands:
  find-student   --admin-email ... --term 23cs001
  add-rp         --admin-email ... --email student@x --amount 100
  bulk-rp        --admin-email ... --mode add|remove --dept cse|all --year y1|all --amount 100
  add-student    --admin-email ... --name "Student" --email student@x --password secret123 --dept cse --year 2 [--rp 100]
  update-student --admin-email ... --uid UID [--name ... --dept ... --year ... --roll-no ... --mentor-name ... --mentor-email ... --rp-delta 50]
  set-status     --admin-email ... --uid UID --status active|inactive
  broadcast      --admin-email ... --message "Notice text"
  maintenance    --admin-email ... --manual true|false --schedule true|false [--date YYYY-MM-DD --start HH:mm --end HH:mm --message "..."]
  mark-all-read  --admin-email ...
  sync-rp        --admin-email ...
  reset-test-data --admin-email ...

Notes:
  - This is a temporary local workaround while Cloud Functions deployment is blocked.
  - Existing student auth email changes and password resets are not supported here.
  - Status changes update Firestore immediately, but do not forcibly revoke existing Firebase Auth sessions.
`);
}

async function main() {
  const { args, positional } = parseArgs(process.argv.slice(2));
  const command = String(positional[0] || "help").trim().toLowerCase();
  if (command === "help" || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  const ctx = await initAdminSession(args);
  const commands = {
    "find-student": () => cmdFindStudent(ctx, args),
    "add-rp": () => cmdAddRp(ctx, args),
    "bulk-rp": () => cmdBulkRp(ctx, args),
    "add-student": () => cmdAddStudent(ctx, args),
    "update-student": () => cmdUpdateStudent(ctx, args),
    "set-status": () => cmdSetStatus(ctx, args),
    "broadcast": () => cmdBroadcast(ctx, args),
    "maintenance": () => cmdMaintenance(ctx, args),
    "mark-all-read": () => cmdMarkAllRead(ctx),
    "sync-rp": () => cmdSyncRp(ctx),
    "reset-test-data": () => cmdResetTestData(ctx),
  };
  const runner = commands[command];
  if (!runner) {
    printHelp();
    throw new Error(`Unknown command: ${command}`);
  }

  const result = await runner();
  console.log(JSON.stringify({ ok: true, command, result }, null, 2));
}

main().catch((error) => {
  console.error("admin-toolbox failed:", error?.message || error);
  process.exitCode = 1;
});
