import { useEffect, useState } from "react";
import { usePlatform } from "./context";

/** Apply the server offset captured when its response arrived, not when a timer mounts. */
export function useServerNow(interval = 1000) {
  const { content } = usePlatform();
  const [clock, setClock] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), interval);
    return () => clearInterval(timer);
  }, [interval]);
  return clock + (content.clockOffset || 0);
}
