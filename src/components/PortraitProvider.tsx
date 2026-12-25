"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import type { CompanionProfile } from "@/lib/companion-catalog";
import { DEFAULT_LOOK, isSignatureLook, type SignatureLookId } from "@/lib/portrait";

type PortraitContextValue = {
  look: SignatureLookId;
  setLook: (look: SignatureLookId) => void;
  refreshLook: () => Promise<void>;
};

const PortraitContext = createContext<PortraitContextValue>({
  look: DEFAULT_LOOK,
  setLook: () => undefined,
  refreshLook: async () => undefined,
});

export function PortraitProvider({ children }: { children: React.ReactNode }) {
  const [look, setLookState] = useState<SignatureLookId>(DEFAULT_LOOK);

  const refreshLook = useCallback(async () => {
    try {
      const data = await api<{ profile: CompanionProfile }>("/api/companion");
      if (data.profile.look && isSignatureLook(data.profile.look)) setLookState(data.profile.look);
    } catch {
      setLookState(DEFAULT_LOOK);
    }
  }, []);

  useEffect(() => {
    void refreshLook();
  }, [refreshLook]);

  const value = useMemo(
    () => ({
      look,
      setLook: (next: SignatureLookId) => setLookState(next),
      refreshLook,
    }),
    [look, refreshLook],
  );

  return <PortraitContext.Provider value={value}>{children}</PortraitContext.Provider>;
}

export function useCompanionLook() {
  return useContext(PortraitContext);
}
