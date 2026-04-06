const fs = require("fs");
const path = require("path");
const XLSX = require("xlsx");
const admin = require("firebase-admin");

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const auth = admin.auth();

function parseArgs(argv) {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      result[key] = "true";
      continue;
    }
    result[key] = next;
    index += 1;
  }
  return result;
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function normalizeText(value) {
  return String(value || "").trim();
}

function normalizeRollNo(value) {
  return normalizeText(value).toUpperCase();
}

function normalizeStatus(value) {
  return String(value || "active").trim().toLowerCase() === "inactive" ? "inactive" : "active";
}

function normalizeDepartment(value) {
  return normalizeText(value).toUpperCase();
}

function isValidCampusEmail(email) {
  return /^[^\s@]+@bitsathy\.ac\.in$/i.test(String(email || "").trim());
}

function normalizeYear(value, batchValue = "") {
  const raw = String(value || "").trim();
  if (raw) {
    const numeric = Number(raw.replace(/[^0-9]/g, ""));
    if (numeric >= 1 && numeric <= 4) return numeric;
  }

  const batchText = String(batchValue || "").trim();
  const batchNumeric = Number(batchText.replace(/[^0-9]/g, ""));
  if (batchNumeric >= 1 && batchNumeric <= 4) return batchNumeric;
  return 1;
}

function pickValue(row, aliases) {
  for (const alias of aliases) {
    if (row[alias] !== undefined && row[alias] !== null && String(row[alias]).trim() !== "") {
      return row[alias];
    }
  }
  return "";
}

function mapStudentRow(row, rowNumber) {
  const fullName = normalizeText(pickValue(row, ["fullName", "studentName", "name", "Full Name", "Student Name", "Name"]));
  const email = normalizeEmail(pickValue(row, ["email", "studentEmail", "Email", "Student Email"]));
  const rollNo = normalizeRollNo(pickValue(row, ["rollNo", "roll", "Roll No", "Roll Number"]));
  const department = normalizeDepartment(pickValue(row, ["department", "dept", "Department", "Dept"]));
  const batch = normalizeText(pickValue(row, ["batch", "Batch"]));
  const year = normalizeYear(pickValue(row, ["year", "Year"]), batch);
  const mentorName = normalizeText(pickValue(row, ["mentorName", "mentor", "Mentor Name", "Faculty Name"]));
  const mentorEmail = normalizeEmail(pickValue(row, ["mentorEmail", "Mentor Email", "facultyEmail", "Faculty Email"]));
  const status = normalizeStatus(pickValue(row, ["status", "Status"]));
  const rpBalance = Number(pickValue(row, ["rpBalance", "walletRP", "RP Balance"]) || 0) || 0;
  const totalScans = Number(pickValue(row, ["totalScans", "Total Scans"]) || 0) || 0;
  const password = normalizeText(pickValue(row, ["password", "Password"]));

  return {
    rowNumber,
    fullName,
    email,
    rollNo,
    department,
    batch,
    year,
    mentorName,
    mentorEmail,
    mentorEmailNormalized: mentorEmail,
    status,
    rpBalance,
    totalScans,
    password,
  };
}

function mapFacultyRow(row, rowNumber) {
  const fullName = normalizeText(pickValue(row, ["fullName", "facultyName", "name", "Full Name", "Faculty Name", "Name"]));
  const email = normalizeEmail(pickValue(row, ["email", "facultyEmail", "Email", "Faculty Email"]));
  const status = normalizeStatus(pickValue(row, ["status", "Status"]));
  const password = normalizeText(pickValue(row, ["password", "Password"]));
  return {
    rowNumber,
    fullName,
    email,
    status,
    password,
  };
}

function loadRows(filePath, sheetName) {
  const workbook = XLSX.readFile(filePath);
  const targetSheet = sheetName || workbook.SheetNames[0];
  const worksheet = workbook.Sheets[targetSheet];
  if (!worksheet) {
    throw new Error(`Sheet "${targetSheet}" was not found in ${filePath}.`);
  }
  return XLSX.utils.sheet_to_json(worksheet, { defval: "" });
}

async function findAuthUserByEmail(email) {
  try {
    return await auth.getUserByEmail(email);
  } catch (error) {
    if (String(error?.code || "").includes("user-not-found")) {
      return null;
    }
    throw error;
  }
}

async function ensureAuthUser({ email, fullName, status, createAuth, password }) {
  const existing = await findAuthUserByEmail(email);
  if (existing) {
    await auth.updateUser(existing.uid, {
      displayName: fullName,
      disabled: status !== "active",
    });
    return { user: existing, created: false };
  }

  if (!createAuth) {
    return { user: null, created: false };
  }

  const created = await auth.createUser({
    email,
    password,
    displayName: fullName,
    disabled: status !== "active",
  });
  return { user: created, created: true };
}

async function commitOperations(operations, dryRun) {
  if (dryRun || !operations.length) return;

  let batch = db.batch();
  let count = 0;
  for (const operation of operations) {
    batch.set(operation.ref, operation.data, { merge: operation.merge !== false });
    count += 1;
    if (count >= 350) {
      await batch.commit();
      batch = db.batch();
      count = 0;
    }
  }
  if (count > 0) {
    await batch.commit();
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const filePath = args.file ? path.resolve(args.file) : "";
  const sheetName = args.sheet || args.students || "";
  const facultySheetName = args["faculty-sheet"] || args.faculty || "";
  const dryRun = args["dry-run"] === "true";
  const createAuth = args["create-auth"] === "true";
  const defaultPassword = normalizeText(args["default-password"] || "");

  if (!filePath || !fs.existsSync(filePath)) {
    throw new Error("Pass a valid dataset file with --file <path>.");
  }

  const studentRows = loadRows(filePath, sheetName).map((row, index) => mapStudentRow(row, index + 2));
  const facultyRowsFromSheet = facultySheetName
    ? loadRows(filePath, facultySheetName).map((row, index) => mapFacultyRow(row, index + 2))
    : [];

  const errors = [];
  const studentEmailSet = new Set();
  const rollNoSet = new Set();
  const facultyMap = new Map();

  for (const student of studentRows) {
    if (!student.fullName || !student.email || !student.rollNo || !student.department) {
      errors.push({ row: student.rowNumber, email: student.email, reason: "Missing required student fields." });
      continue;
    }
    if (!isValidCampusEmail(student.email)) {
      errors.push({ row: student.rowNumber, email: student.email, reason: "Student email must use @bitsathy.ac.in." });
      continue;
    }

    if (studentEmailSet.has(student.email)) {
      errors.push({ row: student.rowNumber, email: student.email, reason: "Duplicate student email in dataset." });
      continue;
    }
    studentEmailSet.add(student.email);

    if (rollNoSet.has(student.rollNo)) {
      errors.push({ row: student.rowNumber, email: student.email, reason: "Duplicate roll number in dataset." });
      continue;
    }
    rollNoSet.add(student.rollNo);

    if (student.mentorEmail) {
      if (!facultyMap.has(student.mentorEmail)) {
        facultyMap.set(student.mentorEmail, {
          fullName: student.mentorName || student.mentorEmail,
          email: student.mentorEmail,
          status: "active",
          password: "",
        });
      }
    }
  }

  for (const faculty of facultyRowsFromSheet) {
    if (!faculty.fullName || !faculty.email) {
      errors.push({ row: faculty.rowNumber, email: faculty.email, reason: "Missing required faculty fields." });
      continue;
    }
    if (!isValidCampusEmail(faculty.email)) {
      errors.push({ row: faculty.rowNumber, email: faculty.email, reason: "Faculty email must use @bitsathy.ac.in." });
      continue;
    }
    facultyMap.set(faculty.email, faculty);
  }

  if (errors.length) {
    console.error("Validation failed for the dataset:");
    console.table(errors);
    process.exitCode = 1;
    return;
  }

  const operations = [];
  const summary = {
    studentsProcessed: 0,
    facultyProcessed: 0,
    authUsersCreated: 0,
    authUsersUpdated: 0,
    pendingAuthStudents: 0,
    pendingAuthFaculty: 0,
    errors: [],
  };
  const now = admin.firestore.FieldValue.serverTimestamp();
  const nowIso = new Date().toISOString();

  for (const student of studentRows) {
    const password = student.password || defaultPassword;
    if (createAuth && !password) {
      summary.errors.push({ email: student.email, reason: "Auth creation requested but no password was supplied." });
      continue;
    }
    const { user, created } = await ensureAuthUser({
      email: student.email,
      fullName: student.fullName,
      status: student.status,
      createAuth,
      password,
    });

    if (user) {
      summary[created ? "authUsersCreated" : "authUsersUpdated"] += 1;
    } else {
      summary.pendingAuthStudents += 1;
    }

    operations.push({
      ref: db.collection("approvedUsers").doc(student.email),
      data: {
        email: student.email,
        emailNormalized: student.email,
        role: "student",
        status: student.status,
        fullName: student.fullName,
        displayName: student.fullName,
        rollNo: student.rollNo,
        department: student.department,
        batch: student.batch,
        year: student.year,
        mentorName: student.mentorName,
        mentorEmail: student.mentorEmail,
        mentorEmailNormalized: student.mentorEmailNormalized,
        rpBalance: student.rpBalance,
        totalScans: student.totalScans,
        authUid: user?.uid || "",
        pendingCredentialSetup: !user,
        passwordEnabled: !!user,
        source: "dataset-import",
        updatedAt: now,
        updatedAtIso: nowIso,
        createdAt: now,
      },
    });

    if (user) {
      operations.push({
        ref: db.collection("users").doc(user.uid),
        data: {
          id: user.uid,
          email: student.email,
          emailNormalized: student.email,
          displayName: student.fullName,
          role: "student",
          status: student.status,
          dept: student.department,
          batch: student.batch,
          year: student.year,
          rollNo: student.rollNo,
          mentorName: student.mentorName,
          mentorEmail: student.mentorEmail,
          mentorEmailNormalized: student.mentorEmailNormalized,
          updatedAt: now,
          createdAt: now,
        },
      });
      operations.push({
        ref: db.collection("students").doc(user.uid),
        data: {
          id: user.uid,
          authUid: user.uid,
          fullName: student.fullName,
          name: student.fullName,
          email: student.email,
          campusEmail: student.email,
          rollNo: student.rollNo,
          roll_no: student.rollNo,
          rollNumber: student.rollNo,
          studentCode: student.rollNo,
          dept: student.department,
          department: student.department,
          batch: student.batch,
          year: student.year,
          yearStr: `y${student.year}`,
          mentorName: student.mentorName,
          mentorEmail: student.mentorEmail,
          mentorEmailNormalized: student.mentorEmailNormalized,
          role: "student",
          accountStatus: student.status,
          status: student.status,
          isDisabled: student.status !== "active",
          walletRP: student.rpBalance,
          walletRp: student.rpBalance,
          reward_points: student.rpBalance,
          totalScans: student.totalScans,
          totalItemsLogged: student.totalScans,
          current_month: new Date().toISOString().slice(0, 7),
          daily_scan_count: 0,
          scansToday: 0,
          streakDays: 0,
          impact_points: 0,
          impactPoints: 0,
          monthImpact: 0,
          total_impact_points: 0,
          totalImpactPoints: 0,
          monthly_rp_earned: 0,
          monthlyRpEarned: 0,
          manual_rp_adjustment: 0,
          manualRpAdjustment: 0,
          bin_scan_counts: {},
          last_scan_date: "",
          updatedAt: now,
          createdAt: now,
        },
      });
    }

    summary.studentsProcessed += 1;
  }

  for (const faculty of facultyMap.values()) {
    const password = faculty.password || defaultPassword;
    if (createAuth && !password) {
      summary.errors.push({ email: faculty.email, reason: "Auth creation requested but no password was supplied." });
      continue;
    }
    const { user, created } = await ensureAuthUser({
      email: faculty.email,
      fullName: faculty.fullName,
      status: faculty.status,
      createAuth,
      password,
    });

    if (user) {
      summary[created ? "authUsersCreated" : "authUsersUpdated"] += 1;
    } else {
      summary.pendingAuthFaculty += 1;
    }

    operations.push({
      ref: db.collection("approvedUsers").doc(faculty.email),
      data: {
        email: faculty.email,
        emailNormalized: faculty.email,
        role: "faculty",
        status: faculty.status,
        fullName: faculty.fullName,
        displayName: faculty.fullName,
        authUid: user?.uid || "",
        pendingCredentialSetup: !user,
        passwordEnabled: !!user,
        source: "dataset-import",
        updatedAt: now,
        updatedAtIso: nowIso,
        createdAt: now,
      },
    });

    operations.push({
      ref: db.collection("faculty").doc(faculty.email),
      data: {
        email: faculty.email,
        emailNormalized: faculty.email,
        fullName: faculty.fullName,
        displayName: faculty.fullName,
        role: "faculty",
        status: faculty.status,
        authUid: user?.uid || "",
        updatedAt: now,
        createdAt: now,
      },
    });

    if (user) {
      operations.push({
        ref: db.collection("users").doc(user.uid),
        data: {
          id: user.uid,
          email: faculty.email,
          emailNormalized: faculty.email,
          displayName: faculty.fullName,
          role: "faculty",
          status: faculty.status,
          updatedAt: now,
          createdAt: now,
        },
      });
    }

    summary.facultyProcessed += 1;
  }

  await commitOperations(operations, dryRun);

  console.log(dryRun ? "Dry run complete." : "Import complete.");
  console.table(summary);
  if (summary.errors.length) {
    console.table(summary.errors);
  }
}

main().catch((error) => {
  console.error("Import failed:", error);
  process.exitCode = 1;
});
