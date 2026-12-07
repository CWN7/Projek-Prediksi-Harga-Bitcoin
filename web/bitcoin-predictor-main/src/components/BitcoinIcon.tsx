import { cn } from "@/lib/utils";

interface BitcoinIconProps {
  className?: string;
  size?: number;
}

export const BitcoinIcon = ({ className, size = 48 }: BitcoinIconProps) => {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={cn("text-primary", className)}
      fill="currentColor"
    >
      <circle cx="32" cy="32" r="32" className="fill-primary/20" />
      <circle cx="32" cy="32" r="28" className="fill-primary/40" />
      <path
        d="M40.5 27.8c0.8-5.3-3.2-8.2-8.7-10.1l1.8-7.2-4.4-1.1-1.7 6.9c-1.2-0.3-2.4-0.6-3.5-0.9l1.7-7-4.4-1.1-1.8 7.2c-1-0.2-1.9-0.5-2.8-0.7l0-0.1-6.1-1.5-1.2 4.7s3.2 0.7 3.2 0.8c1.8 0.4 2.1 1.6 2 2.5l-2 8.1c0.1 0 0.3 0.1 0.5 0.1-0.2 0-0.3-0.1-0.5-0.1l-2.8 11.4c-0.2 0.5-0.7 1.3-1.9 1-0 0-3.2-0.8-3.2-0.8l-2.2 5.1 5.7 1.4c1.1 0.3 2.1 0.5 3.2 0.8l-1.8 7.3 4.4 1.1 1.8-7.2c1.2 0.3 2.4 0.6 3.5 0.9l-1.8 7.1 4.4 1.1 1.8-7.3c7.4 1.4 13-0.8 15.3-5.9 1.9-4.1 0.1-6.5-3-8 2.2-0.5 3.8-1.9 4.2-4.9zM35.6 38.2c-1.3 5.4-10.4 2.5-13.3 1.8l2.4-9.5c3 0.7 12.3 2.2 10.9 7.7zM37 27.7c-1.2 4.9-8.7 2.4-11.2 1.8l2.1-8.6c2.4 0.6 10.3 1.7 9.1 6.8z"
        className="fill-primary"
      />
    </svg>
  );
};
