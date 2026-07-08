import { createContext, useContext } from "react";
import { useStadiumState } from "../hooks/useStadiumState";

const StadiumStateContext = createContext(null);

export function StadiumStateProvider({ children }) {
  const value = useStadiumState();
  return <StadiumStateContext.Provider value={value}>{children}</StadiumStateContext.Provider>;
}

export function useStadiumStateContext() {
  const ctx = useContext(StadiumStateContext);
  if (!ctx) throw new Error("useStadiumStateContext must be used within a StadiumStateProvider");
  return ctx;
}
