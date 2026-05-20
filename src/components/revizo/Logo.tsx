import logo from "@/assets/revizo-logo.png";

interface Props {
  size?: number;
  withWordmark?: boolean;
  className?: string;
}

export function Logo({ size = 32, withWordmark = false, className = "" }: Props) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <img
        src={logo}
        alt="Revizo"
        width={size}
        height={size}
        className="drop-shadow-[0_0_12px_oklch(0.65_0.22_265_/_0.6)]"
        style={{ width: size, height: size }}
      />
      {withWordmark && (
        <span className="text-xl font-semibold tracking-tight text-foreground">Revizo</span>
      )}
    </span>
  );
}
