import { useCallback, useEffect, useState } from "react";
import type { AppInfo, UpdaterState } from "@/types";

const browserInfo: AppInfo = {
  version: typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "0.0.0-dev",
  name: "图片对比工具",
  packaged: false,
  platform: "web",
};

export function useAutoUpdater() {
  const [state, setState] = useState<UpdaterState>(() =>
    window.electronAPI ? { status: "idle" } : { status: "unavailable" },
  );
  const [info, setInfo] = useState<AppInfo>(browserInfo);

  useEffect(() => {
    const api = window.electronAPI;

    if (!api) {
      return;
    }

    let cancelled = false;

    void api.app.getInfo().then((nextInfo) => {
      if (!cancelled) {
        setInfo(nextInfo);
      }
    });

    void api.updater.getState().then((nextState) => {
      if (!cancelled) {
        setState(nextState);
      }
    });

    const unsubscribe = api.updater.onState((nextState) => {
      setState(nextState);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const check = useCallback(async () => {
    const api = window.electronAPI;

    if (!api) {
      setState({ status: "unavailable" });
      return;
    }

    setState({ status: "checking" });
    const nextState = await api.updater.check();
    setState(nextState);
  }, []);

  const download = useCallback(async () => {
    const api = window.electronAPI;

    if (!api) {
      return;
    }

    await api.updater.download();
  }, []);

  const install = useCallback(async () => {
    const api = window.electronAPI;

    if (!api) {
      return;
    }

    await api.updater.install();
  }, []);

  return { state, info, check, download, install };
}

export type AutoUpdater = ReturnType<typeof useAutoUpdater>;
