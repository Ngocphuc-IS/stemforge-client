export function publicName(user, fallback = "Unknown author") {
  const name = typeof user?.displayName === "string" ? user.displayName.trim() : "";
  return name || user?.username || fallback;
}
