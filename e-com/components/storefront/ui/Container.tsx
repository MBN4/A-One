import * as React from "react";
import { cn } from "@/components/ui/cn";

/** Max-width page wrapper with responsive horizontal padding. */
export function Container({
  className,
  children,
  as: Tag = "div",
}: {
  className?: string;
  children: React.ReactNode;
  as?: React.ElementType;
}) {
  return (
    <Tag className={cn("mx-auto w-full max-w-container px-4 sm:px-6 lg:px-8", className)}>
      {children}
    </Tag>
  );
}
