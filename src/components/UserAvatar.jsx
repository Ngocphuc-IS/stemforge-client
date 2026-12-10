import { useState } from "react";
export default function UserAvatar({ user, className = "" }) {
  const [broken, setBroken] = useState(null);
  const url = user?.avatarUrl, name = user?.displayName || user?.username || "?";
  return <span className={"user-avatar " + className} aria-hidden="true">
    {url && broken !== url ? <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setBroken(url)} /> : <span>{name[0].toUpperCase()}</span>}
  </span>;
}
