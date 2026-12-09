"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button, Center, Group, Stack, Text, Title } from "@mantine/core";
import { useTranslations } from "next-intl";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("Errors");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Center mih="60vh" p="xl">
      <Stack align="center" gap="sm" maw={420} ta="center">
        <Title order={2}>{t("title")}</Title>
        <Text c="dimmed">{t("description")}</Text>
        <Group mt="sm">
          <Button onClick={() => retry()}>{t("retry")}</Button>
          <Button component={Link} href="/" variant="default">
            {t("home")}
          </Button>
        </Group>
      </Stack>
    </Center>
  );
}
