import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  AlertTriangle,
  BarChart3,
  Flag,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Settings,
  Sun,
  UserCheck,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import { auth, isFirebaseConfigured } from './firebase.js';
import {
  COLLECTIONS,
  deleteDocument,
  fetchCollectionOnce,
  fetchUserDetails,
  subscribeCollection,
} from './services/adminFirestore.js';
import LoginView, {
  ADMIN_EMAIL,
  getActiveAdminPassword,
} from './components/LoginView.jsx';
import LoadingScreen from './components/LoadingScreen.jsx';
import DashboardView from './components/DashboardView.jsx';
import AnalyticsView from './components/AnalyticsView.jsx';
import UsersView from './components/UsersView.jsx';
import GroupsView from './components/GroupsView.jsx';
import PresenceView from './components/PresenceView.jsx';
import SettingsView from './components/SettingsView.jsx';
import CollectionTable from './components/CollectionTable.jsx';
import DocInspectorModal from './components/DocInspectorModal.jsx';
import UserProfileModal from './components/UserProfileModal.jsx';

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', subtitle: 'Overview & platform insights', icon: LayoutDashboard },
      { id: 'analytics', label: 'Analytics', subtitle: 'Live charts & metrics', icon: BarChart3 },
    ],
  },
  {
    title: 'Community',
    items: [
      { id: 'users', label: 'Users', subtitle: 'Registered accounts & profiles', icon: Users },
      { id: 'groups', label: 'Groups', subtitle: 'Group chats & members', icon: UsersRound },
      { id: 'presence', label: 'Presence', subtitle: 'Online status & last seen', icon: UserCheck },
    ],
  },
  {
    title: 'System',
    items: [
      { id: 'reports', label: 'Reports', subtitle: 'Moderation & safety queue', icon: Flag },
      { id: 'settings', label: 'Settings', subtitle: 'Password & preferences', icon: Settings },
    ],
  },
];

const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

const SESSION_KEY = 'frendzo_admin_session';

export default function App() {
  const [admin, setAdmin] = useState(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [showSplash, setShowSplash] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('fz_theme') || 'dark');

  const [data, setData] = useState(() =>
    Object.fromEntries(COLLECTIONS.map((c) => [c, []]))
  );
  const [userDetailsMap, setUserDetailsMap] = useState({});
  const [errors, setErrors] = useState({});
  const [fbAuthUser, setFbAuthUser] = useState(null);
  const [fbAuthError, setFbAuthError] = useState('');
  const [loading, setLoading] = useState(true);
  const [inspected, setInspected] = useState(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    if (!profileMenuOpen) return undefined;
    function handleOutside(e) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('fz_theme', theme);
  }, [theme]);

  // Keep Firebase Auth session alive whenever the fixed admin is logged in.
  useEffect(() => {
    if (!auth) return undefined;
    const unsub = onAuthStateChanged(auth, (u) => {
      setFbAuthUser(u);
      if (u) setFbAuthError('');
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!admin || !auth || fbAuthUser) return;
    signInWithEmailAndPassword(auth, ADMIN_EMAIL, getActiveAdminPassword()).catch((err) => {
      setFbAuthError(err.code || err.message || 'Firebase Auth sign-in failed');
    });
  }, [admin, fbAuthUser]);

  useEffect(() => {
    if (!admin) return;
    setLoading(true);
    let firstLoaded = 0;

    const unsubs = COLLECTIONS.map((name) =>
      subscribeCollection(
        name,
        (docs) => {
          setData((prev) => ({ ...prev, [name]: docs }));
          setErrors((prev) => {
            if (!prev[name]) return prev;
            const next = { ...prev };
            delete next[name];
            return next;
          });
          firstLoaded += 1;
          if (firstLoaded >= 1) setLoading(false);
        },
        (err) => {
          setErrors((prev) => ({ ...prev, [name]: err.message || 'Read failed' }));
          setLoading(false);
        }
      )
    );

    return () => unsubs.forEach((u) => u && u());
  }, [admin, fbAuthUser]);

  // Fetch users/{uid}/details/{everyone|friends|me} so Gender Distribution works live
  useEffect(() => {
    const users = data.users || [];
    if (!admin || !fbAuthUser || users.length === 0) return undefined;
    let cancelled = false;
    const missing = users.filter((u) => !(u.id in userDetailsMap));
    if (missing.length === 0) return undefined;

    Promise.all(
      missing.map(async (u) => [u.id, await fetchUserDetails(u.id)])
    ).then((entries) => {
      if (!cancelled) {
        setUserDetailsMap((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [admin, fbAuthUser, data.users, userDetailsMap]);

  async function handleManualRefresh() {
    setRefreshing(true);
    try {
      const nextData = {};
      const nextErrors = {};
      await Promise.all(
        COLLECTIONS.map(async (name) => {
          try {
            nextData[name] = await fetchCollectionOnce(name);
          } catch (err) {
            nextData[name] = data[name] || [];
            nextErrors[name] = err.message;
          }
        })
      );
      setData(nextData);
      setErrors(nextErrors);
    } finally {
      setRefreshing(false);
    }
  }

  function handleLoginSuccess(userObj) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(userObj));
    setAdmin(userObj);
    setShowSplash(true);
  }

  async function handleLogout() {
    localStorage.removeItem(SESSION_KEY);
    if (auth) {
      await signOut(auth).catch(() => {});
    }
    setAdmin(null);
    setShowSplash(false);
  }

  async function handleDeleteDoc(collectionName, docId) {
    await deleteDocument(collectionName, docId);
    setData((prev) => ({
      ...prev,
      [collectionName]: (prev[collectionName] || []).filter((d) => d.id !== docId),
    }));
  }

  const usersById = useMemo(() => {
    const map = {};
    (data.users || []).forEach((u) => {
      map[u.id] = u;
      if (u.uid) map[u.uid] = u;
    });
    return map;
  }, [data.users]);

  const onlineCount = useMemo(
    () =>
      (data.presence || []).filter(
        (p) => p.online === true || p.state === 'online' || p.status === 'online'
      ).length,
    [data.presence]
  );

  const isCollectionTab = COLLECTIONS.includes(activeTab);

  const filteredRows = useMemo(() => {
    if (!isCollectionTab) return [];
    const rows = data[activeTab] || [];
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  }, [activeTab, isCollectionTab, data, search]);

  const errorCount = Object.keys(errors).length;

  if (!admin) {
    return <LoginView onSuccess={handleLoginSuccess} />;
  }

  if (showSplash) {
    return <LoadingScreen onComplete={() => setShowSplash(false)} />;
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Floating Glass Island Sidebar */}
      <aside
        className={`fz-sidebar fixed lg:sticky top-3 left-3 z-40 h-[calc(100vh-24px)] m-0 lg:m-3 lg:mr-0 rounded-3xl border shrink-0 flex flex-col shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] transition-all duration-200 ${
          sidebarCollapsed ? 'w-[80px]' : 'w-[248px]'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-[120%] lg:translate-x-0'}`}
      >
        {/* Brand Header + Collapse Toggle */}
        <div className={`flex items-center px-4 pt-5 pb-4 ${sidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
            title="Frendzo Dashboard"
          >
            <img
              src="/frendzo-logo.jpg"
              alt="Frendzo"
              className="w-10 h-10 rounded-2xl object-cover ring-1 ring-cyan-400/35 shadow-lg shadow-blue-600/20 shrink-0"
            />
            {!sidebarCollapsed && (
              <div className="min-w-0 text-left">
                <div className="text-lg font-extrabold tracking-tight leading-none">
                  Frend<span className="text-cyan-400">zo</span>
                </div>
                <div className="text-[10px] font-semibold fz-text-muted mt-1 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Workspace
                </div>
              </div>
            )}
          </button>

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              className="hidden lg:flex p-1.5 rounded-xl fz-text-muted hover:text-cyan-300 hover:bg-sky-500/10 transition cursor-pointer"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose size={16} />
            </button>
          )}
          <button
            className="lg:hidden rounded-lg p-1 fz-text-muted hover:text-white cursor-pointer"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Expand button when collapsed */}
        {sidebarCollapsed && (
          <div className="hidden lg:flex justify-center pb-2">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              className="p-2 rounded-xl fz-text-muted hover:text-cyan-300 hover:bg-sky-500/10 transition cursor-pointer"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen size={16} />
            </button>
          </div>
        )}

        <div className="mx-4 border-t border-sky-500/10" />

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              {!sidebarCollapsed && (
                <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  {group.title}
                </div>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      title={sidebarCollapsed ? item.label : undefined}
                      onClick={() => {
                        setActiveTab(item.id);
                        setSearch('');
                        setSidebarOpen(false);
                      }}
                      className={`group relative w-full flex items-center rounded-2xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer ${
                        sidebarCollapsed ? 'justify-center py-3 px-2' : 'gap-3 px-3.5 py-2.5'
                      } ${
                        active
                          ? 'fz-nav-shiny text-white'
                          : 'fz-text-muted hover:text-white hover:bg-sky-500/[0.11] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                      }`}
                    >
                      <Icon
                        size={18}
                        strokeWidth={active ? 2.4 : 2}
                        className="shrink-0"
                      />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="mx-4 border-t border-sky-500/10" />

        {/* Compact Sign Out Footer */}
        <div className="p-3">
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            aria-label="Sign Out"
            className={`w-full flex items-center justify-center gap-2 rounded-2xl bg-rose-500/[0.08] hover:bg-rose-500/20 border border-rose-400/15 hover:border-rose-400/30 text-rose-300 font-semibold text-xs transition cursor-pointer ${
              sidebarCollapsed ? 'py-2.5 px-2' : 'py-2.5 px-4'
            }`}
          >
            <LogOut size={15} />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 px-5 lg:px-8 py-3.5 border-b border-sky-500/15 bg-[var(--fz-bg)]/80 backdrop-blur-xl">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              className="rounded-xl p-2 hover:bg-purple-500/10 fz-text-muted hover:text-white transition cursor-pointer lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>
            <div className="min-w-0">
              <div className="text-base font-bold leading-tight truncate">
                {currentNav.label}
              </div>
              <div className="text-[11px] fz-text-muted truncate">
                {currentNav.subtitle}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Live Pill */}
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border ${
                !isFirebaseConfigured || errorCount === COLLECTIONS.length
                  ? 'bg-rose-500/10 border-rose-400/30 text-rose-300'
                  : 'bg-emerald-500/10 border-emerald-400/25 text-emerald-300'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  !isFirebaseConfigured || errorCount === COLLECTIONS.length
                    ? 'bg-rose-400'
                    : 'bg-emerald-400 animate-pulse'
                }`}
              />
              {!isFirebaseConfigured
                ? 'Not Configured'
                : errorCount === COLLECTIONS.length
                ? 'Rules Blocked'
                : 'Firestore Live'}
            </span>

            {/* Refresh */}
            <button
              onClick={handleManualRefresh}
              disabled={refreshing}
              title="Refresh Firestore Data"
              className="p-2 rounded-full hover:bg-purple-500/15 fz-text-muted hover:text-white transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            </button>

            {/* Theme Toggle */}
            <button
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title="Toggle Light / Dark theme"
              className="p-2 rounded-full hover:bg-purple-500/15 text-amber-400 transition cursor-pointer"
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} className="text-purple-600" />}
            </button>

            {/* Admin Avatar Dropdown */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="relative flex items-center rounded-full focus:outline-none cursor-pointer group"
                aria-label="Open profile menu"
                title={admin.email}
              >
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#2563eb] to-[#06b6d4] flex items-center justify-center text-xs font-extrabold text-white ring-2 ring-cyan-400/35 group-hover:ring-cyan-300/70 transition">
                  {(admin.email || 'F').slice(0, 1).toUpperCase()}
                </div>
                <span className="absolute right-0 bottom-0 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[var(--fz-bg)]" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-3 w-64 rounded-2xl border border-sky-400/20 bg-[#0b1429]/95 backdrop-blur-2xl shadow-[0_20px_60px_rgba(0,0,0,0.65)] overflow-hidden z-50">
                  <div className="px-4 py-3.5 border-b border-white/[0.08] bg-gradient-to-r from-blue-600/15 to-cyan-500/10">
                    <div className="flex items-center gap-3">
                      <img
                        src="/frendzo-logo.jpg"
                        alt="Frendzo Admin"
                        className="w-10 h-10 rounded-xl object-cover ring-1 ring-white/20 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">
                          {admin.fullName || 'Frendzo Admin'}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate font-mono">
                          {admin.email}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('settings');
                        setProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-200 hover:bg-purple-500/15 hover:text-white transition cursor-pointer"
                    >
                      <Settings size={15} className="text-purple-300" />
                      My Profile
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-500/15 transition cursor-pointer"
                    >
                      <LogOut size={15} />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-8 space-y-6">
          {/* Permission Error Warning */}
          {errorCount > 0 && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3">
              <AlertTriangle size={20} className="text-amber-300 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-100 space-y-1">
                <div className="font-bold text-sm text-amber-200">
                  Firestore Security Rules blocked reading {errorCount} collection(s)
                </div>
                {fbAuthError ? (
                  <p className="text-amber-100/90">
                    Firebase Auth error: <span className="font-mono font-bold text-rose-200">{fbAuthError}</span>.
                    {' '}Make sure <span className="font-mono">{ADMIN_EMAIL}</span> with the correct password exists in{' '}
                    <strong>Firebase Console → Authentication → Users</strong>.
                  </p>
                ) : (
                  <p className="text-amber-100/80">
                    Blocked: <span className="font-mono">{Object.keys(errors).join(', ')}</span>.
                    Publish <span className="font-mono">firestore.rules</span> (with{' '}
                    <span className="font-mono">isAdmin()</span>) in Firebase Console → Firestore → Rules.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              data={data}
              userDetailsMap={userDetailsMap}
              loading={loading}
              onlineCount={onlineCount}
              onNavigate={(tab) => {
                setActiveTab(tab);
                setSearch('');
              }}
              onInspect={(collection, doc) => setInspected({ collection, doc })}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              data={data}
              userDetailsMap={userDetailsMap}
              onlineCount={onlineCount}
            />
          )}

          {activeTab === 'users' && (
            <UsersView
              users={data.users || []}
              presence={data.presence || []}
              onInspect={(doc) => setInspected({ collection: 'users', doc })}
              onDelete={handleDeleteDoc}
            />
          )}

          {activeTab === 'groups' && (
            <GroupsView
              groups={data.groups || []}
              usersById={usersById}
              onDelete={handleDeleteDoc}
            />
          )}

          {activeTab === 'presence' && (
            <PresenceView
              presence={data.presence || []}
              usersById={usersById}
              onInspectUser={(doc) => setInspected({ collection: 'users', doc })}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              admin={admin}
              theme={theme}
              onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            />
          )}

          {isCollectionTab &&
            activeTab !== 'users' &&
            activeTab !== 'groups' &&
            activeTab !== 'presence' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    {currentNav.label}
                  </h1>
                  <p className="text-sm fz-text-muted mt-1">{currentNav.subtitle}</p>
                </div>
                <div className="text-xs fz-text-muted font-medium">
                  Showing <span className="font-bold text-purple-300">{filteredRows.length}</span> of{' '}
                  <span className="font-bold">{(data[activeTab] || []).length}</span> documents
                </div>
              </div>

              <div className="relative max-w-md">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 fz-text-muted" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={`Search ${activeTab} (ID, name, uid, status)...`}
                  className="fz-card w-full rounded-xl border pl-10 pr-4 py-2.5 text-sm outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-400/20 transition"
                />
              </div>

              <CollectionTable
                collectionName={activeTab}
                rows={filteredRows}
                usersById={usersById}
                onInspect={(doc) => setInspected({ collection: activeTab, doc })}
                onDelete={handleDeleteDoc}
              />
            </div>
          )}
        </main>
      </div>

      {/* User Profile & Social Graph Modal (for users collection) */}
      {inspected && inspected.collection === 'users' && (
        <UserProfileModal
          user={inspected.doc}
          usersById={usersById}
          friendships={data.friendships || []}
          groups={data.groups || []}
          presence={data.presence || []}
          onClose={() => setInspected(null)}
        />
      )}

      {/* Generic Document Inspector Modal (for other collections) */}
      {inspected && inspected.collection !== 'users' && (
        <DocInspectorModal
          collectionName={inspected.collection}
          document={inspected.doc}
          onClose={() => setInspected(null)}
          onDelete={handleDeleteDoc}
        />
      )}
    </div>
  );
}
