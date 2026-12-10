import { publicName } from "../lib/publicName";
import { useState } from "react";
export default function UserAvatar({ user, className = "" }) {
  const [broken, setBroken] = useState(null);
  const url = user?.avatarUrl, name = publicName(user, "?");
  return <span className={"user-avatar " + className} aria-hidden="true">
    {url && broken !== url ? <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setBroken(url)} /> : <span>{Array.from(name)[0].toUpperCase()}</span>}
  </span>;
}
