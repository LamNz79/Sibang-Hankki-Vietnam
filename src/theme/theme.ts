import { createTheme } from "@mantine/core";
import {
  brandPalettes,
  uiRadii,
  uiTypography,
} from "@/theme/tokens";
import buttonClasses from "@/theme/button.module.css";
import switchClasses from "@/theme/switch.module.css";

export const appTheme = createTheme({
  primaryColor: "warmCoral",
  primaryShade: 7,
  defaultRadius: uiRadii.card,
  fontFamily: uiTypography.fontFamily,
  headings: {
    fontFamily: uiTypography.fontFamily,
  },
  colors: brandPalettes,
  components: {
    // Plain object, not Switch.extend(): server components import "@/theme",
    // where Mantine components are client references without .extend.
    Button: {
      classNames: { root: buttonClasses.root, label: buttonClasses.label },
    },
    Switch: {
      classNames: { track: switchClasses.track, thumb: switchClasses.thumb },
    },
  },
});
