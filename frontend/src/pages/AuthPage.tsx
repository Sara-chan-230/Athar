import { useCallback, useEffect, useState } from "react";
import AuthLayout from "../components/auth/AuthLayout";
import AuthTransition from "../components/auth/AuthTransition";
import LoginForm from "../components/auth/LoginForm";
import RegisterForm from "../components/auth/RegisterForm";
import type { UserRole } from "../services/authService";

interface AuthPageProps {
  initialMode?: "login" | "register";
}

const noop = () => {};

export default function AuthPage({ initialMode = "login" }: AuthPageProps) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [selectedRole, setSelectedRole] = useState<UserRole>("helper");
  const [isTransitioning, setIsTransitioning] = useState(false);

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const switchMode = useCallback(
    (nextMode: "login" | "register") => {
      if (isTransitioning || mode === nextMode) return;
      setIsTransitioning(true);
      setMode(nextMode);
      window.setTimeout(() => {
        setIsTransitioning(false);
      }, reducedMotion ? 50 : 850);
    },
    [isTransitioning, mode, reducedMotion],
  );

  return (
    <AuthLayout reducedMotion={reducedMotion}>
      <AuthTransition mode={mode} reducedMotion={reducedMotion}>
        {(activeMode) =>
          activeMode === "login" ? (
            <LoginForm
              onSwitchToRegister={() => switchMode("register")}
              onFocusField={noop}
              isTransitioning={isTransitioning}
            />
          ) : (
            <RegisterForm
              selectedRole={selectedRole}
              onRoleChange={setSelectedRole}
              onSwitchToLogin={() => switchMode("login")}
              onFocusField={noop}
              isTransitioning={isTransitioning}
              reducedMotion={reducedMotion}
            />
          )
        }
      </AuthTransition>
    </AuthLayout>
  );
}
