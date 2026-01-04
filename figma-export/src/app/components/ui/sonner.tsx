"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, ToasterProps } from "sonner";

const Toaster = ({ limit = 1, toastOptions = {}, position = "bottom-center", ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      limit={limit}
      position={position}
      toastOptions={{
        duration: 3000, /* Standardized duration - 3 seconds */
        style: {
          fontSize: '0.875rem', /* 14px - consistent with CSS */
          padding: '0.75rem 1rem', /* Consistent with CSS */
          minHeight: 'auto',
          width: '320px', /* Standardized width */
          maxWidth: '320px', /* Standardized max width */
        },
        ...toastOptions,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
