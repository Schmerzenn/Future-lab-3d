import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

type ContainerSize = "md" | "lg" | "xl";

type ContainerProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  size?: ContainerSize;
};

const sizes: Record<ContainerSize, string> = {
  md: "max-w-4xl",
  lg: "max-w-7xl",
  xl: "max-w-7xl"
};

export function Container({
  children,
  className,
  size = "lg",
  ...props
}: ContainerProps) {
  return (
    <div
      className={cn("mx-auto w-full px-5 sm:px-6 lg:px-8", sizes[size], className)}
      {...props}
    >
      {children}
    </div>
  );
}
