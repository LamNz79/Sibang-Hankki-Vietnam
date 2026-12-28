"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ActionIcon,
  Alert,
  Avatar,
  Box,
  Button,
  Group,
  Loader,
  Modal,
  Stack,
  Text,
  TextInput,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  IconCalendarEvent,
  IconChevronRight,
  IconClock,
  IconHeart,
  IconHistory,
  IconLogout,
  IconMap2,
  IconSettings,
  IconListNumbers,
  IconTicket,
  IconGift,
} from "@tabler/icons-react";
import type { Icon } from "@tabler/icons-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { BottomNav, MobileShell } from "@/components/layout/customer";
import { SurfaceCard, WorkspaceSwitcher } from "@/components/ui";
import {
  getCustomerProfile,
  updateCustomerProfile,
  type CustomerProfileUpdate,
} from "@/features/account/data/customer-profile";
import { ChangePasswordButton } from "@/features/auth/components/change-password-button";
import { logout } from "@/features/auth/data/session";
import { LanguageSelect } from "@/features/i18n";
import {
  getReservationDisplaySlot,
  partitionCustomerReservations,
} from "@/features/reservations/domain/selectors";
import { useCustomerReservations } from "@/features/reservations/hooks/use-customer-reservations";
import { VisitStatus } from "@/features/reservations/types";
import { ApiError, apiErrorCode } from "@/lib/api/client";
import { uiColors } from "@/theme";
import { useSavedRestaurants } from "@/features/restaurants/hooks/use-saved-restaurants";
import { getRestaurantDateTimeKey, restaurantTimeZone, toRestaurantDate } from "@/lib/date-time";

/** Configuration accepted by a row in the customer account menu. */
type AccountMenuItemProps = {
  href?: string;
  icon: Icon;
  label: string;
  meta?: string;
};

/** A linked account row; without href it is a not-yet-available row (no chevron, not focusable). */
function AccountMenuItem({
  href,
  icon: MenuIcon,
  label,
  meta,
}: AccountMenuItemProps) {
  const content = (
    <Group gap="sm" wrap="nowrap" mih={52} py="xs">
      <MenuIcon
        size={20}
        color={href ? uiColors.textSecondary : uiColors.textMuted}
        style={{ flexShrink: 0 }}
      />

      <Text
        size="sm"
        fw={700}
        c={href ? uiColors.textPrimary : uiColors.textSecondary}
        style={{ flex: 1 }}
      >
        {label}
      </Text>

      {meta ? (
        <Text size="xs" c={uiColors.textSecondary}>
          {meta}
        </Text>
      ) : null}
      {href ? <IconChevronRight size={16} color={uiColors.textMuted} /> : null}
    </Group>
  );

  if (!href) {
    return content;
  }

  return (
    <Link href={href} style={{ color: "inherit", textDecoration: "none" }}>
      {content}
    </Link>
  );
}

/** Customer profile overview with reservation summary and account navigation. */
export function AccountScreen() {
  const t = useTranslations("Account");
  const format = useFormatter();
  const router = useRouter();
  const queryClient = useQueryClient();
  const reservations = useCustomerReservations();
  const savedRestaurants = useSavedRestaurants();
  const [editorOpened, editor] = useDisclosure(false);
  const [draft, setDraft] = useState<CustomerProfileUpdate>({
    name: "",
    email: "",
    phone: null,
  });
  const profileQuery = useQuery({
    queryKey: ["customer-profile"],
    queryFn: ({ signal }) => getCustomerProfile(signal),
    retry: false,
  });
  const saveProfile = useMutation({
    mutationFn: updateCustomerProfile,
    onSuccess: (profile) => {
      queryClient.setQueryData(["customer-profile"], profile);
      editor.close();
      notifications.show({ color: "teal", message: t("saved") });
    },
    onError: (error) =>
      notifications.show({
        color: "red",
        message: t(apiErrorCode(error) === "EMAIL_TAKEN" ? "emailTaken" : "saveError"),
      }),
  });
  const signOut = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.removeQueries();
      router.push("/login");
      router.refresh();
    },
    onError: () => notifications.show({ color: "red", message: t("logoutError") }),
  });
  const profile = profileQuery.data;
  const { upcoming, past } = partitionCustomerReservations(
    reservations,
    getRestaurantDateTimeKey(),
  );
  const latestCompletedVisit = [...past]
    .filter((reservation) => reservation.visitStatus === VisitStatus.Completed)
    .sort((left, right) => {
      const leftSlot = getReservationDisplaySlot(left);
      const rightSlot = getReservationDisplaySlot(right);
      return `${rightSlot.date}T${rightSlot.time}`.localeCompare(
        `${leftSlot.date}T${leftSlot.time}`,
      );
    })[0];
  const requiresLogin =
    profileQuery.error instanceof ApiError &&
    (profileQuery.error.status === 401 || profileQuery.error.status === 403);
  const openEditor = () => {
    if (!profile) return;
    setDraft({ name: profile.name, email: profile.email, phone: profile.phone });
    editor.open();
  };
  const initials = profile?.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <MobileShell
      title={t("title")}
      subtitle={t("subtitle")}
      headerAction={
        <Tooltip label={t("editProfile")} position="bottom-end">
          <ActionIcon
            variant="light"
            color="gray"
            radius="xl"
            size={38}
            aria-label={t("editProfile")}
            disabled={!profile}
            onClick={openEditor}
          >
            <IconSettings size={19} />
          </ActionIcon>
        </Tooltip>
      }
      bottomNav={<BottomNav activePath="/my" />}
    >
      <Modal opened={editorOpened} onClose={editor.close} title={t("editProfile")} centered>
        <Stack>
          <TextInput
            label={t("name")}
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.currentTarget.value })}
            maxLength={120}
            required
          />
          <TextInput
            type="email"
            label={t("email")}
            value={draft.email}
            onChange={(event) => setDraft({ ...draft, email: event.currentTarget.value })}
            maxLength={320}
            required
          />
          <TextInput
            type="tel"
            label={t("phone")}
            value={draft.phone ?? ""}
            onChange={(event) => setDraft({ ...draft, phone: event.currentTarget.value || null })}
            maxLength={30}
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={editor.close}>{t("cancel")}</Button>
            <Button
              color="warmCoral"
              loading={saveProfile.isPending}
              disabled={!draft.name.trim() || !draft.email.trim()}
              onClick={() => saveProfile.mutate(draft)}
            >
              {t("save")}
            </Button>
          </Group>
        </Stack>
      </Modal>

      <SurfaceCard p="md">
        {profileQuery.isLoading ? (
          <Group justify="center"><Loader size="sm" /></Group>
        ) : profile ? (
          <UnstyledButton w="100%" onClick={openEditor} aria-label={t("editProfile")}>
            <Group gap="md" wrap="nowrap">
              <Avatar
                size={54}
                radius="xl"
                color="warmCoral"
                variant="light"
                styles={{ placeholder: { fontWeight: 800 } }}
              >
                {initials}
              </Avatar>
              <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
                <Text fw={800} c={uiColors.textPrimary}>{profile.name}</Text>
                <Text size="xs" c={uiColors.textSecondary}>@{profile.userid}</Text>
              </Stack>
              <IconChevronRight size={18} color={uiColors.textMuted} />
            </Group>
          </UnstyledButton>
        ) : (
          <Alert color={requiresLogin ? "blue" : "red"} title={t(requiresLogin ? "loginRequired" : "loadError")}>
            <Button component={Link} href="/login" variant="light" mt="sm">
              {t("login")}
            </Button>
          </Alert>
        )}
      </SurfaceCard>

      <SurfaceCard px="md" py={0}>
        <AccountMenuItem
          href="/reservations"
          icon={IconCalendarEvent}
          label={t("reservations")}
          meta={t("upcomingCount", { count: upcoming.length })}
        />
        <Box h={1} ml={32} bg={uiColors.border} />
        <AccountMenuItem
          href="/saved-restaurants"
          icon={IconHeart}
          label={t("savedRestaurants")}
          meta={t("savedCount", { count: savedRestaurants.slugs.length })}
        />
        <Box h={1} ml={32} bg={uiColors.border} />
        <AccountMenuItem
          href="/waitlist"
          icon={IconListNumbers}
          label={t("waitlist")}
        />
        <Box h={1} ml={32} bg={uiColors.border} />
        <AccountMenuItem
          href="/my/coupons"
          icon={IconTicket}
          label={t("coupons")}
        />
        <Box h={1} ml={32} bg={uiColors.border} />
        <AccountMenuItem
          href="/my/rewards"
          icon={IconGift}
          label={t("rewards")}
        />
        <Box h={1} ml={32} bg={uiColors.border} />
        <AccountMenuItem
          icon={IconMap2}
          label={t("diningMap")}
          meta={t("comingSoon")}
        />
        <Box h={1} ml={32} bg={uiColors.border} />
        <AccountMenuItem
          href="/reservations"
          icon={IconHistory}
          label={t("visitHistory")}
          meta={t("pastCount", { count: past.length })}
        />
      </SurfaceCard>

      <SurfaceCard p="md">
        <LanguageSelect />
      </SurfaceCard>

      {profile ? (
        <Stack gap="sm">
          <ChangePasswordButton />
          <Button
            variant="light"
            color="red"
            leftSection={<IconLogout size={18} />}
            loading={signOut.isPending}
            onClick={() => signOut.mutate()}
          >
            {t("logout")}
          </Button>
        </Stack>
      ) : null}

      {latestCompletedVisit ? (
        <Stack gap="sm">
          <Text fw={800} size="lg" c={uiColors.textPrimary}>
            {t("recentVisit")}
          </Text>
          <Link
            href={`/reservations/${latestCompletedVisit.id}`}
            style={{ color: "inherit", textDecoration: "none" }}
          >
            <SurfaceCard p="sm">
              <Group gap="sm" wrap="nowrap">
                <Stack gap={3} style={{ flex: 1, minWidth: 0 }}>
                  <Text fw={750} size="sm" c={uiColors.textPrimary}>
                    {latestCompletedVisit.restaurantName}
                  </Text>
                  <Group gap={5} wrap="nowrap">
                    <IconClock size={14} color={uiColors.textSecondary} />
                    <Text size="xs" c={uiColors.textSecondary}>
                      {format.dateTime(toRestaurantDate(getReservationDisplaySlot(latestCompletedVisit).date), {
                        dateStyle: "medium",
                        timeZone: restaurantTimeZone,
                      })} · {t("completed")}
                    </Text>
                  </Group>
                </Stack>
                <IconChevronRight size={17} color={uiColors.textMuted} />
              </Group>
            </SurfaceCard>
          </Link>
        </Stack>
      ) : null}

      <SurfaceCard tone="brand" p="md">
        <WorkspaceSwitcher />
      </SurfaceCard>
    </MobileShell>
  );
}
