"use client";

import { useFormatter, useTranslations } from "next-intl";
import type { LiveAvailabilityState } from "@/features/restaurants/domain/live-availability";
import { restaurantTimeZone, toRestaurantDate } from "@/lib/date-time";

/** One label for today's availability, shared by list cards and the detail page. */
export function useAvailabilityLabel() {
  const t = useTranslations("RestaurantAvailability");
  const format = useFormatter();
  return (state: LiveAvailabilityState) => {
    switch (state.kind) {
      case "available":
        return t(state.confirmationRequired ? "availableConfirmation" : "available", { time: state.time });
      case "unavailable":
        return t("unavailable", { count: state.partySize });
      case "next":
        return state.tomorrow
          ? t("nextTomorrow", { time: state.time })
          : t("nextOnDate", {
              time: state.time,
              date: format.dateTime(toRestaurantDate(state.date), {
                weekday: "short",
                day: "numeric",
                month: "numeric",
                timeZone: restaurantTimeZone,
              }),
            });
      default:
        return t(state.kind);
    }
  };
}
