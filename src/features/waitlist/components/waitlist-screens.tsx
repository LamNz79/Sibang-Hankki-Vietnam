"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Button,
  Card,
  Group,
  NumberInput,
  Paper,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import {
  IconArrowLeft,
  IconMapPin,
  IconPhone,
  IconQrcode,
  IconUsers,
} from "@tabler/icons-react";
import { BottomNav, MobileShell } from "@/components/layout/customer";
import { PrimaryActionButton, StatusBadge, SurfaceCard } from "@/components/ui";
import { LanguageSelect } from "@/features/i18n";
import { uiColors } from "@/theme";
import {
  callWaitlistTicket,
  formatQueueNumber,
  type WaitlistStatus,
  type WaitlistTicket,
} from "../domain/waitlist";

// Illustrative demo data (spec: "Illustrative prices, times, policies and customer data").
const demoRestaurant = {
  name: "Anan Saigon",
  slug: "anan-saigon",
  area: "Vietnamese · Ho Chi Minh City",
  waitingParties: 8,
  nextQueue: 18,
};

const demoTicket: WaitlistTicket = {
  queueNumber: formatQueueNumber(demoRestaurant.nextQueue),
  partySize: 2,
  restaurantName: demoRestaurant.name,
  restaurantSlug: demoRestaurant.slug,
  status: "waiting",
};

export function VenueWaitlistScreen() {
  const t = useTranslations("Waitlist.venue");
  const [method, setMethod] = useState<"phone" | "qr" | null>(null);
  const [phone, setPhone] = useState("");
  const [partySize, setPartySize] = useState<number | string>(2);
  const [nextQueue, setNextQueue] = useState(demoRestaurant.nextQueue);
  const [ticket, setTicket] = useState<WaitlistTicket | null>(null);

  const reset = () => {
    setTicket(null);
    setMethod(null);
    setPhone("");
    setPartySize(2);
  };

  const register = () => {
    setTicket({
      ...demoTicket,
      queueNumber: formatQueueNumber(nextQueue),
      partySize: Number(partySize) || 1,
    });
    setNextQueue((value) => value + 1);
  };

  const canConfirm = method === "qr" || phone.replace(/\D/g, "").length >= 8;

  // Venue tablet kiosk: no back link into the customer app.
  return (
    <MobileShell
      title="Sibang Hankki"
      bottomNav={null}
      headerContent={
        // headerAction's 40px slot squeezes the 140px select; use the full header row.
        <Group h={44} justify="space-between" wrap="nowrap">
          <Title order={2} size="md" c={uiColors.textPrimary}>Sibang Hankki</Title>
          <LanguageSelect compact radius="md" />
        </Group>
      }
    >
      {ticket ? (
        <>
          <WaitlistTicketCard ticket={ticket} />
          <Button variant="subtle" leftSection={<IconArrowLeft size={16} />} onClick={reset}>
            {t("startAnother")}
          </Button>
        </>
      ) : (
        <>
          <Paper p="md" radius="lg" withBorder style={{ background: uiColors.brandPrimarySubtle }}>
            <Stack gap={4}>
              <Text size="sm" fw={700} c={uiColors.brandPrimary}>
                {t("onsiteToday")}
              </Text>
              <Title order={2}>{demoRestaurant.name}</Title>
              <Text size="sm" c={uiColors.textSecondary}>{demoRestaurant.area}</Text>
              <Group gap={6}>
                <IconUsers size={16} />
                <Text size="sm" fw={700}>
                  {t("waitingParties", { count: demoRestaurant.waitingParties })}
                </Text>
              </Group>
            </Stack>
          </Paper>

          <Title order={3}>{t("title")}</Title>

          {!method ? (
            <Stack gap="sm">
              <Button
                fullWidth
                size="xl"
                variant="default"
                leftSection={<IconPhone size={24} />}
                onClick={() => setMethod("phone")}
              >
                {t("phone")}
              </Button>
              <Button
                fullWidth
                size="xl"
                variant="default"
                leftSection={<IconQrcode size={24} />}
                onClick={() => setMethod("qr")}
              >
                {t("memberQr")}
              </Button>
              <Text size="sm" ta="center" c={uiColors.textSecondary}>
                {t("phoneNoAccount")}
              </Text>
            </Stack>
          ) : (
            <SurfaceCard p="lg">
              <Stack gap="md">
                <Group justify="space-between">
                  <Title order={4}>{method === "phone" ? t("phone") : t("memberQr")}</Title>
                  <Button variant="subtle" onClick={() => setMethod(null)}>{t("changeMethod")}</Button>
                </Group>
                {method === "phone" ? (
                  <TextInput
                    label={t("phoneLabel")}
                    placeholder={t("phonePlaceholder")}
                    value={phone}
                    onChange={(event) => setPhone(event.currentTarget.value)}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                  />
                ) : (
                  <Card
                    p="xl"
                    radius="md"
                    style={{ background: uiColors.brandPrimarySoft, border: "1px dashed " + uiColors.brandPrimary }}
                  >
                    <Stack align="center" gap="xs">
                      <IconQrcode size={56} color={uiColors.brandPrimary} />
                      <Text ta="center">{t("qrScanned")}</Text>
                    </Stack>
                  </Card>
                )}
                <NumberInput label={t("partySize")} min={1} max={20} value={partySize} onChange={setPartySize} />
                <PrimaryActionButton color="warmCoral" size="lg" disabled={!canConfirm} onClick={register}>
                  {t("confirm")}
                </PrimaryActionButton>
              </Stack>
            </SurfaceCard>
          )}
        </>
      )}
    </MobileShell>
  );
}

// Opened from the call notification. Demo: `?status=waiting` previews the waiting state.
export function CustomerWaitlistScreen({ status = "called" }: { status?: WaitlistStatus }) {
  const t = useTranslations("Waitlist.ticket");
  const ticket = status === "called" ? callWaitlistTicket(demoTicket) : demoTicket;

  return (
    <MobileShell title={t("title")} backHref="/" bottomNav={<BottomNav activePath="" />}>
      <WaitlistTicketCard ticket={ticket} />
      <Button
        component={Link}
        href={"/restaurants/" + ticket.restaurantSlug}
        fullWidth
        variant="default"
        leftSection={<IconMapPin size={18} />}
      >
        {t("viewRestaurant")}
      </Button>
      <Text size="xs" c={uiColors.textMuted} ta="center">{t("mockNotice")}</Text>
    </MobileShell>
  );
}

function WaitlistTicketCard({ ticket }: { ticket: WaitlistTicket }) {
  const t = useTranslations("Waitlist.ticket");
  const called = ticket.status === "called";

  return (
    <SurfaceCard tone={called ? "brand" : "default"} p="xl">
      <Stack align="center" gap="sm">
        <Title order={2} ta="center">{t(called ? "calledTitle" : "waitingTitle")}</Title>
        <Text size="sm" c={uiColors.textSecondary}>{ticket.restaurantName}</Text>
        <Text size="sm" c={uiColors.textSecondary}>{t("queueNumber")}</Text>
        <Title order={1} size="3.4rem">{ticket.queueNumber}</Title>
        <Text fw={700}>{t("guests", { count: ticket.partySize })}</Text>
        <StatusBadge tone={called ? "success" : "warning"}>{t(called ? "called" : "waiting")}</StatusBadge>
        <Text ta="center" fw={700} c={called ? uiColors.statusSuccessText : uiColors.textSecondary}>
          {t(called ? "calledHint" : "waitingHint")}
        </Text>
      </Stack>
    </SurfaceCard>
  );
}
