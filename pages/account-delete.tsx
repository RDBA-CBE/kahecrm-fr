import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import * as Yup from 'yup';
import { CheckCircle2, Trash2 } from 'lucide-react';
import BlankLayout from '@/components/Layouts/BlankLayout';
import TextInput from '@/components/TextInput';
import TextArea from '@/components/TextArea';
import { Failure, Success, useSetState } from '@/utils/functions.utils';

const accountDeleteValidation = Yup.object().shape({
    email: Yup.string()
        .trim()
        .required('Please enter your email address')
        .email('Please enter a valid email address'),
    phone: Yup.string()
        .trim()
        .required('Please enter your phone number')
        .test('valid-phone', 'Please enter a valid 10-digit phone number', (val) => {
            if (!val) return false;
            const digits = val.replace(/\D/g, '');
            return digits.length >= 10 && digits.length <= 15;
        }),
    reason: Yup.string()
        .trim()
        .required('Please enter a reason for account deletion')
        .min(10, 'Reason must be at least 10 characters'),
});

const AccountDeletePage = () => {
    const [state, setState] = useSetState({
        email: '',
        phone: '',
        reason: '',
        error: {} as Record<string, string>,
        submitted: false,
        submittedEmail: '',
        submittedPhone: '',
    });

    const handleFieldChange = (field: 'email' | 'phone' | 'reason', value: string) => {
        setState({
            [field]: value,
            error: { ...state.error, [field]: '' },
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const payload = {
                email: state.email.trim(),
                phone: state.phone.trim(),
                reason: state.reason.trim(),
            };

            await accountDeleteValidation.validate(payload, { abortEarly: false });

            setState({
                error: {},
                submitted: true,
                submittedEmail: payload.email,
                submittedPhone: payload.phone,
            });
            Success('Your account deletion request has been sent to the Admin.');
        } catch (err: any) {
            if (err?.inner && Array.isArray(err.inner)) {
                const validationErrors: Record<string, string> = {};
                err.inner.forEach((item: any) => {
                    if (item?.path && !validationErrors[item.path]) {
                        validationErrors[item.path] = item.message;
                    }
                });
                setState({ error: validationErrors });
                if (err.inner[0]?.message) {
                    Failure(err.inner[0].message);
                }
            } else {
                Failure('Please check the entered details and try again.');
            }
        }
    };

    const handleReset = () => {
        setState({
            email: '',
            phone: '',
            reason: '',
            error: {},
            submitted: false,
            submittedEmail: '',
            submittedPhone: '',
        });
    };

    return (
        <>
            <Head>
                <title>Account Delete - KAHE Admissions CRM</title>
            </Head>

            <div className="min-h-screen w-full bg-[#f8fafc] text-gray-800 antialiased flex flex-col justify-center items-center px-4 py-8 sm:py-12 dark:bg-[#060818] dark:text-gray-200">
                <div className="w-full max-w-[500px] flex flex-col items-center">
                    <div className="w-full rounded-3xl border border-gray-200/90 bg-white p-6 shadow-[0_10px_35px_rgba(0,0,0,0.06)] sm:p-8 dark:border-gray-800 dark:bg-[#0e1726]">
                        {/* Brand Logo */}
                        <div className="mb-4 flex h-[80px] w-full items-center justify-center p-2">
                            <img
                                src="/assets/images/logo.png"
                                alt="Karpagam Institutions Logo"
                                className="max-h-full max-w-[260px] object-contain"
                                onError={(e: any) => {
                                    e.currentTarget.style.display = 'none';
                                    if (e.currentTarget.nextElementSibling) {
                                        e.currentTarget.nextElementSibling.style.display = 'flex';
                                    }
                                }}
                            />
                            <div className="hidden flex-col items-center text-center">
                                <span className="text-xl font-black text-[#1e5429] dark:text-emerald-400">
                                    KAHE ADMISSIONS
                                </span>
                                <span className="text-[11px] font-semibold text-gray-500">
                                    Admissions CRM 2.0
                                </span>
                            </div>
                        </div>

                        {state.submitted ? (
                            <div className="text-center py-4 space-y-4">
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-[#246b45] dark:bg-emerald-950/40 dark:text-emerald-400">
                                    <CheckCircle2 className="h-8 w-8" />
                                </div>
                                <div>
                                    <h1 className="text-xl font-black text-gray-900 dark:text-white">
                                        Request Sent to Admin
                                    </h1>
                                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                                        Your account deletion request has been submitted successfully and
                                        sent to the Admin for review and processing.
                                    </p>
                                </div>

                                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-left text-xs text-gray-700 space-y-1 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-gray-300">
                                    <div>
                                        <span className="font-semibold">Email:</span> {state.submittedEmail}
                                    </div>
                                    <div>
                                        <span className="font-semibold">Phone:</span> {state.submittedPhone}
                                    </div>
                                    <div>
                                        <span className="font-semibold">Status:</span> Sent to Admin
                                    </div>
                                </div>

                                <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                                    <Link
                                        href="/auth/signin"
                                        className="btn-brand w-full sm:w-auto !rounded-xl !px-5 !py-2.5 text-sm font-bold text-white text-center"
                                    >
                                        Back to Sign In
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={handleReset}
                                        className="w-full sm:w-auto rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                                    >
                                        Submit Another Request
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="text-center mb-6">
                                    <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                                        <Trash2 className="h-5 w-5" />
                                    </div>
                                    <h1 className="text-xl font-black text-gray-900 dark:text-white">
                                        Account Delete Request
                                    </h1>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                        Enter your registered email, phone number, and reason to send an
                                        account deletion request to the Admin.
                                    </p>
                                </div>

                                <form className="space-y-4 text-xs" onSubmit={handleSubmit} noValidate>
                                    <TextInput
                                        title="Email Address"
                                        name="email"
                                        type="email"
                                        value={state.email}
                                        onChange={(val: string) => handleFieldChange('email', val)}
                                        placeholder="Enter your email address"
                                        error={state.error.email}
                                        required
                                    />

                                    <TextInput
                                        title="Phone Number"
                                        name="phone"
                                        type="tel"
                                        value={state.phone}
                                        onChange={(val: string) => handleFieldChange('phone', val)}
                                        placeholder="Enter your 10-digit phone number"
                                        error={state.error.phone}
                                        required
                                    />

                                    <TextArea
                                        title="Reason"
                                        name="reason"
                                        rows={4}
                                        value={state.reason}
                                        onChange={(val: string) => handleFieldChange('reason', val)}
                                        placeholder="Please explain why you want to delete your account (minimum 10 characters)"
                                        error={state.error.reason}
                                        required
                                    />

                                    <button
                                        type="submit"
                                        className="btn-brand w-full !rounded-xl !py-3 text-sm font-bold tracking-wide text-white transition-all shadow-[0_4px_14px_rgba(57,133,74,0.35)] hover:shadow-[0_6px_20px_rgba(57,133,74,0.45)] cursor-pointer"
                                    >
                                        Submit Delete Request
                                    </button>
                                </form>

                                <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-center text-xs text-gray-500 dark:text-gray-400">
                                    <Link
                                        href="/auth/signin"
                                        className="font-medium text-[#246b45] hover:underline dark:text-emerald-400"
                                    >
                                        Back to Sign In
                                    </Link>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
};

AccountDeletePage.getLayout = (page: React.ReactElement) => {
    return <BlankLayout>{page}</BlankLayout>;
};

export default AccountDeletePage;
