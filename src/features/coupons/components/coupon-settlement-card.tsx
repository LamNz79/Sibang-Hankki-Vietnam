"use client";

import { useState } from "react";
import { Alert, Button, Card, Group, Loader, Stack, Table, Text } from "@mantine/core";
import { MonthPickerInput } from "@mantine/dates";
import { IconDownload } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { apiEndpoints } from "@/lib/api/endpoints";
import { getRestaurantDateKey } from "@/lib/date-time";
import { uiColors } from "@/theme";
import { useCouponSettlement } from "../hooks/use-coupons";
import { useCouponFormat } from "./coupon-format";

/** What Sibang owes each restaurant for confirmed platform coupons in a month; payout happens outside the app. */
export function CouponSettlementCard() {
  const { money } = useCouponFormat();
  const t = useTranslations("Coupons.settlement");
  const [month, setMonth] = useState(() => getRestaurantDateKey().slice(0, 7));
  const settlement = useCouponSettlement(month);

  return (
    <Card withBorder radius="lg" p="lg">
      <Stack gap="md">
        <Group justify="space-between" align="flex-end">
          <Stack gap={2}>
            <Text fw={800}>{t("title")}</Text>
            <Text size="sm" c={uiColors.textSecondary}>{t("description")}</Text>
          </Stack>
          <Group gap="sm" align="flex-end">
            <MonthPickerInput
              label={t("month")}
              value={`${month}-01`}
              onChange={(value) => value && setMonth(value.slice(0, 7))}
              valueFormat="MM/YYYY"
              w={140}
            />
            <Button
              component="a"
              href={apiEndpoints.adminCouponSettlement(month, true)}
              download
              variant="default"
              leftSection={<IconDownload size={16} />}
            >
              {t("csv")}
            </Button>
          </Group>
        </Group>

        {settlement.isPending ? (
          <Group justify="center"><Loader /></Group>
        ) : settlement.isError ? (
          <Alert color="red">{t("loadError")}</Alert>
        ) : settlement.data.restaurants.length === 0 ? (
          <Text size="sm" c={uiColors.textSecondary}>{t("empty")}</Text>
        ) : (
          <Table.ScrollContainer minWidth={420}>
            <Table striped>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t("restaurant")}</Table.Th>
                  <Table.Th ta="right">{t("count")}</Table.Th>
                  <Table.Th ta="right">{t("total")}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {settlement.data.restaurants.map((row) => (
                  <Table.Tr key={row.restaurantId}>
                    <Table.Td>{row.restaurantName}</Table.Td>
                    <Table.Td ta="right">{row.redemptionCount}</Table.Td>
                    <Table.Td ta="right">{money(row.discountTotal)}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
              <Table.Tfoot>
                <Table.Tr>
                  <Table.Th>{t("sum")}</Table.Th>
                  <Table.Th ta="right">{settlement.data.totalCount}</Table.Th>
                  <Table.Th ta="right">{money(settlement.data.totalDiscount)}</Table.Th>
                </Table.Tr>
              </Table.Tfoot>
            </Table>
          </Table.ScrollContainer>
        )}
      </Stack>
    </Card>
  );
}
