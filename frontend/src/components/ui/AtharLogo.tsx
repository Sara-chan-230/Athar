interface AtharLogoProps {
  size?: number;
  className?: string;
  variant?: "brand" | "light";
}

export default function AtharLogo({
  size = 40,
  className = "",
  variant = "brand",
}: AtharLogoProps) {
  const arcStroke = variant === "light" ? "#F8F7FF" : "#5B2EE5";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Outer arc (R=41, ~66deg bottom opening) */}
      <path
        d="M 27.7 84.4 A 41 41 0 1 1 72.3 84.4"
        stroke={arcStroke}
        strokeWidth="6.1"
        strokeLinecap="round"
      />
      {/* Middle arc (R=28, ~78deg bottom opening) */}
      <path
        d="M 32.4 71.8 A 28 28 0 1 1 67.6 71.8"
        stroke={arcStroke}
        strokeWidth="6.1"
        strokeLinecap="round"
      />
      {/* Inner arc (R=15, ~96deg bottom opening) */}
      <path
        d="M 38.8 60.0 A 15 15 0 1 1 61.2 60.0"
        stroke={arcStroke}
        strokeWidth="6.1"
        strokeLinecap="round"
      />
      {/* Central orange-coral circle */}
      <circle cx="50" cy="50" r="4.8" fill="#FF6B6B" />
    </svg>
  );
}
