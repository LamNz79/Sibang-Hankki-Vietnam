"use client";

import Link from "next/link";
import { Button, Center, Stack, Text, Title } from "@mantine/core";
import { useTranslations } from "next-intl";

export default function NotFound() {
  const t = useTranslations("Errors");

  return (
    <Center mih="60vh" p="xl">
      <Stack align="center" gap="sm" maw={420} ta="center">
        <Text fw={700} fz={48} lh={1}>
          404
        </Text>
        <Title order={2}>{t("notFoundTitle")}</Title>
        <Text c="dimmed">{t("notFoundDescription")}</Text>
        <Button component={Link} href="/" mt="sm">
          {t("home")}
        </Button>
      </Stack>
    </Center>
  );
}
