export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_HINT = "Use at least 8 characters. Maximum 72 UTF-8 bytes.";
export function passwordError(password) {
  if (!password) return "Enter a password.";
  if (password.length < 8 || new TextEncoder().encode(password).length > 72) return PASSWORD_HINT;
  return "";
}
export function validateRegistration({ username, password }) {
  const errors = {};
  const name = username.trim();
  if (name.length < 2 || name.length > 50) errors.username = "Use between 2 and 50 characters.";
  if (name.length >= 2 && name.length <= 50 && !/^[A-Za-z0-9_.-]+$/.test(name)) errors.username = "Use letters, numbers, dots, underscores, or hyphens.";
  const error = passwordError(password);
  if (error) errors.password = error;
  return errors;
}
