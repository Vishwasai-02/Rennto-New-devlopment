import React, { createContext, useContext, useState } from 'react';

export interface AuthContextType {
  userRole: 'tenant' | 'owner' | null;
  setUserRole: (role: 'tenant' | 'owner' | null) => void;
}

export const AuthContext = createContext<AuthContextType>({
  userRole: null,
  setUserRole: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [userRole, setUserRole] = useState<'tenant' | 'owner' | null>(null);
  return (
    <AuthContext.Provider value={{ userRole, setUserRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
