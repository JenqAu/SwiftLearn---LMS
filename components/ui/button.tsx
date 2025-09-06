import type * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cn } from "@/lib/utils"

interface ButtonProps extends React.ComponentProps<"button"> {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link"
  size?: "default" | "sm" | "lg" | "icon"
  asChild?: boolean
}

function Button({ className, variant = "default", size = "default", asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button"

  const baseClasses =
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none outline-none focus-visible:ring-2 focus-visible:ring-offset-2"

  const variantClasses = {
    default:
      "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 disabled:bg-gray-800 disabled:text-white disabled:opacity-100",
    destructive:
      "bg-destructive text-white shadow-sm hover:bg-destructive/90 disabled:bg-gray-800 disabled:text-white disabled:opacity-100",
    outline:
      "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground disabled:bg-gray-800 disabled:text-white disabled:opacity-100",
    secondary:
      "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80 disabled:bg-gray-800 disabled:text-white disabled:opacity-100",
    ghost: "hover:bg-accent hover:text-accent-foreground disabled:bg-gray-800 disabled:text-white disabled:opacity-100",
    link: "text-primary underline-offset-4 hover:underline disabled:bg-gray-800 disabled:text-white disabled:opacity-100",
  }

  const sizeClasses = {
    default: "h-9 px-4 py-2",
    sm: "h-8 rounded-md px-3",
    lg: "h-10 rounded-md px-6",
    icon: "h-9 w-9",
  }

  const combinedClasses = cn(baseClasses, variantClasses[variant], sizeClasses[size], className)

  return <Comp data-slot="button" className={combinedClasses} {...props} />
}

export { Button }
