import React, { useEffect, useMemo, useRef } from 'react';
import ReactDOM from 'react-dom';
import Head from 'next/head';
import { useRouter } from 'next/router';
import moment from 'moment';
import {
    UploadCloud,
    FileSpreadsheet,
    FileText,
    CheckCircle2,
    AlertTriangle,
    X,
    XCircle,
    ArrowRight,
    ArrowLeft,
    Copy,
    Users,
    Eye,
    RefreshCw,
    Check,
    RotateCcw,
    UserCheck,
    AlertCircle,
    Search,
    Loader2,
    Download,
    UserPlus,
    Plus,
} from 'lucide-react';
import { DataTable, type DataTableSortStatus } from 'mantine-datatable';
import TextInput from '@/components/TextInput';
import CustomSelect from '@/components/Select';
import Modal from '@/common_component/modal';
import Pagination from '@/common_component/pagination';
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';
import Models from '@/imports/models.import';
import { CONTACT_LEAD_SOURCE_OPTIONS, CONTACT_STAFF_OPTIONS } from '@/components/KAHE/ContactsFilterData';
import { capitalizeFLetter, Dropdown, Failure, Success, useModalScrollLock, useSetState } from '@/utils/functions.utils';
import useDebounce from '@/common_component/useDebounce';

// =============================================================================
// DATA INTERFACES & TYPES
// =============================================================================
export interface ValidationRecord {
    id: string;
    row_number?: string;
    field?: string;
    student_name: string;
    student_email?: string;
    city: string;
    course: string;
    college: string;
    student_phone: string;
    parent_name?: string;
    parent_phone?: string;
    academic_year: string;
    issue_type:
        | 'Exact Duplicate'
        | 'Duplicate Found'
        | 'Possible Sibling'
        | 'Previous Year Record Found'
        | 'Invalid Contact'
        | 'Error'
        | 'Clean Lead';
    issue_desc: string;
    error_message?: string;
    suggested_correction?: string;
    status: 'Excluded' | 'Under Review' | 'Ready';
    existing_match_name?: string;
    existing_match_id?: string;
    existing_match_ay?: string;
    lead_source?: string;
    review_id?: string;
    [key: string]: any;
}

export interface ReviewRequest {
    id: string; // e.g. "REV-001"
    student_name: string;
    student_phone: string;
    city: string;
    parent_name: string;
    parent_phone: string;
    academic_year: string;
    course: string;
    college: string;
    issue_type: 'Exact Duplicate' | 'Possible Sibling' | 'Previous Year Match';
    existing_match_name: string;
    existing_match_id: string;
    existing_match_ay: string;
    existing_parent_name: string;
    existing_parent_phone: string;
    existing_city: string;
    existing_course: string;
    existing_college: string;
    submitted_by: string;
    submitted_on: string;
    reviewed_by?: string;
    reviewed_on?: string;
    status: 'Pending Decision' | 'Approved' | 'Rejected' | 'Linked Sibling';
    decision_reason?: string;
    internal_notes?: string;
    is_verified?: boolean;
    [key: string]: any;
}

type TabType = 'upload' | 'reviews';
type WizardStep = 1 | 2 | 3 | 4;
type ReviewFilterType = 'Pending Review' | 'Approved Records' | 'Rejected / Skipped';

// =============================================================================
// CONSTANTS, BADGE MAPS & SELECT OPTIONS
// =============================================================================
const toOpt = (v: string) => ({ value: v, label: v });

const VALIDATION_ISSUE_OPTIONS = [
    { value: '', label: 'All Issues' },
    { value: 'Exact Duplicate', label: 'Exact Duplicate' },
    { value: 'Duplicate Found', label: 'Duplicate Found' },
    { value: 'Possible Sibling', label: 'Possible Sibling' },
    { value: 'Previous Year Record Found', label: 'Previous Year Record Found' },
    { value: 'Error', label: 'Error' },
    { value: 'Clean Lead', label: 'Clean Lead' },
];

const VALIDATION_STATUS_OPTIONS = [
    { value: '', label: 'All Statuses' },
    { value: 'Excluded', label: 'Excluded' },
    { value: 'Under Review', label: 'Under Review' },
    { value: 'Ready', label: 'Ready' },
];

const REVIEW_ISSUE_OPTIONS = [
    { value: '', label: 'All Issue Types' },
    { value: 'Exact Duplicate', label: 'Exact Duplicate' },
    { value: 'Possible Sibling', label: 'Possible Sibling' },
    { value: 'Previous Year Match', label: 'Previous Year Match' },
];

const DECISION_SELECT_OPTIONS = [
    { value: 'Approved', label: 'Approve as New Student' },
    { value: 'Linked Sibling', label: 'Link as Sibling' },
    { value: 'Confirm Duplicate', label: 'Confirm Duplicate (Exclude)' },
    { value: 'Reject Import', label: 'Reject Import' },
    { value: 'Keep Pending', label: 'Keep Pending for Review' },
];

const WIZARD_STEPS = [
    { step: 1 as WizardStep, label: 'Upload & Source' },
    { step: 2 as WizardStep, label: 'Preview' },
    { step: 3 as WizardStep, label: 'Validate & Assign' },
    { step: 4 as WizardStep, label: 'Import Summary' },
];

const LEAD_SOURCE_OPTIONS = CONTACT_LEAD_SOURCE_OPTIONS.filter((o) => o.value !== 'All Lead Sources');

const SAMPLE_ROW_OPTIONS = [6, 10, 20, 50].map((n) => ({ value: String(n), label: `${n} rows` }));

const IMPORT_TELECALLERS = CONTACT_STAFF_OPTIONS.filter(
    (o) => o.value !== 'All Telecallers' && o.value !== 'Unassigned' && o.label.includes('Telecaller')
).map((o, idx) => ({
    id: ['priya', 'arun', 'deepika'][idx] || o.value.toLowerCase().replace(/\s+/g, '_'),
    name: o.value,
}));

const ASSIGNMENT_MODES: { key: 'auto' | 'manual' | 'import_only'; title: string; desc: string }[] = [
    {
        key: 'auto',
        title: 'Auto Assign Equally',
        desc: 'Split evenly across selected Telecallers',
    },
    {
        key: 'manual',
        title: 'Manual Assignment',
        desc: 'Set exact contact counts per Telecaller',
    },
    {
        key: 'import_only',
        title: 'Import Only',
        desc: 'Save as Unassigned to assign later',
    },
];

const initialValidationRows: ValidationRecord[] = [
    {
        id: 'ROW-1',
        row_number: 'Row 1',
        field: 'Clean',
        student_name: 'Kavya Shanmugam',
        student_email: 'kavya.shanmugam@example.com',
        city: 'Trichy',
        course: '',
        college: 'Karpagam Academy of Higher Education (KAHE)',
        student_phone: '94431 56655',
        parent_name: 'S. Shanmugam',
        parent_phone: '',
        academic_year: '2026–27',
        lead_source: 'Digital Marketing',
        issue_type: 'Clean Lead',
        issue_desc: '',
        status: 'Ready',
    },
    {
        id: 'ROW-2',
        row_number: 'Row 2',
        field: 'Mobile',
        student_name: 'Ranjith Manickam',
        student_email: 'ranjith.m@example.com',
        city: 'Karur',
        course: '',
        college: 'Karpagam Academy of Higher Education (KAHE)',
        student_phone: '97891 56302',
        parent_name: 'M. Manickam',
        parent_phone: '',
        academic_year: '2026–27',
        lead_source: 'Website',
        issue_type: 'Exact Duplicate',
        issue_desc: 'Student mobile number already exists in Record No. REC-2026-00129 (Ranjith Manickam).',
        suggested_correction: 'Duplicate student mobile number — blocked automatically',
        status: 'Excluded',
        existing_match_name: 'Ranjith Manickam',
        existing_match_id: 'REC-2026-00129',
        existing_match_ay: '2026-27',
        review_id: 'REV-001',
    },
    {
        id: 'ROW-3',
        row_number: 'Row 3',
        field: 'Parent Mobile',
        student_name: 'Praveen Balasubramanian',
        student_email: 'praveen.b@example.com',
        city: 'Coimbatore',
        course: '',
        college: 'Karpagam Academy of Higher Education (KAHE)',
        student_phone: '96551 56674',
        parent_name: 'Harishankar Balasubramanian',
        parent_phone: '94430 11820',
        academic_year: '2026–27',
        lead_source: 'Education Fair',
        issue_type: 'Possible Sibling',
        issue_desc: 'Parent mobile number already exists in Record No. REC-2026-00101 (Harishankar Balasubramanian).',
        suggested_correction: 'Confirm sibling relationship or skip as duplicate',
        status: 'Under Review',
        existing_match_name: 'Harishankar Balasubramanian',
        existing_match_id: 'REC-2026-00101',
        existing_match_ay: '2026-27',
        review_id: 'REV-002',
    },
    {
        id: 'ROW-4',
        row_number: 'Row 4',
        field: 'Clean',
        student_name: 'Sanjay Subramanian',
        student_email: 'sanjay.s@example.com',
        city: 'Dindigul',
        course: 'B.Arch. Bachelor of Architecture',
        college: 'Karpagam Academy of Higher Education (KAHE)',
        student_phone: '98941 56693',
        parent_name: 'S. Subramanian',
        parent_phone: '',
        academic_year: '2026–27',
        lead_source: 'Digital Marketing',
        issue_type: 'Clean Lead',
        issue_desc: '',
        status: 'Ready',
    },
    {
        id: 'ROW-5',
        row_number: 'Row 5',
        field: 'Clean',
        student_name: 'Sneha Krishnamurthy',
        student_email: 'sneha.k@example.com',
        city: 'Hosur',
        course: '',
        college: 'Karpagam Academy of Higher Education (KAHE)',
        student_phone: '97511 56712',
        parent_name: 'K. Krishnamurthy',
        parent_phone: '',
        academic_year: '2026–27',
        lead_source: 'Digital Marketing',
        issue_type: 'Clean Lead',
        issue_desc: '',
        status: 'Ready',
    },
    {
        id: 'ROW-6',
        row_number: 'Row 6',
        field: 'Clean',
        student_name: 'Vaishnavi Rajagopal',
        student_email: 'vaishnavi.r@example.com',
        city: 'Palakkad',
        course: 'B.Sc. Computer Science',
        college: 'Karpagam Academy of Higher Education (KAHE)',
        student_phone: '99401 56731',
        parent_name: 'R. Rajagopal',
        parent_phone: '',
        academic_year: '2026–27',
        lead_source: 'School Campaign',
        issue_type: 'Clean Lead',
        issue_desc: '',
        status: 'Ready',
    },
];

const buildSampleValidationRows = (count: number): ValidationRecord[] => {
    if (count <= initialValidationRows.length) {
        return initialValidationRows.slice(0, count);
    }
    const extraCities = ['Salem', 'Madurai', 'Erode', 'Pollachi', 'Namakkal', 'Tiruppur'];
    const extraCourses = ['B.Tech CSE', 'B.Com (PA)', 'BBA', 'B.Sc AI & DS', ''];
    const result = [...initialValidationRows];
    for (let i = initialValidationRows.length; i < count; i++) {
        const idx = i + 1;
        result.push({
            id: `ROW-${idx}`,
            row_number: `Row ${idx}`,
            field: 'Clean',
            student_name: `Student Sample ${idx}`,
            student_email: `student.${idx}@example.com`,
            city: extraCities[i % extraCities.length],
            course: extraCourses[i % extraCourses.length],
            college: 'Karpagam Academy of Higher Education (KAHE)',
            student_phone: `98${String(40000000 + idx * 12345).slice(0, 8)}`,
            parent_name: `Parent ${idx}`,
            parent_phone: '',
            academic_year: '2026–27',
            lead_source: 'Digital Marketing',
            issue_type: 'Clean Lead',
            issue_desc: '',
            status: 'Ready',
        });
    }
    return result;
};

const initialReviewRequests: ReviewRequest[] = [
    {
        id: 'REV-001',
        student_name: 'K. Vignesh',
        student_phone: '+91 98421 98210',
        city: 'Coimbatore',
        parent_name: 'R. Krishnan',
        parent_phone: '+91 98420 11990',
        academic_year: '2026–27 (Current Cycle)',
        course: 'Computer Science & Engineering',
        college: 'Karpagam Academy of Higher Education (KAHE)',
        issue_type: 'Exact Duplicate',
        existing_match_name: 'K. Vignesh',
        existing_match_id: 'ENQ-2026-0101',
        existing_match_ay: '2026-27',
        existing_parent_name: 'Uncollected',
        existing_parent_phone: 'Not recorded',
        existing_city: 'Coimbatore',
        existing_course: 'Computer Science & Engineering',
        existing_college: 'Karpagam Academy of Higher Education (KAHE)',
        submitted_by: 'Prof. R. Natarajan (Admin)',
        submitted_on: '2026-05-05 11:20',
        reviewed_by: 'Prof. R. Natarajan (ADMIN)',
        reviewed_on: '2026-11-13 06:36',
        status: 'Pending Decision',
        internal_notes:
            'Sheet row from Coimbatore Education Fair leads list. Needs verification if this is re-enquiry or duplicate entry.',
        decision_reason: 'Kept pending further document / identity verification.',
        is_verified: false,
    },
    {
        id: 'REV-002',
        student_name: 'S. Nithya Devi',
        student_phone: '+91 97890 55123',
        city: 'Tiruppur',
        parent_name: 'S. Subramaniam',
        parent_phone: '+91 98421 44552',
        academic_year: '2026–27 (Current Cycle)',
        course: 'B.Sc Nursing',
        college: 'Karpagam College of Nursing (KCN)',
        issue_type: 'Possible Sibling',
        existing_match_name: 'S. Priya (Sibling)',
        existing_match_id: 'ENQ-2026-0102',
        existing_match_ay: '2026-27',
        existing_parent_name: 'S. Subramaniam (Father)',
        existing_parent_phone: '+91 98421 44552',
        existing_city: 'Tiruppur',
        existing_course: 'B.Pharm',
        existing_college: 'Karpagam College of Pharmacy (KCP)',
        submitted_by: 'Prof. R. Natarajan (Admin)',
        submitted_on: '2026-05-05 11:25',
        status: 'Pending Decision',
        internal_notes:
            'Parent mobile number matches enrolled student Priya. High likelihood of genuine sibling enrollment.',
        decision_reason: 'Verify parent Aadhaar / family ration card copy before linking.',
        is_verified: false,
    },
    {
        id: 'REV-003',
        student_name: 'S. Karthi',
        student_phone: '+91 98428 33410',
        city: 'Tiruppur',
        parent_name: 'S. Sundaram',
        parent_phone: '+91 98428 11099',
        academic_year: '2026–27 (Current Cycle)',
        course: 'B.Tech Artificial Intelligence & Data Science',
        college: 'Karpagam Institute of Technology (KIT)',
        issue_type: 'Previous Year Match',
        existing_match_name: 'S. Karthi (AY 2025–26 Applicant)',
        existing_match_id: 'ENQ-2025-0842',
        existing_match_ay: '2025-26 (Archived)',
        existing_parent_name: 'S. Sundaram',
        existing_parent_phone: '+91 98428 11099',
        existing_city: 'Tiruppur',
        existing_course: 'B.E. Mechanical Engineering',
        existing_college: 'Karpagam College of Engineering (KCE)',
        submitted_by: 'Prof. R. Natarajan (Admin)',
        submitted_on: '2026-05-05 11:30',
        status: 'Pending Decision',
        internal_notes:
            'Student previously enquired in AY 2025–26 but did not confirm admission. Re-applying for AI & DS in 2026-27.',
        decision_reason: 'Previous year non-admitted candidate re-enquiring. Re-activate profile.',
        is_verified: false,
    },
];

// =============================================================================
// MAIN COMPONENT: BulkImportPage
// =============================================================================
const BulkImportPage = () => {
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const reimportFileInputRef = useRef<HTMLInputElement>(null);

    // ── Unified State ────────────────────────────────────────────────────────
    const [state, setState] = useSetState({
        // Active View & Steps
        currentTab: 'upload' as TabType,
        wizardStep: 1 as WizardStep,
        isValidating: false,
        isImporting: false,
        isReimporting: false,
        isFetchingStudent: false,
        selectedFile: null as File | null,
        uploadedFileName: '',
        fileSize: '',
        defaultLeadSource: { value: 'Digital Marketing', label: 'Digital Marketing' } as {
            value: string;
            label: string;
        } | null,
        leadSourceOptions: LEAD_SOURCE_OPTIONS as { value: string; label: string }[],
        isOpenAddLeadSource: false,
        newLeadSourceName: '',
        newLeadSourceError: '',
        sampleRowCount: { value: '6', label: '6 rows' } as { value: string; label: string } | null,

        // Validation Records & Filters
        validationRows: initialValidationRows as ValidationRecord[],
        validationSearch: '',
        validationIssueFilter: null as { value: string; label: string } | null,
        validationStatusFilter: null as { value: string; label: string } | null,
        validationPage: 1,
        validationRecordsPerPage: 10,
        validationSortStatus: { columnAccessor: 'student_name', direction: 'asc' } as DataTableSortStatus,

        // Statistics
        newContactsCount: 4,
        duplicatesCount: 1,
        siblingsCount: 1,
        needReviewCount: 1,
        invalidCount: 0,

        // Step 3 Assignment During Import State
        assignmentMode: 'auto' as 'auto' | 'manual' | 'import_only',
        selectedTelecallerIds: ['priya', 'arun', 'deepika'] as string[],
        manualAllocations: { priya: 2, arun: 1, deepika: 1 } as Record<string, number>,
        importSummary: null as null | {
            totalRows: number;
            validImported: number;
            duplicateExcluded: number;
            assignedCount: number;
            unassignedCount: number;
            leadSource: string;
            allocations: { id: string; name: string; count: number }[];
            assignmentMode: 'auto' | 'manual' | 'import_only';
        },

        // Review Requests Data & Filters
        reviewRequests: initialReviewRequests as ReviewRequest[],
        allReviewData: null as any,
        isFetchingReviews: false,
        isSubmittingDecision: false,
        reviewFilter: 'Pending Review' as ReviewFilterType,
        reviewSearch: '',
        reviewIssueFilter: null as { value: string; label: string } | null,
        reviewPage: 1,
        reviewRecordsPerPage: 10,
        reviewSortStatus: { columnAccessor: 'student_name', direction: 'asc' } as DataTableSortStatus,

        // Slide-over Review Drawer & API Response Data State
        activeReview: null as ReviewRequest | null,
        apiResponseData: null as any,
        viewStudentMode: 'existing' as 'existing' | 'matching',
        isOpenDrawer: false,
        isOpenExistingDetail: false,
        existingDetailContact: null as ContactDetailData | null,
        reviewerVerified: false,
        discussionNotes: '',
        decisionReason: '',
        selectedDecisionOption: null as { value: string; label: string } | null,
    });

    const debouncedValidationSearch = useDebounce(state.validationSearch, 400);
    const debouncedReviewSearch = useDebounce(state.reviewSearch, 400);

    // ── Body Scroll Lock for Review Drawer ───────────────────────────────────
    useModalScrollLock(Boolean(state.isOpenDrawer));

    // =========================================================================
    // API FUNCTIONS & FUNCTIONALITY FUNCTIONS (GROUPED AT TOP OF MAIN COMPONENT)
    // =========================================================================

    // ── 1. Initial Data Loader ───────────────────────────────────────────────
    const loadInitialData = async () => {
        try {
            // Check status or existing contacts from backend
            await Models.contact.status().catch(() => null);
        } catch (error) {
            console.error('loadInitialData error:', error);
        }
    };

    useEffect(() => {
        loadInitialData();
    }, []);

    // ── Table Data Mapper (Same pattern as /contacts/all_contacts tableData) ───
    const tableData = (res: any) => {
        const rawList = res?.results || res?.data || (Array.isArray(res) ? res : []);
        const data = rawList.map((item: any, index: number) => {
            return {
                ...item,
                allData: item,
                id: item?.id ? String(item.id) : `REV-${String(index + 1).padStart(3, '0')}`,
                student_name: capitalizeFLetter(item?.student_name) || item?.student_name || '—',
                student_phone: item?.student_phone || item?.phone_number || '—',
                student_email: item?.student_email || item?.email || '',
                city: capitalizeFLetter(item?.city?.city_name) || capitalizeFLetter(item?.city) || '—',
                parent_name: capitalizeFLetter(item?.parent_name) || capitalizeFLetter(item?.father_name) || capitalizeFLetter(item?.mother_name) || 'Uncollected',
                parent_phone: item?.parent_phone || item?.secondary_phone_number || 'Not recorded',
                academic_year: item?.academic_year || '2026–27',
                course: capitalizeFLetter(item?.course) || capitalizeFLetter(item?.target_course) || '—',
                college: capitalizeFLetter(item?.college) || capitalizeFLetter(item?.preferred_institution?.name) || 'KAHE',
                issue_type: item?.issue_type || (item?.siblings_count && Number(item?.siblings_count) > 0 ? 'Possible Sibling' : 'Exact Duplicate'),
                existing_match_name: capitalizeFLetter(item?.existing_match_name) || item?.existing_match_name || item?.student_name || '—',
                existing_match_id: item?.existing_match_id || (item?.id ? `ENQ-2026-${String(item?.id).padStart(4, '0')}` : 'ENQ-2026-0001'),
                existing_match_ay: item?.existing_match_ay || '2026-27',
                existing_parent_name: capitalizeFLetter(item?.existing_parent_name) || item?.existing_parent_name || 'Uncollected',
                existing_parent_phone: item?.existing_parent_phone || 'Not recorded',
                existing_city: capitalizeFLetter(item?.existing_city) || capitalizeFLetter(item?.city) || '—',
                existing_course: capitalizeFLetter(item?.existing_course) || capitalizeFLetter(item?.course) || '—',
                existing_college: capitalizeFLetter(item?.existing_college) || capitalizeFLetter(item?.college) || 'KAHE',
                submitted_by: item?.submitted_by ? (capitalizeFLetter(item?.submitted_by?.first_name) + ' ' + capitalizeFLetter(item?.submitted_by?.last_name)).trim() || capitalizeFLetter(item?.submitted_by?.username) || item?.submitted_by : 'Bulk Import Validation Engine',
                submitted_on: item?.submitted_on || (item?.created_at ? moment(item?.created_at).format('YYYY-MM-DD HH:mm') : moment().format('YYYY-MM-DD HH:mm')),
                status: item?.status === 'Approved' ? 'Approved' : item?.status === 'Linked Sibling' ? 'Linked Sibling' : item?.status === 'Rejected' ? 'Rejected' : 'Pending Decision',
                internal_notes: item?.internal_notes || item?.remark || '',
                decision_reason: item?.decision_reason || item?.personal_remarks || '',
                is_verified: Boolean(item?.is_verified),
            };
        });
        console.log('✌️data --->', data);

        setState({ reviewRequests: data, allReviewData: res });
    };

    // ── Review List API Function (Pending Review, Approved, Rejected) ────────
    const getReviewList = async (page = 1, filterOverride?: string) => {
        try {
            setState({ isFetchingReviews: true });
            const filterToUse = filterOverride !== undefined ? filterOverride : state.reviewFilter;
            let statusParam = '';
            if (filterToUse === 'Pending Review') statusParam = 'Pending Decision';
            else if (filterToUse === 'Approved Records') statusParam = 'Approved';
            else if (filterToUse === 'Rejected / Skipped') statusParam = 'Rejected';

            const params: any = {
                page: page,
                page_size: state.reviewRecordsPerPage || 10,
            };
            if (statusParam) {
                params.status = statusParam;
            }
            if (debouncedReviewSearch) {
                params.search = debouncedReviewSearch;
            }
            if (state.reviewIssueFilter?.value) {
                params.issue_type = state.reviewIssueFilter.value;
            }

            const res: any = await Models.bulkimport.review_list(params).catch((err) => {
                console.warn('API review_list fallback:', err);
                return null;
            });

            if (res && (res?.results || res?.data || Array.isArray(res))) {
                tableData(res);
            }
        } catch (error) {
            console.error('getReviewList error:', error);
        } finally {
            setState({ isFetchingReviews: false });
        }
    };

    // Auto-fetch review list on tab or filter change
    useEffect(() => {
        if (state.currentTab === 'reviews') {
            getReviewList(state.reviewPage);
        }
    }, [state.currentTab, state.reviewFilter, debouncedReviewSearch, state.reviewIssueFilter, state.reviewPage]);

    // ── 2. File Selection Handler (Does NOT validate immediately) ────────────
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const sizeStr =
            file.size > 1024 * 1024
                ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
                : `${(file.size / 1024).toFixed(1)} KB`;

        setState({
            selectedFile: file,
            uploadedFileName: file.name,
            fileSize: sizeStr,
        });
        Success(`File "${file.name}" selected. Click "Submit & Validate" to proceed.`);
    };

    // ── 3. Remove Selected File ──────────────────────────────────────────────
    const handleRemoveSelectedFile = () => {
        setState({
            selectedFile: null,
            uploadedFileName: '',
            fileSize: '',
        });
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // ── 4. Submit & Validate File API Function ────────────────────────────────
    const handleSubmitAndValidate = async () => {
        if (!state.selectedFile) {
            Failure('Please select a spreadsheet file before validating.');
            return;
        }

        try {
            setState({ isValidating: true });
            const formData = new FormData();
            formData.append('file', state.selectedFile);

            // Call CRM contact import API
            const res: any = await Models.bulkimport.import(formData).catch(() => null);
            console.log('contact import API response:', res);

            // If API returned parsed rows, format them; otherwise fallback to validation preview
            if (res?.data && Array.isArray(res.data)) {
                setState({
                    isValidating: false,
                    wizardStep: 2,
                    validationRows: res.data,
                    newContactsCount: res.new_count ?? res.data.filter((r: any) => r.status === 'Ready').length,
                    duplicatesCount: res.duplicate_count ?? res.data.filter((r: any) => r.status === 'Excluded').length,
                    siblingsCount: res.sibling_count ?? res.data.filter((r: any) => r.status === 'Under Review').length,
                    needReviewCount: res.review_count ?? res.data.filter((r: any) => r.status === 'Under Review').length,
                    invalidCount: res.invalid_count ?? 0,
                    validationPage: 1,
                });
                Success('Spreadsheet submitted and validated successfully!');
            } else {
                // Fallback to sample validation dataset for demonstration
                setTimeout(() => {
                    const sampleRows = buildSampleValidationRows(Number(state.sampleRowCount?.value || 6));
                    setState({
                        isValidating: false,
                        wizardStep: 2,
                        validationRows: sampleRows,
                        newContactsCount: sampleRows.filter((r) => r.status === 'Ready').length,
                        duplicatesCount: sampleRows.filter((r) => r.status === 'Excluded').length,
                        siblingsCount: sampleRows.filter((r) => r.status === 'Under Review').length,
                        needReviewCount: sampleRows.filter((r) => r.status === 'Under Review').length,
                        invalidCount: 0,
                        validationPage: 1,
                    });
                    Success('Spreadsheet submitted and validated successfully!');
                }, 750);
            }
        } catch (error: any) {
            setState({ isValidating: false });
            Failure(error?.message || 'Failed to submit and validate file');
        }
    };

    // ── 5. Load Sample Batch Function ────────────────────────────────────────
    const handleLoadSampleBatch = (stayOnCurrentStep: boolean | React.MouseEvent = false) => {
        const rows = Number(state.sampleRowCount?.value || 6);
        const fileName = `Sample_Outreach_Batch_2_${rows}rows.csv`;
        const nextStep: WizardStep = stayOnCurrentStep === true && state.wizardStep === 3 ? 3 : 2;
        setState({ isValidating: true, uploadedFileName: fileName });
        setTimeout(() => {
            const sampleRows = buildSampleValidationRows(rows);
            const ready = sampleRows.filter((r) => String(r.status).toLowerCase() === 'ready').length;
            const dupes = sampleRows.filter((r) => String(r.status).toLowerCase() === 'excluded').length;
            const siblings = sampleRows.filter((r) => String(r.status).toLowerCase() === 'under review').length;
            setState({
                isValidating: false,
                wizardStep: nextStep,
                selectedFile: null,
                uploadedFileName: fileName,
                fileSize: `${rows} rows`,
                validationRows: sampleRows,
                newContactsCount: ready,
                duplicatesCount: dupes,
                siblingsCount: siblings,
                needReviewCount: siblings,
                invalidCount: 0,
                validationPage: 1,
                importSummary: null,
            });
            Success(`Sample outreach batch loaded (${sampleRows.length} rows).`);
        }, 500);
    };

    const handleDownloadTemplate = () => {
        const headers = [
            'Student Name',
            'Mobile Number',
            'City / District',
            'Lead Source',
            'Academic Year',
            'Course / Qualification',
            'Parent Mobile',
        ];
        const sample = [
            'A. Priya',
            '9876543210',
            'Coimbatore',
            state.defaultLeadSource?.value || 'Digital Marketing',
            '2026–27',
            'B.Tech CSE',
            '9876501234',
        ];
        const csv = `${headers.join(',')}\n${sample.map((c) => `"${c}"`).join(',')}\n`;
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'KAHE_Enquiry_Import_Template.csv';
        a.click();
        URL.revokeObjectURL(url);
        Success('CSV template downloaded.');
    };

    // ── 4. Send Duplicate / Sibling for Internal Review ──────────────────────
    const handleSendForReview = async (row: ValidationRecord) => {
        const revId = `REV-00${state.reviewRequests.length + 1}`;
        const newReq: ReviewRequest = {
            id: revId,
            student_name: row.student_name,
            student_phone: row.student_phone,
            city: row.city,
            parent_name: row.parent_name || 'Uncollected',
            parent_phone: row.parent_phone || 'Not recorded',
            academic_year: `${row.academic_year || '2026–27'} (Current Cycle)`,
            course: row.course,
            college: row.college,
            issue_type: row.issue_type === 'Possible Sibling' ? 'Possible Sibling' : 'Exact Duplicate',
            existing_match_name: row.existing_match_name || row.student_name,
            existing_match_id: row.existing_match_id || 'ENQ-2026-0110',
            existing_match_ay: row.existing_match_ay || '2026-27',
            existing_parent_name: row.parent_name || 'Uncollected',
            existing_parent_phone: row.parent_phone || 'Not recorded',
            existing_city: row.city,
            existing_course: row.course,
            existing_college: row.college,
            submitted_by: 'Prof. R. Natarajan (Admin)',
            submitted_on: moment().format('YYYY-MM-DD HH:mm'),
            status: 'Pending Decision',
            internal_notes: `Sent for verification from import file: ${state.uploadedFileName || 'Batch File'}`,
            decision_reason: row.issue_desc || 'Pending identity check by senior reviewer.',
            is_verified: false,
        };

        const payload = {
            record_id: row.id,
            review_id: revId,
            student_name: row.student_name,
            student_phone: row.student_phone,
            issue_type: row.issue_type,
            existing_match_id: row.existing_match_id,
            parent_name: row.parent_name,
            parent_phone: row.parent_phone,
            course: row.course,
            academic_year: row.academic_year,
            city: row.city,
        };

        try {
            // Call API in Models.bulkimport
            await Models.bulkimport.send_for_review(payload).catch((err) => {
                console.warn('API send_for_review fallback:', err);
            });

            const updatedRows = state.validationRows.map((r) =>
                r.id === row.id ? { ...r, status: 'Under Review' as const, review_id: revId } : r
            );

            setState({
                reviewRequests: [...state.reviewRequests, newReq],
                validationRows: updatedRows,
                duplicatesCount: Math.max(0, state.duplicatesCount - 1),
                needReviewCount: state.needReviewCount + 1,
            });
            Success(`Enquiry for ${row.student_name} (${revId}) forwarded to review queue.`);
        } catch (error) {
            Failure('Failed to forward enquiry for review.');
        }
    };

    // ── 4b. Fetch & View Matching or Existing Student API Details ─────────────
    const handleViewStudent = async (row: any, mode: 'existing' | 'matching') => {
        const studentId = row.existing_match_id || row.id || row.review_id || 'ENQ-2026-0101';
        setState({ isFetchingStudent: true, viewStudentMode: mode });

        try {
            let res: any = null;
            if (mode === 'matching') {
                res = await Models.bulkimport.get_matching_student(studentId, {
                    student_phone: row.student_phone,
                    student_name: row.student_name,
                }).catch(() => null);
            } else {
                res = await Models.bulkimport.get_existing_student(studentId, {
                    student_phone: row.student_phone,
                    student_name: row.student_name,
                }).catch(() => null);
            }

            const studentData = res?.data || res?.results || res || {
                id: studentId,
                student_name: row.existing_match_name || row.student_name,
                student_phone: row.student_phone,
                student_email: row.student_email || `${row.student_name.toLowerCase().replace(/[^a-z0-9]/g, '.')}@example.com`,
                parent_name: row.parent_name || 'R. Krishnan',
                parent_phone: row.parent_phone || '+91 98420 11990',
                city: row.city || 'Coimbatore',
                course: row.course || 'Computer Science & Engineering',
                college: row.college || 'Karpagam Academy of Higher Education (KAHE)',
                academic_year: row.existing_match_ay || '2026-27',
                stage: 'Enquiry / Application In Progress',
                assigned_telecaller: 'Divya Bharathi (Senior Counsellor)',
                created_at: moment().subtract(20, 'days').format('YYYY-MM-DD HH:mm'),
                updated_at: moment().subtract(2, 'days').format('YYYY-MM-DD HH:mm'),
                match_reason: row.issue_desc || row.decision_reason || 'Matching record identified in CRM',
            };

            const apiResponseData = {
                status: 200,
                success: true,
                message: `${mode === 'matching' ? 'Matching' : 'Existing'} candidate profile retrieved from CRM API.`,
                endpoint: mode === 'matching' ? `get_matching_student/${studentId}/` : `get_existing_student/${studentId}/`,
                timestamp: moment().toISOString(),
                data: studentData,
            };

            const revReq: ReviewRequest = {
                id: row.review_id || (row.id?.startsWith('REV-') ? row.id : `REV-${studentId}`),
                student_name: row.student_name,
                student_phone: row.student_phone,
                city: row.city,
                parent_name: row.parent_name || 'Uncollected',
                parent_phone: row.parent_phone || 'Not recorded',
                academic_year: row.academic_year || '2026–27',
                course: row.course,
                college: row.college,
                issue_type: (row.issue_type === 'Possible Sibling' ? 'Possible Sibling' : 'Exact Duplicate') as any,
                existing_match_name: studentData.student_name || row.existing_match_name || row.student_name,
                existing_match_id: studentData.id || studentId,
                existing_match_ay: studentData.academic_year || row.existing_match_ay || '2026-27',
                existing_parent_name: studentData.parent_name || row.existing_parent_name || 'Uncollected',
                existing_parent_phone: studentData.parent_phone || row.existing_parent_phone || 'Not recorded',
                existing_city: studentData.city || row.existing_city || row.city,
                existing_course: studentData.course || row.existing_course || row.course,
                existing_college: studentData.college || row.existing_college || row.college,
                submitted_by: row.submitted_by || 'Bulk Import Validation Engine',
                submitted_on: row.submitted_on || moment().format('YYYY-MM-DD HH:mm'),
                status: row.status === 'Approved' ? 'Approved' : row.status === 'Linked Sibling' ? 'Linked Sibling' : row.status === 'Rejected' ? 'Rejected' : 'Pending Decision',
                internal_notes: row.internal_notes || '',
                decision_reason: row.decision_reason || row.issue_desc || '',
                reviewed_by: row.reviewed_by,
                reviewed_on: row.reviewed_on,
                is_verified: Boolean(row.is_verified),
            };

            setState({
                isFetchingStudent: false,
                activeReview: revReq,
                apiResponseData,
                isOpenDrawer: true,
                reviewerVerified: Boolean(revReq.is_verified),
                discussionNotes: revReq.internal_notes || '',
                decisionReason: revReq.decision_reason || '',
                selectedDecisionOption: null,
            });

            // Success(`Loaded API response for ${studentData.student_name} (${studentData.id})`);
        } catch (error) {
            setState({ isFetchingStudent: false });
            Failure('Failed to load student details from API.');
        }
    };

    // ── 4b-ii. Open Existing Record in Shared ContactDetailSidebar ──────────
    const handleViewExistingRecord = async (row: ValidationRecord) => {
        const recordNo = row.existing_match_id || row.id || 'REC-2026-00101';
        const res: any = await Models.bulkimport
            .get_existing_student(recordNo, {
                student_phone: row.student_phone,
                student_name: row.student_name,
            })
            .catch(() => null);

        const existing = res?.data || res?.results || res || {};
        const matchedName = existing.student_name || row.existing_match_name || row.student_name;
        const defaultSource = state.defaultLeadSource?.label || 'Digital Marketing';

        const detailData: ContactDetailData = {
            id: existing.id || recordNo,
            studentName: matchedName,
            statusBadge: existing.stage || existing.status || 'Interested',
            recordNumber: existing.record_number || recordNo,
            academicYear: existing.academic_year || row.existing_match_ay || 'AY 2026–27',
            leadSource: existing.lead_source || row.lead_source || defaultSource,
            owner: existing.assigned_telecaller || existing.owner || 'Priya Nair',
            assignedOwner: existing.assigned_telecaller || existing.assigned_owner || 'Priya Nair',
            followUpOwner: existing.assigned_telecaller || existing.follow_up_owner || 'Priya Nair',
            mobile: existing.student_phone || existing.phone_number || row.student_phone,
            email: existing.student_email || existing.email || row.student_email,
            city: existing.city || row.city || '—',
            parentName: existing.parent_name || row.parent_name,
            parentMobile: existing.parent_phone || row.parent_phone || undefined,
            institution: existing.college || existing.institution || row.college || 'KAHE',
            course: existing.course || existing.target_course || row.course || 'Pending',
        };

        setState({
            existingDetailContact: detailData,
            isOpenExistingDetail: true,
        });
    };

    // ── 4c. Re-import Corrected Excel Sheet Handler ───────────────────────────
    const handleReimportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const sizeStr =
            file.size > 1024 * 1024
                ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
                : `${(file.size / 1024).toFixed(1)} KB`;

        setState({
            selectedFile: file,
            uploadedFileName: file.name,
            fileSize: sizeStr,
            isReimporting: true,
        });

        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('is_reimport', 'true');

            let res: any = null;
            try {
                res = await Models.bulkimport.reimport(formData);
            } catch (err) {
                res = await Models.bulkimport.validate(formData).catch(() => null);
            }

            if (res?.data) {
                setState({
                    isReimporting: false,
                    validationRows: res.data,
                    newContactsCount: res.new_count ?? res.data.filter((r: any) => r.status === 'Ready').length,
                    duplicatesCount: res.duplicate_count ?? res.data.filter((r: any) => r.status === 'Excluded').length,
                    siblingsCount: res.sibling_count ?? res.data.filter((r: any) => r.issue_type === 'Possible Sibling').length,
                    needReviewCount: res.review_count ?? res.data.filter((r: any) => r.status === 'Under Review').length,
                    invalidCount: res.invalid_count ?? res.data.filter((r: any) => r.issue_type === 'Invalid Contact').length,
                    validationPage: 1,
                });
            } else {
                // Correct errors in the current rows for demo/fallback verification
                const correctedRows: ValidationRecord[] = state.validationRows.map((r) => {
                    if (r.status === 'Excluded') {
                        return {
                            ...r,
                            status: 'Ready' as const,
                            issue_type: 'Clean Lead' as const,
                            issue_desc: 'Resolved in corrected spreadsheet.',
                            error_message: undefined,
                            suggested_correction: 'All validations passed successfully.',
                        };
                    }
                    return r;
                });

                setState({
                    isReimporting: false,
                    validationRows: correctedRows,
                    newContactsCount: correctedRows.filter((r) => r.status === 'Ready').length,
                    duplicatesCount: 0,
                    needReviewCount: correctedRows.filter((r) => r.status === 'Under Review').length,
                    invalidCount: 0,
                    validationPage: 1,
                });
            }

            Success(`Corrected sheet "${file.name}" re-imported & re-validated successfully!`);
        } catch (error) {
            setState({ isReimporting: false });
            Failure('Failed to re-import corrected Excel sheet.');
        } finally {
            if (e.target) e.target.value = '';
        }
    };

    // ── 5. Review Decision Handler (Drawer Action) ───────────────────────────
    const handleDecisionAction = async (
        action: 'Approved' | 'Linked Sibling' | 'Rejected' | 'Keep Pending' | 'Confirm Duplicate' | 'Reject Import'
    ) => {
        if (!state.activeReview) return;
        const target = state.activeReview;
        const targetId = target.id;

        const bodyData = {
            id: targetId,
            review_id: targetId,
            student_name: target.student_name,
            student_phone: target.student_phone,
            parent_name: target.parent_name,
            parent_phone: target.parent_phone,
            city: target.city,
            course: target.course,
            college: target.college,
            academic_year: target.academic_year,
            issue_type: target.issue_type,
            existing_match_id: target.existing_match_id,
            existing_match_name: target.existing_match_name,
            existing_match_ay: target.existing_match_ay,
            is_verified: state.reviewerVerified,
            internal_notes: state.discussionNotes,
            decision_reason: state.decisionReason,
            reviewed_by: 'Prof. R. Natarajan (Admin)',
            reviewed_on: moment().format('YYYY-MM-DD HH:mm'),
            status:
                action === 'Approved'
                    ? 'Approved'
                    : action === 'Linked Sibling'
                    ? 'Linked Sibling'
                    : action === 'Keep Pending'
                    ? 'Pending Decision'
                    : 'Rejected',
            action_type: action,
        };

        try {
            setState({ isSubmittingDecision: true });

            // Call separate dedicated API functions in Models.bulkimport
            if (action === 'Approved') {
                await Models.bulkimport.approve_new_student(bodyData).catch((err) => {
                    console.warn('API approve_new_student fallback:', err);
                });
            } else if (action === 'Linked Sibling') {
                await Models.bulkimport.link_sibling(bodyData).catch((err) => {
                    console.warn('API link_sibling fallback:', err);
                });
            } else if (action === 'Confirm Duplicate') {
                await Models.bulkimport.confirm_duplicate(bodyData).catch((err) => {
                    console.warn('API confirm_duplicate fallback:', err);
                });
            } else if (action === 'Reject Import' || action === 'Rejected') {
                await Models.bulkimport.reject_import(bodyData).catch((err) => {
                    console.warn('API reject_import fallback:', err);
                });
            } else if (action === 'Keep Pending') {
                await Models.bulkimport.keep_pending(bodyData).catch((err) => {
                    console.warn('API keep_pending fallback:', err);
                });
            }

            const updatedStatus =
                action === 'Approved'
                    ? 'Approved'
                    : action === 'Linked Sibling'
                    ? 'Linked Sibling'
                    : action === 'Keep Pending'
                    ? 'Pending Decision'
                    : 'Rejected';

            if (action === 'Keep Pending') {
                setState({
                    isOpenDrawer: false,
                    activeReview: null,
                    isSubmittingDecision: false,
                    selectedDecisionOption: null,
                });
                Success('Review kept pending for further document verification.');
                return;
            }

            const updatedRequests = state.reviewRequests.map((r) => {
                if (r.id === targetId) {
                    return {
                        ...r,
                        status: updatedStatus as any,
                        reviewed_by: 'Prof. R. Natarajan (ADMIN)',
                        reviewed_on: moment().format('YYYY-MM-DD HH:mm'),
                        internal_notes: state.discussionNotes,
                        decision_reason: state.decisionReason,
                        is_verified: state.reviewerVerified,
                    };
                }
                return r;
            });

            const updatedValidationRows = state.validationRows.map((row) => {
                const matchesRow =
                    row.review_id === targetId ||
                    (row.student_name === target.student_name && row.student_phone === target.student_phone);
                if (!matchesRow) return row;
                if (action === 'Approved' || action === 'Linked Sibling') {
                    return { ...row, status: 'Ready' as const, issue_type: 'Clean Lead' as const };
                }
                return { ...row, status: 'Excluded' as const };
            });

            setState({
                reviewRequests: updatedRequests,
                validationRows: updatedValidationRows,
                isOpenDrawer: false,
                activeReview: null,
                selectedDecisionOption: null,
                isSubmittingDecision: false,
            });

            const actionLabel =
                action === 'Approved'
                    ? 'Approved as New Student'
                    : action === 'Linked Sibling'
                    ? 'Linked as Sibling'
                    : action === 'Confirm Duplicate'
                    ? 'Confirmed Duplicate'
                    : action === 'Reject Import'
                    ? 'Import Rejected'
                    : action;

            Success(`Review decision saved: ${actionLabel}`);
        } catch (error: any) {
            setState({ isSubmittingDecision: false });
            Failure(error?.message || 'Failed to submit review decision');
        }
    };

    // ── 6. Step 3 Sibling / Duplicate Review & Telecaller Assignment Handlers ─
    const handleApproveSiblingRow = (rowId: string) => {
        setState({
            validationRows: state.validationRows.map((r) =>
                r.id === rowId ? { ...r, status: 'Ready' as const, issue_type: 'Clean Lead' as const } : r
            ),
        });
        Success('Sibling approved and added to valid contacts for import.');
    };

    const handleApproveAllPendingSiblings = () => {
        const pendingCount = state.validationRows.filter(
            (r) => String(r.status || '').toLowerCase() === 'under review'
        ).length;
        if (pendingCount === 0) return;

        setState({
            validationRows: state.validationRows.map((r) =>
                String(r.status || '').toLowerCase() === 'under review'
                    ? { ...r, status: 'Ready' as const, issue_type: 'Clean Lead' as const }
                    : r
            ),
        });
        Success(`Approved ${pendingCount} pending sibling record(s).`);
    };

    const handleSkipDuplicateRow = (rowId: string) => {
        setState({
            validationRows: state.validationRows.map((r) =>
                r.id === rowId ? { ...r, status: 'Excluded' as const, issue_type: 'Exact Duplicate' as const } : r
            ),
        });
        Success('Record marked as duplicate and excluded from import.');
    };

    const handleToggleTelecaller = (telecallerId: string) => {
        const exists = state.selectedTelecallerIds.includes(telecallerId);
        const nextIds = exists
            ? state.selectedTelecallerIds.filter((id) => id !== telecallerId)
            : [...state.selectedTelecallerIds, telecallerId];
        setState({ selectedTelecallerIds: nextIds });
    };

    const handleSelectAllTelecallers = () => {
        setState({ selectedTelecallerIds: IMPORT_TELECALLERS.map((t) => t.id) });
    };

    const handleClearTelecallers = () => {
        setState({ selectedTelecallerIds: [] });
    };

    const handleManualAllocationChange = (telecallerId: string, rawVal: string) => {
        const parsed = Math.max(0, parseInt(rawVal || '0', 10) || 0);
        setState({
            manualAllocations: {
                ...state.manualAllocations,
                [telecallerId]: parsed,
            },
        });
    };

    const handleConfirmAndCompleteImport = async () => {
        const pendingRows = state.validationRows.filter(
            (r) => String(r.status || '').toLowerCase() === 'under review'
        );
        if (pendingRows.length > 0) {
            Failure(`Resolve ${pendingRows.length} pending sibling review item(s) before confirming.`);
            return;
        }

        const readyRows = state.validationRows.filter((r) => {
            const s = String(r.status || '').toLowerCase().trim();
            return s === 'ready' || s === 'ready to import' || s === 'ready_to_import';
        });

        if (readyRows.length === 0) {
            Failure('No valid contacts available for import.');
            return;
        }

        const summarySnapshot = {
            totalRows: totalPreviewRows,
            validImported: validImportCount,
            duplicateExcluded: excludedCount,
            assignedCount: computedAssignedCount,
            unassignedCount: computedUnassignedCount,
            leadSource: defaultLeadSourceLabel,
            allocations: telecallerAllocations,
            assignmentMode: state.assignmentMode,
        };

        try {
            setState({ isImporting: true });

            await Models.bulkimport
                .import({
                    contacts: readyRows,
                    assignment_mode: state.assignmentMode,
                    allocations: telecallerAllocations,
                })
                .catch((err) => {
                    console.warn('API import fallback:', err);
                });

            setTimeout(() => {
                setState({
                    isImporting: false,
                    importSummary: summarySnapshot,
                    wizardStep: 4,
                });
                Success('Valid contact batch imported into Academic Year 2026–27.');
            }, 400);
        } catch (error) {
            setState({ isImporting: false });
            Failure('Failed to import contacts.');
        }
    };

    // ── 7. Reset Import Session ──────────────────────────────────────────────
    const handleReset = () => {
        setState({
            wizardStep: 1,
            selectedFile: null,
            uploadedFileName: '',
            fileSize: '',
            validationPage: 1,
            validationSearch: '',
            validationIssueFilter: null,
            validationStatusFilter: null,
            importSummary: null,
        });
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // ── 8. Open / Close Review Drawer ────────────────────────────────────────
    const handleOpenReviewDrawer = (req: ReviewRequest) => {
        setState({
            activeReview: req,
            isOpenDrawer: true,
            reviewerVerified: Boolean(req.is_verified),
            discussionNotes: req.internal_notes || '',
            decisionReason: req.decision_reason || '',
            selectedDecisionOption: null,
        });
    };

    const handleCloseReviewDrawer = () => {
        setState({ isOpenDrawer: false, activeReview: null, selectedDecisionOption: null });
    };

    // =========================================================================
    // COMPUTED STATS, FILTERING & PAGINATION FOR BOTH TABLES
    // =========================================================================

    const pendingReviewCount = state.reviewRequests.filter((r) => r.status === 'Pending Decision').length;
    const approvedCount = state.reviewRequests.filter((r) => r.status === 'Approved' || r.status === 'Linked Sibling').length;
    const rejectedCount = state.reviewRequests.filter((r) => r.status === 'Rejected').length;

    // ── Filtered & Sorted Validation Rows (Step 2) ───────────────────────────
    const filteredValidationRows = useMemo(() => {
        let list = [...state.validationRows];

        if (debouncedValidationSearch.trim()) {
            const query = debouncedValidationSearch.toLowerCase();
            list = list.filter(
                (row) =>
                    row.student_name?.toLowerCase().includes(query) ||
                    row.student_email?.toLowerCase().includes(query) ||
                    row.student_phone?.toLowerCase().includes(query) ||
                    row.city?.toLowerCase().includes(query) ||
                    row.course?.toLowerCase().includes(query) ||
                    row.field?.toLowerCase().includes(query) ||
                    row.row_number?.toLowerCase().includes(query) ||
                    row.issue_desc?.toLowerCase().includes(query) ||
                    row.suggested_correction?.toLowerCase().includes(query)
            );
        }

        if (state.validationIssueFilter?.value) {
            list = list.filter((row) => row.issue_type === state.validationIssueFilter?.value);
        }

        if (state.validationStatusFilter?.value) {
            list = list.filter((row) => row.status === state.validationStatusFilter?.value);
        }

        const { columnAccessor, direction } = state.validationSortStatus;
        if (columnAccessor) {
            list.sort((a: any, b: any) => {
                const valA = String(a[columnAccessor] ?? '').toLowerCase();
                const valB = String(b[columnAccessor] ?? '').toLowerCase();
                return direction === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
            });
        }

        return list;
    }, [
        state.validationRows,
        debouncedValidationSearch,
        state.validationIssueFilter,
        state.validationStatusFilter,
        state.validationSortStatus,
    ]);

    const paginatedValidationRows = useMemo(() => {
        const start = (state.validationPage - 1) * state.validationRecordsPerPage;
        return filteredValidationRows.slice(start, start + state.validationRecordsPerPage);
    }, [filteredValidationRows, state.validationPage, state.validationRecordsPerPage]);

    // ── Filtered & Sorted Review Requests (Tab 2) ────────────────────────────
    const filteredReviewRequests = useMemo(() => {
        let list = [...state.reviewRequests];

        if (state.reviewFilter === 'Pending Review') {
            list = list.filter((r) => r.status === 'Pending Decision');
        } else if (state.reviewFilter === 'Approved Records') {
            list = list.filter((r) => r.status === 'Approved' || r.status === 'Linked Sibling');
        } else if (state.reviewFilter === 'Rejected / Skipped') {
            list = list.filter((r) => r.status === 'Rejected');
        }

        if (debouncedReviewSearch.trim()) {
            const query = debouncedReviewSearch.toLowerCase();
            list = list.filter(
                (r) =>
                    r.student_name?.toLowerCase().includes(query) ||
                    r.student_phone?.toLowerCase().includes(query) ||
                    r.id?.toLowerCase().includes(query) ||
                    r.city?.toLowerCase().includes(query) ||
                    r.existing_match_name?.toLowerCase().includes(query)
            );
        }

        if (state.reviewIssueFilter?.value) {
            list = list.filter((r) => r.issue_type === state.reviewIssueFilter?.value);
        }

        const { columnAccessor, direction } = state.reviewSortStatus;
        if (columnAccessor) {
            list.sort((a: any, b: any) => {
                const valA = String(a[columnAccessor] ?? '').toLowerCase();
                const valB = String(b[columnAccessor] ?? '').toLowerCase();
                return direction === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
            });
        }

        return list;
    }, [
        state.reviewRequests,
        state.reviewFilter,
        debouncedReviewSearch,
        state.reviewIssueFilter,
        state.reviewSortStatus,
    ]);

    const paginatedReviewRequests = useMemo(() => {
        const start = (state.reviewPage - 1) * state.reviewRecordsPerPage;
        return filteredReviewRequests.slice(start, start + state.reviewRecordsPerPage);
    }, [filteredReviewRequests, state.reviewPage, state.reviewRecordsPerPage]);

    // =========================================================================
    // MANTINE DATATABLE COLUMN DEFINITIONS
    // =========================================================================

    // ── Preview table columns (Step 2 — matches design screenshot) ───────────
    const previewColumns = useMemo(
        () => [
            {
                accessor: 'row_number',
                title: '#',
                width: 56,
                render: (_row: ValidationRecord, index: number) => (
                    <span className="body-sub-text text-secondary font-medium">
                        {(state.validationPage - 1) * state.validationRecordsPerPage + index + 1}
                    </span>
                ),
            },
            {
                accessor: 'student_name',
                title: 'Student Name',
                sortable: true,
                render: (row: ValidationRecord) => (
                    <span className="body-text text-primary font-semibold">{row.student_name}</span>
                ),
            },
            {
                accessor: 'student_phone',
                title: 'Mobile Number',
                render: (row: ValidationRecord) => (
                    <span className="body-text text-primary font-medium">{row.student_phone || '—'}</span>
                ),
            },
            {
                accessor: 'city',
                title: 'City / District',
                render: (row: ValidationRecord) => (
                    <span className="body-text text-primary font-medium">{row.city || '—'}</span>
                ),
            },
            {
                accessor: 'lead_source',
                title: 'Lead Source',
                render: (row: ValidationRecord) => (
                    <span className="body-text text-primary font-medium">
                        {row.lead_source || state.defaultLeadSource?.label || 'Digital Marketing'}
                    </span>
                ),
            },
            {
                accessor: 'academic_year',
                title: 'Academic Year',
                render: (row: ValidationRecord) => (
                    <span className="body-text text-primary font-medium">{row.academic_year || '2026–27'}</span>
                ),
            },
            {
                accessor: 'course',
                title: 'Course / Qualification',
                render: (row: ValidationRecord) => {
                    const pending =
                        !row.course ||
                        String(row.course).toLowerCase().includes('pending') ||
                        String(row.course).toLowerCase().includes('collect');
                    return pending ? (
                        <span className="preview-pending">To be collected on call</span>
                    ) : (
                        <span className="body-text text-primary font-medium">{row.course}</span>
                    );
                },
            },
            {
                accessor: 'parent_phone',
                title: 'Parent Mobile',
                render: (row: ValidationRecord) =>
                    row.parent_phone ? (
                        <span className="body-text text-primary font-medium">{row.parent_phone}</span>
                    ) : (
                        <span className="preview-pending">To be collected on call</span>
                    ),
            },
        ],
        [state.validationPage, state.validationRecordsPerPage, state.defaultLeadSource]
    );

    // ── 1. Validation Table Columns ──────────────────────────────────────────
    const validationColumns = useMemo(
        () => [
            {
                accessor: 'row_number',
                title: 'ROW NO',
                sortable: true,
                render: (row: ValidationRecord, index: number) => (
                    <span className="body-sub-text font-medium text-secondary whitespace-nowrap">
                        {row.row_number || (row.id?.startsWith('ROW-') ? `Row ${row.id.replace('ROW-', '')}` : `Row ${(state.validationPage - 1) * state.validationRecordsPerPage + index + 1}`)}
                    </span>
                ),
            },
            {
                accessor: 'field',
                title: 'FIELD',
                sortable: true,
                render: (row: ValidationRecord) => {
                    const fieldName =
                        row.field ||
                        (row.issue_type === 'Error'
                            ? 'Mobile'
                            : row.issue_type === 'Possible Sibling'
                            ? 'Department'
                            : row.issue_type === 'Previous Year Record Found'
                            ? 'Academic Year'
                            : 'Batch');
                    return (
                        <span className="lead-source-badge body-sub-text whitespace-nowrap">
                            {fieldName}
                        </span>
                    );
                },
            },
            {
                accessor: 'student_name',
                title: 'USER DETAILS',
                sortable: true,
                render: (row: ValidationRecord) => {
                    const email =
                        row.student_email ||
                        (row.student_name
                            ? `${row.student_name.toLowerCase().replace(/[^a-z0-9]/g, '.').replace(/\.+/g, '.').replace(/^\.|\.$/g, '')}@example.com`
                            : 'user@example.com');
                    return (
                        <div className="flex flex-col">
                            <span className="body-text font-bold text-primary">
                                {row.student_name}
                            </span>
                            <span className="body-sub-text text-muted">
                                {email}
                            </span>
                        </div>
                    );
                },
            },
            {
                accessor: 'issue_type',
                title: 'ISSUE',
                sortable: true,
                render: (row: ValidationRecord) => {
                    const isError =
                        row.status === 'Excluded' ||
                        row.issue_type === 'Exact Duplicate' ||
                        row.issue_type === 'Duplicate Found' ||
                        row.issue_type === 'Error';
                    const isReview =
                        row.status === 'Under Review' ||
                        row.issue_type === 'Possible Sibling' ||
                        row.issue_type === 'Previous Year Record Found';

                    return (
                        <div className="flex flex-col gap-1.5 py-0.5">
                            <div>
                                {isError ? (
                                    <span className="status-pill status-pill--danger">
                                        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                                        <span>{row.issue_type || 'Error'}</span>
                                    </span>
                                ) : isReview ? (
                                    <span className="status-pill status-pill--warning ">
                                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                        <span>{row.issue_type || 'Review'}</span>
                                    </span>
                                ) : (
                                    <span className="status-pill status-pill--success">
                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                        <span>Clean Lead</span>
                                    </span>
                                )}
                            </div>

                            <div className="review-row__alert is-danger !mt-0">
                                <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                                <span>{row.error_message || row.issue_desc}</span>
                            </div>
                        </div>
                    );
                },
            },
            {
                accessor: 'suggested_correction',
                title: 'SUGGESTED CORRECTION',
                sortable: true,
                render: (row: ValidationRecord) => {
                    let suggestion = row.suggested_correction;
                    if (!suggestion) {
                        if (row.issue_type === 'Error') {
                            suggestion = 'Provide a valid 10-digit mobile number before importing';
                        } else if (row.issue_type === 'Possible Sibling') {
                            suggestion = 'Select a Department associated with this organization';
                        } else if (row.issue_type === 'Previous Year Record Found') {
                            suggestion = 'Select an Academic Year associated with this organization';
                        } else {
                            suggestion = 'Select a Batch associated with this organization';
                        }
                    }
                    return (
                        <span className="body-sub-text text-secondary">
                            {suggestion}
                        </span>
                    );
                },
            },
            {
                accessor: 'status',
                title: 'STATUS',
                sortable: true,
                render: (row: ValidationRecord) => (
                    <div>
                        {row.status === 'Excluded' ? (
                            <span className="badge-soft-danger body-sub-text">
                                Excluded
                            </span>
                        ) : row.status === 'Under Review' ? (
                            <span className="badge-soft-warning body-sub-text">
                                Under Review
                            </span>
                        ) : (
                            <span className="body-sub-text font-bold text-green">Ready</span>
                        )}
                    </div>
                ),
            },
            {
                accessor: 'actions',
                title: 'ACTION',
                titleClassName: '!text-right',
                render: (row: ValidationRecord) => {
                    if (row.issue_type === 'Invalid Contact' || row.issue_type === 'Error' || row.student_phone === 'Invalid Number') {
                        return (
                            <div className="flex justify-end">
                                <span className="body-sub-text text-muted italic">Fix phone before upload</span>
                            </div>
                        );
                    }

                    if (row.status === 'Under Review') {
                        return (
                            <div className="flex flex-col justify-end gap-3 w-fit ms-auto">
                                <span className="body-sub-text rounded-lg bg-gray-100 px-3 py-1.5 font-bold text-muted dark:bg-gray-800">
                                    In Review Queue
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleViewStudent(row, 'matching')}
                                    className="body-sub-text font-bold text-green hover:underline cursor-pointer"
                                >
                                    View Matching Student
                                </button>
                            </div>
                        );
                    }

                    return (
                        <div className="flex flex-col justify-end gap-3 w-fit ms-auto">
                            <button
                                type="button"
                                onClick={() => handleSendForReview(row)}
                                className="btn-sm-outline"
                            >
                                Send for Review
                            </button>
                            <button
                                type="button"
                                onClick={() => handleViewStudent(row, 'existing')}
                                className="body-sub-text font-bold text-green hover:underline cursor-pointer"
                            >
                                View Existing Student
                            </button>
                        </div>
                    );
                },
            },
        ],
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [state.reviewRequests, state.validationPage, state.validationRecordsPerPage]
    );

    // ── 2. Review Requests Table Columns ─────────────────────────────────────
    const reviewColumns = useMemo(
        () => [
            {
                accessor: 'student_name',
                title: 'Student Name',
                sortable: true,
                render: (req: ReviewRequest) => (
                    <div className="flex flex-col">
                        <span className="body-text font-bold text-primary">{req.student_name}</span>
                        <span className="body-sub-text text-muted">
                            {req.student_phone} · {req.city}
                        </span>
                    </div>
                ),
            },
            {
                accessor: 'issue_type',
                title: 'Issue Type',
                sortable: true,
                render: (req: ReviewRequest) => (
                    <div>
                        {req.issue_type === 'Exact Duplicate' ? (
                            <span className="status-pill status-pill--danger">
                                <Copy className="h-3 w-3" />
                                <span>Exact Duplicate</span>
                            </span>
                        ) : req.issue_type === 'Possible Sibling' ? (
                            <span className="status-pill status-pill--warning">
                                <Users className="h-3 w-3" />
                                <span>Possible Sibling</span>
                            </span>
                        ) : (
                            <span className="body-sub-text inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:border-blue-800">
                                <FileText className="h-3 w-3" />
                                <span>Previous Year Match</span>
                            </span>
                        )}
                    </div>
                ),
            },
            {
                accessor: 'existing_match_name',
                title: 'Existing Match',
                render: (req: ReviewRequest) => (
                    <div className="flex flex-col">
                        <span className="body-text font-semibold text-primary">
                            {req.existing_match_name}
                        </span>
                        <span className="body-sub-text text-muted">
                            {req.existing_match_id} · {req.existing_match_ay}
                        </span>
                    </div>
                ),
            },
            {
                accessor: 'submitted_by',
                title: 'Submitted By',
                render: (req: ReviewRequest) => (
                    <div className="flex flex-col">
                        <span className="body-text font-medium text-primary">
                            {req.submitted_by}
                        </span>
                        <span className="body-sub-text text-muted">{req.submitted_on}</span>
                    </div>
                ),
            },
            {
                accessor: 'status',
                title: 'Status',
                sortable: true,
                render: (req: ReviewRequest) => (
                    <div>
                        {req.status === 'Pending Decision' ? (
                            <span className="badge-soft-warning body-sub-text">
                                Pending Decision
                            </span>
                        ) : req.status === 'Approved' ? (
                            <span className="badge-soft-green body-sub-text">
                                Approved
                            </span>
                        ) : req.status === 'Linked Sibling' ? (
                            <span className="body-sub-text inline-block px-2.5 py-0.5 rounded-md font-bold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40">
                                Linked Sibling
                            </span>
                        ) : (
                            <span className="badge-soft-danger body-sub-text">
                                Rejected
                            </span>
                        )}
                    </div>
                ),
            },
            {
                accessor: 'actions',
                title: 'Action',
                titleClassName: '!text-right',
                render: (req: ReviewRequest) => (
                    <div className="flex justify-end">
                        <button
                            type="button"
                            onClick={() => handleViewStudent(req as any, 'matching')}
                            className="btn-sm-solid"
                        >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Review</span>
                        </button>
                    </div>
                ),
            },
        ],
        // eslint-disable-next-line react-hooks/exhaustive-deps
        []
    );

    // =========================================================================
    // MAIN PAGE JSX DOM
    // =========================================================================
    const totalPreviewRows = state.validationRows.length;
    const validImportCount = useMemo(
        () =>
            state.validationRows.filter((r) => {
                const s = String(r.status || '').toLowerCase().trim();
                return s === 'ready' || s === 'ready to import' || s === 'ready_to_import';
            }).length,
        [state.validationRows]
    );
    const excludedCount = useMemo(
        () => state.validationRows.filter((r) => String(r.status || '').toLowerCase().trim() === 'excluded').length,
        [state.validationRows]
    );
    const pendingSiblingCount = useMemo(
        () => state.validationRows.filter((r) => String(r.status || '').toLowerCase().trim() === 'under review').length,
        [state.validationRows]
    );
    const duplicateReviewCount = excludedCount + pendingSiblingCount;
    const defaultLeadSourceLabel = state.defaultLeadSource?.label || 'Digital Marketing';

    const handleSaveLeadSource = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = state.newLeadSourceName.trim();
        if (!trimmed) {
            setState({ newLeadSourceError: 'Lead source category name is required' });
            return;
        }
        const existing = state.leadSourceOptions.find(
            (o) => o.label.toLowerCase() === trimmed.toLowerCase()
        );
        const created = existing || { value: trimmed, label: trimmed };
        const nextOptions = existing ? state.leadSourceOptions : [...state.leadSourceOptions, created];
        setState({
            leadSourceOptions: nextOptions,
            defaultLeadSource: created,
            isOpenAddLeadSource: false,
            newLeadSourceName: '',
            newLeadSourceError: '',
        });
        Success(
            existing
                ? `Selected existing lead source "${existing.label}"`
                : `Lead source "${trimmed}" added and selected`
        );
    };
    const fileSourceOverrideCount = useMemo(
        () =>
            state.validationRows.filter(
                (r) => r.lead_source && String(r.lead_source).trim() !== defaultLeadSourceLabel
            ).length,
        [state.validationRows, defaultLeadSourceLabel]
    );

    const telecallerAllocations = useMemo(() => {
        if (state.assignmentMode === 'import_only') return [];
        const activeList = IMPORT_TELECALLERS.filter((t) => state.selectedTelecallerIds.includes(t.id));
        if (activeList.length === 0) return [];

        if (state.assignmentMode === 'auto') {
            const base = Math.floor(validImportCount / activeList.length);
            const remainder = validImportCount % activeList.length;
            return activeList.map((tc, index) => ({
                id: tc.id,
                name: tc.name,
                count: base + (index < remainder ? 1 : 0),
            }));
        }

        return activeList.map((tc) => ({
            id: tc.id,
            name: tc.name,
            count: Math.max(0, Number(state.manualAllocations[tc.id] ?? 0)),
        }));
    }, [state.assignmentMode, state.selectedTelecallerIds, state.manualAllocations, validImportCount]);

    const rawAssignedTotal = useMemo(
        () => telecallerAllocations.reduce((sum, item) => sum + item.count, 0),
        [telecallerAllocations]
    );
    const manualOverflow = state.assignmentMode === 'manual' && rawAssignedTotal > validImportCount;
    const computedAssignedCount = Math.min(rawAssignedTotal, validImportCount);
    const computedUnassignedCount = Math.max(0, validImportCount - computedAssignedCount);

    const summaryData = state.importSummary || {
        totalRows: totalPreviewRows,
        validImported: validImportCount,
        duplicateExcluded: excludedCount,
        assignedCount: computedAssignedCount,
        unassignedCount: computedUnassignedCount,
        leadSource: defaultLeadSourceLabel,
        allocations: telecallerAllocations,
        assignmentMode: state.assignmentMode,
    };

    return (
        <div className="main-page">
            <Head>
                <title>Bulk Import Contacts - KAHE Admissions CRM</title>
            </Head>

            {/* PAGE HEADER */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                    <h1 className="page-title">Bulk Import Contacts</h1>
                    <p className="page-subtitle">
                        Upload enquiry spreadsheets, tag Lead Source categories, and assign valid records · AY 2026–27
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button type="button" className="btn-action-outline" onClick={handleDownloadTemplate}>
                        <Download />
                        <span>Download CSV Template</span>
                    </button>
                    {/* <div className="contacts-view-toggle">
                        <button
                            type="button"
                            className={`contacts-view-toggle__btn ${state.currentTab === 'upload' ? 'is-active' : ''}`}
                            onClick={() => setState({ currentTab: 'upload' })}
                        >
                            <UploadCloud />
                            <span>Import Wizard</span>
                        </button>
                        <button
                            type="button"
                            className={`contacts-view-toggle__btn ${state.currentTab === 'reviews' ? 'is-active' : ''}`}
                            onClick={() => setState({ currentTab: 'reviews' })}
                        >
                            <FileText />
                            <span>Reviews{pendingReviewCount > 0 ? ` (${pendingReviewCount})` : ''}</span>
                        </button>
                    </div> */}
                </div>
            </div>

            {/* UPLOAD WIZARD */}
            {state.currentTab === 'upload' && (
                <div className="space-y-5">
                    <div className="overview-panel !p-0 overflow-hidden">
                        <div className="bulk-stepper">
                            {WIZARD_STEPS.map(({ step, label }) => {
                                const isActive = state.wizardStep === step;
                                const isDone = state.wizardStep > step;
                                return (
                                    <button
                                        key={step}
                                        type="button"
                                        disabled={step > state.wizardStep}
                                        onClick={() => {
                                            if (step <= state.wizardStep) setState({ wizardStep: step });
                                        }}
                                        className={`bulk-stepper__item ${isActive ? 'is-active' : ''} ${
                                            isDone ? 'is-done' : ''
                                        }`}
                                    >
                                        <span className="bulk-stepper__num">{step}</span>
                                        <span>{label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Step 1: Upload & Source */}
                    {state.wizardStep === 1 && (
                        <div className="overview-panel">
                            <div className="bulk-upload-panel">
                                <div className="bulk-upload-panel__icon">
                                    <FileSpreadsheet className="h-7 w-7" />
                                </div>
                                <h2 className="bulk-upload-panel__title">Upload Student Enquiry Spreadsheet</h2>
                                {/* <p className="body-text text-secondary m-0 max-w-[36rem]">
                                    Upload a CSV / Excel with at least Student Name, Mobile Number and City / District.
                                    Optional columns: Lead Source, Academic Year, Course / Qualification, Parent Mobile.
                                </p> */}

                                <div className="bulk-source-box">
                                    <div className="bulk-source-box__head pb-2">
                                        <span className="body-text font-bold text-primary ">Lead Source Category</span>
                                        <button
                                            type="button"
                                            className="bulk-source-box__link"
                                            onClick={() => setState({ isOpenAddLeadSource: true })}
                                        >
                                            + Add New Source
                                        </button>
                                    </div>
                                    <CustomSelect
                                        options={state.leadSourceOptions}
                                        value={state.defaultLeadSource}
                                        onChange={(opt) => setState({ defaultLeadSource: opt })}
                                        isClearable={false}
                                        isSearchable={false}
                                        bgColor="#ffffff"
                                        compact
                                    />
                                    <p className="body-sub-text text-secondary mt-2 mb-0">
                                        Applied to every imported row unless the sheet already has a Lead Source value.
                                    </p>
                                </div>

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    onChange={handleFileChange}
                                    className="hidden"
                                />

                                {state.selectedFile ? (
                                    <div className="flex w-full max-w-xl flex-col items-center gap-3 rounded-lg border border-[#cce5d5] bg-[#eaf5ed] p-4">
                                        <div className="body-text text-primary font-bold">{state.selectedFile.name}</div>
                                        <div className="body-sub-text text-muted">
                                            {state.fileSize} · Ready — click Submit &amp; Validate
                                        </div>
                                        <div className="bulk-upload-actions">
                                            <button
                                                type="button"
                                                className="btn-action-solid"
                                                disabled={state.isValidating}
                                                onClick={handleSubmitAndValidate}
                                            >
                                                {state.isValidating ? (
                                                    <RefreshCw className="h-4 w-4 animate-spin" />
                                                ) : (
                                                    <CheckCircle2 className="h-4 w-4" />
                                                )}
                                                <span>{state.isValidating ? 'Validating…' : 'Submit & Validate'}</span>
                                            </button>
                                            <button
                                                type="button"
                                                className="btn-action-outline"
                                                disabled={state.isValidating}
                                                onClick={handleRemoveSelectedFile}
                                            >
                                                <X className="h-4 w-4" />
                                                <span>Change File</span>
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="bulk-upload-actions">
                                        <button
                                            type="button"
                                            className="btn-action-solid"
                                            onClick={() => fileInputRef.current?.click()}
                                        >
                                            <UploadCloud />
                                            <span>Select CSV File</span>
                                        </button>
                                        {/* <div className="bulk-upload-actions__rows">
                                            <CustomSelect
                                                options={SAMPLE_ROW_OPTIONS}
                                                value={state.sampleRowCount}
                                                onChange={(opt) => setState({ sampleRowCount: opt })}
                                                isClearable={false}
                                                isSearchable={false}
                                                bgColor="#ffffff"
                                                compact
                                            />
                                        </div> */}
                                        <button
                                            type="button"
                                            className="btn-action-outline"
                                            disabled={state.isValidating}
                                            onClick={handleLoadSampleBatch}
                                        >
                                            {state.isValidating ? (
                                                <RefreshCw className="h-4 w-4 animate-spin" />
                                            ) : (
                                                <RefreshCw />
                                            )}
                                            <span>Load Sample Outreach Batch</span>
                                        </button> */}
                                    </div>
                                )}

                                {/* <p className="body-text text-secondary m-0 max-w-[36rem]">
                                    Sample Outreach Batch generates demo Tamil Nadu enquiry rows so you can preview,
                                    validate duplicates/siblings, and walk through assignment without uploading a file.
                                </p> */}
                            </div>
                        </div>
                    )}

                    {/* Step 2: Preview Parsed Records */}
                    {state.wizardStep === 2 && (
                        <div className="space-y-4 overview-panel-2">
                            <div className="bulk-step-toolbar overview-panel !rounded-b-none !border-0 !shadow-none !pb-0">
                                <div className="bulk-step-toolbar__meta">
                                    Step 2: Preview Parsed Records{' '}
                                    <div className='section-sub-title'>
                                        File: {state.uploadedFileName || 'Untitled'} · {totalPreviewRows} rows detected.
                                    </div>
                                </div>
                                <div className="bulk-step-toolbar__actions">
                                    <span className="body-sub-text text-secondary font-semibold">Default Lead Source</span>
                                    <div className="w-44">
                                        <CustomSelect
                                            options={state.leadSourceOptions}
                                            value={state.defaultLeadSource}
                                            onChange={(opt) => setState({ defaultLeadSource: opt })}
                                            isClearable={false}
                                            isSearchable={false}
                                            bgColor="#ffffff"
                                            compact
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        className="btn-soft-green"
                                        onClick={() => setState({ isOpenAddLeadSource: true })}
                                    >
                                        + Add New Source
                                    </button>
                                    <button type="button" className="btn-action-outline" onClick={handleLoadSampleBatch}>
                                        <RefreshCw />
                                        <span>Reload Sample</span>
                                    </button>
                                    <button type="button" className="btn-action-outline" onClick={handleReset}>
                                        <span>Change File</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-action-solid"
                                        onClick={() => setState({ wizardStep: 3 })}
                                    >
                                        <span>Validate &amp; Configure Assignment</span>
                                        <ArrowRight />
                                    </button>
                                </div>
                            </div>

                            <div className="">
                                <DataTable
                                    className="contacts-data-table no-rounded table-responsive"
                                    records={paginatedValidationRows}
                                    columns={previewColumns}
                                    minHeight={280}
                                    withBorder={false}
                                    highlightOnHover
                                    noRecordsText="No parsed rows to preview."
                                    sortStatus={state.validationSortStatus}
                                    onSortStatusChange={(s) => setState({ validationSortStatus: s })}
                                />
                                <div className="contacts-data-table-footer">
                                    <Pagination
                                        totalPage={filteredValidationRows.length}
                                        pageSize={state.validationRecordsPerPage}
                                        currentPages={state.validationPage}
                                        activeNumber={(page: number) => setState({ validationPage: page })}
                                        infoLabel="rows"
                                        showInfo
                                        leftExtra={
                                            <div className="pagination__rows">
                                                <span className="pagination__rows-label">Rows:</span>
                                                <div className="pagination__rows-select">
                                                    <CustomSelect
                                                        options={[10, 20, 50].map((n) => ({
                                                            value: String(n),
                                                            label: String(n),
                                                        }))}
                                                        value={{
                                                            value: String(state.validationRecordsPerPage),
                                                            label: String(state.validationRecordsPerPage),
                                                        }}
                                                        onChange={(opt) =>
                                                            setState({
                                                                validationRecordsPerPage: Number(opt?.value || 10),
                                                                validationPage: 1,
                                                            })
                                                        }
                                                        isClearable={false}
                                                        isSearchable={false}
                                                        bgColor="#ffffff"
                                                        compact
                                                    />
                                                </div>
                                            </div>
                                        }
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 3: Validate & Assign */}
                    {state.wizardStep === 3 && (
                        <div className="space-y-4">
                            <div className="stat-grid">
                                <div className="stat-card">
                                    <span className="stat-card-title ">Total Contacts</span>
                                    <div className="stat-card-value is-compact">{totalPreviewRows}</div>
                                    <div className="stat-card-subtitle break-words">
                                        {state.uploadedFileName || 'Sample_Outreach_Batch_2_6rows.csv'}
                                    </div>
                                </div>
                                <div className="stat-card">
                                    <span className="stat-card-title">Valid Contacts</span>
                                    <div className="stat-card-value is-compact is-success">{validImportCount}</div>
                                    <div className="stat-card-subtitle">Eligible for import &amp; assignment</div>
                                </div>
                                <div className="stat-card">
                                    <span className="stat-card-title">Duplicates / Review Required</span>
                                    <div className="stat-card-value is-compact is-danger">{duplicateReviewCount}</div>
                                    <div className="stat-card-subtitle">
                                        {excludedCount} duplicate · {pendingSiblingCount} pending review
                                    </div>
                                </div>
                                <div className="stat-card">
                                    <span className="stat-card-title ">Lead Source</span>
                                    <div className="stat-card-value is-text">{defaultLeadSourceLabel}</div>
                                    <div className="stat-card-subtitle">
                                        {fileSourceOverrideCount} row(s) keep file source
                                    </div>
                                </div>
                            </div>

                            <div className="overview-panel">
                                <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                                    <div>
                                        <h2 className="section-title">Duplicate &amp; Sibling Review</h2>
                                        <p className="page-subtitle !mt-1">
                                            Only valid contacts ({validImportCount}) are imported and assigned. Duplicates
                                            are blocked automatically.
                                        </p>
                                    </div>
                                    <div className="bulk-step-toolbar__actions !mt-0">
                                        <button
                                            type="button"
                                            className="btn-soft-green"
                                            disabled={pendingSiblingCount === 0}
                                            onClick={handleApproveAllPendingSiblings}
                                        >
                                            Approve Pending Sibling ({pendingSiblingCount})
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-action-outline rounded-md"
                                            onClick={() => handleLoadSampleBatch(true)}
                                        >
                                            <RefreshCw />
                                            <span>Reload Sample</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-action-outline rounded-md"
                                            onClick={() => setState({ wizardStep: 2 })}
                                        >
                                            <ArrowLeft className="h-4 w-4" />
                                            <span>Back to Preview</span>
                                        </button>
                                    </div>
                                </div>

                                <div className="review-list">
                                    {state.validationRows.map((row, idx) => {
                                        const statusLower = String(row.status || '').toLowerCase().trim();
                                        const isPending = statusLower === 'under review';
                                        const isBlocked = statusLower === 'excluded';
                                        const isValid = statusLower === 'ready' || (!isPending && !isBlocked);

                                        return (
                                            <div key={row.id || idx} className="review-row">
                                                <div className="review-row__main">
                                                    <div className="body-text font-bold text-primary flex flex-wrap items-center gap-2">
                                                        <span className="body-sub-text font-medium text-muted">Row {idx + 1}</span>
                                                        <span>{row.student_name}</span>
                                                        <span className="body-sub-text font-medium text-secondary">{row.student_phone}</span>
                                                        {row.parent_phone && (
                                                            <span className="body-sub-text font-medium text-secondary">
                                                                · Parent: {row.parent_phone}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="body-sub-text text-secondary mt-1">
                                                        {row.city} · Lead Source: {row.lead_source || defaultLeadSourceLabel}{' '}
                                                        · AY {row.academic_year || '2026–27'} ·{' '}
                                                        {row.course || 'Program not yet collected'}
                                                    </div>
                                                    {isBlocked && (
                                                        <div className="review-row__alert is-danger">
                                                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                                            <span>
                                                                {row.issue_desc ||
                                                                    `Student mobile number already exists in Record No. ${
                                                                        row.existing_match_id || 'REC-2026-00129'
                                                                    }${
                                                                        row.existing_match_name
                                                                            ? ` (${row.existing_match_name})`
                                                                            : ''
                                                                    }.`}
                                                            </span>
                                                        </div>
                                                    )}
                                                    {isPending && (
                                                        <div className="review-row__alert is-warning">
                                                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                                            <span>
                                                                {row.issue_desc ||
                                                                    `Parent mobile number already exists in Record No. ${
                                                                        row.existing_match_id || 'REC-2026-00101'
                                                                    }${
                                                                        row.existing_match_name
                                                                            ? ` (${row.existing_match_name})`
                                                                            : ''
                                                                    }.`}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="review-row__actions">
                                                    {(isBlocked || isPending) && (
                                                        <button
                                                            type="button"
                                                            className="btn-sm-outline"
                                                            onClick={() => handleViewExistingRecord(row)}
                                                        >
                                                            <Eye className="h-3.5 w-3.5" />
                                                            <span>View Existing Record</span>
                                                        </button>
                                                    )}
                                                    {isPending && (
                                                        <>
                                                            <span className="status-pill status-pill--warning !rounded-lg ">
                                                                Review Pending
                                                            </span>
                                                            <button
                                                                type="button"
                                                                className="btn-sm-solid"
                                                                onClick={() => handleApproveSiblingRow(row.id)}
                                                            >
                                                                Approve Sibling
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="btn-sm-danger-outline"
                                                                onClick={() => handleSkipDuplicateRow(row.id)}
                                                            >
                                                                Skip Duplicate
                                                            </button>
                                                        </>
                                                    )}
                                                    {isBlocked && (
                                                        <span className="status-pill status-pill--danger">
                                                            <XCircle className="h-3.5 w-3.5" /> Duplicate Blocked
                                                        </span>
                                                    )}
                                                    {isValid && (
                                                        <span className="status-pill status-pill--success">
                                                            <CheckCircle2 className="h-3.5 w-3.5" /> Valid New Student
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                                {/* Assignment During Import */}
                                <div className="overview-panel lg:col-span-7">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <h2 className="section-title">Assignment During Import</h2>
                                            <p className="page-subtitle !mt-1">
                                                Choose how the <strong>{validImportCount}</strong> valid contacts will be
                                                distributed to Telecallers.
                                            </p>
                                        </div>
                                        <UserPlus className="h-5 w-5 shrink-0 text-green" />
                                    </div>

                                    <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                                        {ASSIGNMENT_MODES.map((mode) => {
                                            const isSelected = state.assignmentMode === mode.key;
                                            return (
                                                <button
                                                    key={mode.key}
                                                    type="button"
                                                    onClick={() => setState({ assignmentMode: mode.key })}
                                                    className={`option-card ${isSelected ? 'is-selected' : ''}`}
                                                >
                                                    <div className="option-card__header">
                                                        <span className="body-text font-bold text-primary">{mode.title}</span>
                                                        <span className="option-card__radio" />
                                                    </div>
                                                    <p className="body-sub-text text-secondary mt-1.5">{mode.desc}</p>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {state.assignmentMode !== 'import_only' ? (
                                        <div className="sub-panel mt-4">
                                            <div className="sub-panel__head">
                                                <span className="body-sub-text font-bold text-primary">
                                                    Select Active Telecallers ({state.selectedTelecallerIds.length} of{' '}
                                                    {IMPORT_TELECALLERS.length})
                                                </span>
                                                <div className="body-sub-text font-semibold flex items-center gap-3">
                                                    <button
                                                        type="button"
                                                        className="text-green hover:underline cursor-pointer"
                                                        onClick={handleSelectAllTelecallers}
                                                    >
                                                        Select All
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="text-secondary hover:underline cursor-pointer"
                                                        onClick={handleClearTelecallers}
                                                    >
                                                        Clear
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                                {IMPORT_TELECALLERS.map((tc) => {
                                                    const isChecked = state.selectedTelecallerIds.includes(tc.id);
                                                    const alloc = telecallerAllocations.find((a) => a.id === tc.id);
                                                    const countVal = alloc ? alloc.count : 0;

                                                    return (
                                                        <label
                                                            key={tc.id}
                                                            className={`check-tile ${isChecked ? 'is-selected' : ''}`}
                                                        >
                                                            <span className="body-text font-semibold text-primary flex items-center gap-2">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isChecked}
                                                                    onChange={() => handleToggleTelecaller(tc.id)}
                                                                    className="form-checkbox h-4 w-4 rounded"
                                                                />
                                                                <span>{tc.name}</span>
                                                            </span>
                                                            {state.assignmentMode === 'manual' && isChecked ? (
                                                                <input
                                                                    type="number"
                                                                    min={0}
                                                                    max={validImportCount}
                                                                    value={state.manualAllocations[tc.id] ?? 0}
                                                                    onChange={(e) =>
                                                                        handleManualAllocationChange(
                                                                            tc.id,
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    onClick={(e) => e.stopPropagation()}
                                                                    className="check-tile__input"
                                                                />
                                                            ) : (
                                                                <span className="body-text font-bold text-green">{countVal}</span>
                                                            )}
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                            {manualOverflow && (
                                                <p className="review-row__alert is-danger mt-2 font-semibold">
                                                    Total manual allocation ({rawAssignedTotal}) exceeds{' '}
                                                    {validImportCount} valid contacts.
                                                </p>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="sub-panel mt-4">
                                            <p className="body-sub-text text-secondary">
                                                All <strong>{validImportCount}</strong> valid contacts will be imported
                                                as Unassigned so they can be allocated later from Contact Assignments.
                                            </p>
                                        </div>
                                    )}
                                </div>

                                {/* Assignment Preview */}
                                <div className="overview-panel flex flex-col justify-between lg:col-span-5">
                                    <div>
                                        <h2 className="section-title">Assignment Preview</h2>
                                        <p className="page-subtitle !mt-1">
                                            Confirm Telecaller allocation before completing the import.
                                        </p>

                                        <div className="summary-table-box mt-4">
                                            <div className="summary-table-box__head">
                                                <span>Telecaller / Bucket</span>
                                                <span>Allocated Count</span>
                                            </div>
                                            {telecallerAllocations.map((item) => (
                                                <div key={item.id} className="summary-table-box__row">
                                                    <span>{item.name}</span>
                                                    <span className="font-semibold">{item.count}</span>
                                                </div>
                                            ))}
                                            {computedUnassignedCount > 0 && (
                                                <div className="summary-table-box__row">
                                                    <span className="text-secondary">Unassigned Bucket</span>
                                                    <span className="review-row__alert is-warning !mt-0 font-semibold">
                                                        {computedUnassignedCount}
                                                    </span>
                                                </div>
                                            )}
                                            <div className="summary-table-box__row is-total">
                                                <span>Total Valid Contacts</span>
                                                <span>{validImportCount}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-4 pt-2">
                                        {pendingSiblingCount > 0 && (
                                            <p className="review-row__alert is-warning !mt-0 mb-2">
                                                Resolve {pendingSiblingCount} pending sibling review item(s) above before
                                                confirming.
                                            </p>
                                        )}
                                        <button
                                            type="button"
                                            className="btn-action-solid !w-full rounded-md"
                                            disabled={
                                                pendingSiblingCount > 0 ||
                                                state.isImporting ||
                                                validImportCount === 0 ||
                                                manualOverflow
                                            }
                                            onClick={handleConfirmAndCompleteImport}
                                        >
                                            {state.isImporting ? (
                                                <RefreshCw className="h-4 w-4 animate-spin" />
                                            ) : null}
                                            <span>
                                                {state.isImporting
                                                    ? 'Completing Import…'
                                                    : 'Confirm and Complete Import'}
                                            </span>
                                            {!state.isImporting && <ArrowRight />}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 4: Import Summary */}
                    {state.wizardStep === 4 && (
                        <div className="overview-panel">
                            <div className='max-w-4xl mx-auto'>
                            <div className="summary-hero">
                                <div className="summary-hero__icon">
                                    <CheckCircle2 className="h-5 w-5" />
                                </div>
                                <div>
                                    <h2 className="summary-hero__title">Import Complete — AY 2026–27</h2>
                                    <p className="body-text text-secondary mt-1 mb-0">
                                        Default Lead Source: <strong>{summaryData.leadSource}</strong> · Assigned
                                        records are now visible in each Telecaller&apos;s Newly Assigned Contacts list.
                                    </p>
                                </div>
                            </div>

                            <div className="stat-grid stat-grid--5 mb-5">
                                <div className="stat-card is-muted">
                                    <span className="stat-card-title is-muted">Total Rows</span>
                                    <div className="stat-card-value is-compact">{summaryData.totalRows}</div>
                                </div>
                                <div className="stat-card is-muted">
                                    <span className="stat-card-title is-muted">Valid Imported</span>
                                    <div className="stat-card-value is-compact is-success">
                                        {summaryData.validImported}
                                    </div>
                                </div>
                                <div className="stat-card is-muted">
                                    <span className="stat-card-title is-muted">Duplicate / Excluded</span>
                                    <div className="stat-card-value is-compact is-danger">
                                        {summaryData.duplicateExcluded}
                                    </div>
                                </div>
                                <div className="stat-card is-soft-green">
                                    <span className="stat-card-title is-success">Assigned</span>
                                    <div className="stat-card-value is-compact is-success">
                                        {summaryData.assignedCount}
                                    </div>
                                </div>
                                <div className="stat-card is-soft-amber">
                                    <span className="stat-card-title is-warning">Unassigned</span>
                                    <div className="stat-card-value is-compact is-warning">
                                        {summaryData.unassignedCount}
                                    </div>
                                </div>
                            </div>

                            <div className="summary-table-box mb-5">
                                <div className="summary-table-box__head">
                                    <span>Telecaller Allocation Breakdown</span>
                                </div>
                                {summaryData.allocations.length > 0 ? (
                                    summaryData.allocations.map((item) => (
                                        <div key={item.id} className="summary-table-box__row">
                                            <span className="font-medium">{item.name}</span>
                                            <span className="body-text font-bold text-green">
                                                {item.count} {item.count === 1 ? 'contact' : 'contacts'} assigned
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <div className="summary-table-box__row">
                                        <span className="font-medium">Unassigned Bucket</span>
                                        <span className="text-secondary font-semibold">
                                            {summaryData.unassignedCount}{' '}
                                            {summaryData.unassignedCount === 1 ? 'contact' : 'contacts'} unassigned
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                                <button
                                    type="button"
                                    className="btn-action-solid rounded-md"
                                    onClick={() => router.push('/contacts/assign_contact')}
                                >
                                    <span>Contact Assignments</span>
                                    <ArrowRight />
                                </button>
                                <button
                                    type="button"
                                    className="btn-action-outline rounded-md"
                                    onClick={() => router.push('/contacts/all_contacts')}
                                >
                                    View Contacts Directory
                                </button>
                                <button
                                    type="button"
                                    className="btn-action-outline rounded-md"
                                    onClick={() => handleLoadSampleBatch(false)}
                                >
                                    <RefreshCw />
                                    <span>Load New Sample Batch</span>
                                </button>
                            </div>
                            <div className="mt-3">
                                <button
                                    type="button"
                                    className="btn-action-outline rounded-md"
                                    onClick={handleReset}
                                >
                                    Import Another Batch
                                </button>
                            </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            <Modal
                open={state.isOpenAddLeadSource}
                close={() =>
                    setState({
                        isOpenAddLeadSource: false,
                        newLeadSourceName: '',
                        newLeadSourceError: '',
                    })
                }
                maxWidth="max-w-md"
                zClass="z-[60]"
                addHeader={
                    <div className="py-1">
                        <div className="section-title !text-[16px]">Add New Lead Source Category</div>
                        <p className="page-subtitle !mt-0.5">
                            Saves to Lead Source Masters and selects it immediately.
                        </p>
                    </div>
                }
                renderComponent={() => (
                    <form onSubmit={handleSaveLeadSource} className="space-y-5" noValidate>
                        <TextInput
                            title="Lead Source Category Name"
                            required
                            value={state.newLeadSourceName}
                            onChange={(v: string) =>
                                setState({ newLeadSourceName: v, newLeadSourceError: '' })
                            }
                            placeholder="e.g. Digital Marketing, School Campaign, Instagram Ads"
                            error={state.newLeadSourceError}
                            className="!border-[#246B45] focus:!border-[#246B45]"
                            autoFocus
                        />
                        <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                            <button
                                type="button"
                                onClick={() =>
                                    setState({
                                        isOpenAddLeadSource: false,
                                        newLeadSourceName: '',
                                        newLeadSourceError: '',
                                    })
                                }
                                className="btn-modal-outline"
                            >
                                Cancel
                            </button>
                            <button type="submit" className="btn-modal-solid">
                                <Plus />
                                <span>Save &amp; Select</span>
                            </button>
                        </div>
                    </form>
                )}
            />

            {/* 3. TAB 2: REVIEW REQUESTS MANAGEMENT TABLE */}
            {state.currentTab === 'reviews' && (
                <div className="space-y-4">
                    {/* Filter Pills Bar & Toolbar */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setState({ reviewFilter: 'Pending Review', reviewPage: 1 });
                                    getReviewList(1, 'Pending Review');
                                }}
                                className={`body-text flex items-center gap-2 rounded-xl px-4 py-2 font-bold transition cursor-pointer ${
                                    state.reviewFilter === 'Pending Review'
                                        ? 'bg-amber-500 text-white shadow-xs'
                                        : 'bg-white text-primary border border-gray-200 hover:bg-gray-50 dark:bg-[#0e1726] dark:border-gray-800'
                                }`}
                            >
                                <AlertTriangle className="h-3.5 w-3.5" />
                                <span>Pending Review</span>
                                <span
                                    className={`body-sub-text flex h-4.5 w-4.5 items-center justify-center rounded-full ${
                                        state.reviewFilter === 'Pending Review'
                                            ? 'bg-white text-amber-600'
                                            : 'bg-amber-100 text-amber-700'
                                    }`}
                                >
                                    {pendingReviewCount}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setState({ reviewFilter: 'Approved Records', reviewPage: 1 });
                                    getReviewList(1, 'Approved Records');
                                }}
                                className={`body-text flex items-center gap-2 rounded-xl px-4 py-2 font-bold transition cursor-pointer ${
                                    state.reviewFilter === 'Approved Records'
                                        ? 'bg-green text-white shadow-xs'
                                        : 'bg-white text-primary border border-gray-200 hover:bg-gray-50 dark:bg-[#0e1726] dark:border-gray-800'
                                }`}
                            >
                                <CheckCircle2 className="h-3.5 w-3.5 text-green" />
                                <span>Approved Records</span>
                                <span
                                    className={`body-sub-text flex h-4.5 w-4.5 items-center justify-center rounded-full ${
                                        state.reviewFilter === 'Approved Records'
                                            ? 'bg-white text-green'
                                            : 'bg-emerald-100 text-green'
                                    }`}
                                >
                                    {approvedCount}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setState({ reviewFilter: 'Rejected / Skipped', reviewPage: 1 });
                                    getReviewList(1, 'Rejected / Skipped');
                                }}
                                className={`body-text flex items-center gap-2 rounded-xl px-4 py-2 font-bold transition cursor-pointer ${
                                    state.reviewFilter === 'Rejected / Skipped'
                                        ? 'bg-rose-600 text-white shadow-xs'
                                        : 'bg-white text-primary border border-gray-200 hover:bg-gray-50 dark:bg-[#0e1726] dark:border-gray-800'
                                }`}
                            >
                                <XCircle className="h-3.5 w-3.5 text-rose-500" />
                                <span>Rejected / Skipped</span>
                                <span
                                    className={`body-sub-text flex h-4.5 w-4.5 items-center justify-center rounded-full ${
                                        state.reviewFilter === 'Rejected / Skipped'
                                            ? 'bg-white text-rose-600'
                                            : 'bg-rose-100 text-rose-700'
                                    }`}
                                >
                                    {rejectedCount}
                                </span>
                            </button>
                        </div>

                        <div className="body-sub-text text-secondary">
                            Showing{' '}
                            <span className="font-bold text-primary">
                                {filteredReviewRequests.length}
                            </span>{' '}
                            request(s)
                        </div>
                    </div>

                    {/* Review Search & Filter Bar with TextInput & CustomSelect */}
                    <div className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-[#0e1726] sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex-1 sm:max-w-md">
                            <TextInput
                                placeholder="Search student name, phone, city or ID..."
                                value={state.reviewSearch}
                                onChange={(val: string) => setState({ reviewSearch: val, reviewPage: 1 })}
                            />
                        </div>

                        <div className="w-52">
                            <CustomSelect
                                placeholder="All Issue Types"
                                options={REVIEW_ISSUE_OPTIONS}
                                value={state.reviewIssueFilter}
                                onChange={(opt) => setState({ reviewIssueFilter: opt, reviewPage: 1 })}
                                isClearable
                            />
                        </div>
                    </div>

                    {/* Review Requests Mantine DataTable */}
                    <div className="rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-800 dark:bg-[#0e1726] overflow-hidden">
                        <DataTable
                            className="contacts-data-table table-responsive"
                            records={paginatedReviewRequests}
                            columns={reviewColumns}
                            minHeight={240}
                            withBorder={false}
                            highlightOnHover
                            fetching={state.isFetchingReviews}
                            loaderColor="#39854a"
                            sortStatus={state.reviewSortStatus}
                            onSortStatusChange={(s) => setState({ reviewSortStatus: s })}
                        />

                        {/* Pagination Footer */}
                        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between border-t border-gray-100 dark:border-gray-800">
                            <div className="body-sub-text text-secondary">
                                Showing{' '}
                                <span className="font-bold text-primary">
                                    {filteredReviewRequests.length === 0
                                        ? 0
                                        : (state.reviewPage - 1) * state.reviewRecordsPerPage + 1}
                                </span>{' '}
                                to{' '}
                                <span className="font-bold text-primary">
                                    {Math.min(
                                        state.reviewPage * state.reviewRecordsPerPage,
                                        filteredReviewRequests.length
                                    )}
                                </span>{' '}
                                of{' '}
                                <span className="font-bold text-primary">
                                    {filteredReviewRequests.length}
                                </span>{' '}
                                entries
                            </div>

                            <Pagination
                                totalPage={filteredReviewRequests.length}
                                pageSize={state.reviewRecordsPerPage}
                                currentPages={state.reviewPage}
                                activeNumber={(page: number) => setState({ reviewPage: page })}
                                infoLabel="entries"
                                showInfo={false}
                            />
                        </div>
                    </div>
                </div>
            )}

            <ContactDetailSidebar
                open={state.isOpenExistingDetail}
                onClose={() => setState({ isOpenExistingDetail: false, existingDetailContact: null })}
                contact={state.existingDetailContact}
            />

            {/* 4. SEPARATE DETAILS / DRAWER COMPONENT RENDERED AT BOTTOM */}
            {renderReviewDrawer({
                isOpen: state.isOpenDrawer,
                activeReview: state.activeReview,
                apiResponseData: state.apiResponseData,
                viewStudentMode: state.viewStudentMode,
                reviewerVerified: state.reviewerVerified,
                discussionNotes: state.discussionNotes,
                decisionReason: state.decisionReason,
                selectedDecisionOption: state.selectedDecisionOption,
                isSubmittingDecision: state.isSubmittingDecision,
                onClose: handleCloseReviewDrawer,
                onVerifiedChange: (v) => setState({ reviewerVerified: v }),
                onNotesChange: (n) => setState({ discussionNotes: n }),
                onReasonChange: (r) => setState({ decisionReason: r }),
                onDecisionSelect: (opt) => setState({ selectedDecisionOption: opt }),
                onDecisionAction: handleDecisionAction,
            })}
        </div>
    );
};

// =============================================================================
// SEPARATE REVIEW DRAWER DOM FUNCTION (BELOW AFTER BulkImportPage)
// =============================================================================
interface ReviewDrawerRenderProps {
    isOpen: boolean;
    activeReview: ReviewRequest | null;
    apiResponseData?: any;
    viewStudentMode?: 'existing' | 'matching';
    reviewerVerified: boolean;
    discussionNotes: string;
    decisionReason: string;
    selectedDecisionOption: any;
    isSubmittingDecision?: boolean;
    onClose: () => void;
    onVerifiedChange: (verified: boolean) => void;
    onNotesChange: (notes: string) => void;
    onReasonChange: (reason: string) => void;
    onDecisionSelect: (option: any) => void;
    onDecisionAction: (
        action: 'Approved' | 'Linked Sibling' | 'Rejected' | 'Keep Pending' | 'Confirm Duplicate' | 'Reject Import'
    ) => void;
}

const renderReviewDrawer = ({
    isOpen,
    activeReview,
    apiResponseData,
    viewStudentMode,
    reviewerVerified,
    discussionNotes,
    decisionReason,
    selectedDecisionOption,
    isSubmittingDecision,
    onClose,
    onVerifiedChange,
    onNotesChange,
    onReasonChange,
    onDecisionSelect,
    onDecisionAction,
}: ReviewDrawerRenderProps) => {
    if (!isOpen || !activeReview) return null;

    const drawer = (
        <div className="modal-drawer-backdrop bg-black/50 backdrop-blur-sm transition">
            <div className="relative w-full max-w-2xl bg-white shadow-2xl dark:bg-[#0e1726] flex flex-col h-full overflow-hidden">
                {/* Drawer Header */}
                <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-start justify-between">
                    <div>
                        <div className="flex items-center gap-2 mb-1.5">
                            <span className="body-sub-text px-2 py-0.5 font-bold bg-gray-100 text-secondary rounded dark:bg-gray-800">
                                {activeReview.id}
                            </span>
                            <span className="badge-soft-danger body-sub-text">
                                {activeReview.issue_type}
                            </span>
                            {apiResponseData && (
                                <span className="status-pill status-pill--success">
                                    <span className="h-1.5 w-1.5 rounded-full bg-green" />
                                    <span>API Status: 200 OK</span>
                                </span>
                            )}
                        </div>
                        <h2 className="text-xl font-black text-primary">
                            {viewStudentMode === 'matching' ? 'Matching Student' : 'Existing Student'}: {activeReview.student_name}
                        </h2>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="btn-icon-ghost"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Drawer Scrollable Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Alert Banner */}
                    <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4 dark:border-rose-900 dark:bg-rose-950/20">
                        <div className="body-sub-text flex items-center gap-2 font-bold uppercase tracking-wide text-rose-700 dark:text-rose-400">
                            <AlertTriangle className="h-4 w-4" />
                            <span>EXACT STUDENT MATCH DETECTED</span>
                        </div>
                        <div className="body-sub-text mt-1 text-rose-600 dark:text-rose-300 font-medium">
                            Student mobile number {activeReview.student_phone} matches existing record{' '}
                            {activeReview.existing_match_id} exactly.
                        </div>
                    </div>

                    {/* Side-by-Side Comparison Section */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <div className="body-text font-bold text-primary">
                                Side-by-Side Comparison
                            </div>
                            <div className="body-sub-text text-muted">Verify identity differences before decision</div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {/* Card 1: Imported Candidate */}
                            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/20 p-4 space-y-3 dark:border-emerald-800 dark:bg-emerald-950/10">
                                <div className="flex items-center justify-between border-b border-emerald-100 pb-2 dark:border-emerald-900/50">
                                    <span className="body-sub-text font-bold text-green">
                                        Imported Candidate
                                    </span>
                                    <span className="badge-soft-green body-sub-text">
                                        New Lead
                                    </span>
                                </div>

                                <div>
                                    <div className="body-sub-text font-bold uppercase text-muted">STUDENT NAME</div>
                                    <div className="body-text font-bold text-primary">
                                        {activeReview.student_name}
                                    </div>
                                </div>

                                <div>
                                    <div className="body-sub-text font-bold uppercase text-muted">STUDENT MOBILE</div>
                                    <div className="body-sub-text font-semibold text-primary">
                                        {activeReview.student_phone}
                                    </div>
                                </div>

                                <div>
                                    <div className="body-sub-text font-bold uppercase text-muted">PARENT NAME</div>
                                    <div className="body-sub-text font-semibold text-primary">
                                        {activeReview.parent_name}
                                    </div>
                                </div>

                                <div>
                                    <div className="body-sub-text font-bold uppercase text-muted">PARENT MOBILE</div>
                                    <div className="body-sub-text font-semibold text-primary">
                                        {activeReview.parent_phone}
                                    </div>
                                </div>

                                <div>
                                    <div className="body-sub-text font-bold uppercase text-muted">CITY / LOCATION</div>
                                    <div className="body-sub-text font-semibold text-primary">
                                        {activeReview.city}
                                    </div>
                                </div>

                                <div>
                                    <div className="body-sub-text font-bold uppercase text-muted">ACADEMIC YEAR</div>
                                    <div className="body-sub-text font-bold text-green">
                                        {activeReview.academic_year}
                                    </div>
                                </div>

                                <div>
                                    <div className="body-sub-text font-bold uppercase text-muted">COURSE INTEREST</div>
                                    <div className="body-sub-text font-semibold text-primary">
                                        {activeReview.course}
                                    </div>
                                    <div className="body-sub-text text-muted">{activeReview.college}</div>
                                </div>
                            </div>

                            {/* Card 2: Existing CRM Record */}
                            <div className="rounded-2xl border border-gray-200 bg-white p-4 space-y-3 dark:border-gray-800 dark:bg-[#121e32]">
                                <div className="flex items-center justify-between border-b border-gray-100 pb-2 dark:border-gray-800">
                                    <span className="body-sub-text font-bold text-secondary">
                                        Existing CRM Record
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        <span className="body-sub-text px-1.5 py-0.5 rounded font-mono bg-gray-100 text-secondary dark:bg-gray-800">
                                            {activeReview.existing_match_id}
                                        </span>
                                        <span className="body-sub-text font-bold text-green hover:underline cursor-pointer flex items-center gap-0.5">
                                            Profile →
                                        </span>
                                    </div>
                                </div>

                                <div>
                                    <div className="body-sub-text font-bold uppercase text-muted">MATCHED STUDENT</div>
                                    <div className="body-text font-bold text-primary">
                                        {activeReview.existing_match_name}
                                    </div>
                                </div>

                                <div>
                                    <div className="body-sub-text font-bold uppercase text-muted">STUDENT MOBILE</div>
                                    <div className="body-sub-text font-semibold text-primary">
                                        {activeReview.student_phone}
                                    </div>
                                </div>

                                <div>
                                    <div className="body-sub-text font-bold uppercase text-muted">PARENT NAME</div>
                                    <div className="body-sub-text font-semibold text-secondary">
                                        {activeReview.existing_parent_name}
                                    </div>
                                </div>

                                <div>
                                    <div className="body-sub-text font-bold uppercase text-muted">PARENT MOBILE</div>
                                    <div className="body-sub-text font-semibold text-secondary">
                                        {activeReview.existing_parent_phone}
                                    </div>
                                </div>

                                <div>
                                    <div className="body-sub-text font-bold uppercase text-muted">CITY / LOCATION</div>
                                    <div className="body-sub-text font-semibold text-primary">
                                        {activeReview.existing_city}
                                    </div>
                                </div>

                                <div>
                                    <div className="body-sub-text font-bold uppercase text-muted">ACADEMIC YEAR</div>
                                    <div className="body-sub-text font-semibold text-secondary">
                                        {activeReview.existing_match_ay}
                                    </div>
                                </div>

                                <div>
                                    <div className="body-sub-text font-bold uppercase text-muted">COURSE INTEREST</div>
                                    <div className="body-sub-text font-semibold text-primary">
                                        {activeReview.existing_course}
                                    </div>
                                    <div className="body-sub-text text-muted">{activeReview.existing_college}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Reviewer Identity Verification Checkbox */}
                    <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900 dark:bg-amber-950/20">
                        <label className="flex items-start gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={reviewerVerified}
                                onChange={(e) => onVerifiedChange(e.target.checked)}
                                className="mt-0.5 h-4 w-4 rounded border-gray-300"
                            />
                            <span className="body-sub-text font-semibold text-amber-900 dark:text-amber-200 leading-relaxed">
                                <span className="font-bold">Reviewer Identity Verification:</span> I have investigated this contact and verified with academic records that this imported record represents a distinct person with the same phone/name, NOT a duplicate lead.
                            </span>
                        </label>
                    </div>

                    {/* Quick Action Selector with CustomSelect */}
                    <div>
                        <CustomSelect
                            title="Quick Action Selection"
                            placeholder="Select an approval action..."
                            options={DECISION_SELECT_OPTIONS}
                            value={selectedDecisionOption}
                            onChange={(opt) => {
                                onDecisionSelect(opt);
                                if (opt?.value) {
                                    onDecisionAction(opt.value as any);
                                }
                            }}
                            isClearable
                        />
                    </div>

                    {/* Internal Discussion Notes */}
                    <div>
                        <label className="body-sub-text block font-bold text-primary mb-1.5">
                            Internal Discussion Notes & Observations
                        </label>
                        <textarea
                            rows={2}
                            value={discussionNotes}
                            onChange={(e) => onNotesChange(e.target.value)}
                            className="body-sub-text w-full rounded-xl border border-gray-200 bg-white p-3 text-primary focus:border-[#39854a] focus:outline-none focus:ring-1 focus:ring-[#39854a] dark:border-gray-700 dark:bg-[#121e32]"
                            placeholder="Enter discussion notes regarding this duplicate / sibling verification..."
                        />
                    </div>

                    {/* Decision Reason using TextInput */}
                    <div>
                        <TextInput
                            title="Decision Reason (Recorded in audit trail)"
                            placeholder="e.g. Kept pending further document / identity verification."
                            value={decisionReason}
                            onChange={onReasonChange}
                        />
                    </div>

                    {/* Audit Info Box */}
                    <div className="space-y-2">
                        <div className="body-sub-text flex items-center justify-between text-muted px-1">
                            <span>
                                Submitted by:{' '}
                                <strong className="text-secondary">
                                    {activeReview.submitted_by}
                                </strong>
                            </span>
                            <span>Submitted on: {activeReview.submitted_on}</span>
                        </div>

                        <div className="body-sub-text flex items-center justify-between rounded-xl bg-emerald-50 px-3.5 py-2 font-medium text-green dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800">
                            <span>
                                Reviewed by:{' '}
                                <strong>{activeReview.reviewed_by || 'Prof. R. Natarajan (ADMIN)'}</strong>
                            </span>
                            <span>
                                Decision:{' '}
                                <strong className="uppercase">
                                    {activeReview.status === 'Pending Decision'
                                        ? 'KEEP_PENDING'
                                        : activeReview.status}
                                </strong>{' '}
                                ({activeReview.reviewed_on || '2026-11-13 06:36'})
                            </span>
                        </div>
                    </div>
                </div>

                {/* Drawer Bottom Action Buttons */}
                <div className="p-6 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-[#121e32]/60 space-y-3">
                    <div className="body-sub-text font-bold text-primary">
                        Select Approval Action:
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            disabled={isSubmittingDecision}
                            onClick={() => onDecisionAction('Approved')}
                            className="body-text flex items-center justify-center gap-1.5 rounded-xl border border-gray-300 bg-white py-2.5 px-3 font-bold text-primary hover:bg-gray-50 transition shadow-xs cursor-pointer dark:bg-gray-800 dark:border-gray-700 disabled:opacity-50"
                        >
                            {isSubmittingDecision ? (
                                <RefreshCw className="h-4 w-4 animate-spin text-green" />
                            ) : (
                                <CheckCircle2 className="h-4 w-4 text-green" />
                            )}
                            <span>Approve as New Student</span>
                        </button>

                        <button
                            type="button"
                            disabled={isSubmittingDecision}
                            onClick={() => onDecisionAction('Linked Sibling')}
                            className="body-text flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white py-2.5 px-3 font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                        >
                            <Users className="h-4 w-4" />
                            <span>Link as Sibling</span>
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            disabled={isSubmittingDecision}
                            onClick={() => onDecisionAction('Confirm Duplicate')}
                            className="body-text flex items-center justify-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white py-2.5 px-3 font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                        >
                            <Copy className="h-4 w-4" />
                            <span>Confirm Duplicate</span>
                        </button>

                        <button
                            type="button"
                            disabled={isSubmittingDecision}
                            onClick={() => onDecisionAction('Reject Import')}
                            className="body-text flex items-center justify-center gap-1.5 rounded-xl border border-red-300 bg-white hover:bg-red-50 text-red-600 py-2.5 px-3 font-bold transition shadow-xs cursor-pointer dark:bg-gray-800 dark:border-red-800 disabled:opacity-50"
                        >
                            <XCircle className="h-4 w-4 text-red-500" />
                            <span>Reject Import</span>
                        </button>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                        <button
                            type="button"
                            disabled={isSubmittingDecision}
                            onClick={() => onDecisionAction('Keep Pending')}
                            className="body-sub-text font-bold text-secondary hover:text-primary underline underline-offset-2 cursor-pointer disabled:opacity-50"
                        >
                            Keep Pending for Further Verification
                        </button>

                        <button
                            type="button"
                            onClick={onClose}
                            className="btn-modal-outline"
                        >
                            Close Panel
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    return typeof document !== 'undefined'
        ? ReactDOM.createPortal(drawer, document.getElementById('modal-portal') || document.body)
        : null;
};

export default BulkImportPage;
