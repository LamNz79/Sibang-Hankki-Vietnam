"use client";

import { useRouter } from "next/navigation";
import { notifications } from "@mantine/notifications";
import { useTranslations } from "next-intl";
import { ApiError } from "@/lib/api/client";
import { useSavedRestaurants } from "./use-saved-restaurants";

/** Save (follow) toggle for one restaurant: sends guests to sign in and reports the result. */
export function useSaveRestaurantAction(slug: string) {
  const t = useTranslations("RestaurantDetails");
  const router = useRouter();
  const saved = useSavedRestaurants();

  const onToggle = async () => {
    if (saved.requiresLogin) {
      router.push("/login");
      return;
    }
    try {
      const nowSaved = await saved.toggle(slug);
      notifications.show({ color: "teal", message: t(nowSaved ? "saved" : "removed") });
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        router.push("/login");
        return;
      }
      notifications.show({ color: "red", message: t("saveError") });
    }
  };

  return { isSaved: saved.isSaved(slug), loading: saved.isToggling, disabled: saved.isLoading, onToggle };
}
