import { useEffect, useState } from "react";

type Configs = { [key: string]: any } | null;

export function useRam(configs: Configs, totalmem: number) {
  const [usingMem, setUsingMem] = useState<number>(0);

  useEffect(() => {
    if (!totalmem) return;
    const configured = configs?.ram;
    const next =
      typeof configured === "number" && configured > 0 && configured <= totalmem
        ? configured
        : Math.min(8192, Math.max(4096, Math.floor(totalmem * 0.5)));
    setUsingMem(next);
  }, [configs, totalmem]);

  return { usingMem, setUsingMem };
}
