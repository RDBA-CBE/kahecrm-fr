import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import BlankLayout from '@/components/Layouts/BlankLayout';

const TermsAndConditionsPage = () => {
    return (
        <>
            <Head>
                <title>Terms &amp; Conditions - KAHE Admissions CRM</title>
            </Head>

            <main className="min-h-screen bg-white text-gray-700 dark:bg-[#060818] dark:text-gray-300">
                {/* Header Section */}
                <section className="border-b border-gray-200 dark:border-gray-800">
                    <div className="mx-auto max-w-5xl px-6 py-6 md:py-10 text-center">
                        <h1 className="text-2xl md:text-4xl font-bold text-gray-900 dark:text-white">
                            Terms &amp; Conditions
                        </h1>
                        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                            Effective date: December 2026
                        </p>
                    </div>
                </section>

                {/* Content Section */}
                <section className="mx-auto max-w-5xl px-6 py-8 md:py-14 leading-relaxed text-[15px]">
                    <div className="space-y-8">
                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                1. Introduction
                            </h2>
                            <div className="space-y-2">
                                <p>
                                    Welcome to KAHE Admissions CRM. These Terms and Conditions govern your access to and
                                    use of the KAHE Admissions CRM portal operated for the Karpagam Group of Institutions.
                                    By accessing or using the platform, you agree to comply with and be bound by these
                                    terms.
                                </p>
                                <p>
                                    If you do not agree with these Terms and Conditions, you should not access or use the
                                    portal.
                                </p>
                            </div>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                2. Use of the Platform
                            </h2>
                            <div className="space-y-2">
                                <p>
                                    KAHE Admissions CRM provides an internal admissions management platform connecting
                                    authorized staff across participating Karpagam Institutions (including KAHE, KCE, KIT,
                                    KCP, KNC, KFMSR, and KSA) to manage student enquiries, bulk imports, assignments,
                                    telecalling, counselling queues, scheduled follow-ups, document verification,
                                    WhatsApp and email communications, reports, and master data.
                                </p>
                                <p>
                                    Users agree to use the platform only for lawful, authorized admission-related purposes
                                    and in a manner consistent with these terms.
                                </p>
                            </div>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                3. User Accounts and Access
                            </h2>
                            <div className="space-y-2">
                                <p>
                                    Access to the platform is provisioned by authorized Administrators using an
                                    institutional email ID and password with role-based access (Admin, Telecaller, or
                                    Counsellor) and assigned permissions.
                                </p>
                                <p>
                                    Users are responsible for maintaining the confidentiality of their login credentials
                                    and for all activities conducted under their account.
                                </p>
                                <p>
                                    The Institution reserves the right to modify permissions, suspend, or deactivate
                                    accounts that violate these terms, share credentials, or misuse the platform.
                                </p>
                            </div>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                4. Responsibilities of Telecallers &amp; Counsellors
                            </h2>
                            <p className="mb-3">
                                Telecallers and Counsellors using the KAHE Admissions CRM portal agree to:
                            </p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>
                                    Record accurate and truthful student details, call outcomes, counselling notes, and
                                    scheduled follow-ups.
                                </li>
                                <li>
                                    Verify potential duplicate or sibling matches carefully before creating or approving
                                    contact records.
                                </li>
                                <li>
                                    Handle uploaded student documents and personal information strictly for admission
                                    purposes and avoid sharing them outside official channels.
                                </li>
                                <li>
                                    Communicate professionally and refrain from misleading, harassing, or unauthorized
                                    outreach.
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                5. Responsibilities of Administrators
                            </h2>
                            <p className="mb-3">
                                Administrators managing the KAHE Admissions CRM portal agree to:
                            </p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>
                                    Maintain accurate master data including institutions, courses, academic years,
                                    admission stages, call outcomes, lead sources, and message templates.
                                </li>
                                <li>
                                    Assign appropriate user roles, permissions, and workflow notification rules and review
                                    deactivated accounts promptly.
                                </li>
                                <li>
                                    Review final admission verifications, sibling approvals, and bulk import batches
                                    responsibly in accordance with institutional norms.
                                </li>
                                <li>
                                    Monitor operational compliance and protect the confidentiality of student and staff
                                    records.
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                6. Student Data, Bulk Imports &amp; Communications
                            </h2>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>
                                    Spreadsheet imports (CSV/Excel) must contain lawfully obtained enquiry data and must
                                    be reviewed during batch validation before committing to live records.
                                </li>
                                <li>
                                    WhatsApp messages, approved templates (including WATI broadcasts), and emails must be
                                    sent only for official admissions communication using approved content and in
                                    compliance with applicable telecom, opt-out, and messaging policies.
                                </li>
                                <li>
                                    Student, parent, academic, and document data obtained through the platform must be
                                    kept confidential and used solely for institutional admissions purposes.
                                </li>
                                <li>
                                    Missing contact details updated through quick prompts must reflect accurate information
                                    provided by the student or parent.
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                7. Reports, Exports &amp; Audit Logs
                            </h2>
                            <div className="space-y-2">
                                <p>
                                    Dashboards, analytics, and exported files (such as CSV, Excel, or PDF reports) are
                                    intended strictly for internal institutional review and must not be uploaded to
                                    unauthorized locations or shared externally.
                                </p>
                                <p>
                                    The platform maintains an Activity &amp; Audit Log recording staff actions, timestamps,
                                    and record changes for accountability and compliance. Users consent to this logging by
                                    using the platform.
                                </p>
                            </div>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                8. Intellectual Property
                            </h2>
                            <div className="space-y-2">
                                <p>
                                    All software, interface design, and platform technology of KAHE Admissions CRM are the
                                    property of Repute or its licensors and are protected by applicable intellectual
                                    property laws. Institutional names, logos, brochures, and admission records belong to
                                    the Karpagam Group of Institutions.
                                </p>
                                <p>
                                    Users may not reproduce, distribute, modify, or use any content from the platform
                                    without prior written permission.
                                </p>
                            </div>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                9. Prohibited Activities
                            </h2>
                            <p className="mb-3">Users shall not:</p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>Use the platform for fraudulent, spam, or unlawful activities.</li>
                                <li>Upload or distribute harmful software, viruses, or malicious code.</li>
                                <li>
                                    Attempt to gain unauthorized access to the platform, APIs, audit logs, or other user
                                    accounts.
                                </li>
                                <li>
                                    Fabricate enquiries, falsify admission stages, export data without authorization, or
                                    disrupt the service.
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                10. Limitation of Liability
                            </h2>
                            <div className="space-y-2">
                                <p>
                                    KAHE Admissions CRM serves as an internal management tool to facilitate admissions
                                    outreach and tracking. Pipeline stages, enquiries, or messages sent through the portal
                                    do not guarantee admission, seat allocation, or scholarship approval until formally
                                    verified and approved by the respective institution.
                                </p>
                                <p>
                                    The Institution and Repute shall not be held liable for delivery delays or outages
                                    caused by third-party services (such as WhatsApp/WATI, Meta, or email servers) or for
                                    unauthorized actions resulting from misuse of user credentials.
                                </p>
                            </div>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                11. Termination &amp; Modifications
                            </h2>
                            <div className="space-y-2">
                                <p>
                                    The Institution reserves the right to suspend or terminate user access to the platform
                                    at any time if there is a violation of these Terms and Conditions or misuse of the
                                    service.
                                </p>
                                <p>
                                    These Terms and Conditions may be updated or modified at any time. Updated terms will
                                    be published on this page, and continued use of the portal indicates acceptance of the
                                    revised terms.
                                </p>
                            </div>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                12. Governing Law
                            </h2>
                            <p>
                                These Terms and Conditions shall be governed by and interpreted in accordance with the
                                applicable laws of India, subject to the jurisdiction of the courts in Coimbatore, Tamil
                                Nadu.
                            </p>
                        </div>

                        {/* About Note */}
                        <div className="border-t border-gray-200 dark:border-gray-800 pt-6 space-y-3 text-gray-600 dark:text-gray-400">
                            <p>
                                The Karpagam Group of Institutions is committed to providing quality higher education
                                across engineering, technology, arts and science, pharmacy, nursing, architecture, and
                                medical disciplines through transparent and student-focused admissions processes.
                            </p>
                            <p>
                                KAHE Admissions CRM is a centralized platform designed to help authorized admissions
                                teams manage enquiries, follow-ups, counselling, communication, and verification
                                efficiently while safeguarding student data.
                            </p>
                        </div>

                        <div className="pt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500 dark:text-gray-400">
                            <span>© {new Date().getFullYear()}. Repute All rights reserved.</span>
                            <div className="flex items-center gap-4">
                                <Link
                                    href="/privacy-policy"
                                    className="font-medium text-[#246b45] hover:underline dark:text-emerald-400"
                                >
                                    Privacy Policy
                                </Link>
                                <Link
                                    href="/account-delete"
                                    className="font-medium text-[#246b45] hover:underline dark:text-emerald-400"
                                >
                                    Delete Account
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

TermsAndConditionsPage.getLayout = (page: React.ReactElement) => {
    return <BlankLayout>{page}</BlankLayout>;
};

export default TermsAndConditionsPage;
