export async function hashPassword(password: string): Promise<string> {
  try {
    if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
      const enc = new TextEncoder();
      const buf = await window.crypto.subtle.digest('SHA-256', enc.encode(password));
      return Array.from(new Uint8Array(buf))
        .map((b: number) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below
  }
  return `plain:${password}`;
}

export async function verifyPassword(inputPassword: string, userRecord: any): Promise<boolean> {
  if (!userRecord) return false;
  if (userRecord.password && userRecord.password === inputPassword) {
    return true;
  }
  if (userRecord.passwordHash) {
    const hashed = await hashPassword(inputPassword);
    if (userRecord.passwordHash === hashed) return true;
    if (userRecord.passwordHash === `plain:${inputPassword}`) return true;
  }
  return false;
}
