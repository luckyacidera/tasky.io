export interface RegisterFormState {
  firstName: string;
  lastName: string;
  username: string; 
  password: string;
  confirmPassword: string;
  agree: boolean;
}
export interface LoginDto {
  username: string;
  password: string;
}

export interface LoginSession {
  jwtToken: string;
  tokenExpiration?: string;
}

export interface LoginResponse {
  success: boolean;
  message?: string;
  errors?: string[];
  data?: LoginSession;
}
export interface AuthContextProps {
  user: AuthUser | null;
  role: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  logout: () => Promise<void>;
  refreshUser: (reason?: string) => Promise<boolean>;
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: string;
  userCreated: string;
  userModified: string | null;
}
