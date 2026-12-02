type LogoMarkProps = {
  className?: string;
  tile?: boolean;
};

export function LogoMark({ className = "size-9", tile = true }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="SwiftIT"
    >
      {tile ? <rect width="64" height="64" rx="15" fill="#0e1726" /> : null}
      <path
        d="M14 24H40M14 24V48M27 24V48"
        fill="none"
        stroke="#f5f7fa"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M40 24C45 24 48 21 50 16"
        fill="none"
        stroke="#f5a524"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}
