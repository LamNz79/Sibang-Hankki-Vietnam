import { describe, expect, it } from "vitest";
import {
  getFirstLiveTime,
  getLiveAvailabilityState,
  getRestaurantLocalDate,
  sortByRecommended,
} from "@/features/restaurants/domain/live-availability";

const availability = {
  restaurantSlug: "royal-pavilion",
  date: "2026-10-19",
  partySize: 2,
  slots: ["11:30", "12:30"],
  requiresRestaurantConfirmation: false,
};

describe("live restaurant availability", () => {
  it("uses the Vietnam restaurant date independently of server timezone", () => {
    expect(getRestaurantLocalDate(new Date("2026-10-18T18:00:00.000Z"))).toBe(
      "2026-10-19",
    );
  });

  it("presents the first live slot without embedding display language", () => {
    expect(getFirstLiveTime(availability)).toBe("11:30");
    expect(getLiveAvailabilityState(availability)).toEqual({
      kind: "available",
      time: "11:30",
      confirmationRequired: false,
    });
  });

  it("recommends bookable restaurants first, then sorts by name", () => {
    const restaurants = [
      { slug: "anan", name: "Anan" },
      { slug: "royal", name: "The Royal Pavilion" },
      { slug: "hearth", name: "Hanoi Hearth" },
      { slug: "mori", name: "Mori" },
    ];
    const sorted = sortByRecommended(restaurants, {
      anan: { ...availability, slots: [] },
      royal: availability,
      hearth: null,
      mori: availability,
    });
    expect(sorted.map((r) => r.slug)).toEqual(["mori", "royal", "anan", "hearth"]);
    expect(restaurants[0].slug).toBe("anan");
  });

  it("ranks full-today-but-open-later above fully booked", () => {
    const restaurants = [
      { slug: "anan", name: "Anan" },
      { slug: "hearth", name: "Hanoi Hearth" },
      { slug: "royal", name: "The Royal Pavilion" },
    ];
    const sorted = sortByRecommended(restaurants, {
      anan: { ...availability, slots: [] },
      hearth: { ...availability, slots: [], nextAvailable: { date: "2026-10-20", time: "11:30" } },
      royal: availability,
    });
    expect(sorted.map((r) => r.slug)).toEqual(["royal", "hearth", "anan"]);
  });

  it("offers the next open slot when today is full", () => {
    expect(getLiveAvailabilityState({
      ...availability,
      slots: [],
      nextAvailable: { date: "2026-10-20", time: "11:30" },
    })).toEqual({ kind: "next", date: "2026-10-20", time: "11:30", tomorrow: true });
    expect(getLiveAvailabilityState({
      ...availability,
      slots: [],
      nextAvailable: { date: "2026-10-23", time: "18:00" },
    })).toEqual({ kind: "next", date: "2026-10-23", time: "18:00", tomorrow: false });
    expect(getLiveAvailabilityState({
      ...availability,
      slots: [],
      nextAvailable: null,
    })).toEqual({ kind: "unavailable", partySize: 2 });
  });

  it("does not claim availability when no live slots exist", () => {
    expect(
      getLiveAvailabilityState({ ...availability, slots: [] }),
    ).toEqual({ kind: "unavailable", partySize: 2 });
  });
});
