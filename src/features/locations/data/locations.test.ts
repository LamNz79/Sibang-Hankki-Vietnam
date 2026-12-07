import { describe, expect, it } from "vitest";
import { sortWardsByName } from "./locations";

describe("sortWardsByName", () => {
  it("sorts Vietnamese names alphabetically with numbers in order", () => {
    const names = ["Phường Thủ Dầu Một", "Phường 10", "Phường Bến Thành", "Phường 2", "Xã An Nhơn", "Phường Đa Kao"];
    expect(sortWardsByName(names.map((name) => ({ name }))).map((ward) => ward.name)).toEqual([
      "Phường 2",
      "Phường 10",
      "Phường Bến Thành",
      "Phường Đa Kao",
      "Phường Thủ Dầu Một",
      "Xã An Nhơn",
    ]);
  });

  it("does not mutate the input", () => {
    const wards = [{ name: "B" }, { name: "A" }];
    sortWardsByName(wards);
    expect(wards[0].name).toBe("B");
  });
});
