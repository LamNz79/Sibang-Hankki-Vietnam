"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button, Divider, Group, Loader, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { IconCake } from "@tabler/icons-react";
import { BottomNav, MobileShell } from "@/components/layout/customer";
import { StatusBadge, SurfaceCard } from "@/components/ui";
import { useCouponFormat } from "@/features/coupons/components/coupon-format";
import { uiColors, uiRadii } from "@/theme";
import { useMyRewards } from "../hooks/use-rewards";

const statusTone = { AVAILABLE: "success", USED: "neutral", EXPIRED: "error" } as const;

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <Group justify="space-between" wrap="nowrap" align="flex-start">
      <Text size="sm" c={uiColors.textSecondary}>{label}</Text>
      <Text size="sm" fw={700} ta="right">{value}</Text>
    </Group>
  );
}

/** Birthday coupon detail (spec V4 p.05). Reads the same summary as /my/rewards; demo data until the backend issues it. */
export function BirthdayRewardScreen() {
  const t = useTranslations("Rewards");
  const f = useCouponFormat();
  const { data, isPending, isError } = useMyRewards();
  const reward = data?.birthdayReward;
  const shell = (children: React.ReactNode) => (
    <MobileShell title={t("birthday.detailTitle")} backHref="/my/rewards" bottomNav={<BottomNav activePath="/my" />}>
      {children}
    </MobileShell>
  );

  if (isPending) return shell(<Group justify="center" py="xl"><Loader color="warmCoral" /></Group>);
  if (isError) return shell(<Text ta="center" c={uiColors.textSecondary}>{t("loadError")}</Text>);
  if (!reward) return shell(<Text ta="center" c={uiColors.textSecondary}>{t("birthday.none")}</Text>);

  const available = reward.status === "AVAILABLE";
  const rows = [
    { label: f.t("detail.whereToUse"), value: reward.restaurant?.name ?? f.t("scope.platform") },
    { label: f.t("detail.validDates"), value: f.validRange(reward.validFrom, reward.validUntil) },
    reward.minSpend ? { label: f.t("detail.minSpend"), value: f.money(reward.minSpend) } : null,
    { label: t("birthday.usesAvailable"), value: available ? "1" : "0" },
  ].filter((row) => row !== null);

  return shell(
    <>
      <SurfaceCard p="xl" style={{ background: uiColors.accentVipSurface, opacity: available ? 1 : 0.7 }}>
        <Stack align="center" gap="xs">
          <ThemeIcon size={56} radius="xl" variant="white">
            <IconCake size={30} color={uiColors.accentVipText} />
          </ThemeIcon>
          <Text size="xs" fw={800} tt="uppercase" c={uiColors.accentVipText}>{t("birthday.label")}</Text>
          <Text fw={800} c={uiColors.accentVipText}>{t("birthday.tagline")}</Text>
          <Title order={2} ta="center">{reward.title}</Title>
        </Stack>
      </SurfaceCard>

      <SurfaceCard p="md">
        <Stack gap="xs">
          <Group justify="space-between">
            <Text fw={800}>{f.t("detail.status")}</Text>
            <StatusBadge tone={statusTone[reward.status]}>{f.t(`status.${reward.status.toLowerCase()}`)}</StatusBadge>
          </Group>
          <Text size="sm" c={uiColors.textSecondary}>{f.t("detail.linked")}</Text>
          <Divider my={4} />
          {rows.map((row) => <DetailRow key={row.label} {...row} />)}
        </Stack>
      </SurfaceCard>

      <SurfaceCard p="md">
        <Stack gap="xs">
          <Text fw={800}>{f.t("detail.howToUse")}</Text>
          <Text size="sm">{f.t("howToUse")}</Text>
          <Text size="sm" c={uiColors.textSecondary}>{f.t("detail.noStacking")}</Text>
        </Stack>
      </SurfaceCard>

      {available ? (
        <Button
          component={Link}
          href={reward.restaurant ? `/restaurants/${reward.restaurant.slug}` : "/restaurants"}
          color="warmCoral"
          size="lg"
          fullWidth
          radius={uiRadii.control}
        >
          {t("birthday.findTime")}
        </Button>
      ) : null}
    </>,
  );
}
