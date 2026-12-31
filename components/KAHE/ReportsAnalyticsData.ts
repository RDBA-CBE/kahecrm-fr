import type {
    AreaTrendPoint,
    DonutSliceItem,
    GroupedBarGroup,
    HorizontalBarItem,
} from '@/components/KAHE/ReportCharts';
import {
    CONTACT_ACADEMIC_YEAR_OPTIONS,
    CONTACT_CITY_OPTIONS,
    CONTACT_INSTITUTION_OPTIONS,
    CONTACT_STAFF_OPTIONS,
} from '@/components/KAHE/ContactsFilterData';

export type ReportTabId =
    | 'pipeline'
    | 'assignments'
    | 'telecaller'
    | 'counsellor'
    | 'followup'
    | 'institution'
    | 'whatsapp';

export type ReportPeriodKey =
    | 'all'
    | 'today'
    | 'week'
    | 'last_week'
    | 'month'
    | 'last_month'
    | 'last_3_months'
    | 'year'
    | 'custom';

export const REPORT_TABS: { id: ReportTabId; label: string }[] = [
    { id: 'pipeline', label: 'Admission Pipeline' },
    { id: 'assignments', label: 'Assignments & Imports' },
    { id: 'telecaller', label: 'Telecaller Performance' },
    { id: 'counsellor', label: 'Counsellor Calling & Activity' },
    { id: 'followup', label: 'Follow-up Analytics' },
    { id: 'institution', label: 'Institution-wise Admissions' },
    { id: 'whatsapp', label: 'WhatsApp Outreach' },
];

export const REPORT_ACADEMIC_YEARS = CONTACT_ACADEMIC_YEAR_OPTIONS;

export const REPORT_INSTITUTIONS = CONTACT_INSTITUTION_OPTIONS.map((o) =>
    o.value === 'All Institutions'
        ? { value: 'All Institutions', label: 'All Institutions' }
        : {
            value: o.value,
            label:
                o.value === 'KAHE'
                    ? 'KAHE — Karpagam Academy of Higher Education'
                    : o.value === 'KCE'
                        ? 'KCE — Karpagam College of Engineering'
                        : o.value === 'KIT'
                            ? 'KIT — Karpagam Institute of Technology'
                            : o.value === 'KCP'
                                ? 'KCP — Karpagam College of Pharmacy'
                                : o.value === 'KSA'
                                    ? 'KSA — Karpagam School of Architecture'
                                    : o.label,
        }
);

export const REPORT_CITIES = CONTACT_CITY_OPTIONS.map((o) =>
    o.value === 'All Cities' ? { value: 'All Cities / Districts', label: 'All Cities / Districts' } : o
);

export const REPORT_STAFF = [
    { value: 'All Staff', label: 'All Staff' },
    ...CONTACT_STAFF_OPTIONS.filter((o) => o.value !== 'All Telecallers' && o.value !== 'Unassigned'),
];

// ── Tab 1: Admission Pipeline ───────────────────────────────────────────────
export const PIPELINE_FUNNEL_ITEMS: HorizontalBarItem[] = [
    { id: 'total', label: 'Total Enquiries', value: 52, pct: 100, color: '#246b45' },
    { id: 'contacted', label: 'Contacted', value: 25, pct: 48, stepLabel: 'step 48%', color: '#246b45' },
    { id: 'interested', label: 'Interested', value: 20, pct: 38, stepLabel: 'step 80%', color: '#2f7a51' },
    {
        id: 'counselling',
        label: 'Counselling Referred',
        value: 13,
        pct: 25,
        stepLabel: 'step 65%',
        color: '#408f65',
    },
    { id: 'applied', label: 'Applied', value: 8, pct: 15, stepLabel: 'step 62%', color: '#63a983' },
    {
        id: 'admitted',
        label: 'Verified Admitted',
        subLabel: 'Admin verified',
        value: 4,
        pct: 8,
        stepLabel: 'step 50%',
        color: '#14532d',
    },
];

export const ENQUIRY_SOURCES_SLICES: DonutSliceItem[] = [
    { id: 'digital', label: 'Digital Marketing', value: 15, pct: 29, color: '#246b45' },
    { id: 'website', label: 'Website', value: 9, pct: 17, color: '#408f65' },
    { id: 'fair', label: 'Education Fair', value: 5, pct: 10, color: '#3b5998' },
    { id: 'school-outreach', label: 'School Outreach', value: 5, pct: 10, color: '#b45309' },
    { id: 'walkin', label: 'Walk-in', value: 4, pct: 8, color: '#0f766e' },
    { id: 'tele', label: 'Tele-Campaign', value: 4, pct: 8, color: '#64748b' },
    { id: 'alumni', label: 'Alumni Referral', value: 3, pct: 6, color: '#b91c1c' },
    { id: 'bulk', label: 'Bulk Import', value: 3, pct: 6, color: '#15803d' },
    { id: 'school-camp', label: 'School Campaign', value: 2, pct: 4, color: '#475569' },
    { id: 'teacher', label: 'Teacher Referral', value: 2, pct: 4, color: '#334155' },
];

export const PIPELINE_SNAPSHOT_ROWS = [
    { id: 'st-new', stage: 'New', students: 27, share: '52%', topCity: 'Coimbatore' },
    { id: 'st-contacted', stage: 'Contacted', students: 5, share: '10%', topCity: 'Tiruppur' },
    { id: 'st-interested', stage: 'Interested', students: 7, share: '13%', topCity: 'Trichy' },
    { id: 'st-counselling', stage: 'Counselling', students: 5, share: '10%', topCity: 'Coimbatore' },
    { id: 'st-applied', stage: 'Applied', students: 4, share: '8%', topCity: 'Palakkad' },
    { id: 'st-admitted', stage: 'Admitted', students: 4, share: '8%', topCity: 'Dindigul' },
];

// ── Tab 2: Assignments & Imports ────────────────────────────────────────────
export const ASSIGNMENT_CHART_GROUPS: GroupedBarGroup[] = [
    { label: 'Priya', values: { contacted: 11, notContacted: 10 } },
    { label: 'Arunachalam', values: { contacted: 8, notContacted: 7 } },
    { label: 'Deepika', values: { contacted: 6, notContacted: 5 } },
];

export const DATE_WISE_ASSIGNMENT_ROWS = [
    { id: 'd-1', date: '07/12/2026', total: 23, initial: 23, reassigned: 0 },
    { id: 'd-2', date: '06/12/2026', total: 2, initial: 2, reassigned: 0 },
    { id: 'd-3', date: '05/12/2026', total: 2, initial: 2, reassigned: 0 },
    { id: 'd-4', date: '04/12/2026', total: 4, initial: 4, reassigned: 0 },
    { id: 'd-5', date: '02/12/2026', total: 6, initial: 6, reassigned: 0 },
    { id: 'd-6', date: '30/11/2026', total: 3, initial: 2, reassigned: 1 },
    { id: 'd-7', date: '28/11/2026', total: 2, initial: 2, reassigned: 0 },
    { id: 'd-8', date: '25/11/2026', total: 1, initial: 1, reassigned: 0 },
    { id: 'd-9', date: '22/11/2026', total: 1, initial: 1, reassigned: 0 },
    { id: 'd-10', date: '19/11/2026', total: 1, initial: 1, reassigned: 0 },
    { id: 'd-11', date: '15/11/2026', total: 1, initial: 1, reassigned: 0 },
    { id: 'd-12', date: '12/11/2026', total: 1, initial: 1, reassigned: 0 },
    { id: 'd-13', date: '08/11/2026', total: 0, initial: 0, reassigned: 0 },
    { id: 'd-14', date: '04/11/2026', total: 0, initial: 0, reassigned: 0 },
    { id: 'd-15', date: '01/11/2026', total: 0, initial: 0, reassigned: 0 },
];

export const STAFF_ASSIGNMENT_COVERAGE_ROWS = [
    {
        id: 'tc-1',
        telecaller: 'Priya Nair',
        assignedPeriod: 21,
        totalWorkload: 21,
        notYetContacted: 10,
        contacted: 11,
        coverage: '52%',
    },
    {
        id: 'tc-2',
        telecaller: 'Arunachalam S.',
        assignedPeriod: 15,
        totalWorkload: 15,
        notYetContacted: 7,
        contacted: 8,
        coverage: '53%',
    },
    {
        id: 'tc-3',
        telecaller: 'Deepika M.',
        assignedPeriod: 11,
        totalWorkload: 11,
        notYetContacted: 5,
        contacted: 6,
        coverage: '55%',
    },
];

// ── Tab 3: Telecaller Performance ───────────────────────────────────────────
export const TELECALLER_CALL_GROUPS: GroupedBarGroup[] = [
    { label: 'Priya', values: { attempts: 13, connected: 11 } },
    { label: 'Arunachalam', values: { attempts: 10, connected: 7 } },
    { label: 'Deepika', values: { attempts: 8, connected: 6 } },
];

export const TELECALLER_OUTCOME_ITEMS: HorizontalBarItem[] = [
    { id: 'interested', label: 'Interested', value: 8, pct: 27, color: '#246b45' },
    { id: 'callback', label: 'Callback', value: 6, pct: 20, color: '#2b547e' },
    { id: 'busy', label: 'Busy', value: 5, pct: 17, color: '#6b7280' },
    { id: 'no-answer', label: 'No Answer', value: 5, pct: 17, color: '#64748b' },
    { id: 'not-interested', label: 'Not Interested', value: 4, pct: 13, color: '#b91c1c' },
    { id: 'wrong', label: 'Wrong Number', value: 2, pct: 6, color: '#b45309' },
];

export const TELECALLER_BREAKDOWN_ROWS = [
    {
        id: 'tb-1',
        telecaller: 'Priya Nair',
        assignedEnquiries: 21,
        callAttempts: 13,
        successfulContacts: 11,
        uniqueStudents: 9,
        connectRate: '85%',
        counsellingReferrals: 5,
    },
    {
        id: 'tb-2',
        telecaller: 'Arunachalam S.',
        assignedEnquiries: 15,
        callAttempts: 10,
        successfulContacts: 7,
        uniqueStudents: 7,
        connectRate: '70%',
        counsellingReferrals: 2,
    },
    {
        id: 'tb-3',
        telecaller: 'Deepika M.',
        assignedEnquiries: 11,
        callAttempts: 8,
        successfulContacts: 6,
        uniqueStudents: 6,
        connectRate: '75%',
        counsellingReferrals: 3,
    },
];

// ── Tab 4: Counsellor Calling & Activity ────────────────────────────────────
export const COUNSELLOR_CALL_GROUPS: GroupedBarGroup[] = [
    { label: 'Prof. Rajesh', values: { callsMade: 4, studentsContacted: 4 } },
    { label: 'Dr. Meenakshi', values: { callsMade: 2, studentsContacted: 2 } },
];

export const COUNSELLOR_OUTCOME_ITEMS: HorizontalBarItem[] = [
    { id: 'c-int', label: 'Interested', value: 4, pct: 67, color: '#246b45' },
    { id: 'c-cb', label: 'Callback', value: 1, pct: 17, color: '#2b547e' },
    { id: 'c-na', label: 'No Answer', value: 1, pct: 17, color: '#475569' },
];

export const COUNSELLOR_BREAKDOWN_ROWS = [
    {
        id: 'cb-1',
        counsellor: 'Prof. Rajesh Kumar',
        callsMade: 4,
        studentsContacted: 4,
        connectRate: '75%',
        pendingFollowups: 3,
        counsellingCompleted: 4,
    },
    {
        id: 'cb-2',
        counsellor: 'Dr. Meenakshi V.',
        callsMade: 2,
        studentsContacted: 2,
        connectRate: '100%',
        pendingFollowups: 1,
        counsellingCompleted: 4,
    },
];

export const COUNSELLOR_CALL_LOG_ROWS = [
    {
        id: 'log-1',
        recordNumber: 'REC-2026-00101',
        student: 'Harishankar Balasubramanian',
        counsellor: 'Prof. Rajesh Kumar',
        dateTime: 'Today · 9:20 AM',
        outcome: 'Callback',
        remarks: 'Spoke with father to confirm 11:00 AM campus visit and CSE lab review...',
    },
    {
        id: 'log-2',
        recordNumber: 'REC-2026-00103',
        student: 'Praveen Kumar Venkatesh',
        counsellor: 'Dr. Meenakshi V.',
        dateTime: 'Today · 9:50 AM',
        outcome: 'Interested',
        remarks: 'Called student to confirm 2:30 PM video session and MBA Finance &...',
    },
    {
        id: 'log-3',
        recordNumber: 'REC-2026-00106',
        student: 'Sneha Parameswaran',
        counsellor: 'Prof. Rajesh Kumar',
        dateTime: 'Today · 9:30 AM',
        outcome: 'Interested',
        remarks: 'Confirmed B.Arch application APP-2026-441 documents with parent...',
    },
    {
        id: 'log-4',
        recordNumber: 'REC-2026-00110',
        student: 'Sanjay Vigneshwar',
        counsellor: 'Prof. Rajesh Kumar',
        dateTime: 'Today · 10:05 AM',
        outcome: 'No Answer',
        remarks: 'Called to confirm tomorrow 10:30 AM campus counselling; schedule...',
    },
    {
        id: 'log-5',
        recordNumber: 'REC-2026-00115',
        student: 'Shruthi Narayanan',
        counsellor: 'Prof. Rajesh Kumar',
        dateTime: '2 days ago · 2:40 PM',
        outcome: 'Interested',
        remarks: 'Confirmed Chancellor Merit Scholarship eligibility documents with pa...',
    },
    {
        id: 'log-6',
        recordNumber: 'REC-2026-00086',
        student: 'Kavya Senthilkumar',
        counsellor: 'Dr. Meenakshi V.',
        dateTime: '23/11/2026 · 10:15 AM',
        outcome: 'Interested',
        remarks: 'Confirmed sibling fee concession details with parent prior to counsell...',
    },
];

// ── Tab 5: Follow-up Analytics ──────────────────────────────────────────────
export const FOLLOWUP_STATUS_SLICES: DonutSliceItem[] = [
    { id: 'fu-due', label: 'Due Today', value: 5, pct: 20, color: '#b45309' },
    { id: 'fu-upcoming', label: 'Upcoming', value: 6, pct: 24, color: '#2b547e' },
    { id: 'fu-overdue', label: 'Overdue', value: 3, pct: 12, color: '#b91c1c' },
    { id: 'fu-completed', label: 'Completed', value: 11, pct: 44, color: '#246b45' },
];

export const FOLLOWUP_TREND_POINTS: AreaTrendPoint[] = [
    { label: 'Q1 Jan–Mar', value: 0 },
    { label: 'Q2 Apr–Jun', value: 0 },
    { label: 'Q3 Jul–Sep', value: 0 },
    { label: 'Q4 Oct–Dec', value: 44 },
];

export const STAFF_COMPLIANCE_ROWS = [
    {
        id: 'sc-1',
        staff: 'Priya Nair',
        roleTag: 'Telecaller',
        totalTasks: 9,
        completed: 5,
        dueScheduled: 3,
        overdue: 1,
    },
    {
        id: 'sc-2',
        staff: 'Arunachalam S.',
        roleTag: 'Telecaller',
        totalTasks: 8,
        completed: 3,
        dueScheduled: 3,
        overdue: 2,
    },
    {
        id: 'sc-3',
        staff: 'Deepika M.',
        roleTag: 'Telecaller',
        totalTasks: 5,
        completed: 3,
        dueScheduled: 2,
        overdue: 0,
    },
    {
        id: 'sc-4',
        staff: 'Prof. Rajesh Kumar',
        roleTag: 'Counsellor',
        totalTasks: 2,
        completed: 0,
        dueScheduled: 2,
        overdue: 0,
    },
    {
        id: 'sc-5',
        staff: 'Dr. Meenakshi V.',
        roleTag: 'Counsellor',
        totalTasks: 1,
        completed: 0,
        dueScheduled: 1,
        overdue: 0,
    },
];

// ── Tab 6: Institution-wise Admissions ──────────────────────────────────────
export const INSTITUTION_BAR_GROUPS: GroupedBarGroup[] = [
    { label: 'KAHE', values: { enquiries: 16, applied: 4, admitted: 1 } },
    { label: 'KCE', values: { enquiries: 10, applied: 1, admitted: 1 } },
    { label: 'KIT', values: { enquiries: 6, applied: 0, admitted: 0 } },
    { label: 'KCP', values: { enquiries: 4, applied: 2, admitted: 2 } },
    { label: 'KSA', values: { enquiries: 4, applied: 1, admitted: 0 } },
];

export const TOP_COURSE_ITEMS: HorizontalBarItem[] = [
    { id: 'c-none', label: 'Course Not Collected', value: 12, pct: 36, color: '#246b45' },
    { id: 'c-becse', label: 'B.E. Computer Science & Engineering', value: 6, pct: 18, color: '#408f65' },
    { id: 'c-bsccs', label: 'B.Sc. Computer Science', value: 5, pct: 15, color: '#2b547e' },
    { id: 'c-barch', label: 'B.Arch. Bachelor of Architecture', value: 4, pct: 12, color: '#b45309' },
    { id: 'c-bpharm', label: 'B.Pharm. Bachelor of Pharmacy', value: 3, pct: 9, color: '#64748b' },
    { id: 'c-btechai', label: 'B.Tech. Artificial Intelligence & Data Science', value: 3, pct: 9, color: '#6b7280' },
];

export const INSTITUTION_SUMMARY_ROWS = [
    {
        id: 'inst-kahe',
        code: 'KAHE',
        institution: 'KAHE — Karpagam Academy of Higher Education',
        enquiries: 16,
        counselling: 5,
        applied: 4,
        admitted: 1,
        conversion: '6%',
    },
    {
        id: 'inst-kce',
        code: 'KCE',
        institution: 'KCE — Karpagam College of Engineering',
        enquiries: 10,
        counselling: 4,
        applied: 1,
        admitted: 1,
        conversion: '10%',
    },
    {
        id: 'inst-kit',
        code: 'KIT',
        institution: 'KIT — Karpagam Institute of Technology',
        enquiries: 6,
        counselling: 0,
        applied: 0,
        admitted: 0,
        conversion: '0%',
    },
    {
        id: 'inst-kcp',
        code: 'KCP',
        institution: 'KCP — Karpagam College of Pharmacy',
        enquiries: 4,
        counselling: 2,
        applied: 2,
        admitted: 2,
        conversion: '50%',
    },
    {
        id: 'inst-ksa',
        code: 'KSA',
        institution: 'KSA — Karpagam School of Architecture',
        enquiries: 4,
        counselling: 2,
        applied: 1,
        admitted: 0,
        conversion: '0%',
    },
];

// ── Tab 7: WhatsApp Outreach ────────────────────────────────────────────────
export const WHATSAPP_CAMPAIGN_BAR_GROUPS: GroupedBarGroup[] = [
    { label: 'AY 2027–28 Out...', values: { selected: 52, excluded: 0 } },
    { label: 'AY 2027–28 Bat...', values: { selected: 52, excluded: 0 } },
    { label: 'Coimbatore Op...', values: { selected: 7, excluded: 0 } },
    { label: 'Salem & Erode...', values: { selected: 4, excluded: 0 } },
    { label: 'Nov Counsellin...', values: { selected: 4, excluded: 0 } },
    { label: 'Nov PG & Phar...', values: { selected: 6, excluded: 0 } },
    { label: 'Erode & Tirup...', values: { selected: 4, excluded: 0 } },
];

export const WHATSAPP_MIX_SLICES: DonutSliceItem[] = [
    { id: 'wa-staff', label: 'Staff Messages Sent', value: 8, pct: 6, color: '#246b45' },
    { id: 'wa-replies', label: 'Student Replies Logged', value: 6, pct: 4, color: '#2b547e' },
    { id: 'wa-broadcasts', label: 'Broadcast Recipients', value: 125, pct: 90, color: '#408f65' },
];

export const WHATSAPP_REPORT_ROWS = [
    {
        id: 'wr-1',
        campaignName: 'AY 2027–28 Admission Outreach Campaign',
        subtitle: 'AY 2027–28 · Location: All',
        location: 'All',
        template: 'College Admission Announcement',
        status: 'Sent (Demo)',
        recipients: 50,
        sentSim: '50',
        deliveredSim: '49',
        responsesSim: '13',
    },
    {
        id: 'wr-2',
        campaignName: 'AY 2027–28 Admission Outreach Campaign',
        subtitle: 'AY 2027–28 · Location: All',
        location: 'All',
        template: 'College Admission Announcement',
        status: 'Sent (Demo)',
        recipients: 50,
        sentSim: '50',
        deliveredSim: '49',
        responsesSim: '13',
    },
    {
        id: 'wr-3',
        campaignName: 'Coimbatore Engineering Open Day',
        subtitle: 'Location: Coimbatore · Opted-in students',
        location: 'Coimbatore',
        template: 'Admission Open Day',
        status: 'Sent (Demo)',
        recipients: 7,
        sentSim: '7',
        deliveredSim: '7',
        responsesSim: '3',
    },
    {
        id: 'wr-4',
        campaignName: 'Salem & Erode Merit Scholarship Outreach',
        subtitle: 'Location: Salem · Opted-in only',
        location: 'Salem',
        template: 'Scholarship Information',
        status: 'Scheduled (Demo)',
        recipients: 4,
        sentSim: '—',
        deliveredSim: '—',
        responsesSim: '—',
    },
    {
        id: 'wr-5',
        campaignName: 'November Early Bird Engineering & AI Counselling Invite',
        subtitle: 'Location: Pollachi · Opted-in only',
        location: 'Pollachi',
        template: 'Counselling Session Invitation',
        status: 'Sent (Demo)',
        recipients: 4,
        sentSim: '4',
        deliveredSim: '4',
        responsesSim: '2',
    },
    {
        id: 'wr-6',
        campaignName: 'November PG & Pharmacy Application Window Reminder',
        subtitle: 'Location: All · Institutions: KCP, KAHE PG',
        location: 'All',
        template: 'Application Deadline Reminder',
        status: 'Sent (Demo)',
        recipients: 6,
        sentSim: '6',
        deliveredSim: '5',
        responsesSim: '2',
    },
    {
        id: 'wr-7',
        campaignName: 'Erode & Tiruppur Campus Visit Invitation',
        subtitle: 'Location: Erode · Draft audience preview',
        location: 'Erode',
        template: 'Campus Visit Invitation',
        status: 'Draft',
        recipients: 4,
        sentSim: '—',
        deliveredSim: '—',
        responsesSim: '—',
    },
];
