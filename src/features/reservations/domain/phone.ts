const vietnam = /^(0|(\+|00)?840?)[1-9]\d{8,9}$/;
const korea = /^(\+|00)820?([17]0\d{8}|2\d{7,8}|[3-6]\d{8,9})$/;
const international = /^(\+|00)(?!8[24])[1-9]\d{7,14}$/;

/**
 * Vietnamese numbers need all their digits (10 for mobile, 11 for landline);
 * other countries need a + or 00 prefix, and Korean ones (+82) all their digits too.
 * Mirrors PhoneNumber in the backend.
 */
export function isValidPhone(value: string) {
  const phone = value.replace(/[\s().-]/g, "");
  return vietnam.test(phone) || korea.test(phone) || international.test(phone);
}
