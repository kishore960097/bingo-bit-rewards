import * as functions from "firebase-functions/v2";

function stringifyValue(value: unknown) {
  if (value === null || value === undefined) return "";
  return String(value);
}

export function sanitizeOptionalText(
  value: unknown,
  options: {
    fieldName: string;
    maxLength: number;
    allowNewlines?: boolean;
  }
) {
  const normalized = stringifyValue(value).replace(/\u0000/g, "");
  const sanitized = options.allowNewlines
    ? normalized.replace(/\r\n/g, "\n").trim()
    : normalized.replace(/\s+/g, " ").trim();

  if (sanitized.length > options.maxLength) {
    throw new functions.https.HttpsError(
      "invalid-argument",
      `${options.fieldName} must be ${options.maxLength} characters or fewer.`
    );
  }

  return sanitized;
}

export function sanitizeRequiredText(
  value: unknown,
  options: {
    fieldName: string;
    maxLength: number;
    allowNewlines?: boolean;
  }
) {
  const sanitized = sanitizeOptionalText(value, options);
  if (!sanitized) {
    throw new functions.https.HttpsError("invalid-argument", `${options.fieldName} is required.`);
  }
  return sanitized;
}
