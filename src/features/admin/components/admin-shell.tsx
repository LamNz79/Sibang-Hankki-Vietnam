"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  AppShell,
  Avatar,
  Burger,
  Group,
  Stack,
  Text,
  UnstyledButton,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  IconCalendarEvent,
  IconGift,
  IconLayoutDashboard,
  IconPhoto,
  IconToolsKitchen2,
  IconSettings,
  IconTicket,
  IconUsers,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ChangePasswordButton } from "@/features/auth/components/change-password-button";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { getSessionUser, type SessionUser } from "@/features/auth/data/session";
import { LanguageSelect } from "@/features/i18n";
import { uiColors } from "@/theme";

const adminNavigation = [
  { href: "/admin", labelKey: "dashboard", icon: IconLayoutDashboard, ownerOnly: false },
  { href: "/admin/reservations", labelKey: "reservations", icon: IconCalendarEvent, ownerOnly: false },
  { href: "/admin/customers", labelKey: "customers", icon: IconUsers, ownerOnly: false },
  { href: "/admin/menu", labelKey: "menu", icon: IconToolsKitchen2, ownerOnly: true },
  { href: "/admin/media", labelKey: "media", icon: IconPhoto, ownerOnly: true },
  { href: "/admin/coupons", labelKey: "coupons", icon: IconTicket, ownerOnly: true },
  { href: "/admin/rewards", labelKey: "rewards", icon: IconGift, ownerOnly: true },
  { href: "/admin/settings", labelKey: "settings", icon: IconSettings, ownerOnly: true },
] as const;

export function getAdminNavigation(role: SessionUser["role"] | undefined) {
  return adminNavigation.filter((item) => !item.ownerOnly || role === "OWNER");
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const t = useTranslations("Admin.shell");
  const [navigationOpened, { toggle, close }] = useDisclosure(false);
  const session = useQuery({
    queryKey: ["auth-session"],
    queryFn: ({ signal }) => getSessionUser(signal),
    retry: false,
    staleTime: 5 * 60_000,
  });
  const userid = session.data?.userid ?? t("adminName");

  return (
    <AppShell
      layout="alt"
      header={{ height: 56 }}
      navbar={{
        width: 232,
        breakpoint: "md",
        collapsed: { mobile: !navigationOpened },
      }}
      padding={{ base: "md", md: 28 }}
      styles={{
        root: { background: uiColors.appBackground },
        main: { minHeight: "100dvh", background: uiColors.appBackground },
      }}
    >
      <AppShell.Header px={{ base: "md", md: 28 }}>
        <Group h="100%" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger
              opened={navigationOpened}
              onClick={toggle}
              hiddenFrom="md"
              size="sm"
              aria-label={t("toggleNavigation")}
            />
          </Group>

          <Group gap="sm" wrap="nowrap">
            <LanguageSelect compact radius="sm" />
            <Group gap="xs" wrap="nowrap" visibleFrom="sm">
              <Avatar color="warmCoral" variant="light" size={34}>
                {userid.slice(0, 2).toUpperCase()}
              </Avatar>
              <Stack gap={0}>
                <Text size="xs" fw={800}>
                  {userid}
                </Text>
                <Text size="10px" c={uiColors.textSecondary}>
                  {t(session.data?.role === "STAFF" ? "staffRole" : "adminRole")}
                </Text>
              </Stack>
            </Group>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar
        p="md"
        style={{ background: "#332d2f", borderColor: "#332d2f" }}
      >
        <AppShell.Section>
          <Group gap="sm" px="xs" pb="xl" wrap="nowrap">
            <Avatar radius="md" color="warmCoral" size={38}>
              SH
            </Avatar>
            <Stack gap={0}>
              <Text c="white" fw={800} size="sm">
                Sibang Hankki
              </Text>
              <Text c="#cfc6c8" size="10px">
                RESTAURANT ADMIN
              </Text>
            </Stack>
          </Group>
        </AppShell.Section>

        <AppShell.Section grow>
          <Stack gap={4}>
            {getAdminNavigation(session.data?.role).map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
              const Icon = item.icon;

              return (
                <UnstyledButton
                  key={item.href}
                  component={Link}
                  href={item.href}
                  onClick={close}
                  px="sm"
                  py={10}
                  style={{
                    borderRadius: 4,
                    color: active ? "white" : "#d8d1d3",
                    background: active ? "#b85664" : "transparent",
                  }}
                >
                  <Group gap="sm" wrap="nowrap">
                    <Icon size={18} />
                    <Text size="sm" fw={700} style={{ flex: 1 }}>
                      {t(`navigation.${item.labelKey}`)}
                    </Text>
                  </Group>
                </UnstyledButton>
              );
            })}
          </Stack>
        </AppShell.Section>

        <AppShell.Section pt="md" style={{ borderTop: "1px solid #4c4346" }}>
          <Stack gap="sm">
            <ChangePasswordButton />
            <LogoutButton />
            <Stack gap={0}>
              <Text c="#bfb6b8" size="10px" fw={700}>
                {t("adminOnly")}
              </Text>
              <Text c="#bfb6b8" size="10px">
                {t("auditNotice")}
              </Text>
            </Stack>
          </Stack>
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main>{children}</AppShell.Main>
    </AppShell>
  );
}
