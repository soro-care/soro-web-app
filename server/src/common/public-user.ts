import type { User } from '@prisma/client';
export function publicUser<T extends User>(user: T) {
  const {
    password: _password,
    refreshToken: _refreshToken,
    forgotPasswordOtp: _otp,
    forgotPasswordExpiry: _expiry,
    ...safe
  } = user;
  return safe;
}
