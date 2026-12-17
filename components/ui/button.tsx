import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "@radix-ui/react-slot";
import { twMerge } from "tailwind-merge";
const buttonVariants = cva(
  "btn inline-flex items-center justify-center gap-2 font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: { default: "primary", outline: "outline-btn", ghost: "ghost" },
      size: { default: "h-11 px-4", sm: "h-9 px-3", lg: "h-12 px-5" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);
export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={twMerge(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
