import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import BlankLayout from '@/components/Layouts/BlankLayout';
import IconLoader from '@/components/Icon/IconLoader';
import { Failure, Success, useSetState } from '@/utils/functions.utils';
import { accountDeleteValidation } from '@/utils/validation.utils';

const AccountDeletePage = () => {
    const [state, setState] = useSetState({
        loading: false,
        submitted: false,
        error: {} as Record<string, string>,
        email: '',
        phone: '',
        reason: '',
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setState({
            [e.target.name]: e.target.value,
            error: { ...state.error, [e.target.name]: '' },
        });
    };

    const submitForm = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setState({ loading: true, error: {} });

            const body = {
                email: (state.email || '').trim().toLowerCase(),
                phone: (state.phone || '').trim(),
                reason: (state.reason || '').trim(),
            };

            await accountDeleteValidation.validate(body, { abortEarly: false });

            setState({
                loading: false,
                submitted: true,
                email: body.email,
                phone: body.phone,
                reason: body.reason,
            });
            Success('Request submitted successfully. Admin will update you.');
        } catch (error: any) {
            if (error?.inner && Array.isArray(error.inner) && error.inner.length > 0) {
                const validationErrors: Record<string, string> = {};
                error.inner.forEach((err: any) => {
                    if (err.path) {
                        validationErrors[err.path] = String(err.message || '').replace(/^ValidationError:\s*/i, '');
                    }
                });
                setState({ error: validationErrors, loading: false });
                const firstMsg = String(error.inner[0]?.message || '').replace(/^ValidationError:\s*/i, '');
                if (firstMsg) Failure(firstMsg);
            } else {
                setState({ loading: false });
                Failure('Unable to submit your request. Please try again.');
            }
        }
    };

    return (
        <>
            <Head>
                <title>Delete Account - KAHE Admissions CRM</title>
            </Head>

            <main className="min-h-screen bg-white text-gray-700 dark:bg-[#060818] dark:text-gray-300">
                <section className="border-b border-gray-200 dark:border-gray-800">
                    <div className="mx-auto max-w-5xl px-6 py-6 text-center md:py-10">
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white md:text-4xl">
                            Delete Account
                        </h1>
                        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                            Request account deletion for KAHE Admissions CRM
                        </p>
                    </div>
                </section>

                <section className="mx-auto max-w-5xl px-6 py-8 text-[15px] leading-relaxed md:py-14">
                    <div className="space-y-8">
                        <div>
                            <h2 className="mb-3 text-lg font-semibold text-black dark:text-white md:text-xl">
                                Submit a deletion request
                            </h2>
                            <p>
                                Enter your email, phone number, and reason. After you submit, the request is sent for
                                admin review. An admin will update you after reviewing the request.
                            </p>
                        </div>

                        {state.submitted ? (
                            <div className="space-y-4">
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                                    Request submitted successfully. Admin will update you.
                                </div>
                                <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600 dark:border-gray-700 dark:bg-[#121e32] dark:text-gray-300">
                                    <p>
                                        <span className="font-semibold text-gray-800 dark:text-white">Email:</span> {state.email}
                                    </p>
                                    <p className="mt-1">
                                        <span className="font-semibold text-gray-800 dark:text-white">Phone:</span> {state.phone}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <form onSubmit={submitForm} className="max-w-xl space-y-5" noValidate>
                                <div>
                                    <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-gray-800 dark:text-gray-200">
                                        Email
                                    </label>
                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        placeholder="Enter your email"
                                        className={`w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#39854a] focus:ring-1 focus:ring-[#39854a] dark:bg-[#121e32] dark:text-white dark:placeholder:text-gray-500 ${
                                            state.error?.email ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                                        }`}
                                        value={state.email}
                                        onChange={handleChange}
                                    />
                                    {state.error?.email && <div className="mt-1 text-xs font-medium text-red-500">{state.error.email}</div>}
                                </div>

                                <div>
                                    <label htmlFor="phone" className="mb-1.5 block text-sm font-semibold text-gray-800 dark:text-gray-200">
                                        Phone Number
                                    </label>
                                    <input
                                        id="phone"
                                        name="phone"
                                        type="tel"
                                        inputMode="numeric"
                                        placeholder="Enter your phone number"
                                        className={`w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#39854a] focus:ring-1 focus:ring-[#39854a] dark:bg-[#121e32] dark:text-white dark:placeholder:text-gray-500 ${
                                            state.error?.phone ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                                        }`}
                                        value={state.phone}
                                        onChange={handleChange}
                                    />
                                    {state.error?.phone && <div className="mt-1 text-xs font-medium text-red-500">{state.error.phone}</div>}
                                </div>

                                <div>
                                    <label htmlFor="reason" className="mb-1.5 block text-sm font-semibold text-gray-800 dark:text-gray-200">
                                        Reason
                                    </label>
                                    <textarea
                                        id="reason"
                                        name="reason"
                                        rows={4}
                                        placeholder="Enter the reason for deleting your account"
                                        className={`w-full resize-none rounded-xl border bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#39854a] focus:ring-1 focus:ring-[#39854a] dark:bg-[#121e32] dark:text-white dark:placeholder:text-gray-500 ${
                                            state.error?.reason ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                                        }`}
                                        value={state.reason}
                                        onChange={handleChange}
                                    />
                                    {state.error?.reason && <div className="mt-1 text-xs font-medium text-red-500">{state.error.reason}</div>}
                                </div>

                                <button
                                    type="submit"
                                    disabled={state.loading}
                                    className="btn-brand inline-flex cursor-pointer items-center justify-center !rounded-xl !px-6 !py-3 text-sm font-bold tracking-wide text-white disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {state.loading ? (
                                        <span className="flex items-center justify-center gap-2">
                                            <IconLoader className="h-4 w-4 animate-spin" />
                                            Submitting...
                                        </span>
                                    ) : (
                                        <span>Submit Request</span>
                                    )}
                                </button>
                            </form>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-4 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
                            <span>© {new Date().getFullYear()}. Repute All rights reserved.</span>
                            <div className="flex items-center gap-4">
                                <Link
                                    href="/privacy-policy"
                                    className="font-medium text-[#246b45] hover:underline dark:text-emerald-400"
                                >
                                    Privacy Policy
                                </Link>
                                <Link
                                    href="/terms-and-conditions"
                                    className="font-medium text-[#246b45] hover:underline dark:text-emerald-400"
                                >
                                    Terms &amp; Conditions
                                </Link>
                                <Link
                                    href="/auth/signin"
                                    className="font-medium text-[#246b45] hover:underline dark:text-emerald-400"
                                >
                                    Back to Sign In
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>
            </main>
        </>
    );
};

AccountDeletePage.getLayout = (page: React.ReactElement) => {
    return <BlankLayout>{page}</BlankLayout>;
};

export default AccountDeletePage;
