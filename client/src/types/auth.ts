export type UserRole = 'USER' | 'PROFESSIONAL' | 'ADMIN' | 'SUPERADMIN';
export type UserStatus = 'Active' | 'Inactive' | 'Suspended';

export interface User {
  id: string;
  userId: string;
  pseudonymousId: string;
  name: string;
  email: string;
  username: string;
  avatar?: string;
  mobile?: string;
  role: UserRole;
  status: UserStatus;
  verifyEmail: boolean;
  isPeerCounselor: boolean;
  counselorId?: string;
  specialization?: string;
  bio?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface OTPVerifyData {
  email: string;
  otp: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isHydrated: boolean;
  error: string | null;
  login: (data: LoginData) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  verifyOTP: (data: OTPVerifyData) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
  clearError: () => void;
  hydrateUser: () => Promise<void>;
}

/** Returns the default dashboard path for each role */
export function getRoleDashboard(role: UserRole): string {
  switch (role) {
    case 'ADMIN':
    case 'SUPERADMIN':
      return '/dashboard';
    case 'PROFESSIONAL':
      return '/professional/overview';
    default:
      return '/home';
  }
}
