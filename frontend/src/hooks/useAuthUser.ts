import { useEffect, useState } from "react";
import { getAuthUser, type AuthUser } from "../services/authService";

export function useAuthUser(): AuthUser | null {
  const [user, setUser] = useState<AuthUser | null>(() => getAuthUser());

  useEffect(() => {
    const sync = () => setUser(getAuthUser());
    window.addEventListener("athar-auth-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("athar-auth-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return user;
}
