"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import {
  Alert,
  Button,
  Group,
  Loader,
  Modal,
  NumberInput,
  Paper,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import {
  IconArrowLeft,
  IconCircleCheck,
  IconMapPin,
  IconPhone,
  IconQrcode,
  IconUsers,
} from "@tabler/icons-react";
import { BottomNav, MobileShell } from "@/components/layout/customer";
import { PrimaryActionButton, StatusBadge, SurfaceCard } from "@/components/ui";
import { LanguageSelect } from "@/features/i18n";
import { useOwnerRestaurantContext } from "@/features/owner/hooks/use-owner-restaurant-context";
import { ApiError } from "@/lib/api/client";
import { createRandomId } from "@/lib/random-id";
import { uiColors } from "@/theme";
import type { WaitlistTicket } from "../domain/waitlist";
import { mapWaitlistEntryRecord } from "../data/waitlist-records";
import { waitlistErrorCode } from "../data/waitlist-api";
import {
  useCancelMyWaitlistEntry,
  useMemberToken,
  useMyActiveWaitlist,
  useRegisterWaitlist,
  useVenueWaitlist,
  useWaitlistEntry,
} from "../hooks/use-waitlist";
import { QrScanBox } from "./qr-scan-box";

const isSignedOut = (error: unknown) => error instanceof ApiError && (error.status === 401 || error.status === 403);

function QueryState({ isError }: { isError: boolean }) {
  const t = useTranslations("Waitlist");
  return isError ? (
    <Text ta="center" c={uiColors.textSecondary}>{t("loadError")}</Text>
  ) : (
    <Group justify="center" py="xl"><Loader color="warmCoral" /></Group>
  );
}

function SignInPrompt() {
  const t = useTranslations("Waitlist");
  return (
    <SurfaceCard p="lg">
      <Stack align="center" gap="sm">
        <Text ta="center">{t("signIn")}</Text>
        <Button component={Link} href="/login" variant="light" color="warmCoral">{t("signInAction")}</Button>
      </Stack>
    </SurfaceCard>
  );
}

const registerErrorKeys = {
  WAITLIST_ALREADY_QUEUED: "alreadyQueued",
  WAITLIST_MEMBER_TOKEN_INVALID: "tokenInvalid",
  WAITLIST_DISABLED: "disabled",
  WAITLIST_INVALID_REQUEST: "invalidRequest",
} as const;

/** Venue tablet, signed in with an OWNER or STAFF account of the restaurant. */
export function VenueWaitlistScreen() {
  const t = useTranslations("Waitlist.venue");
  const { query: context } = useOwnerRestaurantContext();
  const slug = context.data?.slug;
  const [method, setMethod] = useState<"phone" | "qr" | null>(null);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [memberToken, setMemberToken] = useState<string | null>(null);
  const [partySize, setPartySize] = useState<number | string>(2);
  const [ticket, setTicket] = useState<WaitlistTicket | null>(null);
  // One key per attempt: a retry after a lost response replays instead of taking a second number.
  const keyRef = useRef<string | null>(null);
  const summary = useVenueWaitlist(slug);
  const registration = useRegisterWaitlist(slug);

  const edit = <T,>(set: (value: T) => void) => (value: T) => {
    keyRef.current = null;
    registration.reset();
    set(value);
  };

  const reset = () => {
    keyRef.current = null;
    registration.reset();
    setTicket(null);
    setMethod(null);
    setPhone("");
    setName("");
    setMemberToken(null);
    setPartySize(2);
  };

  const register = () => {
    keyRef.current ??= createRandomId();
    const base = { idempotencyKey: keyRef.current, partySize: Number(partySize) || 1 };
    registration.mutate(
      method === "qr" ? { ...base, method: "MEMBER_QR", memberToken: memberToken! } : { ...base, method: "PHONE", phone, customerName: name.trim() || undefined },
      { onSuccess: (record) => setTicket(mapWaitlistEntryRecord(record)) },
    );
  };

  const errorCode = waitlistErrorCode(registration.error);
  const errorKey = errorCode && errorCode in registerErrorKeys
    ? registerErrorKeys[errorCode as keyof typeof registerErrorKeys]
    : "registerError";
  const canConfirm = method === "qr" ? Boolean(memberToken) : phone.replace(/\D/g, "").length >= 8;
  const loadError = context.isError || summary.isError;

  // Venue tablet kiosk: no back link into the customer app.
  return (
    <MobileShell
      title={t("title")}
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
          <WaitlistTicketCard ticket={ticket} atVenue />
          <Button variant="subtle" leftSection={<IconArrowLeft size={16} />} onClick={reset}>
            {t("startAnother")}
          </Button>
        </>
      ) : !summary.data ? (
        <QueryState isError={loadError} />
      ) : (
        <>
          <Paper p="md" radius="lg" withBorder style={{ background: uiColors.brandPrimarySubtle }}>
            <Stack gap={4}>
              <Text size="sm" fw={700} c={uiColors.brandPrimary}>{t("onsiteToday")}</Text>
              <Title order={2}>{summary.data.restaurant.name}</Title>
              <Text size="sm" c={uiColors.textSecondary}>
                {[summary.data.restaurant.cuisineType, summary.data.restaurant.cityName].filter(Boolean).join(" · ")}
              </Text>
              <Group gap={6}>
                <IconUsers size={16} />
                <Text size="sm" fw={700}>{t("waitingParties", { count: summary.data.waitingParties })}</Text>
              </Group>
            </Stack>
          </Paper>

          {!summary.data.enabled ? (
            <Alert color="gray" title={t("disabledTitle")}>{t("disabledDescription")}</Alert>
          ) : !method ? (
            <Stack gap="sm">
              <Title order={3}>{t("joinTitle")}</Title>
              <Button fullWidth size="xl" variant="default" leftSection={<IconPhone size={24} />} onClick={() => setMethod("phone")}>
                {t("phone")}
              </Button>
              <Button fullWidth size="xl" variant="default" leftSection={<IconQrcode size={24} />} onClick={() => setMethod("qr")}>
                {t("memberQr")}
              </Button>
              <Text size="sm" ta="center" c={uiColors.textSecondary}>{t("phoneNoAccount")}</Text>
            </Stack>
          ) : (
            <SurfaceCard p="lg">
              <Stack gap="md">
                <Group justify="space-between">
                  <Title order={4}>{method === "phone" ? t("phone") : t("memberQr")}</Title>
                  <Button variant="subtle" onClick={reset}>{t("changeMethod")}</Button>
                </Group>
                {method === "phone" ? (
                  <>
                    <TextInput
                      label={t("phoneLabel")}
                      placeholder={t("phonePlaceholder")}
                      value={phone}
                      onChange={(event) => edit(setPhone)(event.currentTarget.value)}
                      type="tel"
                      inputMode="tel"
                      autoComplete="off"
                      required
                    />
                    <TextInput
                      label={t("nameLabel")}
                      description={t("nameHint")}
                      value={name}
                      onChange={(event) => edit(setName)(event.currentTarget.value)}
                      maxLength={120}
                      autoComplete="off"
                    />
                  </>
                ) : memberToken ? (
                  <Group gap="xs" justify="center">
                    <IconCircleCheck size={22} color={uiColors.statusSuccessText} />
                    <Text fw={700}>{t("qrScanned")}</Text>
                    <Button variant="subtle" size="compact-sm" onClick={() => edit(setMemberToken)(null)}>{t("scanAgain")}</Button>
                  </Group>
                ) : (
                  <QrScanBox onScan={edit(setMemberToken)} />
                )}
                <NumberInput label={t("partySize")} min={1} max={20} clampBehavior="strict" allowDecimal={false} value={partySize} onChange={edit(setPartySize)} />
                <PrimaryActionButton color="warmCoral" size="lg" disabled={!canConfirm} loading={registration.isPending} onClick={register}>
                  {t("confirm")}
                </PrimaryActionButton>
                {registration.isError ? <Text size="sm" c="red" ta="center" role="alert">{t(errorKey)}</Text> : null}
              </Stack>
            </SurfaceCard>
          )}
        </>
      )}
    </MobileShell>
  );
}

/** /waitlist: the customer's member QR for the venue tablet, and their active tickets. */
export function CustomerWaitlistHomeScreen() {
  const t = useTranslations("Waitlist.mine");
  const [showQr, setShowQr] = useState(false);
  const tickets = useMyActiveWaitlist();
  const token = useMemberToken(showQr);
  const signedOut = isSignedOut(tickets.error);

  return (
    <MobileShell title={t("title")} backHref="/my" bottomNav={<BottomNav activePath="/my" />}>
      {signedOut ? (
        <SignInPrompt />
      ) : (
        <>
          <SurfaceCard p="lg">
            <Stack align="center" gap="sm">
              <Title order={3} ta="center">{t("qrTitle")}</Title>
              <Text size="sm" ta="center" c={uiColors.textSecondary}>{t("qrDescription")}</Text>
              {!showQr ? (
                <Button color="warmCoral" leftSection={<IconQrcode size={18} />} onClick={() => setShowQr(true)}>
                  {t("showQr")}
                </Button>
              ) : token.data ? (
                <>
                  <div style={{ padding: 12, background: "white", borderRadius: 12, lineHeight: 0 }}>
                    <QRCodeSVG value={token.data.token} size={220} level="M" title={t("qrTitle")} />
                  </div>
                  <Text size="xs" ta="center" c={uiColors.textMuted}>{t("qrRefresh")}</Text>
                </>
              ) : token.isError ? (
                <Button variant="light" onClick={() => token.refetch()}>{t("qrRetry")}</Button>
              ) : (
                <Loader size="sm" />
              )}
            </Stack>
          </SurfaceCard>

          <Title order={4}>{t("activeTitle")}</Title>
          {tickets.data ? (
            tickets.data.length ? (
              tickets.data.map((ticket) => (
                <Link key={ticket.id} href={`/waitlist/${ticket.id}`} style={{ color: "inherit", textDecoration: "none" }}>
                  <WaitlistTicketCard ticket={ticket} />
                </Link>
              ))
            ) : (
              <Text size="sm" c={uiColors.textSecondary}>{t("empty")}</Text>
            )
          ) : (
            <QueryState isError={tickets.isError} />
          )}
        </>
      )}
    </MobileShell>
  );
}

/** /waitlist/{entryId}: one ticket, refreshed until it closes. */
export function CustomerWaitlistScreen({ entryId }: { entryId: string }) {
  const t = useTranslations("Waitlist.ticket");
  const { data: ticket, error, isError } = useWaitlistEntry(entryId);
  const cancel = useCancelMyWaitlistEntry(entryId);
  const [confirming, setConfirming] = useState(false);
  const shell = (children: ReactNode) => (
    <MobileShell title={t("title")} backHref="/waitlist" bottomNav={<BottomNav activePath="/my" />}>
      {children}
    </MobileShell>
  );

  if (!ticket) {
    if (isSignedOut(error)) return shell(<SignInPrompt />);
    if (error instanceof ApiError && error.status === 404) return shell(<Text ta="center">{t("notFound")}</Text>);
    return shell(<QueryState isError={isError} />);
  }

  return shell(
    <>
      <WaitlistTicketCard ticket={ticket} />
      <Button component={Link} href={"/restaurants/" + ticket.restaurantSlug} fullWidth variant="default" leftSection={<IconMapPin size={18} />}>
        {t("viewRestaurant")}
      </Button>
      {ticket.status !== "closed" ? (
        <Button fullWidth variant="subtle" color="red" onClick={() => setConfirming(true)}>{t("cancel")}</Button>
      ) : null}
      {ticket.status !== "closed" ? <Text size="xs" c={uiColors.textMuted} ta="center">{t("refreshNotice")}</Text> : null}
      <Modal opened={confirming} onClose={() => setConfirming(false)} title={t("cancelTitle")} centered radius="lg" size="sm">
        <Stack gap="md">
          <Text size="sm">{t("cancelDescription", { number: ticket.queueNumber })}</Text>
          {cancel.isError ? <Text size="sm" c="red" role="alert">{t("cancelError")}</Text> : null}
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setConfirming(false)}>{t("keep")}</Button>
            <Button color="red" loading={cancel.isPending} onClick={() => cancel.mutate(undefined, { onSuccess: () => setConfirming(false) })}>
              {t("cancelConfirm")}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>,
  );
}

/** atVenue: shown on the tablet, where a phone-only guest gets no in-app notice. */
function WaitlistTicketCard({ ticket, atVenue = false }: { ticket: WaitlistTicket; atVenue?: boolean }) {
  const t = useTranslations("Waitlist.ticket");
  const called = ticket.status === "called";
  const key = ticket.status;

  return (
    <SurfaceCard tone={called ? "brand" : "default"} p="xl">
      <Stack align="center" gap="sm">
        <Title order={2} ta="center">{t(`${key}Title`)}</Title>
        <Text size="sm" c={uiColors.textSecondary}>{ticket.restaurantName}</Text>
        <Text size="sm" c={uiColors.textSecondary}>{t("queueNumber")}</Text>
        <Title order={1} size="3.4rem">{ticket.queueNumber}</Title>
        <Text fw={700}>{t("guests", { count: ticket.partySize })}</Text>
        <StatusBadge tone={called ? "success" : key === "waiting" ? "warning" : "neutral"}>{t(key)}</StatusBadge>
        {key === "waiting" ? (
          <Text fw={700}>{t("partiesAhead", { count: ticket.partiesAhead })}</Text>
        ) : null}
        <Text ta="center" fw={700} c={called ? uiColors.statusSuccessText : uiColors.textSecondary}>
          {atVenue && key === "waiting" ? t("venueWaitingHint") : t(`${key}Hint`)}
        </Text>
      </Stack>
    </SurfaceCard>
  );
}
