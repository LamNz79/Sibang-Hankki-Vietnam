"use client";

import { Alert, Card, Group, Loader, Stack, Switch, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  getSystemAdminServiceSettings,
  updateSystemAdminServiceSettings,
  type RestaurantServiceSettings,
} from "@/features/restaurants/data/service-settings";
import { ApiError } from "@/lib/api/client";
import { uiColors } from "@/theme";

/** Turns restaurant services on or off; the server enforces activation gates. */
export function SystemAdminRestaurantServicesPanel({ id }: { id: string }) {
  const t = useTranslations("SystemAdmin.restaurantDetail.services");
  const queryClient = useQueryClient();
  const queryKey = ["system-admin-restaurant-service-settings", id];
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => getSystemAdminServiceSettings(id, signal),
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: (settings: RestaurantServiceSettings) => updateSystemAdminServiceSettings(id, settings),
    onSuccess: (settings) => {
      queryClient.setQueryData(queryKey, settings);
      notifications.show({ color: "teal", message: t("saved") });
    },
  });
  // 409 from an activation gate; the body code says which service was blocked.
  const errorBody = mutation.error instanceof ApiError ? mutation.error.body : undefined;
  const errorCode = typeof errorBody === "object" && errorBody !== null && "code" in errorBody ? errorBody.code : null;
  const errorKey = errorCode === "WAITLIST_ACTIVATION_GATE"
    ? "waitlistGateBlocked"
    : errorCode === "PRE_ORDER_NO_AVAILABLE_MENU" ? "gateBlocked" : "saveError";

  if (query.isPending) return <Group justify="center"><Loader /></Group>;
  if (query.isError) return <Alert color="red" title={t("loadError")} />;

  const settings = query.data;

  return (
    <Card withBorder radius="lg" p="lg">
      <Stack gap="md">
        <Stack gap={2}>
          <Text fw={800}>{t("title")}</Text>
          <Text size="sm" c={uiColors.textSecondary}>{t("description")}</Text>
        </Stack>
        <Switch
          label={t("preOrder")}
          description={t("preOrderDescription")}
          checked={settings.preOrderMode === "PAY_AT_RESTAURANT"}
          disabled={mutation.isPending}
          onChange={(event) => mutation.mutate({
            ...settings,
            preOrderMode: event.currentTarget.checked ? "PAY_AT_RESTAURANT" : "DISABLED",
          })}
        />
        <Switch
          label={t("waitlist")}
          description={t("waitlistDescription")}
          checked={settings.waitlistEnabled}
          disabled={mutation.isPending}
          onChange={(event) => mutation.mutate({ ...settings, waitlistEnabled: event.currentTarget.checked })}
        />
        <Switch
          label={t("platformCoupons")}
          description={t("platformCouponsDescription")}
          checked={settings.platformCouponsEnabled}
          disabled={mutation.isPending}
          onChange={(event) => mutation.mutate({ ...settings, platformCouponsEnabled: event.currentTarget.checked })}
        />
        {mutation.isError ? (
          <Alert color="red">{t(errorKey)}</Alert>
        ) : null}
      </Stack>
    </Card>
  );
}
