export function canonicalizeUrl(value) {
  const url = new URL(value);
  url.hash = '';
  url.searchParams.sort();
  return url.toString();
}

export function excludeDeletedProductionPins(pins, receipts) {
  const deletedIds = new Set(receipts
    .filter((receipt) => receipt.environment === 'production' && receipt.type === 'cleanup.pins_deleted')
    .flatMap((receipt) => receipt.pinIds || []));
  return pins.filter((pin) => !deletedIds.has(pin.id));
}

export function assertPinterestAccount(account) {
  if (
    account?.id !== '1107815345747925810'
    || account?.username !== 'stupid_gifts'
    || account?.account_type !== 'BUSINESS'
  ) {
    throw new Error(
      `Refusing production measurement: expected stupid_gifts BUSINESS (1107815345747925810), received ${account?.username || '(unknown)'} ${account?.account_type || '(unknown)'} (${account?.id || 'unknown ID'}).`,
    );
  }
}
