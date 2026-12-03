import { Button, type ButtonProps } from "@mantine/core";
import type { ComponentPropsWithoutRef } from "react";
import { uiColors, uiRadii } from "@/theme";

type NativeButtonProps = ComponentPropsWithoutRef<"button">;

export type ChoiceButtonProps = Omit<
  ButtonProps,
  "color" | "styles" | "variant"
> &
  Omit<NativeButtonProps, keyof ButtonProps> & {
    selected?: boolean;
  };

export function ChoiceButton({
  selected = false,
  radius = uiRadii.control,
  style,
  disabled,
  ...props
}: ChoiceButtonProps) {
  // Inline styles beat Mantine's disabled CSS, so a disabled option needs its own muted look.
  const muted = disabled && !selected;
  return (
    <Button
      variant="default"
      radius={radius}
      disabled={disabled}
      style={[
        {
          height: 54,
          border: `1px solid ${
            selected
              ? uiColors.brandPrimary
              : muted
                ? uiColors.border
                : uiColors.borderStrong
          }`,
          background: selected
            ? uiColors.brandPrimarySoft
            : muted
              ? uiColors.surfaceMuted
              : uiColors.surface,
          color: selected
            ? uiColors.brandPrimary
            : muted
              ? uiColors.textMuted
              : uiColors.textPrimary,
          boxShadow: "none",
        },
        style,
      ]}
      styles={{ label: { fontWeight: 750 } }}
      {...props}
    />
  );
}
