"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Anchor, Box, Group, Loader, Progress, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { IconCake, IconCheck, IconChevronRight, IconGift, IconRotate, IconStarFilled } from "@tabler/icons-react";
import { BottomNav, MobileShell } from "@/components/layout/customer";
import { SectionTitle, StatusBadge, SurfaceCard } from "@/components/ui";
import { useCouponFormat } from "@/features/coupons/components/coupon-format";
import type { Coupon } from "@/features/coupons/domain/coupons";
import { useMyCoupons } from "@/features/coupons/hooks/use-coupons";
import { restaurantTimeZone } from "@/lib/date-time";
import { uiColors } from "@/theme";
import type { RewardActivityTypeCode, StampCardRecord } from "../data/contract";
import { stampSlots, unusedRewards, visitsRemaining } from "../domain/rewards";
import { useMyRewards } from "../hooks/use-rewards";
import { BirthDateCard } from "./birth-date-card";

const activityIcon: Record<RewardActivityTypeCode, typeof IconCheck> = {
  STAMP_EARNED: IconStarFilled,
  STAMP_REVERSED: IconRotate,
  REWARD_ISSUED: IconGift,
};

function StampCard({ card, rewards }: { card: StampCardRecord; rewards: Coupon[] }) {
  const t = useTranslations("Rewards");
  const f = useCouponFormat();
  const slots = stampSlots(card);
  const remaining = visitsRemaining(card);

  return (
    <SurfaceCard p="lg">
      <Stack gap="md">
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <Stack gap={2}>
            <Text size="xs" fw={800} tt="uppercase" c={uiColors.brandPrimary}>{t("visitRewards")}</Text>
            <Title order={3}>{card.restaurant.name}</Title>
          </Stack>
          <Text fw={800} style={{ flexShrink: 0 }}>{t("visits", { count: card.stamps, goal: card.goalVisits })}</Text>
        </Group>

        {/* The server opens a new card as soon as the goal is reached, so say where the finished one went. */}
        {rewards.map((coupon) => (
          <Link key={coupon.id} href={`/my/coupons/${coupon.id}`} style={{ color: "inherit", textDecoration: "none" }}>
            <SurfaceCard tone="brand" p="sm">
              <Group gap="sm" wrap="nowrap">
                <IconGift size={24} color={uiColors.brandPrimary} aria-hidden style={{ flexShrink: 0 }} />
                <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
                  <Text size="sm" fw={800}>{t(coupon.status === "applied" ? "rewardApplied" : "rewardReady", { reward: coupon.title })}</Text>
                  <Text size="xs" c={uiColors.textSecondary}>{f.validUntil(coupon.validUntil)}</Text>
                </Stack>
                <IconChevronRight size={18} color={uiColors.brandPrimary} aria-hidden style={{ flexShrink: 0 }} />
              </Group>
            </SurfaceCard>
          </Link>
        ))}
        {rewards.length ? <Text size="sm" fw={700}>{t("newCard")}</Text> : null}

        <Group gap="xs" role="img"
          aria-label={t("visits", { count: card.stamps, goal: card.goalVisits })}>
          {slots.map((stamped, index) => {
            const last = index === slots.length - 1;
            return (
              <Box
                key={index}
                w={48}
                h={48}
                style={{
                  borderRadius: 999,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: stamped ? uiColors.brandPrimary : uiColors.surfaceMuted,
                  border: stamped ? "none" : `2px dashed ${uiColors.border}`,
                  color: stamped ? "white" : uiColors.textMuted,
                  fontWeight: 800,
                }}
              >
                {stamped ? <IconCheck size={22} /> : last ? <IconGift size={22} /> : index + 1}
              </Box>
            );
          })}
        </Group>

        <Progress value={(card.stamps / card.goalVisits) * 100} color="warmCoral" size="sm" radius="xl" />
        <Text size="sm" c={uiColors.textSecondary}>
          {remaining > 0 ? t("remaining", { count: remaining, reward: card.rewardTitle }) : t("goalReached")}
        </Text>
      </Stack>
    </SurfaceCard>
  );
}

export function RewardsScreen() {
  const t = useTranslations("Rewards");
  const locale = useLocale();
  const { data, isPending, isError } = useMyRewards();
  const wallet = useMyCoupons();
  const rewards = unusedRewards(data?.recentActivity ?? [], wallet.data ?? []);
  const date = (value: string, withYear = false) =>
    new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      timeZone: restaurantTimeZone,
      ...(withYear ? { year: "numeric" } : {}),
    }).format(new Date(value));
  // validUntil is exclusive; show the last day that still counts.
  const lastDay = (validUntil: string) => date(new Date(Date.parse(validUntil) - 1).toISOString());

  return (
    <MobileShell title={t("title")} backHref="/my" bottomNav={<BottomNav activePath="/my" />}>
      {isPending || isError ? (
        isError ? (
          <Text ta="center" c={uiColors.textSecondary}>{t("loadError")}</Text>
        ) : (
          <Group justify="center" py="xl"><Loader color="warmCoral" /></Group>
        )
      ) : (
        <>
          <Title order={2}>{t("heading")}</Title>

          {data.stampCards.length === 0 ? (
            <Text c={uiColors.textSecondary}>{t("noStamps")}</Text>
          ) : (
            data.stampCards.map((card) => (
              <StampCard
                key={card.programId}
                card={card}
                rewards={rewards.filter((coupon) => coupon.restaurantSlug === card.restaurant.slug)}
              />
            ))
          )}
          {data.birthdayReward ? (
            <Link href="/my/rewards/birthday" style={{ color: "inherit", textDecoration: "none" }}>
              <SurfaceCard p="md" style={{ background: uiColors.accentVipSurface }}>
                <Group wrap="nowrap" align="center">
                  <ThemeIcon size={48} radius="xl" variant="white">
                    <IconCake size={26} color={uiColors.accentVipText} />
                  </ThemeIcon>
                  <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
                    <Text size="xs" fw={800} tt="uppercase" c={uiColors.accentVipText}>{t("birthday.label")}</Text>
                    <Text fw={800}>{data.birthdayReward.title}</Text>
                    <Text size="sm" c={uiColors.textSecondary}>
                      {t("birthday.available", { from: date(data.birthdayReward.validFrom), until: lastDay(data.birthdayReward.validUntil) })}
                    </Text>
                    <Group gap={6}>
                      <StatusBadge tone="success">{t("birthday.saved")}</StatusBadge>
                    </Group>
                  </Stack>
                  <Group gap={2} wrap="nowrap">
                    <Text size="sm" fw={700} c={uiColors.brandPrimary}>{t("birthday.viewCoupon")}</Text>
                    <IconChevronRight size={16} color={uiColors.brandPrimary} />
                  </Group>
                </Group>
              </SurfaceCard>
            </Link>
          ) : null}

          {data.birthDate ? (
            <Text size="sm" c={uiColors.textSecondary}>
              {t("birthDate.current", { date: data.birthDate.split("-").reverse().join("/") })}
            </Text>
          ) : (
            <BirthDateCard />
          )}

          <SectionTitle title={t("activity.title")} />
          <SurfaceCard px="md" py="xs">
            {data.recentActivity.length === 0 ? (
              <Text size="sm" c={uiColors.textSecondary} py="sm">{t("activity.empty")}</Text>
            ) : (
              data.recentActivity.map((item, index) => {
                const Icon = activityIcon[item.type];
                return (
                  <Group
                    key={item.id}
                    py="sm"
                    wrap="nowrap"
                    style={{ borderTop: index ? `1px solid ${uiColors.border}` : "none" }}
                  >
                    <ThemeIcon size={36} radius="xl" variant="light" color="warmCoral">
                      <Icon size={18} />
                    </ThemeIcon>
                    <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
                      <Text size="sm" fw={700}>{t(`activity.${item.type}.title`)}</Text>
                      <Text size="xs" c={uiColors.textSecondary}>
                        {item.restaurantName} · {date(item.occurredAt, true)}
                      </Text>
                    </Stack>
                    {item.type === "REWARD_ISSUED" ? (
                      <Anchor component={Link} href={`/my/coupons/${item.id}`} size="sm" fw={800} c={uiColors.brandPrimary}>
                        {t("activity.REWARD_ISSUED.delta")}
                      </Anchor>
                    ) : (
                      <Text size="sm" fw={800} c={item.type === "STAMP_REVERSED" ? uiColors.textMuted : uiColors.brandPrimary}>
                        {t(`activity.${item.type}.delta`)}
                      </Text>
                    )}
                  </Group>
                );
              })
            )}
          </SurfaceCard>

          <Text size="xs" ta="center" c={uiColors.textMuted}>{t("howItWorks")}</Text>
        </>
      )}
    </MobileShell>
  );
}
