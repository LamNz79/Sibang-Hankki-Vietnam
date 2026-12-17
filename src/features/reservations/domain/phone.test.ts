import { describe, expect, it } from "vitest";
import { isValidPhone } from "@/features/reservations/domain/phone";

describe("isValidPhone", () => {
  it.each([
    "0901234567", "090 123 45 67", "(024) 3825-1234", "+84901234567", "+84 (0)90 123 4567",
    "84901234567", "+82 10-1234-5678", "0082 10 1234 5678",
  ])("accepts %s", (phone) => expect(isValidPhone(phone)).toBe(true));

  it.each([
    "", "090123456", "0901", "+8490123456", "901234567", "09012345678901", "0901234abc", "+82 10",
  ])("rejects %s", (phone) => expect(isValidPhone(phone)).toBe(false));
});
