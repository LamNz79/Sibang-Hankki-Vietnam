import { createTheme, Switch } from "@mantine/core";
import {
  brandPalettes,
  uiRadii,
  uiTypography,
} from "@/theme/tokens";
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
    Switch: Switch.extend({
      classNames: { track: switchClasses.track, thumb: switchClasses.thumb },
    }),
  },
});
