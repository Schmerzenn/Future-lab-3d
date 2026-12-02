const CONTROL_CHARS_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

type SanitizeStringOptions = {
  preserveNewlines?: boolean;
};

export function sanitizeUserString(
  value: string,
  options: SanitizeStringOptions = {}
) {
  const withoutControlChars = value
    .replace(CONTROL_CHARS_PATTERN, "")
    .replace(/\u00A0/g, " ");

  if (options.preserveNewlines) {
    return withoutControlChars
      .replace(/\r\n?/g, "\n")
      .replace(/[ \t]+/g, " ")
      .replace(/[ \t]*\n[ \t]*/g, "\n")
      .trim();
  }

  return withoutControlChars.replace(/\s+/g, " ").trim();
}

export function sanitizeEmail(value: string) {
  return sanitizeUserString(value).toLowerCase();
}
