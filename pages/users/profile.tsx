import React, { useEffect } from 'react';
import Head from 'next/head';
import { useDispatch } from 'react-redux';
import { useRouter } from 'next/router';
import {
    Mail,
    Phone,
    Building2,
    CheckCircle2,
    Edit3,
    LogOut,
    X,
    Briefcase,
} from 'lucide-react';
import { setPageTitle } from '@/store/themeConfigSlice';
import { resetAll } from '@/store/crmConfigSlice';
import Models from '@/imports/models.import';
import { PrivateRouter } from '@/utils/imports.utils';
import { capitalizeFLetter, Failure, Success, useSetState } from '@/utils/functions.utils';
import TextInput from '@/components/TextInput';

const formatProfileDate = (iso?: string, withTime = false) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(
        'en-IN',
        withTime
            ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
            : { day: '2-digit', month: 'short', year: 'numeric' }
    );
};

const getNameInitials = (name?: string) => {
    const parts = String(name || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    if (!parts.length) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
};

// =============================================================================
// MAIN COMPONENT: UserProfilePage
// =============================================================================
const UserProfilePage = () => {
    const dispatch = useDispatch();
    const router = useRouter();

    // ── Unified State ────────────────────────────────────────────────────────
    const [state, setState] = useSetState({
        isLoading: true,
        user: null as any,
        userId: null as string | number | null,

        // Edit Profile Modal
        isOpenEditModal: false,
        isSubmittingProfile: false,
        formData: {
            name: '',
            email: '',
            phone: '',
            designation: '',
            department: '',
        },
        profileErrors: {} as Record<string, string>,
    });

    useEffect(() => {
        dispatch(setPageTitle('User Profile · KAHE CRM'));
        fetchUserDetails();
    }, []);



    // ── Fetch User Details ───────────────────────────────────────────────────
    const fetchUserDetails = async () => {
        try {
            setState({ isLoading: true });

            // Read cached user from localStorage to get logged-in user id
            let cachedUser: any = null;
            try {
                const userStr = localStorage.getItem('crmUser');
                if (userStr) cachedUser = JSON.parse(userStr);
            } catch (e) {
                console.log('Error reading crmUser:', e);
            }

            const loggedInUserId = cachedUser?.id;

            // Fetch latest profile details by logged-in user id
            let apiUser: any = null;
            if (loggedInUserId) {
                try {
                    const res: any = await Models.user.getUserId(loggedInUserId);
                    apiUser = res?.data ?? res;
                } catch (apiError) {
                    console.warn('API getUserId fallback to cachedUser:', apiError);
                }
            }

            const activeUser = apiUser || cachedUser || {};
            const resolvedName =
                activeUser?.name ||
                [activeUser?.first_name, activeUser?.last_name].filter(Boolean).join(' ').trim() ||
                activeUser?.username ||
                '';

            const normalizedUser = {
                ...activeUser,
                name: resolvedName,
                phone: activeUser?.phone || activeUser?.phone_number || activeUser?.mobile || '',
                active: typeof activeUser?.active === 'boolean' ? activeUser.active : true,
            };

            if (apiUser) {
                try {
                    localStorage.setItem('crmUser', JSON.stringify(normalizedUser));
                } catch {
                    // ignore storage errors
                }
            }

            setState({
                user: normalizedUser,
                userId: normalizedUser?.id ?? loggedInUserId ?? null,
                formData: {
                    name: normalizedUser?.name || '',
                    email: normalizedUser?.email || '',
                    phone: normalizedUser?.phone || '',
                    designation: normalizedUser?.designation || '',
                    department: normalizedUser?.department || '',
                },
                isLoading: false,
            });
        } catch (error) {
            console.log('fetchUserDetails error:', error);
            setState({ isLoading: false });
        }
    };

    // ── Open Edit Modal ──────────────────────────────────────────────────────
    const handleOpenEdit = () => {
        if (!state.user) return;
        setState({
            isOpenEditModal: true,
            formData: {
                name: state.user.name || '',
                email: state.user.email || '',
                phone: state.user.phone || state.user.phone_number || '',
                designation: state.user.designation || '',
                department: state.user.department || '',
            },
            profileErrors: {},
        });
    };

    // ── Close Edit Modal ─────────────────────────────────────────────────────
    const handleCloseEdit = () => {
        setState({
            isOpenEditModal: false,
            profileErrors: {},
        });
    };

    // ── Submit Profile Update ────────────────────────────────────────────────
    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validate
        const errors: Record<string, string> = {};
        if (!state.formData.name.trim()) errors.name = 'Name is required';
        if (!state.formData.email.trim()) {
            errors.email = 'Email address is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.formData.email.trim())) {
            errors.email = 'Enter a valid email address';
        }

        if (Object.keys(errors).length > 0) {
            setState({ profileErrors: errors });
            return;
        }

        try {
            setState({ isSubmittingProfile: true, profileErrors: {} });

            const payload: Record<string, any> = {
                name: state.formData.name.trim(),
                email: state.formData.email.trim().toLowerCase(),
                phone: state.formData.phone.trim(),
                designation: state.formData.designation.trim(),
                department: state.formData.department.trim(),
            };

            let apiRes: any = null;
            if (state.userId) {
                apiRes = await Models.user.updateUser(payload, state.userId);
            }

            const apiData = apiRes?.data ?? apiRes;
            const updatedUser = {
                ...state.user,
                ...payload,
                ...(apiData && typeof apiData === 'object' ? apiData : {}),
            };

            try {
                localStorage.setItem('crmUser', JSON.stringify(updatedUser));
                window.dispatchEvent(new Event('crmUserUpdated'));
            } catch (err) {
                console.log('Failed to update crmUser in localStorage:', err);
            }

            setState({
                user: updatedUser,
                isOpenEditModal: false,
                isSubmittingProfile: false,
            });

            Success(apiRes?.message || 'Profile information updated successfully');
        } catch (error: any) {
            console.log('handleUpdateProfile error:', error);
            Failure(typeof error === 'string' ? error : error?.message || 'Failed to update profile');
            setState({ isSubmittingProfile: false });
        }
    };

    // ── Logout ───────────────────────────────────────────────────────────────
    const handleSignOut = async () => {
        try {
            const kaheRefreshToken =
                localStorage.getItem('kaheRefreshToken') || localStorage.getItem('refreshToken');
            if (kaheRefreshToken) {
                await Models.auth.logOut({ refresh: kaheRefreshToken }).catch(() => null);
            }
        } catch (error) {
            console.log('Logout error:', error);
        } finally {
            localStorage.clear();
            dispatch(resetAll());
            router.replace('/auth/signin');
        }
    };

    if (state.isLoading) {
        return (
            <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
                <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#39854a] border-t-transparent" />
                <span className="text-xs font-bold text-gray-500">Loading user profile...</span>
            </div>
        );
    }

    const user = state.user || {};
    const fullName =
        user.name ||
        `${capitalizeFLetter(user.first_name || '')} ${user.last_name || ''}`.trim() ||
        user.username ||
        'Staff User';
    const userRole = capitalizeFLetter(user.role_name || user.role || 'Staff');
    const initials = getNameInitials(fullName);
    const isActive = typeof user.active === 'boolean' ? user.active : true;

    return (
        <div className="min-h-screen bg-[#f8fafc] dark:bg-[#060818] p-4 lg:p-6 space-y-6">
            <Head>
                <title>{fullName} · Staff Profile · KAHE CRM</title>
            </Head>

            {/* 1. TOP HERO / BANNER CARD */}
            <div className="relative overflow-hidden rounded-2xl bg-white shadow-sm border border-gray-100 dark:border-gray-800 dark:bg-[#0e1726]">
                {/* Background Banner */}
                {/* <div className="h-32 sm:h-44 w-full bg-gradient-to-r from-[#143d1f] via-[#236836] to-[#39854a] relative">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.15),transparent_60%)]" />
                    <div className="absolute top-4 right-4 flex items-center gap-2">
                        <span className="rounded-full bg-white/20 backdrop-blur-md px-3 py-1 text-[11px] font-extrabold text-white flex items-center gap-1.5 shadow-xs">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>KAHE Admissions 2027–28</span>
                        </span>
                    </div>
                </div> */}

                {/* Profile Identity Bar */}
                <div className="px-5 py-5 sm:px-8">
                    <div className="flex flex-col sm:flex-row  justify-between gap-4 ">
                        {/* Avatar & Basic Info */}
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                            {/* Avatar */}
                            <div className="relative">
                                <div className="flex h-12 w-12 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-[#39854a] text-3xl font-black text-white shadow-xl ring-4 ring-white dark:ring-[#0e1726]">
                                    {initials.toUpperCase()}
                                </div>
                                {/* <span className="absolute bottom-1 right-1 h-4 w-4 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0e1726]" title="Active Now" /> */}
                            </div>

                            {/* Titles */}
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                                        {fullName}
                                    </h1>
                                    <span className="rounded-md bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-[#2e7d32] dark:bg-emerald-950 dark:text-emerald-300">
                                        {userRole}
                                    </span>
                                </div>
                                <p className="text-xs sm:text-sm font-semibold text-gray-500 dark:text-gray-400">
                                    {user.designation || '—'} ·{' '}
                                    <span className="text-gray-400 dark:text-gray-500">
                                        {user.employeeId || `#${user.id || '—'}`}
                                    </span>
                                </p>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-2.5 pt-2 sm:pt-0">
                            <button
                                type="button"
                                onClick={handleOpenEdit}
                                className="btn-action-solid cursor-pointer inline-flex items-center gap-2"
                            >
                                <Edit3 className="w-4 h-4" />
                                <span>Edit Profile</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleSignOut}
                                title="Sign Out"
                                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/50 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100 hover:text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300 dark:hover:bg-red-950/40 cursor-pointer"
                            >
                                <LogOut className="w-4 h-4" />
                                <span className="hidden sm:inline">Sign Out</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. PROFILE OVERVIEW & ACCOUNT SUMMARY */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left 2 Cols: Personal & Department Details */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Contact Information Card */}
                        <div className="overview-panel space-y-4">
                            <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100 dark:border-gray-800">
                                <span className="h-4 w-1 rounded-full bg-[#39854a]" />
                                <h2 className="text-sm font-extrabold text-gray-900 dark:text-white">
                                    Official Contact Details
                                </h2>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="flex items-start gap-3 p-3.5 rounded-xl border border-gray-100 bg-[#f8fafc] dark:border-gray-800 dark:bg-[#121e32]">
                                    <Mail className="w-4 h-4 text-[#39854a] mt-0.5" />
                                    <div>
                                        <p className="text-[11px] font-semibold text-gray-400">Official Email</p>
                                        <p className="text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-200 break-all">
                                            {user.email || '—'}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3 p-3.5 rounded-xl border border-gray-100 bg-[#f8fafc] dark:border-gray-800 dark:bg-[#121e32]">
                                    <Phone className="w-4 h-4 text-[#39854a] mt-0.5" />
                                    <div>
                                        <p className="text-[11px] font-semibold text-gray-400">Direct Contact Number</p>
                                        <p className="text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-200">
                                            {user.phone || user.phone_number || '—'}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3 p-3.5 rounded-xl border border-gray-100 bg-[#f8fafc] dark:border-gray-800 dark:bg-[#121e32]">
                                    <Briefcase className="w-4 h-4 text-[#39854a] mt-0.5" />
                                    <div>
                                        <p className="text-[11px] font-semibold text-gray-400">Designation</p>
                                        <p className="text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-200">
                                            {user.designation || '—'}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3 p-3.5 rounded-xl border border-gray-100 bg-[#f8fafc] dark:border-gray-800 dark:bg-[#121e32]">
                                    <Building2 className="w-4 h-4 text-[#39854a] mt-0.5" />
                                    <div>
                                        <p className="text-[11px] font-semibold text-gray-400">Department</p>
                                        <p className="text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-200">
                                            {user.department || '—'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Admissions Responsibilities */}
                        {/* <div className="overview-panel space-y-4">
                            <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100 dark:border-gray-800">
                                <span className="h-4 w-1 rounded-full bg-[#39854a]" />
                                <h2 className="text-sm font-extrabold text-gray-900 dark:text-white">
                                    Assigned Admissions Scopes & Permissions
                                </h2>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <div className="flex items-center gap-2.5 p-3 rounded-xl border border-emerald-100 bg-emerald-50/40 dark:border-emerald-950 dark:bg-emerald-950/20">
                                    <CheckCircle2 className="w-4 h-4 text-[#39854a] shrink-0" />
                                    <span className="font-bold text-gray-800 dark:text-gray-200">
                                        Student Contacts & Lead Ingestion
                                    </span>
                                </div>

                                <div className="flex items-center gap-2.5 p-3 rounded-xl border border-emerald-100 bg-emerald-50/40 dark:border-emerald-950 dark:bg-emerald-950/20">
                                    <CheckCircle2 className="w-4 h-4 text-[#39854a] shrink-0" />
                                    <span className="font-bold text-gray-800 dark:text-gray-200">
                                        Telecalling Outreach & Callback Logging
                                    </span>
                                </div>

                                <div className="flex items-center gap-2.5 p-3 rounded-xl border border-emerald-100 bg-emerald-50/40 dark:border-emerald-950 dark:bg-emerald-950/20">
                                    <CheckCircle2 className="w-4 h-4 text-[#39854a] shrink-0" />
                                    <span className="font-bold text-gray-800 dark:text-gray-200">
                                        Counselling Queue & Student Assessment
                                    </span>
                                </div>

                                <div className="flex items-center gap-2.5 p-3 rounded-xl border border-emerald-100 bg-emerald-50/40 dark:border-emerald-950 dark:bg-emerald-950/20">
                                    <CheckCircle2 className="w-4 h-4 text-[#39854a] shrink-0" />
                                    <span className="font-bold text-gray-800 dark:text-gray-200">
                                        Academic Year 2027–28 Master Configurations
                                    </span>
                                </div>
                            </div>
                        </div> */}
                    </div>

                    {/* Right Col: Account & Employee Info Card */}
                    <div className="space-y-6">
                        <div className="overview-panel space-y-4">
                            <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100 dark:border-gray-800">
                                <span className="h-4 w-1 rounded-full bg-[#39854a]" />
                                <h2 className="text-sm font-extrabold text-gray-900 dark:text-white">
                                    Staff Account Summary
                                </h2>
                            </div>

                            <div className="space-y-3 text-xs">
                                <div className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                    <span className="text-gray-500 dark:text-gray-400 font-medium">Employee ID</span>
                                    <span className="font-bold text-gray-800 dark:text-white">
                                        {user.employeeId || `#${user.id || '—'}`}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                    <span className="text-gray-500 dark:text-gray-400 font-medium">Role</span>
                                    <span className="font-bold text-gray-800 dark:text-white">{userRole}</span>
                                </div>

                                <div className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                    <span className="text-gray-500 dark:text-gray-400 font-medium">Created On</span>
                                    <span className="font-bold text-gray-800 dark:text-white">
                                        {formatProfileDate(user.createdAt)}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                    <span className="text-gray-500 dark:text-gray-400 font-medium">Last Login</span>
                                    <span className="font-bold text-gray-800 dark:text-white">
                                        {formatProfileDate(user.lastLoginAt, true)}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between py-1.5">
                                    <span className="text-gray-500 dark:text-gray-400 font-medium">Account Status</span>
                                    <span
                                        className={`inline-flex items-center gap-1 font-bold ${
                                            isActive
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : 'text-red-600 dark:text-red-400'
                                        }`}
                                    >
                                        <span
                                            className={`h-1.5 w-1.5 rounded-full ${
                                                isActive ? 'bg-emerald-500' : 'bg-red-500'
                                            }`}
                                        />
                                        {isActive ? 'Active' : 'Inactive'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Quick Action Box */}
                        {/* <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4 dark:border-emerald-950 dark:bg-emerald-950/20 text-xs space-y-2">
                            <p className="font-bold text-[#1e5429] dark:text-emerald-300">
                                Karpagam Admissions CRM 2.0
                            </p>
                            <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                                Need higher role privileges or CRM master permissions? Contact your admissions super administrator.
                            </p>
                        </div> */}
                    </div>
                </div>

            {/* 3. EDIT PROFILE MODAL */}
            {state.isOpenEditModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl dark:bg-[#0e1726] border border-gray-100 dark:border-gray-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-gray-100 p-5 dark:border-gray-800 bg-[#f8fafc] dark:bg-[#121e32]">
                            <div>
                                <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                                    Edit Staff Profile
                                </h3>
                                <p className="text-xs text-gray-400 mt-0.5">
                                    Update your name, contact phone, and campus location.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleCloseEdit}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200 transition"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Modal Form */}
                        <form onSubmit={handleUpdateProfile} className="p-5 space-y-4">
                            <TextInput
                                title="Full Name"
                                required
                                value={state.formData.name}
                                onChange={(val: any) =>
                                    setState({
                                        formData: {
                                            ...state.formData,
                                            name: typeof val === 'object' && val !== null ? val.target?.value : val,
                                        },
                                        profileErrors: { ...state.profileErrors, name: '' },
                                    })
                                }
                                placeholder="e.g. Dr. Karthikeyan S"
                                error={state.profileErrors?.name}
                            />

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <TextInput
                                    title="Official Email"
                                    required
                                    type="email"
                                    value={state.formData.email}
                                    onChange={(val: any) =>
                                        setState({
                                            formData: {
                                                ...state.formData,
                                                email: typeof val === 'object' && val !== null ? val.target?.value : val,
                                            },
                                            profileErrors: { ...state.profileErrors, email: '' },
                                        })
                                    }
                                    placeholder="name@karpagam.edu.in"
                                    error={state.profileErrors?.email}
                                />

                                <TextInput
                                    title="Phone Number"
                                    value={state.formData.phone}
                                    onChange={(val: any) =>
                                        setState({
                                            formData: {
                                                ...state.formData,
                                                phone: typeof val === 'object' && val !== null ? val.target?.value : val,
                                            },
                                            profileErrors: { ...state.profileErrors, phone: '' },
                                        })
                                    }
                                    placeholder="9842200001"
                                    error={state.profileErrors?.phone}
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <TextInput
                                    title="Designation"
                                    value={state.formData.designation}
                                    onChange={(val: any) =>
                                        setState({
                                            formData: {
                                                ...state.formData,
                                                designation: typeof val === 'object' && val !== null ? val.target?.value : val,
                                            },
                                        })
                                    }
                                    placeholder="e.g. Admissions Head"
                                />

                                <TextInput
                                    title="Department"
                                    value={state.formData.department}
                                    onChange={(val: any) =>
                                        setState({
                                            formData: {
                                                ...state.formData,
                                                department: typeof val === 'object' && val !== null ? val.target?.value : val,
                                            },
                                        })
                                    }
                                    placeholder="e.g. Admissions Office"
                                />
                            </div>

                            {/* Modal Footer */}
                            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={handleCloseEdit}
                                    className="px-4 py-2 text-xs font-bold text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-white transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={state.isSubmittingProfile}
                                    className="btn-action-solid cursor-pointer disabled:opacity-50"
                                >
                                    {state.isSubmittingProfile ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PrivateRouter(UserProfilePage);
