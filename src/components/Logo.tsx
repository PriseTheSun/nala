export function Logo({
  compact = false,
  inverse = false,
  className = "",
}: {
  compact?: boolean;
  inverse?: boolean;
  className?: string;
}) {
  const asset = compact ? "mark" : "logo";
  return (
    <span
      className={`nala-logo ${inverse ? "logo-inverse" : ""} ${compact ? "logo-compact" : ""} ${className}`}
    >
      <img
        className="logo-light"
        src={`/brand/nala-${asset}.svg`}
        alt="nala"
        width={compact ? 40 : 144}
        height={40}
      />
      <img
        className="logo-dark"
        src={`/brand/nala-${asset}-dark.svg`}
        alt="nala"
        width={compact ? 40 : 144}
        height={40}
      />
    </span>
  );
}
