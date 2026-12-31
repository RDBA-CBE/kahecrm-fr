import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import BlankLayout from '@/components/Layouts/BlankLayout';

const PrivacyPolicyPage = () => {
    return (
        <>
            <Head>
                <title>Privacy Policy - KAHE Admissions CRM</title>
            </Head>

            <main className="min-h-screen bg-white text-gray-700 dark:bg-[#060818] dark:text-gray-300">
                {/* Header Section */}
                <section className="border-b border-gray-200 dark:border-gray-800">
                    <div className="mx-auto max-w-5xl px-6 py-6 md:py-10 text-center">
                        <h1 className="text-2xl md:text-4xl font-bold text-gray-900 dark:text-white">
                            Privacy Policy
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
                                    This Privacy Policy explains how KAHE Admissions CRM collects, uses, stores, and
                                    protects personal and academic information processed on behalf of the Karpagam Group
                                    of Institutions (including KAHE, KCE, KIT, KCP, KNC, KFMSR, and KSA).
                                </p>
                                <p>
                                    The portal is an internal admissions management platform operated by authorized
                                    institutional staff and service administrators to coordinate student enquiries,
                                    counselling, verification, and official admissions outreach.
                                </p>
                            </div>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                2. Information We Collect
                            </h2>
                            <p className="mb-3">
                                Depending on how the portal is used during the admissions lifecycle, the following
                                categories of data may be recorded:
                            </p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>
                                    <strong>Student &amp; Parent Contact Details:</strong> Student name, mobile number,
                                    email address, date of birth, gender, residential address, country, state, district,
                                    city, and parent or guardian contact information.
                                </li>
                                <li>
                                    <strong>Academic &amp; Enquiry Records:</strong> Qualification level (10th, 12th/HSC,
                                    UG, PG, Diploma), school or college, board/university, marks or cut-off scores,
                                    preferred institution, stream, degree level, course interest, enquiry source, and
                                    admission stage history.
                                </li>
                                <li>
                                    <strong>Uploaded Documents:</strong> Academic certificates, mark sheets, application
                                    details, and supporting verification files uploaded during admission processing.
                                </li>
                                <li>
                                    <strong>Communication &amp; Interaction Logs:</strong> Telecaller and counsellor call
                                    attempts, call outcomes, follow-up schedules, counselling remarks, WhatsApp chat and
                                    broadcast delivery statuses, and email correspondence.
                                </li>
                                <li>
                                    <strong>Staff Account &amp; Audit Data:</strong> Institutional staff name, employee
                                    ID, email, phone, department, role permissions, login timestamps, and activity logs.
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                3. How We Use Information
                            </h2>
                            <p className="mb-3">
                                Information collected through KAHE Admissions CRM is used strictly for legitimate
                                educational admissions and administrative purposes, including:
                            </p>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>
                                    Managing and tracking student enquiries across stages from initial outreach through
                                    counselling, application submission, and verified admission.
                                </li>
                                <li>
                                    Assigning leads to authorized telecallers and counsellors and scheduling timely
                                    follow-ups and counselling appointments.
                                </li>
                                <li>
                                    Validating bulk spreadsheet imports, identifying duplicate or sibling records, and
                                    maintaining clean enquiry records.
                                </li>
                                <li>
                                    Sending official admissions updates, brochures, fee/counselling notifications, and
                                    follow-up messages via WhatsApp and email.
                                </li>
                                <li>
                                    Generating internal admissions dashboards, performance analytics, compliance reports,
                                    and audit trails.
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                4. WhatsApp &amp; Email Communications
                            </h2>
                            <div className="space-y-2">
                                <p>
                                    Admissions communications sent through the portal may utilize approved WhatsApp
                                    Business / WATI templates, direct 1-to-1 WhatsApp replies within active customer
                                    service windows, and institutional SMTP/email services.
                                </p>
                                <p>
                                    Delivery status indicators, template usage, and student opt-in status are logged so
                                    staff only contact eligible recipients and respect opt-out preferences.
                                </p>
                            </div>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                5. Data Sharing &amp; Confidentiality
                            </h2>
                            <div className="space-y-2">
                                <p>
                                    Student, parent, and staff records are never sold or rented to third parties. Data is
                                    accessible only to authorized personnel within the Karpagam Group of Institutions in
                                    accordance with their assigned role (Admin, Telecaller, or Counsellor).
                                </p>
                                <p>
                                    Data may be transmitted to trusted technical infrastructure and messaging providers
                                    (such as cloud hosting, WATI/WhatsApp Cloud API, and institutional email servers)
                                    solely as needed to deliver CRM functionality, or when required by applicable law or
                                    regulatory authorities.
                                </p>
                            </div>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                6. Data Security &amp; Access Controls
                            </h2>
                            <ul className="list-disc pl-6 space-y-2">
                                <li>
                                    Portal access is authenticated via token-based login with role-based access control
                                    and scoped contact visibility.
                                </li>
                                <li>
                                    All data transfers between the browser and CRM services occur over encrypted HTTPS
                                    connections.
                                </li>
                                <li>
                                    Administrative actions, stage updates, assignments, and exports are recorded in
                                    system activity logs to support accountability and prevent unauthorized access.
                                </li>
                                <li>
                                    Authorized users must protect their credentials, avoid exporting sensitive lists onto
                                    unsecured devices, and report suspected unauthorized access immediately.
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                7. Data Retention
                            </h2>
                            <p>
                                Student enquiry records, uploaded admission documents, communication histories, and
                                audit logs are retained for as long as needed for admissions processing, academic-year
                                reporting, institutional record-keeping, and compliance with applicable educational or
                                legal requirements in India.
                            </p>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                8. Correction, Opt-Out &amp; Contact Rights
                            </h2>
                            <div className="space-y-2">
                                <p>
                                    Prospective students and parents may request updates or corrections to inaccurate
                                    contact or academic details, or request to stop receiving promotional admissions
                                    messages, by contacting the Admissions Office or replying through official channels.
                                </p>
                                <p>
                                    Staff users seeking account updates, password resets, or role adjustments may contact
                                    their Institutional CRM Administrator.
                                </p>
                                <p>
                                    To request account deletion, submit your email, phone number, and reason on the{' '}
                                    <Link href="/account-delete" className="font-medium text-[#246b45] hover:underline dark:text-emerald-400">
                                        Delete Account
                                    </Link>{' '}
                                    page. After the request is submitted, an admin will review it and update you.
                                </p>
                            </div>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                9. Changes to This Privacy Policy
                            </h2>
                            <p>
                                We may update this Privacy Policy periodically to reflect operational, technical, or
                                regulatory updates. Any revisions will be posted on this page with an updated effective
                                date.
                            </p>
                        </div>

                        <div>
                            <h2 className="text-lg md:text-xl font-semibold text-black dark:text-white mb-3">
                                10. Governing Law &amp; Jurisdiction
                            </h2>
                            <p>
                                This Privacy Policy is governed by the applicable laws of India, including the
                                Information Technology Act, 2000 and applicable data protection regulations, subject to
                                the jurisdiction of the courts in Coimbatore, Tamil Nadu.
                            </p>
                        </div>

                        {/* About Note */}
                        <div className="border-t border-gray-200 dark:border-gray-800 pt-6 space-y-3 text-gray-600 dark:text-gray-400">
                            <p>
                                The Karpagam Group of Institutions is committed to safeguarding the privacy and
                                integrity of student, parent, and staff information throughout the admissions process.
                            </p>
                            <p>
                                For privacy questions or data correction requests, please contact the Karpagam
                                Institutions Central Admissions Office, Pollachi Main Road, Coimbatore.
                            </p>
                        </div>

                        <div className="pt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500 dark:text-gray-400">
                            <span>© {new Date().getFullYear()}. Repute All rights reserved.</span>
                            <div className="flex items-center gap-4">
                                <Link
                                    href="/terms-and-conditions"
                                    className="font-medium text-[#246b45] hover:underline dark:text-emerald-400"
                                >
                                    Terms &amp; Conditions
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

PrivacyPolicyPage.getLayout = (page: React.ReactElement) => {
    return <BlankLayout>{page}</BlankLayout>;
};

export default PrivacyPolicyPage;
