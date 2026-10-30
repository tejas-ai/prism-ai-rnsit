import { createContext, useContext } from "react";
export type PlatformContextValue = {
  content: any;
  user: any;
  refreshUser: () => Promise<void>;
  refreshContent: () => Promise<void>;
  openAuth: () => void;
  openSignIn: () => void;
  notify: (message: string) => void;
};
export const PlatformContext = createContext<PlatformContextValue | null>(null);
export function usePlatform() {
  const context = useContext(PlatformContext);
  if (!context) throw new Error("Platform context is unavailable.");
  return context;
}
