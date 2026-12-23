"use client";

import "dayjs/locale/ko";
import "dayjs/locale/vi";
import { MantineProvider } from "@mantine/core";
import { DatesProvider } from "@mantine/dates";
import { Notifications } from "@mantine/notifications";
import { useLocale } from "next-intl";
import { isSignedOut } from "@/lib/api/client";
import { appTheme } from "@/theme";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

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
      <MantineProvider theme={appTheme}>
        <DatesProvider settings={{ locale }}>
          <Notifications position="top-right" />
          {children}
        </DatesProvider>
      </MantineProvider>
    </QueryClientProvider>
  );
}
