import React, { useEffect } from 'react';
import Link from 'next/link';
import { useDispatch } from 'react-redux';
import { useRouter } from 'next/router';
import BlankLayout from '@/components/Layouts/BlankLayout';
import IconLoader from '@/components/Icon/IconLoader';
import { capitalizeFLetter, Failure, Success, useSetState } from '@/utils/functions.utils';
import Models from '@/imports/models.import';
import { loginValidation } from '@/utils/validation.utils';
import { setPageTitle } from '@/store/themeConfigSlice';

const LoginBoxed = () => {
    const dispatch = useDispatch();
    const router = useRouter();

    const [state, setState] = useSetState({
        loading: false,
        error: {} as Record<string, string>,
        email: '',
        password: '',
        showPassword: false,
    });

    useEffect(() => {
        dispatch(setPageTitle('Sign In - KAHE Admissions CRM'));
        // Clean any saved email so field always starts blank
        localStorage.removeItem('crmRememberedEmail');
    }, [dispatch]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setState({
            [e.target.name]: e.target.value,
            error: { ...state.error, [e.target.name]: '' },
        });
    };

    const submitForm = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setState({ loading: true, error: {} });

            const trimmedEmail = (state.email || '').trim().toLowerCase();
            const trimmedPassword = (state.password || '').trim();

            const body = {
                email: trimmedEmail,
                password: trimmedPassword,
            };

            await loginValidation.validate(body, { abortEarly: false });

            const res: any = await Models.auth.login(body);


            const { user, accessToken, refreshToken } = res.data;

            if (accessToken) {
                localStorage.setItem('kaheToken', accessToken);
            }
            if (refreshToken) {
                localStorage.setItem('kaheRefreshToken', refreshToken);
            }
            if (user) {
                localStorage.setItem('crmUser', JSON.stringify(user));
            }

            const roleToStore = String(user?.role || 'admin').toLowerCase();
            localStorage.setItem('role', roleToStore);
            localStorage.setItem('crmRole', roleToStore);

            // Load academic years and persist the active/current year
            try {
                const yearRes: any = await Models.masters.academic_year_list(1);
                const years = yearRes?.data ?? yearRes?.results ?? [];
                const activeYear =
                    (Array.isArray(years) ? years : []).find(
                        (y: any) => y?.isCurrent === true || y?.is_current === true || y?.active === true
                    ) || years?.[0] || null;
                if (activeYear) {
                    const normalizedYear = {
                        ...activeYear,
                        id: activeYear.id,
                        label:
                            activeYear.label ||
                            activeYear.year_name ||
                            activeYear.name ||
                            (activeYear.id != null ? `AY #${activeYear.id}` : undefined),
                    };
                    localStorage.setItem('activeAcademicYear', JSON.stringify(normalizedYear));
                } else {
                    localStorage.removeItem('activeAcademicYear');
                }
            } catch (yearErr) {
                console.log('academic_year_list error:', yearErr);
            }

            setState({ loading: false, error: {} });
            Success(res.message || `Login successful as ${capitalizeFLetter(roleToStore)}`);

            if (roleToStore === 'counsellor') {
                router.replace('/counsellor/dashboard');
            } else if (roleToStore === 'telecaller') {
                router.replace('/telecaller/dashboard');
            } else {
                router.replace('/own_dashboard');
            }
        } catch (error: any) {
            console.log('Login error:', error);
            if (error?.inner && Array.isArray(error.inner) && error.inner.length > 0) {
                const validationErrors: Record<string, string> = {};
                error.inner.forEach((err: any) => {
                    if (err.path) {
                        validationErrors[err.path] = String(err.message || '').replace(/^ValidationError:\s*/i, '');
                    }
                });
                setState({ error: validationErrors, loading: false });
                const firstMsg = String(error.inner[0]?.message || '').replace(/^ValidationError:\s*/i, '');
                if (firstMsg) {
                    Failure(capitalizeFLetter(firstMsg));
                }
            } else {
                setState({ loading: false });
                const errMsg =
                    error?.response?.data?.error ||
                    error?.response?.data?.detail ||
                    error?.response?.data?.message ||
                    error?.error ||
                    error?.errors?.[0] ||
                    (typeof error === 'string' ? error : error?.message);
                const cleanMsg = errMsg
                    ? String(errMsg).replace(/^ValidationError:\s*/i, '').trim()
                    : '';
                Failure(
                    cleanMsg
                        ? capitalizeFLetter(cleanMsg)
                        : 'Authentication failed. Please verify your credentials.'
                );
            }
        }

    };

    return (
        <div className="min-h-screen w-full bg-[#f8fafc] text-gray-800 antialiased flex flex-col justify-center items-center px-4 py-8 sm:py-12 dark:bg-[#060818] dark:text-gray-200">
            <div className="w-full max-w-[480px] flex flex-col items-center">
                {/* Form Card */}
                <div className="w-full flex items-center justify-center flex-col rounded-3xl border border-gray-200/90 bg-white p-6 shadow-[0_10px_35px_rgba(0,0,0,0.06)] sm:p-8 dark:border-gray-800 dark:bg-[#0e1726]">
                    {/* Brand Logo */}
                    <div className="mb-4 flex h-[90px] w-full max-w-[280px] items-center justify-center p-2">
                        <img
                            src="/assets/images/logo.png"
                            alt="Karpagam Institutions Logo"
                            className="max-h-full max-w-full object-contain"
                            onError={(e: any) => {
                                e.currentTarget.style.display = 'none';
                                if (e.currentTarget.nextElementSibling) {
                                    e.currentTarget.nextElementSibling.style.display = 'flex';
                                }
                            }}
                        />
                        <div className="hidden flex-col items-center text-center">
                            <span className="text-xl font-black text-[#1e5429] dark:text-emerald-400">KAHE ADMISSIONS</span>
                            <span className="text-[11px] font-semibold text-gray-500">Admissions CRM 2.0</span>
                        </div>
                    </div>

                    <div className="text-center mb-6">
                        <h2 className="text-xl font-black text-gray-900 dark:text-white">Admissions Portal Sign In</h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            Access your role-specific dashboard & student pipeline
                        </p>
                    </div>

                    <form onSubmit={submitForm} className="space-y-4 w-full">
                        {/* Institutional Email ID */}
                        <div>
                            <label htmlFor="email" className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                                Institutional Email ID
                            </label>
                            <div className={`flex items-center rounded-xl border bg-white px-3 py-2.5 transition focus-within:border-[#39854a] focus-within:ring-1 focus-within:ring-[#39854a] dark:bg-[#121e32] ${state.error?.email ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'}`}>
                                <span className="mr-2.5 shrink-0 text-gray-400">
                                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <rect width="20" height="16" x="2" y="4" rx="2" />
                                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                                    </svg>
                                </span>
                                <input
                                    id="email"
                                    name="email"
                                    type="text"
                                    placeholder="Enter your email ID"
                                    className="w-full bg-transparent text-xs sm:text-sm text-gray-800 placeholder-gray-400 outline-none border-0 p-0 focus:ring-0 dark:text-white dark:placeholder-gray-500"
                                    value={state.email}
                                    onChange={handleChange}
                                />
                            </div>
                            {state.error?.email && <div className="mt-1 text-xs font-medium text-red-500">{state.error.email}</div>}
                        </div>

                        {/* Password */}
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label htmlFor="password" className="text-xs font-bold text-gray-700 dark:text-gray-300">
                                    Password
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setState({ showPassword: !state.showPassword })}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#39854a] hover:text-[#2f6f3e] transition cursor-pointer select-none"
                                >
                                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        {state.showPassword ? (
                                            <>
                                                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                                <line x1="1" y1="1" x2="23" y2="23" />
                                            </>
                                        ) : (
                                            <>
                                                <circle cx="12" cy="12" r="3" />
                                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                            </>
                                        )}
                                    </svg>
                                    <span>{state.showPassword ? 'Hide' : 'Show'}</span>
                                </button>
                            </div>
                            <div className={`flex items-center rounded-xl border bg-white px-3 py-2.5 transition focus-within:border-[#39854a] focus-within:ring-1 focus-within:ring-[#39854a] dark:bg-[#121e32] ${state.error?.password ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'}`}>
                                <span className="mr-2.5 shrink-0 text-gray-400">
                                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                    </svg>
                                </span>
                                <input
                                    id="password"
                                    name="password"
                                    type={state.showPassword ? 'text' : 'password'}
                                    placeholder="Enter your password"
                                    className="w-full bg-transparent text-xs sm:text-sm text-gray-800 placeholder-gray-400 outline-none border-0 p-0 focus:ring-0 dark:text-white dark:placeholder-gray-500"
                                    value={state.password}
                                    onChange={handleChange}
                                />
                            </div>
                            {state.error?.password && <div className="mt-1 text-xs font-medium text-red-500">{state.error.password}</div>}
                        </div>

                        {/* Forgot Password Link */}
                        {/* <div className="flex items-center justify-end pt-1">
                            <Link
                                href="/auth/forgot-password"
                                className="text-xs font-semibold text-[#39854a] hover:underline"
                            >
                                Forgot Password?
                            </Link>
                        </div> */}

                        {/* Submit Button */}
                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={state.loading}
                                className="btn-brand w-full !rounded-xl !py-3 text-base font-bold tracking-wide text-white transition-all shadow-[0_4px_14px_rgba(57,133,74,0.35)] hover:shadow-[0_6px_20px_rgba(57,133,74,0.45)] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {state.loading ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <IconLoader className="h-4 w-4 animate-spin" />
                                        Signing in...
                                    </span>
                                ) : (
                                    <span className="flex items-center justify-center gap-2">
                                        Sign In
                                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                            <line x1="5" y1="12" x2="19" y2="12" />
                                            <polyline points="12 5 19 12 12 19" />
                                        </svg>
                                    </span>
                                )}
                            </button>
                        </div>
                    </form>

                    {/* <p className="mt-5 text-center text-xs text-gray-500 dark:text-gray-400">
                        By signing in, you agree to the{' '}
                        <Link
                            href="/terms-and-conditions"
                            className="font-semibold text-[#39854a] hover:underline dark:text-emerald-400"
                        >
                            Terms &amp; Conditions
                        </Link>
                        .
                    </p> */}
                </div>
            </div>
        </div>
    );
};

LoginBoxed.getLayout = (page: any) => {
    return <BlankLayout>{page}</BlankLayout>;
};

export default LoginBoxed;
