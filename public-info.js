// Only deliberately public operator settings belong in this response. Never
// expose process.env wholesale: the same process also has room-signing secrets.
export function publicEmail(value) {
  if (typeof value !== 'string') return null;
  const email = value.trim();
  if (email.length > 254 || !/^[a-z0-9.!#$%&'*+/=_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/i.test(email)) return null;
  const [local, domain] = email.split('@');
  if (local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')
    || domain.split('.').some(part => !part || part.length > 63 || part.startsWith('-') || part.endsWith('-'))) return null;
  return email;
}

export function publicInfo({env = process.env, roomIdleMinutes, recoveryEnabled = false} = {}) {
  const supportEmail = publicEmail(env.SUPPORT_EMAIL);
  const privacyContactEmail = publicEmail(env.PRIVACY_CONTACT_EMAIL) || supportEmail;
  const rawName = typeof env.PUBLIC_OPERATOR_NAME === 'string' ? env.PUBLIC_OPERATOR_NAME.trim() : '';
  const operatorName = rawName && rawName.length <= 120 && !/[\u0000-\u001f\u007f<>]/.test(rawName) ? rawName : null;
  return {
    supportEmail,
    privacyContactEmail,
    operatorName,
    roomIdleMinutes: Number.isFinite(roomIdleMinutes) && roomIdleMinutes > 0 ? roomIdleMinutes : null,
    recoveryEnabled: recoveryEnabled === true,
  };
}
