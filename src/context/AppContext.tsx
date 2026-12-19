import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth, testFirebaseConnection } from '../lib/firebase';
import {
  DEFAULT_ACADEMIC_CATALOG,
  DEFAULT_FACULTY,
  DEFAULT_GALLERY_ITEMS,
  DEFAULT_SITE_CONFIG,
} from '../data/defaultSiteData';
import {
  fetchAcademicCatalog,
  fetchFaculty,
  fetchGalleryItems,
  fetchSiteConfig,
  fetchUserProfile,
} from '../services/schoolService';
import type {
  AcademicCatalog,
  FacultyRecord,
  GalleryItem,
  SiteConfig,
  UserProfile,
  UserRole,
} from '../types/school';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

export type AppLang = 'en' | 'hi';

interface AppContextValue {
  siteConfig: SiteConfig;
  setSiteConfigLocal: (config: SiteConfig) => void;
  refreshSiteConfig: () => Promise<void>;
  academics: AcademicCatalog;
  setAcademicsLocal: (catalog: AcademicCatalog) => void;
  galleryItems: GalleryItem[];
  refreshGallery: () => Promise<void>;
  facultyList: FacultyRecord[];
  refreshFaculty: () => Promise<void>;
  lang: AppLang;
  toggleLang: () => void;
  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  userRole: UserRole | null;
  refreshUserProfile: () => Promise<void>;
  logout: () => Promise<void>;
  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [academics, setAcademics] = useState<AcademicCatalog>(DEFAULT_ACADEMIC_CATALOG);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>(DEFAULT_GALLERY_ITEMS);
  const [facultyList, setFacultyList] = useState<FacultyRecord[]>(DEFAULT_FACULTY);

  const [lang, setLang] = useState<AppLang>(() => {
    try {
      const saved = localStorage.getItem('djps_lang');
      return saved === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Apply single BBKSS navy/gold/cream theme tokens onto <html> (no day/night toggle)
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark');
    const t = siteConfig.theme;
    root.style.setProperty('--navy-deep', t.navyDeep || '#0F274D');
    root.style.setProperty('--footer-bg', t.navyDeep || '#0F274D');
    root.style.setProperty('--accent-gold', t.accentGold || '#B58927');
    root.style.setProperty('--accent-gold-hover', t.accentGoldHover || '#99721D');
  }, [siteConfig.theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('djps_lang', lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    if (siteConfig.schoolName) {
      document.title = `${siteConfig.schoolName}, Chandauli | Official Website & ERP Portal`;
    }
  }, [siteConfig.schoolName]);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'hi' : 'en'));
  }, []);

  const refreshSiteConfig = useCallback(async () => {
    const cfg = await fetchSiteConfig();
    setSiteConfig(cfg);
  }, []);

  const refreshGallery = useCallback(async () => {
    const items = await fetchGalleryItems();
    setGalleryItems(items);
  }, []);

  const refreshFaculty = useCallback(async () => {
    const items = await fetchFaculty();
    setFacultyList(items);
  }, []);

  const loadUserRole = useCallback(async (user: User | null) => {
    if (!user) {
      setUserProfile(null);
      return;
    }
    const profile = await fetchUserProfile(user.uid);
    if (profile) {
      setUserProfile(profile);
    } else {
      const email = (user.email || '').toLowerCase();
      const inferredRole: UserRole = email.endsWith('@erp.djps.in')
        ? email.includes('tch') || email.includes('fac')
          ? 'teacher'
          : email.includes('adm')
            ? 'admin'
            : 'student'
        : 'owner';
      setUserProfile({
        uid: user.uid,
        erpId: email.endsWith('@erp.djps.in') ? email.split('@')[0].toUpperCase() : undefined,
        email: user.email || '',
        displayName: user.displayName || user.email?.split('@')[0] || 'User',
        role: inferredRole,
        active: true,
      });
    }
  }, []);

  const refreshUserProfile = useCallback(async () => {
    await loadUserRole(auth.currentUser);
  }, [loadUserRole]);

  useEffect(() => {
    void testFirebaseConnection();
    void (async () => {
      const [cfg, acad, gal, fac] = await Promise.all([
        fetchSiteConfig(),
        fetchAcademicCatalog(),
        fetchGalleryItems(),
        fetchFaculty(),
      ]);
      setSiteConfig(cfg);
      setAcademics(acad);
      setGalleryItems(gal);
      setFacultyList(fac);
    })();
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      void loadUserRole(user).finally(() => setAuthReady(true));
    });
    return unsub;
  }, [loadUserRole]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUserProfile(null);
    pushToast('Signed out successfully.', 'info');
  }, [pushToast]);

  return (
    <AppContext.Provider
      value={{
        siteConfig,
        setSiteConfigLocal: setSiteConfig,
        refreshSiteConfig,
        academics,
        setAcademicsLocal: setAcademics,
        galleryItems,
        refreshGallery,
        facultyList,
        refreshFaculty,
        lang,
        toggleLang,
        authReady,
        firebaseUser,
        userProfile,
        userRole: userProfile?.role ?? null,
        refreshUserProfile,
        logout,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
