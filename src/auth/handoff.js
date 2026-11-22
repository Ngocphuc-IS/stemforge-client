// Lets the register page hand the e-mail to the login page without putting it in the URL.
let pendingEmail = "";
export const rememberEmail = (e) => {
  pendingEmail = e;
};
export const takeEmail = () => {
  const e = pendingEmail;
  pendingEmail = "";
  return e;
};
