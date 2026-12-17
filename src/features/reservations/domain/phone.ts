const vietnam = /^(0|(\+|00)?840?)[1-9]\d{8,9}$/;
const international = /^(\+|00)(?!84)[1-9]\d{7,14}$/;

/**
 * Vietnamese numbers need all their digits (10 for mobile, 11 for landline);
 * other countries need a + or 00 prefix. Mirrors CreateReservationService.
 */
export function isValidPhone(value: string) {
  const phone = value.replace(/[\s().-]/g, "");
  return vietnam.test(phone) || international.test(phone);
}
