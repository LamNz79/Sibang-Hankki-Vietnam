import { Group, Loader, Text } from "@mantine/core";
import { uiColors } from "@/theme";

/** What a customer screen shows before its data is there: a spinner, or `errorText` once loading failed. */
export function QueryState({ isError, errorText }: { isError: boolean; errorText: string }) {
  return isError ? (
    <Text ta="center" c={uiColors.textSecondary}>{errorText}</Text>
  ) : (
    <Group justify="center" py="xl"><Loader color="warmCoral" /></Group>
  );
}
