import Image from "next/image";
import { cn } from "@/lib/cn";

type AvatarProps = {
  name: string;
  src?: string;
  className?: string;
};

export function Avatar({ name, src, className }: AvatarProps) {
  if (src) {
    return (
      <Image
        src={src}
        alt={name}
        width={40}
        height={40}
        className={cn("size-10 rounded-full object-cover ring-2 ring-white shadow-sm", className)}
      />
    );
  }

  return (
    <span
      className={cn(
        "inline-flex size-10 items-center justify-center text-teal-700 transition duration-200 ease-out",
        className,
      )}
      aria-label={name}
      role="img"
    >
      <svg className="size-5.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 12.25a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M4.75 20.25a7.25 7.25 0 0 1 14.5 0"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
