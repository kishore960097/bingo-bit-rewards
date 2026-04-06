export function parseFirebaseError(error: any, fallbackMessage: string) {
  const rawCode = String(error?.code || error?.name || "").toLowerCase();
  const rawMessage = String(error?.details || error?.message || "").trim();
  const message = rawMessage.replace(/^functions\/[a-z-]+\s*/i, "").trim();

  if (message) {
    if (/student profile already exists for this email/i.test(message)) return "A student already exists for this email.";
    if (/student profile already exists for this roll number/i.test(message)) return "A student already exists for this roll number.";
    if (/firebase account already exists for this email/i.test(message)) return "A Firebase Auth account already exists for this email.";
    if (/student auth account not found/i.test(message)) return "The student login account was not found in Firebase Auth.";
    if (/email\/password sign-in is not enabled/i.test(message)) return "Email/password sign-in is not enabled in Firebase Auth for this project.";
    if (/service account does not have permission to manage firebase auth/i.test(message)) return "The backend service account does not have permission to manage Firebase Auth.";
    if (/student document not found|student record not found/i.test(message)) return "Student record not found.";
    if (/student name is required/i.test(message)) return "Student name is required.";
    if (/only @bitsathy\.ac\.in/i.test(message)) return "Only @bitsathy.ac.in email addresses are allowed.";
    if (/valid email/i.test(message)) return "Please enter a valid email address.";
    if (/valid department/i.test(message)) return "Please select a valid department.";
    if (/valid year/i.test(message)) return "Please select a valid year.";
    if (/password must be at least 6 characters/i.test(message)) return "Password must be at least 6 characters.";
    if (/invalid status payload/i.test(message)) return "Please choose a valid account status.";
    if (/invalid student account reference/i.test(message)) return "The selected student account reference is invalid.";
    if (/non-zero rp adjustment amount/i.test(message)) return "Enter a non-zero RP adjustment amount.";
    if (/valid positive rp amount/i.test(message)) return "Enter a valid positive RP amount.";
    if (/no students matched the selected filters/i.test(message)) return "No students matched the selected filters.";
    if (/no student records are available for rp policy/i.test(message)) return "No student records are available for RP policy.";
    if (/enter a broadcast message/i.test(message)) return "Enter a broadcast message.";
    if (/valid export format/i.test(message)) return "Choose a valid export format.";
    if (/complete the maintenance date, start time, and end time/i.test(message)) return "Complete the maintenance date, start time, and end time.";
    if (/maintenance end time must be after the start time/i.test(message)) return "Maintenance end time must be after the start time.";
    if (/valid maintenance date and time window/i.test(message)) return "Please enter a valid maintenance date and time window.";
    if (/permission denied/i.test(message)) return message;
    if (/maintenance/i.test(message)) return message;
    if (/failed to save|failed to create|failed to update|failed to mark/i.test(message)) return message;
    if (/auth\/|firestore\/|permission-denied|already-exists|not-found|failed-precondition|invalid-argument/i.test(message)) {
      return message;
    }
  }

  if (rawCode.includes("auth/email-already-in-use") || rawCode.includes("email-already-exists")) {
    return "A student account already exists for this email.";
  }
  if (rawCode.includes("auth/invalid-email") || rawCode.includes("invalid-email")) {
    return "Please enter a valid email address.";
  }
  if (rawCode.includes("auth/weak-password") || rawCode.includes("weak-password") || rawCode.includes("invalid-password")) {
    return "Password must be at least 6 characters.";
  }
  if (rawCode.includes("permission-denied")) {
    return "You do not have permission to perform this action.";
  }
  if (rawCode.includes("failed-precondition")) {
    return message || "This action could not be completed in the current system state.";
  }
  if (rawCode.includes("not-found") || rawCode.includes("user-not-found")) {
    return message || "The requested record was not found.";
  }
  if (rawCode.includes("already-exists")) {
    return message || "That record already exists.";
  }
  if (rawCode.includes("unavailable")) {
    return "The Firebase service is temporarily unavailable. Please try again.";
  }
  if (rawCode.includes("internal")) {
    return message && message.toLowerCase() !== "internal" ? message : fallbackMessage;
  }

  return message || fallbackMessage;
}
