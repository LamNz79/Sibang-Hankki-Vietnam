import { describe, expect, it } from "vitest";
import type { RestaurantMenuCategory } from "@/features/restaurants/data/types";
import { buildPreOrderItems, preOrderSubtotal } from "./pre-order";

const categories: RestaurantMenuCategory[] = [
  {
    id: "mains",
    name: "Mains",
    displayOrder: 1,
    items: [
      {
        id: "pho",
        name: "Beef pho",
        description: null,
        price: 120_000,
        currency: "VND",
        imageUrl: null,
      },
      {
        id: "rice",
        name: "Chicken rice",
        description: null,
        price: 90_000,
        currency: "VND",
        imageUrl: null,
      },
    ],
  },
];

describe("buildPreOrderItems", () => {
  it("returns selected dishes in menu order without prices", () => {
    expect(buildPreOrderItems(categories, { rice: 1, pho: 2 })).toEqual([
      { menuId: "pho", quantity: 2 },
      { menuId: "rice", quantity: 1 },
    ]);
  });

  it("ignores zero quantities and unknown dishes", () => {
    expect(buildPreOrderItems(categories, { pho: 0, ghost: 3 })).toEqual([]);
  });
});

describe("preOrderSubtotal", () => {
  it("sums price times quantity", () => {
    expect(preOrderSubtotal(categories, { rice: 1, pho: 2 })).toBe(330_000);
  });
});
