// Pass the chosen username to Login in memory without adding it to the URL.
let pendingUsername = "";
export const rememberUsername = value => { pendingUsername = value; };
export const takeUsername = () => {
  const value = pendingUsername;
  pendingUsername = "";
  return value;
};
