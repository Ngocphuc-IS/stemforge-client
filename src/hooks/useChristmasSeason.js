import { useState } from "react";

export function useChristmasSeason() {
  const [christmas] = useState(() => new Date().getMonth() === 11);
  return christmas;
}
