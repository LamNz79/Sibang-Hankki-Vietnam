"use client";

import "dayjs/locale/ko";
import "dayjs/locale/vi";
import { MantineProvider, mergeThemeOverrides } from "@mantine/core";
import { DatesProvider } from "@mantine/dates";
import { Notifications } from "@mantine/notifications";
import { useLocale } from "next-intl";
import { isSignedOut } from "@/lib/api/client";
import { appTheme } from "@/theme";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Korean writes the year first; the other languages keep Mantine's "MMMM YYYY".
const koreanTheme = mergeThemeOverrides(appTheme, {
  components: { MonthLevel: { defaultProps: { monthLabelFormat: "YYYY년 M월" } } },
});

export function Providers({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        // Retrying cannot sign anyone in; it only delays the login prompt. Other errors keep the default 3 retries.
        defaultOptions: { queries: { retry: (failures, error) => !isSignedOut(error) && failures < 3 } },
      }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <MantineProvider theme={locale === "ko" ? koreanTheme : appTheme}>
        <DatesProvider settings={{ locale }}>
          <Notifications position="top-right" />
          {children}
        </DatesProvider>
      </MantineProvider>
    </QueryClientProvider>
  );
}
