import { describe, expect, it } from "vitest";
import { isValidPhone } from "@/features/reservations/domain/phone";

describe("isValidPhone", () => {
  it.each([
    "0901234567", "090 123 45 67", "(024) 3825-1234", "+84901234567", "+84 (0)90 123 4567",
    "84901234567", "+82 10-1234-5678", "0082 10 1234 5678",
    "+82 (0)10-1234-5678", "+82 2-123-4567", "+82 31-1234-5678", "+82 70-1234-5678", "+1 415 555 2671",
  ])("accepts %s", (phone) => expect(isValidPhone(phone)).toBe(true));

  it.each([
    "", "090123456", "0901", "+8490123456", "901234567", "09012345678901", "0901234abc", "+82 10",
    "+82 10-1234-567", "+82 10-1234-56789", "0082 2 123 456",
  ])("rejects %s", (phone) => expect(isValidPhone(phone)).toBe(false));
});
