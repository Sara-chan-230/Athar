import { forwardRef, type ButtonHTMLAttributes } from "react";

type ButtonVariant = "coral" | "majorelle" | "glass" | "ghostLight";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "majorelle", className = "", children, type = "button", ...props },
  ref,
) {
  const base =
    "inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-sm sm:text-base font-medium transition-all duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-3";

  const variants: Record<ButtonVariant, string> = {
    coral:
      "bg-coral text-snow shadow-[0_14px_34px_-10px_rgba(255,107,107,0.75)] hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-8px_rgba(255,107,107,0.9)] active:translate-y-0 focus-visible:outline-coral",
    majorelle:
      "bg-majorelle text-snow shadow-[0_12px_28px_-10px_rgba(91,46,229,0.65)] hover:-translate-y-0.5 hover:bg-deep active:translate-y-0 focus-visible:outline-majorelle",
    glass:
      "border border-lavender/35 bg-night/45 text-snow backdrop-blur-md hover:bg-majorelle/30 hover:border-lavender/65 focus-visible:outline-lavender",
    ghostLight:
      "border border-majorelle/35 bg-snow/80 text-night backdrop-blur-md hover:bg-majorelle hover:text-snow focus-visible:outline-majorelle",
  };

  return (
    <button
      ref={ref}
      type={type}
      className={`${base} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});

export default Button;
