"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Anchor, Box, Button, Group, Progress, Stack, Text, ThemeIcon, Title, UnstyledButton } from "@mantine/core";
import { IconCake, IconCheck, IconChevronDown, IconChevronRight, IconGift, IconRotate, IconStarFilled } from "@tabler/icons-react";
import { BottomNav, MobileShell } from "@/components/layout/customer";
import { QueryState, SectionTitle, StatusBadge, SurfaceCard } from "@/components/ui";
import { useCouponFormat } from "@/features/coupons/components/coupon-format";
import type { Coupon } from "@/features/coupons/domain/coupons";
import { useMyCoupons } from "@/features/coupons/hooks/use-coupons";
import { uiColors } from "@/theme";
import type { RewardActivityTypeCode, StampCardRecord } from "../data/contract";
import { mergeCompletedCards, sortStampCards, stampSlots, unusedRewards, visitsRemaining } from "../domain/rewards";
import { useMyRewards } from "../hooks/use-rewards";
import { BirthDateCard } from "./birth-date-card";

const activityIcon: Record<RewardActivityTypeCode, typeof IconCheck> = {
  STAMP_EARNED: IconStarFilled,
  STAMP_REVERSED: IconRotate,
  REWARD_ISSUED: IconGift,
};

const CARDS_SHOWN = 5;
const ACTIVITY_SHOWN = 3;

function StampCard({ card, rewards, initiallyOpen }: { card: StampCardRecord; rewards: Coupon[]; initiallyOpen: boolean }) {
  const t = useTranslations("Rewards");
  const f = useCouponFormat();
  const [open, setOpen] = useState(initiallyOpen);
  const slots = stampSlots(card);
  const remaining = visitsRemaining(card);

  return (
    <SurfaceCard p="md">
      <Stack gap="sm">
        <Title order={3} size="h4">{card.restaurant.name}</Title>

        {/* The server opens a new card as soon as the goal is reached, so say where the finished one went. */}
        {rewards.map((coupon) => (
          <Link key={coupon.id} href={`/my/coupons/${coupon.id}`} style={{ color: "inherit", textDecoration: "none" }}>
            <SurfaceCard tone="brand" p="sm">
              <Group gap="sm" wrap="nowrap">
                <ThemeIcon size={40} radius="xl" color="warmCoral" aria-hidden><IconGift size={22} /></ThemeIcon>
                <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
                  <Text size="sm" fw={800}>{t(coupon.status === "applied" ? "rewardApplied" : "rewardReady", { reward: coupon.title })}</Text>
                  <Text size="xs" c={uiColors.textSecondary}>{f.validUntil(coupon.validUntil)}</Text>
                </Stack>
                <IconChevronRight size={18} color={uiColors.brandPrimary} aria-hidden style={{ flexShrink: 0 }} />
              </Group>
            </SurfaceCard>
          </Link>
        ))}

        <UnstyledButton onClick={() => setOpen(!open)} aria-expanded={open}>
          <Stack gap="xs">
            <Group justify="space-between" wrap="nowrap">
              <Text size="sm" fw={700}>{t(rewards.length ? "newCard" : "card")}</Text>
              <Group gap={4} wrap="nowrap" style={{ flexShrink: 0 }}>
                <Text size="sm" fw={800}>{t("visits", { count: card.stamps, goal: card.goalVisits })}</Text>
                <IconChevronDown size={18} color={uiColors.textMuted} aria-hidden style={{ transform: open ? "rotate(180deg)" : undefined }} />
              </Group>
            </Group>
            <Progress value={(card.stamps / card.goalVisits) * 100} color="warmCoral" size="sm" radius="xl" aria-hidden />
            <Text size="sm" c={uiColors.textSecondary}>
              {remaining > 0 ? t("remaining", { count: remaining, reward: card.rewardTitle }) : t("goalReached")}
            </Text>
          </Stack>
        </UnstyledButton>

        {open ? (
          <>
            <Group gap="xs" role="img" aria-label={t("visits", { count: card.stamps, goal: card.goalVisits })}>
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
            <Button component={Link} href={`/restaurants/${card.restaurant.slug}`} variant="light" color="warmCoral">
              {t("book")}
            </Button>
          </>
        ) : null}
      </Stack>
    </SurfaceCard>
  );
}

export function RewardsScreen() {
  const t = useTranslations("Rewards");
  const { date, lastDay } = useCouponFormat();
  const { data, isPending, isError } = useMyRewards();
  const wallet = useMyCoupons();
  const rewards = unusedRewards(data?.recentActivity ?? [], wallet.data ?? []);
  const cards = sortStampCards(data?.stampCards ?? [], rewards);
  const activity = mergeCompletedCards(data?.recentActivity ?? []);
  const [allCards, setAllCards] = useState(false);
  const [allActivity, setAllActivity] = useState(false);

  return (
    <MobileShell title={t("title")} backHref="/my" bottomNav={<BottomNav activePath="/my" />}>
      {isPending || isError ? (
        <QueryState isError={isError} errorText={t("loadError")} />
      ) : (
        <>
          <Title order={2}>{t("heading")}</Title>

          {cards.length === 0 ? (
            <Text c={uiColors.textSecondary}>{t("noStamps")}</Text>
          ) : (
            (allCards ? cards : cards.slice(0, CARDS_SHOWN)).map((card) => (
              <StampCard
                key={card.programId}
                card={card}
                initiallyOpen={cards.length === 1}
                rewards={rewards.filter((coupon) => coupon.restaurantSlug === card.restaurant.slug)}
              />
            ))
          )}
          {!allCards && cards.length > CARDS_SHOWN ? (
            <Button variant="subtle" color="warmCoral" onClick={() => setAllCards(true)}>
              {t("showAllCards", { count: cards.length })}
            </Button>
          ) : null}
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
                      {t("birthday.available", { from: date(data.birthdayReward.validFrom, false), until: lastDay(data.birthdayReward.validUntil, false) })}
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
            {activity.length === 0 ? (
              <Text size="sm" c={uiColors.textSecondary} py="sm">{t("activity.empty")}</Text>
            ) : (
              (allActivity ? activity : activity.slice(0, ACTIVITY_SHOWN)).map((item, index) => {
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
                      <Text size="sm" fw={700}>{item.restaurantName}</Text>
                      <Text size="xs" c={uiColors.textSecondary}>
                        {t(item.completedCard ? "activity.cardCompleted" : `activity.${item.type}.title`)} · {date(item.occurredAt)}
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
          {!allActivity && activity.length > ACTIVITY_SHOWN ? (
            <Button variant="subtle" color="warmCoral" onClick={() => setAllActivity(true)}>{t("activity.showAll")}</Button>
          ) : null}

          <Text size="xs" ta="center" c={uiColors.textMuted}>{t("howItWorks")}</Text>
        </>
      )}
    </MobileShell>
  );
}
