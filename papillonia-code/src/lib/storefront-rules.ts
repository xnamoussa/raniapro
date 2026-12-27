export const DELIVERY_FEE = 7;

export function orderTotals(subtotal: number, hasItems: boolean) {
  const shipping = hasItems ? DELIVERY_FEE : 0;
  return { subtotal, shipping, total: subtotal + shipping };
}

export function adminAccess(userId: string | undefined, verifiedRole: boolean | null) {
  return Boolean(userId) && verifiedRole === true;
}

export function recoveryAccess(userId: string | undefined, isRecovery: boolean) {
  return Boolean(userId) && isRecovery;
}

export function escapeHtml(value: unknown) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char] ?? char));
}