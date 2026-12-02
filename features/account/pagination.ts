export const ACCOUNT_PAGE_SIZE = 20;

export function accountPage(value: string | undefined): number {
  const parsed = Number(value);
  return value && Number.isSafeInteger(parsed) && parsed > 0 ? Math.min(parsed, 100_000) : 1;
}
