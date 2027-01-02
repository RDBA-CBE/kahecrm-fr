import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Link from 'next/link';
import { useRouter } from 'next/router';
import moment from 'moment';
import {
    Menu,
    Search,
    X,
    Sun,
    Moon,
    Bell,
    User,
    LogOut,
    CheckCircle2,
    Clock,
    PhoneCall,
    GraduationCap,
    Users,
    Hand,
} from 'lucide-react';
import { IRootState } from '../../store';
import { toggleTheme, toggleSidebar } from '../../store/themeConfigSlice';
import { resetAll } from '@/store/crmConfigSlice';
import Dropdown from '../Dropdown';
import Models from '@/imports/models.import';
import { capitalizeFLetter } from '@/utils/functions.utils';
import IconMenu from '../Icon/IconMenu';

// =============================================================================
// NOTIFICATION TYPES FOR HEADER BELL
// =============================================================================
interface HeaderNotificationItem {
    id: number;
    title: string;
    message: string;
    category: string;
    type: string;
    contactId?: number | null;
    studentName?: string;
    enquiryId?: string;
    actorName?: string;
    isRead: boolean;
    createdAt: string;
}

const formatNotificationDateTime = (iso?: string) => {
    if (!iso) return { exact: '—', relative: '' };
    const m = moment(iso);
    if (!m.isValid()) return { exact: '—', relative: '' };
    return {
        exact: m.format('DD MMM YYYY · hh:mm A'),
        relative: m.fromNow(),
    };
};

// =============================================================================
// MAIN COMPONENT: Header
// =============================================================================
const Header = () => {
    const router = useRouter();
    const dispatch = useDispatch();

    const themeConfig = useSelector((state: IRootState) => state.themeConfig);
    const [userInfo, setUserInfo] = useState<any>(null);
    const [userRole, setUserRole] = useState<string>('Staff');
    const [searchQuery, setSearchQuery] = useState('');
    const [notifications, setNotifications] = useState<HeaderNotificationItem[]>([]);
    const [unreadNotificationCount, setUnreadNotificationCount] = useState<number>(0);
    const [activeAcademicYear, setActiveAcademicYear] = useState<{
        id?: number | string;
        label?: string;
    } | null>(null);

    // ── Load Logged-in User Data + Active Academic Year ──────────────────────
    useEffect(() => {
        const applyUser = (u: any, fallbackRole?: string | null) => {
            if (!u && !fallbackRole) return;
            if (u) setUserInfo(u);
            const r = u?.role_name || u?.role || u?.group || fallbackRole || 'Staff';
            setUserRole(capitalizeFLetter(String(r)));
        };

        const loadFromStorageAndApi = async () => {
            let parsedUser: any = null;
            let storedRole: string | null = null;
            try {
                const userString = localStorage.getItem('crmUser');
                storedRole = localStorage.getItem('role') || localStorage.getItem('crmRole');
                if (userString) {
                    parsedUser = JSON.parse(userString);
                    applyUser(parsedUser, storedRole);
                } else if (storedRole) {
                    setUserRole(capitalizeFLetter(String(storedRole)));
                }

                const yearString = localStorage.getItem('activeAcademicYear');
                if (yearString) {
                    const year = JSON.parse(yearString);
                    setActiveAcademicYear({
                        ...year,
                        label:
                            year?.label ||
                            year?.year_name ||
                            year?.name ||
                            (year?.id != null ? `AY #${year.id}` : undefined),
                    });
                }
            } catch (error) {
                console.log('Failed to parse crmUser / activeAcademicYear:', error);
            }

            if (parsedUser?.id) {
                try {
                    const res: any = await Models.user.getUserId(parsedUser.id);
                    const apiUser = res?.data ?? res;
                    if (apiUser && typeof apiUser === 'object') {
                        const merged = { ...parsedUser, ...apiUser };
                        applyUser(merged, storedRole);
                        try {
                            localStorage.setItem('crmUser', JSON.stringify(merged));
                            if (merged.role) {
                                const roleLower = String(merged.role).toLowerCase();
                                localStorage.setItem('role', roleLower);
                                localStorage.setItem('crmRole', roleLower);
                            }
                        } catch {
                            // ignore storage errors
                        }
                    }
                } catch (apiErr) {
                    console.warn('Header getUserId fallback to cachedUser:', apiErr);
                }
            }
        };

        const handleUserUpdated = () => {
            try {
                const userString = localStorage.getItem('crmUser');
                const storedRole = localStorage.getItem('role') || localStorage.getItem('crmRole');
                if (userString) {
                    applyUser(JSON.parse(userString), storedRole);
                }
            } catch {
                // ignore
            }
        };

        loadFromStorageAndApi();
        window.addEventListener('crmUserUpdated', handleUserUpdated);
        return () => window.removeEventListener('crmUserUpdated', handleUserUpdated);
    }, []);

    const fetchUnreadNotifications = useCallback(async () => {
        try {
            const res: any = await Models.notifications.list(1, 10, { isRead: false });
            const rawList = Array.isArray(res?.data) ? res.data : [];
            const unreadOnly: HeaderNotificationItem[] = rawList
                .filter((item: any) => item?.isRead === false)
                .map((item: any) => ({
                    id: Number(item.id),
                    title: String(item.title || 'Notification'),
                    message: String(item.message || ''),
                    category: String(item.category || ''),
                    type: String(item.type || ''),
                    contactId:
                        item?.contactId ??
                        (item?.entityType === 'contact' ? item?.entityId : null),
                    studentName: item?.studentName ? String(item.studentName) : '',
                    enquiryId: item?.enquiryId ? String(item.enquiryId) : '',
                    actorName: item?.actorName ? String(item.actorName) : '',
                    isRead: false,
                    createdAt: String(item.createdAt || ''),
                }));
            const countFromMeta = res?.meta?.unreadCount;
            setNotifications(unreadOnly);
            setUnreadNotificationCount(
                typeof countFromMeta === 'number' ? countFromMeta : unreadOnly.length
            );
        } catch (err) {
            console.log('fetchUnreadNotifications error:', err);
        }
    }, []);

    useEffect(() => {
        fetchUnreadNotifications();
        const handleNotificationsUpdated = () => {
            fetchUnreadNotifications();
        };
        window.addEventListener('crmNotificationsUpdated', handleNotificationsUpdated);
        const pollTimer = setInterval(fetchUnreadNotifications, 60000);
        return () => {
            window.removeEventListener('crmNotificationsUpdated', handleNotificationsUpdated);
            clearInterval(pollTimer);
        };
    }, [fetchUnreadNotifications, router.pathname]);

    const notificationsRoute = (() => {
        const role = String(userRole || '').toLowerCase();
        if (router.pathname.startsWith('/telecaller') || role === 'telecaller') {
            return '/telecaller/notifications';
        }
        if (router.pathname.startsWith('/counsellor') || role === 'counsellor') {
            return '/counsellor/notifications';
        }
        return '/notifications';
    })();

    const handleNotificationClick = async (item: HeaderNotificationItem) => {
        setNotifications((prev) => prev.filter((n) => n.id !== item.id));
        setUnreadNotificationCount((prev) => Math.max(0, prev - 1));
        try {
            await Models.notifications.markAsRead(item.id);
            window.dispatchEvent(new Event('crmNotificationsUpdated'));
        } catch (err) {
            console.log('markAsRead error:', err);
        }
        router.push({
            pathname: notificationsRoute,
            query: {
                notificationId: String(item.id),
                ...(item.contactId ? { contactId: String(item.contactId) } : {}),
                ...(item.studentName ? { studentName: item.studentName } : {}),
                ...(item.enquiryId ? { enquiryId: item.enquiryId } : {}),
            },
        });
    };
    // ── Handle Global Search ─────────────────────────────────────────────────
    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const query = searchQuery.trim();
        if (!query) return;

        // Navigate to contacts with search query
        router.push(`/contacts/all_contacts?search=${encodeURIComponent(query)}`);
    };

    // ── Handle Logout ────────────────────────────────────────────────────────
    const onLogOut = async () => {
        try {
            const kaheRefreshToken =
                localStorage.getItem('kaheRefreshToken') || localStorage.getItem('refreshToken');
            if (kaheRefreshToken) {
                await Models.auth.logOut({ refresh: kaheRefreshToken }).catch(() => null);
            }
        } catch (error) {
            console.log('Logout error:', error);
        } finally {
            localStorage.removeItem('kaheToken');
            localStorage.removeItem('kaheRefreshToken');
            localStorage.removeItem('crmToken');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('crmUser');
            localStorage.removeItem('role');
            localStorage.removeItem('crmRole');
            localStorage.removeItem('activeAcademicYear');
            dispatch(resetAll());
            router.replace('/auth/signin');
        }
    };

    const academicYearLabel =
        activeAcademicYear?.label ||
        (activeAcademicYear?.id != null ? `AY #${activeAcademicYear.id}` : '');

    // ── User Display Name & Role ─────────────────────────────────────────────
    const fullName = userInfo
        ? userInfo.name ||
          `${capitalizeFLetter(userInfo.first_name || '')} ${userInfo.last_name || ''}`.trim() ||
          userInfo.username ||
          'Admissions Staff'
        : 'Admissions Staff';

    const userEmail = userInfo?.email || 'staff@karpagam.edu';
    const initials = (() => {
        const parts = String(fullName || '')
            .trim()
            .split(/\s+/)
            .filter(Boolean);
        if (!parts.length) return 'KA';
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
    })();

    const unreadCount = unreadNotificationCount;

    const welcomeRole = (() => {
        const role = String(userRole || '').toLowerCase();
        if (role.includes('telecaller') || role.includes('tele caller')) return 'Telecaller';
        if (role.includes('counsellor') || role.includes('counselor')) return 'Counsellor';
        if (role.includes('admin')) return 'Admin';
        return userRole || 'Admin';
    })();

    // ── Toggle Theme Mode ────────────────────────────────────────────────────
    const handleToggleTheme = () => {
        const nextTheme = themeConfig.theme === 'dark' ? 'light' : 'dark';
        dispatch(toggleTheme(nextTheme));
    };

    return (
        <header className="sticky top-0 z-30 w-full bg-white  shadow-xs backdrop-blur-sm transition-colors duration-150 dark:border-gray-800/80 dark:bg-[#0e1726]/95">
            <div className="flex items-center justify-between px-4 py-3 lg:px-6 m-5 mb-0 rounded-2xl bg-gray border border-gray-100">
                {/* ── LEFT SECTION: TOGGLE & BRAND / WELCOME ───────────────── */}

                <div className="horizontal-logo flex items-center justify-between gap-4 lg:hidden ltr:mr-2 rtl:ml-2">
                    <button
                        type="button"
                        aria-label="Open sidebar menu"
                        title="Open sidebar menu"
                        className="collapse-icon h-9 w-9 items-center justify-center rounded-xl border border-[#246b45] bg-[#246b45] text-white shadow-sm ring-2 ring-[#246b45]/20 transition hover:bg-[#1d5738] hover:border-[#1d5738] active:scale-95 dark:border-emerald-600 dark:bg-emerald-700 dark:text-white dark:hover:bg-emerald-600 cursor-pointer lg:hidden ltr:ml-2 rtl:mr-2"
                        onClick={() => dispatch(toggleSidebar())}
                    >
                        <Menu className="h-5 w-5" />
                    </button>
                    <Link href="/" className="main-logo flex shrink-0 items-center">
                        <img className="inline w-auto ltr:-ml-1 rtl:-mr-1" src="/assets/images/kahe-logo.webp" alt="logo" style={{
                            height: "50px", width: "60px"
                        }} />
                    </Link>

                </div>

                <div className="hidden min-w-0 lg:block" suppressHydrationWarning>
                    <p className="flex items-center gap-2 truncate text-[18px] font-semibold text-primary dark:text-white">
                        <Hand className="h-5 w-5 shrink-0 text-dgreen" aria-hidden />
                        Welcome <span className="text-dgreen">{welcomeRole}</span>
                    </p>
                </div>

                {/* ── RIGHT SECTION: CONTROLS & PROFILE ────────────────────── */}
                <div className="flex items-center gap-2 sm:gap-3 ms-auto">
                    {/* Active Academic Year — before notifications */}
                    {academicYearLabel ? (
                        <span
                            className="rounded-md bg-emerald-50 px-2.5 py-1.5 text-[11px] font-extrabold text-[#2e7d32] dark:bg-emerald-950/60 dark:text-emerald-300 whitespace-nowrap"
                            title="Active academic year"
                            suppressHydrationWarning
                        >
                            AY 2027-28
                        </span>
                    ) : null}

                    {/* Notifications Dropdown */}
                    <Dropdown
                        offset={[0, 10]}
                        placement="bottom-end"
                        btnClassName="relative flex h-9 w-9 items-center justify-center rounded-xl border border-gray-100 bg-white text-gray-600 shadow-2xs transition hover:bg-gray-50 hover:text-gray-900 active:scale-95 dark:border-gray-800 dark:bg-[#121e32] dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white cursor-pointer"
                        button={
                            <>
                                <Bell className="h-4 w-4" />
                                {unreadCount > 0 && (
                                    <span className="absolute -top-1.5 -right-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center whitespace-nowrap rounded-full bg-plain-green px-1 text-[10px] font-bold leading-none text-white shadow-sm ring-2 ring-white dark:ring-[#0e1726]">
                                        {unreadCount > 99 ? '99+' : unreadCount}
                                    </span>
                                )}
                            </>
                        }
                    >
                        <div className="w-[340px] sm:w-[410px] rounded-2xl border border-gray-200 bg-white shadow-2xl overflow-hidden dark:border-gray-700 dark:bg-[#0e1726] animate-in fade-in zoom-in-95 duration-100">
                            {/* Header */}
                            <div className="flex items-center justify-between border-b border-gray-200 bg-[#f8fafc] px-4 py-3 dark:border-gray-800 dark:bg-[#121e32]">
                                <div className="flex items-center gap-2">
                                    <span className="text-[13px] font-extrabold text-gray-900 dark:text-white">
                                        Notifications
                                    </span>
                                    {unreadCount > 0 && (
                                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-[#246b45] dark:bg-emerald-950 dark:text-emerald-300">
                                            {unreadCount} unread
                                        </span>
                                    )}
                                </div>
                                <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                                    Unread Only
                                </span>
                            </div>

                            {/* Notification List */}
                            <div className="divide-y divide-gray-100 dark:divide-gray-800/70 max-h-[400px] overflow-y-auto">
                                {notifications.length === 0 ? (
                                    <div className="px-4 py-8 text-center text-xs font-medium text-gray-500 dark:text-gray-400">
                                        No unread notifications
                                    </div>
                                ) : (
                                    notifications.map((item) => {
                                        const timeInfo = formatNotificationDateTime(item.createdAt);
                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                onClick={() => handleNotificationClick(item)}
                                                className="flex w-full items-start gap-3 p-3.5 text-left transition hover:bg-[#f2f8f4] dark:hover:bg-[#121e32]/80 cursor-pointer bg-white dark:bg-[#0e1726]"
                                            >
                                                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-[#246b45] dark:bg-emerald-950 dark:text-emerald-300">
                                                    {item.category.toLowerCase().includes('call') ? (
                                                        <PhoneCall className="h-4 w-4" />
                                                    ) : item.category.toLowerCase().includes('admission') ? (
                                                        <GraduationCap className="h-4 w-4" />
                                                    ) : (
                                                        <CheckCircle2 className="h-4 w-4" />
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0 space-y-1.5">
                                                    {/* Purpose Title + Category */}
                                                    <div className="flex items-start justify-between gap-2">
                                                        <p className="text-[13px] font-bold leading-snug text-gray-900 dark:text-white">
                                                            {item.title}
                                                        </p>
                                                        {item.category && (
                                                            <span className="shrink-0 rounded bg-[#edf4f0] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#246b45] dark:bg-emerald-950/60 dark:text-emerald-300">
                                                                {item.category}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* Contact (Student Name & Enquiry ID) */}
                                                    {(item.studentName || item.enquiryId) && (
                                                        <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-emerald-100 bg-[#f7fbf8] px-2 py-1 text-[11.5px] dark:border-emerald-900/40 dark:bg-[#122019]">
                                                            <User className="h-3.5 w-3.5 shrink-0 text-[#246b45]" />
                                                            {item.studentName && (
                                                                <span className="font-semibold text-gray-900 dark:text-gray-100">
                                                                    {item.studentName}
                                                                </span>
                                                            )}
                                                            {item.enquiryId && (
                                                                <span className="font-mono text-[11px] font-medium text-[#246b45] dark:text-emerald-300">
                                                                    ({item.enquiryId})
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}

                                                    {/* Full Purpose / Message */}
                                                    <p className="text-[12px] leading-relaxed text-gray-600 dark:text-gray-300">
                                                        {item.message}
                                                    </p>

                                                    {/* When + Triggered By */}
                                                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                                                        <span className="inline-flex items-center gap-1 font-medium">
                                                            <Clock className="h-3 w-3 shrink-0 text-gray-400" />
                                                            <span>{timeInfo.exact}</span>
                                                            {timeInfo.relative && (
                                                                <span className="text-gray-400">
                                                                    ({timeInfo.relative})
                                                                </span>
                                                            )}
                                                        </span>
                                                        {item.actorName &&
                                                            item.actorName.trim().toLowerCase() !== 'system' && (
                                                                <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                                                                    By {item.actorName}
                                                                </span>
                                                            )}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })
                                )}
                            </div>

                            {/* Footer Link */}
                            <div className="border-t border-gray-200 bg-[#f8fafc] p-2.5 text-center dark:border-gray-800 dark:bg-[#121e32]">
                                <Link
                                    href={notificationsRoute}
                                    className="block text-xs font-bold text-[#246b45] hover:underline"
                                >
                                    View All Notifications →
                                </Link>
                            </div>
                        </div>
                    </Dropdown>

                    {/* User Profile Dropdown */}
                    <Dropdown
                        offset={[0, 10]}
                        placement="bottom-end"
                        btnClassName="flex items-center gap-2 rounded-xl p-1 transition hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                        button={
                            <div className="flex items-center gap-2">
                                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green text-xs font-black text-white " suppressHydrationWarning>
                                    {initials.toUpperCase()}
                                </div>
                                <div className="hidden text-left xl:block">
                                    <p className="text-sm font-bold text-gray-800 dark:text-white leading-tight" suppressHydrationWarning>
                                        {fullName}
                                    </p>
                                    <p className="text-[12px] mt-1 font-semibold text-dgreen leading-tight" suppressHydrationWarning>
                                        {userRole}
                                    </p>
                                </div>
                            </div>
                        }
                    >
                        <div className="w-64 rounded-2xl border border-gray-100 bg-white p-2 shadow-2xl dark:border-gray-800 dark:bg-[#0e1726] animate-in fade-in zoom-in-95 duration-100">
                            {/* User Header */}
                            <div className="rounded-xl bg-[#f8fafc] p-3 dark:bg-[#121e32] mb-1">
                                <p className="text-[15px] font-bold text-primary dark:text-white truncate">
                                    {fullName}
                                </p>
                                <p className="text-[14px] text-secondary dark:text-gray-400 truncate mt-0.5">
                                    {userEmail}
                                </p>
                                <div className="mt-2">
                                    <span className="inline-block rounded-md bg-[#085b352b] px-2 py-0.5 text-[10px] font-bold text-[#000] dark:bg-emerald-950 dark:text-emerald-300" suppressHydrationWarning>
                                        {userRole}
                                    </span>
                                </div>
                            </div>

                            {/* Menu Links */}
                            <div className="space-y-0.5 text-sm font-semibold text-primary dark:text-gray-300">
                                <Link
                                    href="/users/profile"
                                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 transition hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white"
                                >
                                    <User className="h-4 w-4 text-primary" />
                                    <span>My Profile</span>
                                </Link>

                                {/* {(userRole.toLowerCase() === 'admin' ||
                                    userRole.toLowerCase().includes('admin')) && (
                                    <Link
                                        href="/crm_users"
                                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 transition hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white"
                                    >
                                        <Users className="h-4 w-4 text-gray-500" />
                                        <span>User Management</span>
                                    </Link>
                                )} */}
                            </div>

                            {/* Divider & Sign Out */}
                            <div className="mt-1 pt-1 border-t border-gray-100 dark:border-gray-800">
                                <button
                                    type="button"
                                    onClick={onLogOut}
                                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-bold text-red-600 transition hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                                >
                                    <LogOut className="h-4 w-4 text-red-600" />
                                    <span>Sign Out</span>
                                </button>
                            </div>
                        </div>
                    </Dropdown>
                </div>
            </div>
        </header>
    );
};

export default Header;
