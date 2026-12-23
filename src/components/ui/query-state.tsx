import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button, Group, Loader, Stack, Text } from "@mantine/core";
import { SurfaceCard } from "@/components/ui/surface-card";
import { isSignedOut } from "@/lib/api/client";
import { uiColors } from "@/theme";

export function SignInPrompt({ text }: { text: string }) {
  const t = useTranslations("Account");
  return (
    <SurfaceCard p="lg">
      <Stack align="center" gap="sm">
        <Text ta="center">{text}</Text>
        <Button component={Link} href="/login" variant="light" color="warmCoral">{t("login")}</Button>
      </Stack>
    </SurfaceCard>
  );
}

/**
 * What a customer screen shows before its data is there: a spinner, or `errorText` once loading failed.
 * Screens that need an account pass `error` and `signInText` to offer a login instead when the guest is signed out.
 */
export function QueryState({ isError, errorText, error, signInText }: {
  isError: boolean;
  errorText: string;
  error?: unknown;
  signInText?: string;
}) {
  if (isError && signInText && isSignedOut(error)) return <SignInPrompt text={signInText} />;
  return isError ? (
    <Text ta="center" c={uiColors.textSecondary}>{errorText}</Text>
  ) : (
    <Group justify="center" py="xl"><Loader color="warmCoral" /></Group>
  );
}
