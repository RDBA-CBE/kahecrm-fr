import React, { useEffect, useMemo, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { PrivateRouter } from '@/utils/imports.utils';
import Models from '@/imports/models.import';
import StudentActivityHistory from '@/components/KAHE/StudentActivityHistory';
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';
import { Failure, getActiveAcademicYearId, getActiveAcademicYearLabel } from '@/utils/functions.utils';

const FILTER_KEYS = ['date_preset', 'date_from', 'date_to', 'role', 'staff_id'];

const StudentActivityHistoryPage = () => {
    const router = useRouter();
    const [items, setItems] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [contact, setContact] = useState<ContactDetailData | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    const filters = useMemo(() => {
        const body: Record<string, string> = {};
        FILTER_KEYS.forEach((key) => {
            const value = router.query[key];
            const single = Array.isArray(value) ? value[0] : value;
            if (single) body[key] = single;
        });
        return JSON.stringify(body);
    }, [router.query]);

    useEffect(() => {
        if (!router.isReady) return;
        let cancelled = false;
        setLoading(true);
        Models.report
            .dashboard(JSON.parse(filters))
            .then((res: any) => {
                if (cancelled) return;
                const payload = res?.data ?? res ?? {};
                setItems(Array.isArray(payload?.studentActivityHistory) ? payload.studentActivityHistory : []);
            })
            .catch((error: any) => {
                if (cancelled) return;
                setItems([]);
                Failure(typeof error === 'string' ? error : 'Unable to load student activity history.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [router.isReady, filters, reloadKey]);

    const handleViewContact = (row: any) => {
        setContact({
            id: row.id,
            studentName: row.student_name || 'Student',
            recordNumber: row.record_number || row.enquiry_id || '—',
            statusBadge: 'New',
            academicYear: getActiveAcademicYearLabel() || undefined,
            academicYearId: getActiveAcademicYearId(),
        });
    };

    return (
        <div className="main-page">
            <Head>
                <title>Student Activity History - KAHE CRM</title>
            </Head>

            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <div className="flex items-center gap-2">
                        <h1 className="page-title">Student Activity History</h1>
                        {loading && <Loader2 className="h-4 w-4 animate-spin text-dgreen" />}
                    </div>
                    <p className="page-subtitle">All updates made on student contacts by the team</p>
                </div>
                <button type="button" onClick={() => router.push('/own_dashboard')} className="btn-action-outline">
                    <ArrowLeft />
                    <span>Back to Dashboard</span>
                </button>
            </div>

            {loading && items.length === 0 ? (
                <div className="overview-panel body-text flex min-h-[240px] items-center justify-center gap-2 text-secondary">
                    <Loader2 className="h-5 w-5 animate-spin text-dgreen" />
                    Loading activity history...
                </div>
            ) : (
                <StudentActivityHistory items={items} onViewContact={handleViewContact} showAll />
            )}

            <ContactDetailSidebar
                open={Boolean(contact)}
                onClose={() => setContact(null)}
                contact={contact}
                mode="admin"
                onEditContact={() => {
                    if (contact?.id) router.push(`/contacts/edit_contact/${contact.id}`);
                }}
                onContactUpdated={() => setReloadKey((k) => k + 1)}
            />
        </div>
    );
};

export default PrivateRouter(StudentActivityHistoryPage);
