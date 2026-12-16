/** Shared static CRM dropdown options + sample contacts (from AI Studio source lists). */

export type ContactSelectOption = { value: string; label: string };

const opt = (value: string, label?: string): ContactSelectOption => ({
    value,
    label: label ?? value,
});

/** Drop the leading "All …" filter sentinel for form selects. */
export const withoutAllOption = (
    options: ContactSelectOption[],
    allValue?: string
): ContactSelectOption[] => {
    if (!options.length) return options;
    if (allValue) return options.filter((o) => o.value !== allValue);
    return options.slice(1);
};

// ── Cities / Districts ──────────────────────────────────────────────────────
export const CONTACT_CITY_VALUES = [
    'Coimbatore',
    'Pollachi',
    'Tiruppur',
    'Erode',
    'Salem',
    'Madurai',
    'Karur',
    'Namakkal',
    'Palakkad',
    'Trichy',
    'Dindigul',
    'Udumalpet',
] as const;

export const CONTACT_CITY_OPTIONS: ContactSelectOption[] = [
    opt('All Cities', 'All Cities / Districts'),
    ...CONTACT_CITY_VALUES.map((c) => opt(c)),
];

export const CONTACT_FORM_CITY_OPTIONS: ContactSelectOption[] = CONTACT_CITY_VALUES.map((c) => opt(c));

// ── Qualifications (filters) ────────────────────────────────────────────────
export const CONTACT_QUALIFICATION_OPTIONS: ContactSelectOption[] = [
    opt('All Qualifications', 'All Qualifications (UG / PG / Diploma)'),
    opt('UG Enquiries (12th / HSC)'),
    opt('Diploma / Lateral Entry'),
    opt('PG Enquiries (Degree)'),
];

/** Qualifying board / exam suggestions (Add Contact Academic Details). */
export const CONTACT_QUALIFYING_BOARD_OPTIONS: ContactSelectOption[] = [
    opt('12th / HSC'),
    opt('Diploma in Engineering'),
    opt('B.Sc. Computer Science'),
    opt('B.Sc. Biotechnology'),
    opt('B.Com.'),
    opt('B.E. / B.Tech.'),
];

// ── Admission Stages ────────────────────────────────────────────────────────
export const CONTACT_STAGE_OPTIONS: ContactSelectOption[] = [
    opt('All Stages', 'All Admission Stages'),
    opt('New'),
    opt('Contacted'),
    opt('Interested'),
    opt('Counselling'),
    opt('Applied'),
    opt('Admitted'),
];

export const CONTACT_FORM_STAGE_OPTIONS: ContactSelectOption[] = withoutAllOption(
    CONTACT_STAGE_OPTIONS,
    'All Stages'
);

// ── Assigned Staff ──────────────────────────────────────────────────────────
export const CONTACT_STAFF_OPTIONS: ContactSelectOption[] = [
    opt('All Telecallers', 'All Assigned Staff'),
    opt('Unassigned', 'Unassigned Only'),
    opt('Priya Nair', 'Priya Nair (Telecaller)'),
    opt('Arunachalam S.', 'Arunachalam S. (Telecaller)'),
    opt('Deepika M.', 'Deepika M. (Telecaller)'),
    opt('Prof. Rajesh Kumar', 'Prof. Rajesh Kumar (Counsellor)'),
    opt('Dr. Meenakshi V.', 'Dr. Meenakshi V. (Counsellor)'),
];

export const CONTACT_TELECALLER_OPTIONS: ContactSelectOption[] = [
    opt('Priya Nair'),
    opt('Arunachalam S.'),
    opt('Deepika M.'),
];

export const CONTACT_COUNSELLOR_OPTIONS: ContactSelectOption[] = [
    opt('Prof. Rajesh Kumar'),
    opt('Dr. Meenakshi V.'),
];

// ── Lead Sources ────────────────────────────────────────────────────────────
export const CONTACT_LEAD_SOURCE_OPTIONS: ContactSelectOption[] = [
    opt('All Lead Sources'),
    opt('Digital Marketing'),
    opt('School Campaign'),
    opt('Education Fair'),
    opt('Website'),
    opt('Walk-in'),
    opt('School Outreach'),
    opt('Alumni Referral'),
    opt('Teacher Referral'),
    opt('Tele-Campaign'),
    opt('Bulk Import'),
    opt('Other'),
];

export const CONTACT_FORM_LEAD_SOURCE_OPTIONS: ContactSelectOption[] = withoutAllOption(
    CONTACT_LEAD_SOURCE_OPTIONS,
    'All Lead Sources'
);

// ── Call Result Statuses ────────────────────────────────────────────────────
export const CONTACT_CALL_RESULT_ALL = 'All Call Result Statuses';

export const CONTACT_CALL_RESULT_VALUES = [
    'Interested',
    'Callback',
    'Busy',
    'No Answer',
    'Not Interested',
    'Wrong Number',
] as const;

export const CONTACT_OUTREACH_OPTIONS: ContactSelectOption[] = [
    opt(CONTACT_CALL_RESULT_ALL),
    ...CONTACT_CALL_RESULT_VALUES.map((v) => opt(v)),
];

export const CONTACT_CALL_RESULT_OPTIONS = CONTACT_OUTREACH_OPTIONS;

// ── Follow-up Statuses ──────────────────────────────────────────────────────
export const CONTACT_FOLLOWUP_STATUS_ALL = 'All Follow-up Statuses';

export const CONTACT_FOLLOWUP_STATUS_VALUES = [
    'Due Today',
    'Upcoming',
    'Overdue',
    'Completed',
] as const;

export const CONTACT_FOLLOWUP_STATUS_OPTIONS: ContactSelectOption[] = [
    opt(CONTACT_FOLLOWUP_STATUS_ALL),
    ...CONTACT_FOLLOWUP_STATUS_VALUES.map((v) => opt(v)),
];

// ── Counselling Statuses ────────────────────────────────────────────────────
export const CONTACT_COUNSELLING_STATUS_ALL = 'All Counselling Statuses';

export const CONTACT_COUNSELLING_STATUS_VALUES = [
    'Pending',
    'In Progress',
    'Completed',
] as const;

export const CONTACT_COUNSELLING_STATUS_OPTIONS: ContactSelectOption[] = [
    opt(CONTACT_COUNSELLING_STATUS_ALL),
    ...CONTACT_COUNSELLING_STATUS_VALUES.map((v) => opt(v)),
];

export const CONTACT_FORM_COUNSELLING_STATUS_OPTIONS: ContactSelectOption[] = withoutAllOption(
    CONTACT_COUNSELLING_STATUS_OPTIONS,
    CONTACT_COUNSELLING_STATUS_ALL
);

// ── Assignment Filter ───────────────────────────────────────────────────────
export const CONTACT_ASSIGNMENT_FILTER_ALL = 'All Assignments';

export const CONTACT_ASSIGNMENT_FILTER_VALUES = [
    'Assigned Today',
    'Not Yet Contacted',
    'My Contacts',
] as const;

export const CONTACT_ASSIGNMENT_FILTER_OPTIONS: ContactSelectOption[] = [
    opt(CONTACT_ASSIGNMENT_FILTER_ALL),
    ...CONTACT_ASSIGNMENT_FILTER_VALUES.map((v) => opt(v)),
];

// ── Sort ────────────────────────────────────────────────────────────────────
export const CONTACT_SORT_OPTIONS: ContactSelectOption[] = [
    opt('assignment_date_newest', 'Assignment Date (Newest)'),
    opt('assignment_date_oldest', 'Assignment Date (Oldest)'),
    opt('newest_enquiry', 'Newest Enquiry'),
    opt('oldest_enquiry', 'Oldest Enquiry'),
    opt('next_follow_up_soonest', 'Next Follow-up (Soonest)'),
    opt('student_name_az', 'Student Name (A–Z)'),
    opt('admission_stage_highest', 'Admission Stage (Highest)'),
];

export const DEFAULT_CONTACT_SORT = CONTACT_SORT_OPTIONS[2]; // newest_enquiry

const STAGE_RANK: Record<string, number> = {
    admitted: 6,
    applied: 5,
    counselling: 4,
    'counselling needed': 4,
    interested: 3,
    contacted: 2,
    new: 1,
    'new lead': 1,
};

const toTimeMs = (val?: string | null): number => {
    if (!val) return 0;
    const ms = Date.parse(String(val));
    return Number.isNaN(ms) ? 0 : ms;
};

export function sortContactsList<T extends Record<string, any>>(
    rows: T[],
    sortValue?: string | null
): T[] {
    const sortKey = String(sortValue || 'newest_enquiry');
    const copy = [...rows];
    copy.sort((a, b) => {
        if (
            sortKey === 'student_name_az' ||
            sortKey === 'Student Name (A-Z)' ||
            sortKey === 'Student Name (A–Z)' ||
            sortKey === 'Student Name A–Z'
        ) {
            return String(a.student_name || '').localeCompare(String(b.student_name || ''));
        }
        if (sortKey === 'Student Name Z–A') {
            return String(b.student_name || '').localeCompare(String(a.student_name || ''));
        }
        if (sortKey === 'assignment_date_newest' || sortKey === 'Assignment Date (Newest)') {
            const aTime = toTimeMs(a.assigned_date || a.created_at);
            const bTime = toTimeMs(b.assigned_date || b.created_at);
            return bTime - aTime;
        }
        if (sortKey === 'assignment_date_oldest' || sortKey === 'Assignment Date (Oldest)') {
            const aTime = toTimeMs(a.assigned_date || a.created_at) || Number.MAX_SAFE_INTEGER;
            const bTime = toTimeMs(b.assigned_date || b.created_at) || Number.MAX_SAFE_INTEGER;
            return aTime - bTime;
        }
        if (sortKey === 'oldest_enquiry' || sortKey === 'Oldest Enquiry') {
            const aTime = toTimeMs(a.created_at || a.assigned_date) || Number.MAX_SAFE_INTEGER;
            const bTime = toTimeMs(b.created_at || b.assigned_date) || Number.MAX_SAFE_INTEGER;
            return aTime - bTime;
        }
        if (sortKey === 'next_follow_up_soonest' || sortKey === 'Next Follow-up (Soonest)') {
            const aFollow = a.follow_up_date || a.next_follow_up || a.next_followup || a.callback_date;
            const bFollow = b.follow_up_date || b.next_follow_up || b.next_followup || b.callback_date;
            const aTime = toTimeMs(aFollow) || Number.MAX_SAFE_INTEGER;
            const bTime = toTimeMs(bFollow) || Number.MAX_SAFE_INTEGER;
            return aTime - bTime;
        }
        if (sortKey === 'admission_stage_highest' || sortKey === 'Admission Stage (Highest)') {
            const aRank = STAGE_RANK[String(a.status || '').toLowerCase()] || 0;
            const bRank = STAGE_RANK[String(b.status || '').toLowerCase()] || 0;
            return bRank - aRank;
        }
        // Default: newest_enquiry
        const aTime = toTimeMs(a.created_at || a.assigned_date);
        const bTime = toTimeMs(b.created_at || b.assigned_date);
        return bTime - aTime;
    });
    return copy;
}

// ── Academic Year ───────────────────────────────────────────────────────────
export const CONTACT_ACADEMIC_YEAR_OPTIONS: ContactSelectOption[] = [
    opt('AY 2025-26', 'AY 2025–26'),
    opt('AY 2026-27', 'AY 2026–27'),
    opt('AY 2027-28', 'AY 2027–28'),
];

// ── Institutions ────────────────────────────────────────────────────────────
/** Filter values stay as short codes used across pages. */
export const CONTACT_INSTITUTION_OPTIONS: ContactSelectOption[] = [
    opt('All Institutions', 'All Karpagam Institutions'),
    opt('KAHE'),
    opt('KCE'),
    opt('KIT'),
    opt('KCP'),
    opt('KSA'),
];

/** Form / interest selects use full institution names (AI Studio). */
export const CONTACT_FORM_INSTITUTION_OPTIONS: ContactSelectOption[] = [
    opt('', 'Not decided yet'),
    opt('KAHE — Karpagam Academy of Higher Education'),
    opt('KCE — Karpagam College of Engineering'),
    opt('KIT — Karpagam Institute of Technology'),
    opt('KCP — Karpagam College of Pharmacy'),
    opt('KSA — Karpagam School of Architecture'),
];

// ── Courses (masters by institution — AI Studio) ────────────────────────────
export const CONTACT_COURSES_BY_INSTITUTION: Record<string, string[]> = {
    'KAHE — Karpagam Academy of Higher Education': [
        'B.E. Computer Science & Engineering',
        'B.Tech. Artificial Intelligence & Data Science',
        'B.Sc. Computer Science',
        'B.Com. Professional Accounting',
        'BBA Aviation Management',
        'MBA Finance & Analytics',
        'MCA Master of Computer Applications',
        'M.Sc. Biotechnology',
    ],
    'KCE — Karpagam College of Engineering': [
        'B.E. Computer Science & Engineering',
        'B.E. Electronics & Communication Engg.',
        'B.Tech. Information Technology',
        'B.E. Mechanical Engineering',
        'M.E. VLSI Design',
    ],
    'KIT — Karpagam Institute of Technology': [
        'B.E. Computer Science & Engineering',
        'B.Tech. AI & Machine Learning',
        'B.E. Electrical & Electronics Engg.',
    ],
    'KCP — Karpagam College of Pharmacy': [
        'B.Pharm. Bachelor of Pharmacy',
        'Pharm.D Doctor of Pharmacy',
        'M.Pharm. Pharmaceutics',
    ],
    'KSA — Karpagam School of Architecture': ['B.Arch. Bachelor of Architecture'],
};

export const CONTACT_COURSE_OPTIONS: ContactSelectOption[] = Array.from(
    new Set(Object.values(CONTACT_COURSES_BY_INSTITUTION).flat())
).map((c) => opt(c));

export const CONTACT_FORM_COURSE_OPTIONS: ContactSelectOption[] = [
    opt('', 'Not decided yet'),
    ...CONTACT_COURSE_OPTIONS,
];

/** Resolve courses array by full institution name or short code (KAHE, KCE, KIT, KCP, KSA). */
const findCoursesForInstitution = (institution?: string | null): string[] | undefined => {
    const key = (institution || '').trim();
    if (!key) return undefined;
    if (CONTACT_COURSES_BY_INSTITUTION[key]) return CONTACT_COURSES_BY_INSTITUTION[key];
    const upper = key.toUpperCase();
    const matchedKey = Object.keys(CONTACT_COURSES_BY_INSTITUTION).find(
        (k) => k.toUpperCase() === upper || k.toUpperCase().startsWith(`${upper} `) || k.toUpperCase().startsWith(`${upper}—`)
    );
    return matchedKey ? CONTACT_COURSES_BY_INSTITUTION[matchedKey] : undefined;
};

/** Course options for a selected institution full name or short code (empty = all + Not decided). */
export const getContactCourseOptionsForInstitution = (
    institutionFullName?: string | null
): ContactSelectOption[] => {
    const courses = findCoursesForInstitution(institutionFullName);
    if (!courses?.length) return CONTACT_FORM_COURSE_OPTIONS;
    return [opt('', 'Not decided yet'), ...courses.map((c) => opt(c))];
};

/** Filter course options for a selected institution (short code or full name; "All Institutions" = all). */
export const getFilterCourseOptionsForInstitution = (
    institution?: string | null
): ContactSelectOption[] => {
    const key = (institution || '').trim();
    if (!key || key === 'All Institutions') {
        return [opt('All Courses'), ...CONTACT_COURSE_OPTIONS];
    }
    const courses = findCoursesForInstitution(key);
    if (!courses?.length) return [opt('All Courses'), ...CONTACT_COURSE_OPTIONS];
    return [opt('All Courses'), ...courses.map((c) => opt(c))];
};

// ── Specializations (masters by institution + course — AI Studio) ───────────
export type ContactSpecializationMaster = {
    institutionFullName: string;
    courseName: string;
    name: string;
};

export const CONTACT_SPECIALIZATION_MASTERS: ContactSpecializationMaster[] = [
    {
        institutionFullName: 'KCE — Karpagam College of Engineering',
        courseName: 'B.E. Computer Science & Engineering',
        name: 'Cloud & DevOps',
    },
    {
        institutionFullName: 'KCE — Karpagam College of Engineering',
        courseName: 'B.E. Computer Science & Engineering',
        name: 'Cyber Security',
    },
    {
        institutionFullName: 'KCE — Karpagam College of Engineering',
        courseName: 'B.E. Electronics & Communication Engg.',
        name: 'VLSI & Embedded Systems',
    },
    {
        institutionFullName: 'KAHE — Karpagam Academy of Higher Education',
        courseName: 'B.Tech. Artificial Intelligence & Data Science',
        name: 'Generative AI & Data Engineering',
    },
    {
        institutionFullName: 'KAHE — Karpagam Academy of Higher Education',
        courseName: 'B.Sc. Computer Science',
        name: 'Cyber Security & Forensics',
    },
    {
        institutionFullName: 'KAHE — Karpagam Academy of Higher Education',
        courseName: 'MBA Finance & Analytics',
        name: 'Corporate Finance & FinTech',
    },
    {
        institutionFullName: 'KAHE — Karpagam Academy of Higher Education',
        courseName: 'MCA Master of Computer Applications',
        name: 'Full-Stack & Cloud Engineering',
    },
    {
        institutionFullName: 'KIT — Karpagam Institute of Technology',
        courseName: 'B.Tech. AI & Machine Learning',
        name: 'Applied Machine Learning & Robotics',
    },
];

export const CONTACT_SPECIALIZATION_OPTIONS: ContactSelectOption[] =
    CONTACT_SPECIALIZATION_MASTERS.map((s) => opt(s.name));

export const CONTACT_FORM_SPECIALIZATION_OPTIONS: ContactSelectOption[] = [
    opt('', 'General / No preference'),
    ...CONTACT_SPECIALIZATION_OPTIONS,
];

export const getContactSpecializationOptions = (
    institutionFullName?: string | null,
    courseName?: string | null
): ContactSelectOption[] => {
    const inst = (institutionFullName || '').trim();
    const course = (courseName || '').trim();
    const filtered = CONTACT_SPECIALIZATION_MASTERS.filter(
        (s) =>
            (!inst || s.institutionFullName === inst) && (!course || s.courseName === course)
    );
    if (!filtered.length) {
        return [opt('', 'General / No preference')];
    }
    return [opt('', 'General / No preference'), ...filtered.map((s) => opt(s.name))];
};

// ── Reference source ────────────────────────────────────────────────────────
export const CONTACT_REFERENCE_OPTIONS: ContactSelectOption[] = [
    opt('Direct / None'),
    opt('School'),
    opt('Teacher'),
    opt('Sibling'),
    opt('Alumni'),
    opt('Existing Student'),
    opt('Walk-in'),
    opt('Other'),
];

// ── Parent relation / gender ────────────────────────────────────────────────
export const CONTACT_RELATION_OPTIONS: ContactSelectOption[] = [
    opt('Father'),
    opt('Mother'),
    opt('Guardian'),
];

export const CONTACT_GENDER_OPTIONS: ContactSelectOption[] = [
    opt('Male'),
    opt('Female'),
    opt('Other'),
];

export const CONTACT_GENDER_OPTIONS_WITH_UNKNOWN: ContactSelectOption[] = [
    opt('Not collected'),
    opt('Male'),
    opt('Female'),
];

// ── Documents ───────────────────────────────────────────────────────────────
export const CONTACT_DOCUMENT_OPTIONS: ContactSelectOption[] = [
    opt('10th Marksheet'),
    opt('12th Marksheet'),
    opt('Diploma Certificate'),
    opt('UG Marksheet / Degree'),
    opt('Aadhaar Card'),
    opt('Transfer Certificate'),
    opt('Other Documents'),
];

// ── Session / counselling helpers (existing modal fields) ───────────────────
export const CONTACT_SESSION_MODE_OPTIONS: ContactSelectOption[] = [
    opt('On-Campus'),
    opt('Online'),
    opt('Phone'),
];

// ── Call / follow-up outcome filters ────────────────────────────────────────
export const CONTACT_CALL_OUTCOME_OPTIONS: ContactSelectOption[] = [
    opt('All Call Results'),
    ...CONTACT_CALL_RESULT_VALUES.map((v) => opt(v)),
];

export const CONTACT_FOLLOWUP_OUTCOME_OPTIONS: ContactSelectOption[] = [
    opt('All Outcomes'),
    ...CONTACT_CALL_RESULT_VALUES.map((v) => opt(v)),
];

export const CONTACT_FOLLOWUP_STAFF_FILTER_OPTIONS: ContactSelectOption[] = [
    opt('All Responsible Staff'),
    ...CONTACT_STAFF_OPTIONS.filter((o) => o.value !== 'All Telecallers' && o.value !== 'Unassigned').map((o) =>
        opt(o.value, o.value)
    ),
];

/** Sample rows for All Contacts / My Contacts table (static, for UI until API is wired). */
export interface ContactsSampleRow {
    id: string;
    student_name: string;
    badge?: string;
    enquiry_id: string;
    record_number: string;
    qualification: string;
    phone_number: string;
    parent_phone: string;
    city: string;
    area: string;
    target_course: string;
    institution: string;
    assigned_to: string;
    assigned_role?: string;
    status: string;
    lead_source: string;
    outreach_status: string;
    assigned_date?: string;
    created_at?: string;
    next_followup?: string;
    categories?: string[];
}

const TODAY_ISO = new Date().toISOString().slice(0, 10);

export const CONTACTS_SAMPLE_LIST: ContactsSampleRow[] = [
    {
        id: 'ENQ-2026-0101',
        student_name: 'Harishankar Balasubramanian',
        enquiry_id: 'ENQ-2026-0101',
        record_number: 'REC-2026-00101',
        qualification: 'UG Enquiries (12th / HSC)',
        phone_number: '98421 98210',
        parent_phone: '98421 44552',
        city: 'Coimbatore',
        area: 'Gandhipuram',
        target_course: 'B.E. Computer Science & Engineering',
        institution: 'KCE',
        assigned_to: 'Priya Nair',
        assigned_role: 'Telecaller',
        status: 'Counselling',
        lead_source: 'School Outreach',
        outreach_status: 'Interested',
        assigned_date: '2026-12-06',
        created_at: '2026-12-05T09:20:00',
        next_followup: '2026-12-08T11:00:00',
        categories: ['all', 'counselling'],
    },
    {
        id: 'ENQ-2026-0102',
        student_name: 'Nandhini Selvaraj',
        enquiry_id: 'ENQ-2026-0102',
        record_number: 'REC-2026-00102',
        qualification: 'PG Enquiries (Degree)',
        phone_number: '97894 22109',
        parent_phone: '-',
        city: 'Pollachi',
        area: 'Town Hall',
        target_course: 'Pharm.D Doctor of Pharmacy',
        institution: 'KCP',
        assigned_to: 'Priya Nair',
        assigned_role: 'Telecaller',
        status: 'Interested',
        lead_source: 'Website',
        outreach_status: 'Interested',
        assigned_date: '2026-12-07',
        created_at: '2026-12-06T14:10:00',
        next_followup: '2026-12-08T16:00:00',
        categories: ['all', 'new'],
    },
    {
        id: 'ENQ-2026-0103',
        student_name: 'Praveen Kumar',
        enquiry_id: 'ENQ-2026-0103',
        record_number: 'REC-2026-00103',
        qualification: 'PG Enquiries (Degree)',
        phone_number: '90037 64001',
        parent_phone: '94430 88219',
        city: 'Tiruppur',
        area: 'Avinashi Road',
        target_course: 'MBA Finance & Analytics',
        institution: 'KAHE',
        assigned_to: 'Arunachalam S.',
        assigned_role: 'Telecaller',
        status: 'Contacted',
        lead_source: 'Education Fair',
        outreach_status: 'Contacted',
        assigned_date: '2026-12-05',
        created_at: '2026-12-04T11:00:00',
        next_followup: '2026-12-10T14:30:00',
        categories: ['all'],
    },
    {
        id: 'ENQ-2026-0104',
        student_name: 'Rakshitha Mohan',
        enquiry_id: 'ENQ-2026-0104',
        record_number: 'REC-2026-00113',
        qualification: 'UG Enquiries (12th / HSC)',
        phone_number: '93601 77420',
        parent_phone: '97880 11922',
        city: 'Udumalpet',
        area: 'Main Road',
        target_course: 'B.Tech. Information Technology',
        institution: 'KCE',
        assigned_to: 'Deepika M.',
        assigned_role: 'Telecaller',
        status: 'Interested',
        lead_source: 'School Campaign',
        outreach_status: 'Follow-up Required',
        assigned_date: '2026-12-07',
        created_at: '2026-12-07T08:40:00',
        next_followup: '2026-12-07T18:00:00',
        categories: ['all', 'overdue'],
    },
    {
        id: 'ENQ-2026-0105',
        student_name: 'Sneha Parameswaran',
        enquiry_id: 'ENQ-2026-0105',
        record_number: 'REC-2026-00106',
        qualification: 'UG Enquiries (12th / HSC)',
        phone_number: '90012 33445',
        parent_phone: '-',
        city: 'Salem',
        area: 'Fairlands',
        target_course: 'B.Arch. Bachelor of Architecture',
        institution: 'KSA',
        assigned_to: 'Prof. Rajesh Kumar',
        assigned_role: 'Counsellor',
        status: 'Applied',
        lead_source: 'Walk-in',
        outreach_status: 'Interested',
        assigned_date: '2026-12-04',
        created_at: '2026-12-03T16:20:00',
        next_followup: '2026-12-09T10:30:00',
        categories: ['all', 'counselling'],
    },
    {
        id: 'ENQ-2026-0106',
        student_name: 'Karthik Subramanian',
        enquiry_id: 'ENQ-2026-0106',
        record_number: 'REC-2026-00088',
        qualification: 'Diploma / Lateral Entry',
        phone_number: '98421 98211',
        parent_phone: '98421 88301',
        city: 'Erode',
        area: 'Perundurai Road',
        target_course: 'B.E. Mechanical Engineering',
        institution: 'KCE',
        assigned_to: 'Dr. Meenakshi V.',
        assigned_role: 'Counsellor',
        status: 'Counselling',
        lead_source: 'Teacher Referral',
        outreach_status: 'Follow-up Required',
        assigned_date: '2026-12-03',
        created_at: '2026-12-02T10:00:00',
        next_followup: '2026-12-08T09:00:00',
        categories: ['all', 'counselling', 'overdue'],
    },
    {
        id: 'ENQ-2026-0107',
        student_name: 'Divya Lakshmi',
        enquiry_id: 'ENQ-2026-0107',
        record_number: 'REC-2026-00131',
        qualification: 'UG Enquiries (12th / HSC)',
        phone_number: '90011 22334',
        parent_phone: '-',
        city: 'Madurai',
        area: 'Anna Nagar',
        target_course: 'B.Sc. Computer Science',
        institution: 'KAHE',
        assigned_to: 'Priya Nair',
        assigned_role: 'Telecaller',
        status: 'New',
        lead_source: 'Digital Marketing',
        outreach_status: 'Newly Assigned (Today)',
        assigned_date: '2026-12-08',
        created_at: '2026-12-08T09:15:00',
        categories: ['all', 'new'],
    },
    {
        id: 'ENQ-2026-0108',
        student_name: 'Sabarish Narasimhan',
        enquiry_id: 'ENQ-2026-0108',
        record_number: 'REC-2026-00122',
        qualification: 'UG Enquiries (12th / HSC)',
        phone_number: '94432 88519',
        parent_phone: '94432 99018',
        city: 'Tiruppur',
        area: 'Kangayam Road',
        target_course: 'B.E. Computer Science & Engineering',
        institution: 'KCE',
        assigned_to: 'Unassigned',
        assigned_role: 'Admissions Desk',
        status: 'New',
        lead_source: 'Bulk Import',
        outreach_status: 'Not Contacted',
        assigned_date: '',
        created_at: '2026-12-08T08:00:00',
        categories: ['all', 'new', 'unassigned'],
    },
    {
        id: 'ENQ-2026-0109',
        student_name: 'Meenakshi Sundaram',
        enquiry_id: 'ENQ-2026-0109',
        record_number: 'REC-2026-00125',
        qualification: 'PG Enquiries (Degree)',
        phone_number: '97890 11223',
        parent_phone: '97890 23412',
        city: 'Namakkal',
        area: 'Bus Stand',
        target_course: 'B.Pharm. Bachelor of Pharmacy',
        institution: 'KCP',
        assigned_to: 'Deepika M.',
        assigned_role: 'Telecaller',
        status: 'Interested',
        lead_source: 'Alumni Referral',
        outreach_status: 'Follow-up Required',
        assigned_date: '2026-12-06',
        created_at: '2026-12-05T13:40:00',
        next_followup: '2026-12-08T17:00:00',
        categories: ['all', 'overdue'],
    },
    {
        id: 'ENQ-2026-0110',
        student_name: 'Vasanth Raj',
        enquiry_id: 'ENQ-2026-0110',
        record_number: 'REC-2026-00119',
        qualification: 'UG Enquiries (12th / HSC)',
        phone_number: '98421 98831',
        parent_phone: '-',
        city: 'Karur',
        area: 'Pass Road',
        target_course: 'B.E. Electronics & Communication Engg.',
        institution: 'KIT',
        assigned_to: 'Arunachalam S.',
        assigned_role: 'Telecaller',
        status: 'Contacted',
        lead_source: 'Tele-Campaign',
        outreach_status: 'Contacted',
        assigned_date: '2026-12-07',
        created_at: '2026-12-07T11:20:00',
        next_followup: '2026-12-08T12:00:00',
        categories: ['all'],
    },
    {
        id: 'ENQ-2026-0111',
        student_name: 'Anitha R.',
        enquiry_id: 'ENQ-2026-0111',
        record_number: 'REC-2026-00141',
        qualification: 'UG Enquiries (12th / HSC)',
        phone_number: '97890 01122',
        parent_phone: '97880 77612',
        city: 'Trichy',
        area: 'Srirangam',
        target_course: 'B.Com. Professional Accounting',
        institution: 'KAHE',
        assigned_to: 'Priya Nair',
        assigned_role: 'Telecaller',
        status: 'New',
        lead_source: 'Website',
        outreach_status: 'Not Contacted',
        assigned_date: '2026-12-05',
        created_at: '2026-12-04T15:00:00',
        categories: ['all'],
    },
    {
        id: 'ENQ-2026-0112',
        student_name: 'Gokul S.',
        enquiry_id: 'ENQ-2026-0112',
        record_number: 'REC-2026-00153',
        qualification: 'Diploma / Lateral Entry',
        phone_number: '97881 12233',
        parent_phone: '-',
        city: 'Dindigul',
        area: 'GTN',
        target_course: 'B.Sc. Computer Science',
        institution: 'KAHE',
        assigned_to: 'Prof. Rajesh Kumar',
        assigned_role: 'Counsellor',
        status: 'Admitted',
        lead_source: 'Other',
        outreach_status: 'Interested',
        assigned_date: '2026-11-28',
        created_at: '2026-11-20T10:00:00',
        categories: ['all'],
    },
    {
        id: 'ENQ-2026-0113',
        student_name: 'Arvind Krishnan',
        enquiry_id: 'ENQ-2026-0113',
        record_number: 'REC-2026-00161',
        qualification: 'UG Enquiries (12th / HSC)',
        phone_number: '98422 10111',
        parent_phone: '98422 10112',
        city: 'Coimbatore',
        area: 'RS Puram',
        target_course: 'B.E. Computer Science & Engineering',
        institution: 'KAHE',
        assigned_to: 'Unassigned',
        assigned_role: 'Admissions Desk',
        status: 'New',
        lead_source: 'Digital Marketing',
        outreach_status: 'Newly Assigned (Today)',
        assigned_date: TODAY_ISO,
        created_at: `${TODAY_ISO}T09:10:00`,
        categories: ['all', 'new', 'unassigned'],
    },
    {
        id: 'ENQ-2026-0114',
        student_name: 'Keerthana Balasubramanian',
        enquiry_id: 'ENQ-2026-0114',
        record_number: 'REC-2026-00162',
        qualification: 'UG Enquiries (12th / HSC)',
        phone_number: '98422 10211',
        parent_phone: '98422 10212',
        city: 'Coimbatore',
        area: 'Peelamedu',
        target_course: 'B.Sc. Computer Science',
        institution: 'KAHE',
        assigned_to: 'Unassigned',
        assigned_role: 'Admissions Desk',
        status: 'New',
        lead_source: 'Digital Marketing',
        outreach_status: 'Newly Assigned (Today)',
        assigned_date: TODAY_ISO,
        created_at: `${TODAY_ISO}T09:25:00`,
        categories: ['all', 'new', 'unassigned'],
    },
    {
        id: 'ENQ-2026-0115',
        student_name: 'Surya Prakash',
        enquiry_id: 'ENQ-2026-0115',
        record_number: 'REC-2026-00163',
        qualification: 'UG Enquiries (12th / HSC)',
        phone_number: '98422 10311',
        parent_phone: '98422 10312',
        city: 'Coimbatore',
        area: 'Saibaba Colony',
        target_course: 'B.Tech. Artificial Intelligence & Data Science',
        institution: 'KAHE',
        assigned_to: 'Unassigned',
        assigned_role: 'Admissions Desk',
        status: 'New',
        lead_source: 'Digital Marketing',
        outreach_status: 'Newly Assigned (Today)',
        assigned_date: TODAY_ISO,
        created_at: `${TODAY_ISO}T09:40:00`,
        categories: ['all', 'new', 'unassigned'],
    },
    {
        id: 'ENQ-2026-0116',
        student_name: 'Nivetha Senthil',
        enquiry_id: 'ENQ-2026-0116',
        record_number: 'REC-2026-00164',
        qualification: 'UG Enquiries (12th / HSC)',
        phone_number: '98422 10411',
        parent_phone: '98422 10412',
        city: 'Coimbatore',
        area: 'Race Course',
        target_course: 'B.Com. Professional Accounting',
        institution: 'KAHE',
        assigned_to: 'Unassigned',
        assigned_role: 'Admissions Desk',
        status: 'New',
        lead_source: 'Digital Marketing',
        outreach_status: 'Newly Assigned (Today)',
        assigned_date: TODAY_ISO,
        created_at: `${TODAY_ISO}T10:05:00`,
        categories: ['all', 'new', 'unassigned'],
    },
    {
        id: 'ENQ-2026-0117',
        student_name: 'Deepak Rajendran',
        enquiry_id: 'ENQ-2026-0117',
        record_number: 'REC-2026-00165',
        qualification: 'UG Enquiries (12th / HSC)',
        phone_number: '98422 10511',
        parent_phone: '98422 10512',
        city: 'Coimbatore',
        area: 'Singanallur',
        target_course: 'BBA Business Administration',
        institution: 'KAHE',
        assigned_to: 'Unassigned',
        assigned_role: 'Admissions Desk',
        status: 'New',
        lead_source: 'Digital Marketing',
        outreach_status: 'Newly Assigned (Today)',
        assigned_date: TODAY_ISO,
        created_at: `${TODAY_ISO}T10:30:00`,
        categories: ['all', 'new', 'unassigned'],
    },
];
