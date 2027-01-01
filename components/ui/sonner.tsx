"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner } from "sonner"
import { useMediaQuery } from "@/components/hooks/useMediaQuery"

type ToasterProps = React.ComponentProps<typeof Sonner>

// DESIGN.md: toasts sit on the surface colour and follow the app theme; the
// success/error colour is on the icon only. Must render inside ThemeProvider.
const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()
  // At the bottom of a phone, toasts would cover dialog and zoom buttons. At the
  // top they sit just under the header, clear of Save, Publish and Execute.
  const isSmall = useMediaQuery("(max-width: 600px), (max-height: 480px)")

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      position={isSmall ? "top-center" : "bottom-right"}
      offset={isSmall ? { top: 64 } : undefined}
      mobileOffset={{ top: 64 }}
      style={
        {
          "--normal-bg": "hsl(var(--popover))",
          "--normal-text": "hsl(var(--popover-foreground))",
          "--normal-border": "hsl(var(--border))",
          "--border-radius": "var(--radius)",
          fontFamily: "inherit",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          description: "!text-muted-foreground",
          success: "[&_[data-icon]]:text-success",
          error: "[&_[data-icon]]:text-destructive",
          actionButton: "!bg-primary !text-primary-foreground",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
