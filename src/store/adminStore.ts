import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: 'super_admin' | 'platform_admin' | 'compliance_officer' | 'moderator' | 'analyst';
  permissions: string[];
  session_token: string;
  expires_at: string;
}

interface AdminState {
  admin: AdminUser | null;
  setAdmin: (admin: AdminUser | null) => void;
  clearAdmin: () => void;
  isAuthenticated: () => boolean;
  hasPermission: (permission: string) => boolean;
}

export const useAdminStore = create<AdminState>()(
  persist(
    (set, get) => ({
      admin: null,
      
      setAdmin: (admin) => set({ admin }),
      
      clearAdmin: () => set({ admin: null }),
      
      isAuthenticated: () => {
        const { admin } = get();
        if (!admin) return false;
        
        const expiresAt = new Date(admin.expires_at);
        const now = new Date();
        
        if (expiresAt <= now) {
          set({ admin: null });
          return false;
        }
        
        return true;
      },
      
      hasPermission: (permission: string) => {
        const { admin } = get();
        if (!admin) return false;
        
        // Super admin has all permissions
        if (admin.role === 'super_admin') return true;
        
        return admin.permissions.includes(permission);
      },
    }),
    {
      name: 'admin-storage',
    }
  )
);