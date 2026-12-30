import React, { useEffect, useRef } from 'react';
import { ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import * as Yup from 'yup';
import Modal from '@/common_component/modal';
import TextInput from '@/components/TextInput';
import TextArea from '@/components/TextArea';
import CustomSelect from '@/components/Select';
import CustomeDatePicker from '@/common_component/datePicker';
import Models from '@/imports/models.import';
import {
    Dropdown,
    Failure,
    Success,
    useSetState,
} from '@/utils/functions.utils';

type Option = { value: string | number; label: string };

const STAGE_CALL_STATUS_MAP: Record<string, string[]> = {
    new: ['New'],
    contacted: [
        'Not Attended',
        'Busy',
        'No Response',
        'Wrong Number',
        'Wrong Lead',
        'Not Interested',
        'Out of Scope',
    ],
    interested: ['Interested'],
    'follow up': ['Pending', 'Scheduled', 'Rescheduled', 'Completed', 'No Response'],
    followup: ['Pending', 'Scheduled', 'Rescheduled', 'Completed', 'No Response'],
    'follow-up': ['Pending', 'Scheduled', 'Rescheduled', 'Completed', 'No Response'],
    counselling: [
        'Required',
        'Scheduled',
        'Rescheduled',
        'In Progress',
        'Completed',
        'Not Attended',
        'Cancelled',
    ],
    'admission process': ['Started', 'In Progress', 'On Hold', 'Completed'],
    applied: ['Started', 'In Progress', 'On Hold', 'Completed'],
    admitted: ['Completed'],
};

const getCallStatusesForStage = (stageOpt?: Option | null): Option[] => {
    const raw = String(stageOpt?.label || stageOpt?.value || '')
        .toLowerCase()
        .replace(/\s*\(.*?\)\s*/g, '')
        .trim();
    if (!raw) return [];
    const exact = STAGE_CALL_STATUS_MAP[raw];
    if (exact) return exact.map((s) => ({ value: s, label: s }));
    const partialKey = Object.keys(STAGE_CALL_STATUS_MAP).find(
        (k) => raw.includes(k) || k.includes(raw)
    );
    if (partialKey) {
        return STAGE_CALL_STATUS_MAP[partialKey].map((s) => ({ value: s, label: s }));
    }
    const label = String(stageOpt?.label || stageOpt?.value || '').trim();
    return label ? [{ value: label, label }] : [];
};

export interface UpdateAdmissionStagePayload {
    stage: Option;
    reason?: string;
    callOutcome?: Option | null;
    conversationSummary?: string;
    institution?: Option | null;
    interestedCourse?: Option | null;
    scheduleFollowUp?: boolean;
    remarks?: string;
    counsellor?: Option | null;
    sessionMode?: Option | null;
    appointmentDate?: Date | null;
    appointmentTime?: string;
    counsellingReason?: string;
    applicationNo?: string;
    applicationDate?: Date | null;
    applicationNotes?: string;
    verificationRef?: string;
    notes?: string;
    apiResponse?: any;
}

export interface UpdateAdmissionStageModalProps {
    open: boolean;
    onClose: () => void;
    contactId?: string | number | null;
    studentName?: string;
    recordNumber?: string;
    institutionShort?: string;
    currentStage?: string;
    currentStageId?: string | number | null;
    initialTargetStage?: string;
    initialInstitution?: Option | null;
    initialCourse?: Option | null;
    initialCallOutcome?: string | null;
    initialRemarks?: string | null;
    initialConversationSummary?: string | null;
    initialReason?: string | null;
    initialFollowUpDate?: string | Date | null;
    initialFollowUpTime?: string | null;
    initialScheduleFollowUp?: boolean;
    initialCounsellorId?: string | number | null;
    initialCounsellorName?: string | null;
    initialSessionMode?: string | null;
    initialAppointmentDate?: string | Date | null;
    initialAppointmentTime?: string | null;
    initialCounsellingReason?: string | null;
    initialApplicationNo?: string | null;
    initialApplicationDate?: string | Date | null;
    initialApplicationNotes?: string | null;
    initialVerificationRef?: string | null;
    /** Admin can finalize Admitted; telecaller/counsellor see verification warning. */
    mode?: 'admin' | 'telecaller' | 'counsellor';
    onConfirm?: (payload: UpdateAdmissionStagePayload) => void | Promise<void>;
    /** Submit button label — page can override (default: Confirm Stage Update) */
    submitLabel?: string;
}

const resolveLoggedInUser = (): {
    id: string | number | null;
    name: string;
    role: string;
} => {
    if (typeof window === 'undefined') return { id: null, name: '', role: '' };
    try {
        const parsed = JSON.parse(localStorage.getItem('crmUser') || '{}');
        const fullName = [parsed?.first_name, parsed?.last_name].filter(Boolean).join(' ').trim();
        const role = String(
            localStorage.getItem('role') ||
                localStorage.getItem('crmRole') ||
                parsed?.role_name ||
                parsed?.role ||
                ''
        ).toLowerCase();
        return {
            id: parsed?.id ?? parsed?.user_id ?? parsed?.userId ?? null,
            name: fullName || parsed?.name || parsed?.username || '',
            role,
        };
    } catch {
        return {
            id: null,
            name: '',
            role: String(
                localStorage.getItem('role') || localStorage.getItem('crmRole') || ''
            ).toLowerCase(),
        };
    }
};

const loggedInCounsellorOption = (options: Option[] = []): Option | null => {
    const user = resolveLoggedInUser();
    if (user.id == null && !user.name) return null;
    return (
        resolveOptionByValueOrLabel(user.id, options, user.name) ||
        (user.id != null || user.name
            ? { value: user.id ?? user.name, label: user.name || String(user.id) }
            : null)
    );
};

const deriveApplicationNumber = (recordNumber: string) =>
    recordNumber ? recordNumber.replace(/^REC-/i, 'APP-') : '';

const formatApiDate = (date: Date | null | undefined) => {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const resolveStageOption = (stage?: string | number | null, options: Option[] = []) => {
    if (stage == null || stage === '') return null;
    const key = String(stage).toLowerCase().trim();
    return (
        options.find(
            (s) =>
                s.label.toLowerCase() === key ||
                String(s.value).toLowerCase() === key ||
                key.includes(String(s.value).toLowerCase()) ||
                String(s.label).toLowerCase().includes(key)
        ) || null
    );
};

const resolveOptionByValueOrLabel = (
    raw?: string | number | null,
    options: Option[] = [],
    fallbackLabel?: string | null
) => {
    if (raw == null || raw === '') {
        if (!fallbackLabel) return null;
        return (
            options.find(
                (o) => String(o.label).toLowerCase() === String(fallbackLabel).toLowerCase()
            ) || { value: fallbackLabel, label: fallbackLabel }
        );
    }
    const byValue = options.find((o) => String(o.value) === String(raw));
    if (byValue) return byValue;
    const byLabel = options.find(
        (o) =>
            String(o.label).toLowerCase() === String(raw).toLowerCase() ||
            String(o.label).toLowerCase() === String(fallbackLabel || '').toLowerCase()
    );
    if (byLabel) return byLabel;
    return {
        value: raw,
        label: fallbackLabel || String(raw),
    };
};

const extractCounsellorOption = (raw: any): Option | null => {
    if (!raw || typeof raw !== 'object') return null;
    const data =
        raw?.data && typeof raw.data === 'object' && !Array.isArray(raw.data) ? raw.data : raw;
    const counsellorObj =
        data?.counsellor && typeof data.counsellor === 'object' ? data.counsellor : null;
    const appointment =
        data?.upcomingCounsellingAppointment || data?.upcoming_counselling_appointment || null;
    const assignedRole = String(
        data?.assignedToRole ||
            data?.assigned_role ||
            data?.assignedTo?.role ||
            data?.assigned_to?.role ||
            ''
    ).toLowerCase();
    const assignedId =
        data?.assignedToId ??
        data?.assigned_to_id ??
        data?.assignedTo?.id ??
        data?.assigned_to?.id ??
        null;
    const id =
        data?.counsellor_id ??
        data?.counsellorId ??
        counsellorObj?.id ??
        (typeof data?.counsellor === 'number' || typeof data?.counsellor === 'string'
            ? data.counsellor
            : null) ??
        appointment?.counsellorId ??
        appointment?.counsellor_id ??
        data?.referToCounsellorId ??
        data?.refer_to_counsellor_id ??
        ((assignedRole.includes('counsellor') || assignedRole.includes('counselor'))
            ? assignedId
            : null);
    if (id == null || id === '') return null;
    const name = String(
        data?.counsellorName ||
            data?.counsellor_name ||
            counsellorObj?.name ||
            `${counsellorObj?.first_name || counsellorObj?.firstName || ''} ${
                counsellorObj?.last_name || counsellorObj?.lastName || ''
            }`.trim() ||
            appointment?.counsellorName ||
            appointment?.counsellor_name ||
            data?.referredByStaffName ||
            data?.referred_by_staff_name ||
            ''
    ).trim();
    return { value: id, label: name || String(id) };
};

const parseDateValue = (raw: any): Date | null => {
    if (!raw || raw === '-') return null;
    if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw;
    const str = String(raw).trim();
    const dmy = str.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
    if (dmy) {
        const d = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
        return Number.isNaN(d.getTime()) ? null : d;
    }
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
        const d = new Date(`${str.slice(0, 10)}T00:00:00`);
        return Number.isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(str);
    return Number.isNaN(d.getTime()) ? null : d;
};

const to24HourTime = (value: string) => {
    const trimmed = String(value || '').trim();
    const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
    if (match24) {
        return `${String(Number(match24[1])).padStart(2, '0')}:${match24[2]}`;
    }
    const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match12) return '';
    let hour = Number(match12[1]);
    const minutes = match12[2];
    const period = match12[3].toUpperCase();
    if (period === 'AM') {
        if (hour === 12) hour = 0;
    } else if (hour !== 12) {
        hour += 12;
    }
    return `${String(hour).padStart(2, '0')}:${minutes}`;
};

const to12HourTime = (value: string) => {
    const match = String(value || '')
        .trim()
        .match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return String(value || '').trim();
    const hour24 = Number(match[1]);
    const hour12 = hour24 % 12 || 12;
    return `${hour12}:${match[2]} ${hour24 < 12 ? 'AM' : 'PM'}`;
};

const stageLabelKey = (opt?: Option | null) =>
    String(opt?.label || opt?.value || '')
        .toLowerCase()
        .replace(/\s*\(.*?\)\s*/g, '')
        .trim();

const blankStageInputs = () => ({
    reason: '',
    callOutcome: null as Option | null,
    conversationSummary: '',
    institution: null as Option | null,
    interestedCourse: null as Option | null,
    scheduleFollowUp: false,
    followUpDate: null as Date | null,
    followUpTime: '',
    remarks: '',
    counsellor: null as Option | null,
    appointmentDate: null as Date | null,
    appointmentTime: '',
    counsellingReason: '',
    applicationNo: '',
    applicationDate: null as Date | null,
    applicationNotes: '',
    verificationRef: '',
});

const UpdateAdmissionStageModal: React.FC<UpdateAdmissionStageModalProps> = ({
    open,
    onClose,
    contactId = null,
    studentName = '-',
    recordNumber = '-',
    institutionShort = '-',
    currentStage = '-',
    currentStageId = null,
    initialTargetStage,
    initialInstitution = null,
    initialCourse = null,
    initialCallOutcome = null,
    initialRemarks = null,
    initialConversationSummary = null,
    initialReason = null,
    initialFollowUpDate = null,
    initialFollowUpTime = null,
    initialScheduleFollowUp,
    initialCounsellorId = null,
    initialCounsellorName = null,
    initialSessionMode = null,
    initialAppointmentDate = null,
    initialAppointmentTime = null,
    initialCounsellingReason = null,
    initialApplicationNo = null,
    initialApplicationDate = null,
    initialApplicationNotes = null,
    initialVerificationRef = null,
    mode = 'admin',
    submitLabel = 'Confirm Stage Update',
    onConfirm,
}) => {
    const loggedInUser = resolveLoggedInUser();
    const isCounsellorLogin =
        mode === 'counsellor' ||
        loggedInUser.role.includes('counsellor') ||
        loggedInUser.role.includes('counselor');
    const isTelecaller =
        mode === 'telecaller' ||
        mode === 'counsellor' ||
        loggedInUser.role.includes('telecaller') ||
        isCounsellorLogin;
    const [state, setState] = useSetState({
        stageOptions: [] as Option[],
        stagePage: 1,
        stageHasNext: null as any,
        stageLoading: false,
        stageStatusOptions: [] as Option[],
        stageStatusPage: 1,
        stageStatusHasNext: null as any,
        stageStatusLoading: false,
        institutionOptions: [] as Option[],
        institutionPage: 1,
        institutionHasNext: null as any,
        institutionLoading: false,
        courseOptions: [] as Option[],
        coursePage: 1,
        courseHasNext: null as any,
        courseLoading: false,
        counsellorOptions: [] as Option[],
        counsellorLoading: false,
        moveTo: null as Option | null,
        institution: null as Option | null,
        interestedCourse: null as Option | null,
        reason: '',
        callOutcome: null as Option | null,
        conversationSummary: '',
        scheduleFollowUp: false,
        followUpDate: null as Date | null,
        followUpTime: '',
        remarks: '',
        counsellor: null as Option | null,
        appointmentDate: null as Date | null,
        appointmentTime: '',
        counsellingReason: '',
        applicationNo: '',
        applicationDate: null as Date | null,
        applicationNotes: '',
        verificationRef: '',
        error: '',
        isSubmitting: false,
    });

    const stageSnapshotRef = useRef<{ currentKey: string; fields: ReturnType<typeof blankStageInputs> }>({
        currentKey: '',
        fields: blankStageInputs(),
    });
    const prefillInstitutionRef = useRef(false);
    const prefillCounsellorRef = useRef(false);
    const courseApplyRef = useRef(0);
    const statusApplyRef = useRef(0);
    const contactCounsellorRef = useRef<Option | null>(null);
    const moveToKeyRef = useRef('');
    const contactFetchRef = useRef(0);
    const summaryEditedRef = useRef(false);
    const savedSummariesRef = useRef({ callRemark: '', counsellingRemark: '' });

    const summaryForStage = (key: string) =>
        key === 'counselling'
            ? savedSummariesRef.current.counsellingRemark
            : savedSummariesRef.current.callRemark;
    const counsellorOptionsRef = useRef<Option[]>([]);

    const inputsForStage = (selectedKey: string) => {
        const snap = stageSnapshotRef.current;
        if (!snap.currentKey || selectedKey !== snap.currentKey) return blankStageInputs();
        return { ...snap.fields };
    };

    const stageKey = stageLabelKey(state.moveTo);
    moveToKeyRef.current = stageKey;
    counsellorOptionsRef.current = state.counsellorOptions;

    const seedCounsellorFromProps = (): Option | null => {
        if (initialCounsellorId == null && !initialCounsellorName) return null;
        return {
            value: initialCounsellorId ?? initialCounsellorName ?? '',
            label: initialCounsellorName || String(initialCounsellorId ?? ''),
        };
    };

    const getDefaultCounsellor = (options: Option[] = []): Option | null => {
        if (isCounsellorLogin) {
            const self = loggedInCounsellorOption(options);
            if (self) return self;
        }
        const existing = contactCounsellorRef.current || seedCounsellorFromProps();
        if (!existing) return null;
        return (
            resolveOptionByValueOrLabel(existing.value, options, existing.label) || existing
        );
    };

    const loadStageStatuses = async (
        stageId?: string | number | null,
        savedStatus?: string | number | null,
        fallbackStageOpt?: Option | null
    ) => {
        const token = ++statusApplyRef.current;
        if (stageId == null || stageId === '') {
            setState({
                stageStatusOptions: [],
                stageStatusPage: 1,
                stageStatusHasNext: null,
                stageStatusLoading: false,
                callOutcome: null,
            });
            return;
        }
        try {
            setState({ stageStatusLoading: true, stageStatusOptions: [], callOutcome: null });
            const res: any = await Models.masters.stage_status_list(1, {
                stage_id: stageId,
                active: true,
                pagination: false,
            });
            if (token !== statusApplyRef.current) return;
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const normalizedList = (Array.isArray(list) ? list : []).map((item: any) => ({
                ...item,
                name: String(
                    item?.name ||
                    item?.statusName ||
                    item?.status_name ||
                    item?.outcomeName ||
                    item?.outcome_name ||
                    ''
                ).trim(),
            }));
            const opts = Dropdown(normalizedList, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            const savedNorm = String(savedStatus || '').trim().toLowerCase();
            const resolvedCallOutcome =
                opts.length === 1
                    ? opts[0]
                    : savedNorm
                        ? opts.find(
                            (o: Option) =>
                                String(o.value).toLowerCase() === savedNorm ||
                                String(o.label).trim().toLowerCase() === savedNorm
                        ) || null
                        : null;
            setState({
                stageStatusOptions: opts,
                stageStatusPage: 1,
                stageStatusHasNext: hasNext,
                stageStatusLoading: false,
                callOutcome: resolvedCallOutcome,
            });
        } catch (error) {
            if (token !== statusApplyRef.current) return;
            const fallbackOpts = fallbackStageOpt ? getCallStatusesForStage(fallbackStageOpt) : [];
            setState({
                stageStatusOptions: fallbackOpts,
                stageStatusPage: 1,
                stageStatusHasNext: null,
                stageStatusLoading: false,
                callOutcome: fallbackOpts.length === 1 ? fallbackOpts[0] : null,
            });
            console.log('loadStageStatuses error:', error);
        }
    };

    const loadMoreStageStatuses = async () => {
        if (!state.stageStatusHasNext || state.stageStatusLoading || !state.moveTo?.value) return;
        try {
            setState({ stageStatusLoading: true });
            const nextPage = (state.stageStatusPage || 1) + 1;
            const res: any = await Models.masters.stage_status_list(nextPage, {
                stage_id: state.moveTo.value,
                active: true,
            });
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                stageStatusOptions: [...state.stageStatusOptions, ...opts],
                stageStatusPage: nextPage,
                stageStatusHasNext: hasNext,
                stageStatusLoading: false,
            });
        } catch (error) {
            setState({ stageStatusLoading: false });
            console.log('loadMoreStageStatuses error:', error);
        }
    };

    const loadStageList = async () => {
        try {
            setState({ stageLoading: true });
            const res: any = await Models.masters.stage_list(1);
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const decorated = opts.map((opt: Option) =>
                stageLabelKey(opt) === 'admitted' && isTelecaller
                    ? { ...opt, label: `${opt.label} (Admin Verification Only)` }
                    : opt
            );
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            const matched =
                resolveStageOption(initialTargetStage, decorated) ||
                resolveStageOption(currentStageId, decorated) ||
                resolveStageOption(currentStage, decorated) ||
                decorated[0] ||
                null;
            const matchedKey = stageLabelKey(matched);
            const showSaved = Boolean(matchedKey) && matchedKey === stageSnapshotRef.current.currentKey;
            prefillInstitutionRef.current =
                showSaved && (matchedKey === 'interested' || matchedKey === 'counselling');
            prefillCounsellorRef.current = matchedKey === 'counselling';
            const stageFields = inputsForStage(matchedKey);
            const savedOutcomeSeed = showSaved
                ? String(stageFields.callOutcome?.label || stageFields.callOutcome?.value || '')
                : null;
            const defaultCounsellor =
                matchedKey === 'counselling'
                    ? stageFields.counsellor || getDefaultCounsellor(state.counsellorOptions)
                    : null;
            setState({
                stageOptions: decorated,
                stagePage: 1,
                stageHasNext: hasNext,
                stageLoading: false,
                moveTo: matched,
                ...stageFields,
                counsellor: defaultCounsellor,
                callOutcome: null,
            });
            loadStageStatuses(matched?.value ?? null, savedOutcomeSeed, matched);
        } catch (error) {
            setState({ stageLoading: false, stageOptions: [] });
            console.log('loadStageList error:', error);
        }
    };

    const loadMoreStageList = async () => {
        if (!state.stageHasNext || state.stageLoading) return;
        try {
            setState({ stageLoading: true });
            const nextPage = (state.stagePage || 1) + 1;
            const res: any = await Models.masters.stage_list(nextPage);
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const decorated = opts.map((opt: Option) =>
                stageLabelKey(opt) === 'admitted' && isTelecaller
                    ? { ...opt, label: `${opt.label} (Admin Verification Only)` }
                    : opt
            );
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                stageOptions: [...state.stageOptions, ...decorated],
                stagePage: nextPage,
                stageHasNext: hasNext,
                stageLoading: false,
            });
        } catch (error) {
            setState({ stageLoading: false });
            console.log('loadMoreStageList error:', error);
        }
    };

    const loadInstitutionList = async () => {
        try {
            setState({ institutionLoading: true });
            const res: any = await Models.masters.institute_list(1);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            const matched =
                (initialInstitution &&
                    opts.find(
                        (o: Option) =>
                            String(o.value) === String(initialInstitution.value) ||
                            String(o.label).toLowerCase() === String(initialInstitution.label || '').toLowerCase()
                    )) ||
                initialInstitution ||
                null;
            setState({
                institutionOptions: opts,
                institutionPage: 1,
                institutionHasNext: hasNext,
                institutionLoading: false,
                ...(prefillInstitutionRef.current ? { institution: matched } : {}),
            });
            if (prefillInstitutionRef.current && matched?.value) {
                loadCourseList(matched.value, initialCourse, courseApplyRef.current);
            }
        } catch (error) {
            setState({ institutionLoading: false, institutionOptions: [] });
            console.log('loadInstitutionList error:', error);
        }
    };

    const loadMoreInstitutionList = async () => {
        if (!state.institutionHasNext || state.institutionLoading) return;
        try {
            setState({ institutionLoading: true });
            const nextPage = (state.institutionPage || 1) + 1;
            const res: any = await Models.masters.institute_list(nextPage);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                institutionOptions: [...state.institutionOptions, ...opts],
                institutionPage: nextPage,
                institutionHasNext: hasNext,
                institutionLoading: false,
            });
        } catch (error) {
            setState({ institutionLoading: false });
            console.log('loadMoreInstitutionList error:', error);
        }
    };

    const loadCourseList = async (
        institutionId?: string | number | null,
        preferCourse?: Option | null,
        applyToken?: number
    ) => {
        if (!institutionId) {
            setState({ courseOptions: [], coursePage: 1, courseHasNext: null, interestedCourse: null });
            return;
        }
        try {
            setState({ courseLoading: true });
            const res: any = await Models.masters.course_list(1, { institution_id: institutionId });
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'courseName');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            // Use only the explicit preferCourse / initialCourse — never stale state.interestedCourse
            const preferred = preferCourse !== undefined ? preferCourse : initialCourse;
            const matched =
                preferred &&
                opts.find(
                    (o: Option) =>
                        String(o.value) === String(preferred.value) ||
                        String(o.label).toLowerCase() === String(preferred.label || '').toLowerCase()
                );
            const applySavedCourse = applyToken == null || applyToken === courseApplyRef.current;
            setState({
                courseOptions: opts,
                coursePage: 1,
                courseHasNext: hasNext,
                courseLoading: false,
                // Keep preferred label if not in list yet; otherwise clear (do not keep previous contact's course)
                ...(applySavedCourse ? { interestedCourse: matched || preferred || null } : {}),
            });
        } catch (error) {
            setState({ courseOptions: [], courseLoading: false, interestedCourse: null });
            console.log('loadCourseList error:', error);
        }
    };

    const loadMoreCourseList = async () => {
        if (!state.courseHasNext || state.courseLoading) return;
        const institutionId = state.institution?.value;
        if (!institutionId) return;
        try {
            setState({ courseLoading: true });
            const nextPage = (state.coursePage || 1) + 1;
            const res: any = await Models.masters.course_list(nextPage, {
                institution_id: institutionId,
            });
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'courseName');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                courseOptions: [...state.courseOptions, ...opts],
                coursePage: nextPage,
                courseHasNext: hasNext,
                courseLoading: false,
            });
        } catch (error) {
            setState({ courseLoading: false });
            console.log('loadMoreCourseList error:', error);
        }
    };

    const loadCounsellorList = async (preferCounsellor?: Option | null) => {
        try {
            setState({ counsellorLoading: true });
            const res: any = await Models.user.userList(1, { role: 'counsellor' });
            const users = res?.results ?? res?.data ?? [];
            const options: Option[] = (Array.isArray(users) ? users : [])
                .filter((user: any) => user?.id != null)
                .map((user: any) => ({
                    value: user.id,
                    label:
                        user.name ||
                        `${user.first_name || ''} ${user.last_name || ''}`.trim() ||
                        user.username ||
                        String(user.id),
                }));
            const preferred = preferCounsellor || getDefaultCounsellor(options);
            const matched =
                resolveOptionByValueOrLabel(
                    preferred?.value ?? null,
                    options,
                    preferred?.label || null
                ) ||
                preferred ||
                null;
            const shouldPrefill =
                moveToKeyRef.current === 'counselling' ||
                prefillCounsellorRef.current ||
                Boolean(isCounsellorLogin && matched);
            setState({
                counsellorOptions: options,
                counsellorLoading: false,
                ...(shouldPrefill && matched ? { counsellor: matched } : {}),
            });
        } catch (error) {
            console.log('loadCounsellorList error:', error);
            setState({ counsellorOptions: [], counsellor: null, counsellorLoading: false });
        }
    };

    useEffect(() => {
        if (!open) return;

        const followUpDate = parseDateValue(initialFollowUpDate);
        const appointmentDate = parseDateValue(initialAppointmentDate);
        const remarksText = String(initialRemarks || '').trim();
        const summarySeed = String(initialConversationSummary || remarksText || '');
        summaryEditedRef.current = false;
        savedSummariesRef.current = {
            callRemark: summarySeed,
            counsellingRemark: '',
        };
        const counsellorSeed =
            (isCounsellorLogin ? loggedInCounsellorOption() : null) ||
            seedCounsellorFromProps();
        contactCounsellorRef.current = seedCounsellorFromProps();
        contactFetchRef.current += 1;
        const contactFetchToken = contactFetchRef.current;
        const currentKey = stageLabelKey({
            label: String(currentStage || ''),
            value: String(currentStage || ''),
        });
        const currentStatuses = getCallStatusesForStage({
            label: String(currentStage || ''),
            value: String(currentStage || ''),
        });
        const callOutcome =
            currentStatuses.length === 1
                ? currentStatuses[0]
                : (initialCallOutcome &&
                    currentStatuses.find(
                        (o) =>
                            String(o.value).toLowerCase() ===
                            String(initialCallOutcome).toLowerCase()
                    )) ||
                null;
        const fields = blankStageInputs();
        fields.callOutcome = callOutcome;
        fields.conversationSummary =
            currentKey === 'counselling'
                ? savedSummariesRef.current.counsellingRemark
                : summarySeed;
        fields.scheduleFollowUp =
            typeof initialScheduleFollowUp === 'boolean'
                ? initialScheduleFollowUp
                : Boolean(followUpDate);
        fields.followUpDate = followUpDate;
        const seedTime = to24HourTime(String(initialFollowUpTime || ''));
        fields.followUpTime =
            seedTime ||
            (fields.scheduleFollowUp
                ? followUpDate && isSameCalendarDay(followUpDate, 0)
                    ? defaultTimeForToday()
                    : '10:30'
                : '');
        fields.remarks = remarksText;
        if (currentKey === 'new') {
            fields.reason = String(initialReason || remarksText || '');
        }
        if (currentKey === 'interested' || currentKey === 'counselling') {
            fields.institution = initialInstitution;
            fields.interestedCourse = initialCourse;
        }
        if (currentKey === 'counselling') {
            fields.counsellor = counsellorSeed;
            fields.appointmentDate = appointmentDate;
            fields.appointmentTime = to24HourTime(String(initialAppointmentTime || ''));
            fields.counsellingReason = String(initialCounsellingReason || remarksText || '');
        } else if (isCounsellorLogin) {
            fields.counsellor = counsellorSeed;
        }
        if (currentKey === 'applied') {
            fields.applicationNo =
                String(initialApplicationNo || '').trim() || deriveApplicationNumber(recordNumber);
            fields.applicationDate = parseDateValue(initialApplicationDate) || new Date();
            fields.applicationNotes = String(initialApplicationNotes || '');
        }
        if (currentKey === 'admitted') {
            fields.verificationRef = String(initialVerificationRef || '');
        }
        stageSnapshotRef.current = { currentKey, fields };
        const openingKey = initialTargetStage
            ? stageLabelKey({
                label: String(initialTargetStage),
                value: String(initialTargetStage),
            })
            : currentKey;
        const showSavedOnOpen = !initialTargetStage || openingKey === currentKey;
        prefillInstitutionRef.current =
            showSavedOnOpen && (currentKey === 'interested' || currentKey === 'counselling');
        prefillCounsellorRef.current =
            openingKey === 'counselling' || currentKey === 'counselling';
        courseApplyRef.current += 1;
        statusApplyRef.current += 1;

        setState({
            ...inputsForStage(showSavedOnOpen ? currentKey : openingKey),
            error: '',
            isSubmitting: false,
            courseOptions: [],
            stageStatusOptions: [],
            callOutcome: null,
        });
        loadStageList();
        loadInstitutionList();
        loadCounsellorList(counsellorSeed);
        if (contactId != null && contactId !== '' && /^\d+$/.test(String(contactId))) {
            Models.contacts
                .details(contactId)
                .then((res: any) => {
                    if (contactFetchToken !== contactFetchRef.current) return;
                    const extracted = extractCounsellorOption(res);
                    if (extracted) contactCounsellorRef.current = extracted;
                    const detail =
                        res?.data && typeof res.data === 'object' && !Array.isArray(res.data)
                            ? res.data
                            : res;
                    const callRemark = String(
                        detail?.remark ?? detail?.remarks ?? detail?.conversationSummary ?? ''
                    ).trim();
                    const counsellingRemark = String(
                        detail?.counselling_remark ?? detail?.counsellingRemark ?? ''
                    ).trim();
                    if (callRemark) savedSummariesRef.current.callRemark = callRemark;
                    if (counsellingRemark) {
                        savedSummariesRef.current.counsellingRemark = counsellingRemark;
                    }
                    const currentKey = stageSnapshotRef.current.currentKey;
                    if (currentKey) {
                        stageSnapshotRef.current.fields.conversationSummary =
                            summaryForStage(currentKey);
                    }
                    const updates: Record<string, any> = {};
                    if (
                        !summaryEditedRef.current &&
                        moveToKeyRef.current &&
                        moveToKeyRef.current === currentKey
                    ) {
                        updates.conversationSummary = summaryForStage(moveToKeyRef.current);
                    }
                    if (moveToKeyRef.current === 'counselling') {
                        const next = getDefaultCounsellor();
                        if (next) updates.counsellor = next;
                    }
                    if (Object.keys(updates).length) setState(updates);
                })
                .catch((error: any) => {
                    console.log('load contact counsellor error:', error);
                });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        open,
        initialTargetStage,
        recordNumber,
        currentStage,
        currentStageId,
        isTelecaller,
        initialInstitution?.value,
        initialCourse?.value,
        initialCallOutcome,
        initialRemarks,
        initialFollowUpDate,
        initialFollowUpTime,
        initialCounsellorId,
        initialAppointmentDate,
        initialAppointmentTime,
        initialApplicationNo,
    ]);

    const availableCallStatuses = state.stageStatusOptions;
    const selectedStatusValue = String(state.callOutcome?.label || state.callOutcome?.value || '').trim();
    const isCounsellingStage = stageKey === 'counselling';
    const requiresCounsellorAssign =
        isCounsellingStage && selectedStatusValue.toLowerCase() === 'required';

    const handleConfirm = async () => {
        const validationSchema = Yup.object().shape({
            moveTo: Yup.object().nullable().required('Please select a stage to move to'),
            ...(!state.stageStatusLoading && availableCallStatuses.length > 0
                ? { callOutcome: Yup.mixed().required('Please select a Call Status before saving.') }
                : {}),
            ...(state.scheduleFollowUp
                ? {
                    followUpDate: Yup.mixed().required('Follow-up date is required'),
                    followUpTime: Yup.string().trim().required('Follow-up time is required'),
                }
                : {}),
            ...(requiresCounsellorAssign
                ? {
                    counsellor: Yup.mixed().required('Please select a counsellor before saving.'),
                }
                : {}),
            ...(stageKey === 'applied'
                ? { applicationNo: Yup.string().trim().required('Application number is required') }
                : {}),
            ...(stageKey === 'admitted' && !isTelecaller
                ? {
                    verificationRef: Yup.string()
                        .trim()
                        .required('Fee receipt / verification reference ID is required'),
                }
                : {}),
        });
        try {
            await validationSchema.validate(state);
        } catch (error) {
            if (!(error instanceof Yup.ValidationError)) throw error;
            setState({ error: error.message });
            return;
        }

        if (
            isCounsellingStage &&
            state.appointmentDate &&
            isPastCalendarDate(state.appointmentDate)
        ) {
            setState({ error: 'Appointment date cannot be in the past' });
            return;
        }

        if (
            isCounsellingStage &&
            state.appointmentDate &&
            state.appointmentTime &&
            isPastDateTimeForFollowUp(state.appointmentDate, state.appointmentTime)
        ) {
            setState({ error: 'Appointment time cannot be in the past' });
            return;
        }

        if (state.scheduleFollowUp) {
            if (isPastCalendarDate(state.followUpDate)) {
                setState({ error: 'Follow-up date cannot be in the past' });
                return;
            }
            if (isPastDateTimeForFollowUp(state.followUpDate, state.followUpTime)) {
                setState({ error: 'Follow-up time cannot be in the past' });
                return;
            }
        }

        // Telecaller cannot finalize Admitted — guide them to Applied.
        let confirmedStage = state.moveTo;
        if (stageKey === 'admitted' && isTelecaller) {
            confirmedStage =
                state.stageOptions.find((s) => stageLabelKey(s) === 'applied') || state.moveTo;
        }

        const remarksText =
            state.conversationSummary?.trim() ||
            state.remarks?.trim() ||
            state.reason?.trim() ||
            state.counsellingReason?.trim() ||
            state.applicationNotes?.trim() ||
            state.verificationRef?.trim() ||
            '';

        const selectedStageStatusId =
            state.callOutcome?.value != null && /^\d+$/.test(String(state.callOutcome.value))
                ? Number(state.callOutcome.value)
                : null;
        const payloadBody: Record<string, string | number | boolean | null> = {
            targetStageId: confirmedStage?.value ?? null,
            stageId: confirmedStage?.value ?? null,
            stageStatusId: selectedStageStatusId,
            stage_status_id: selectedStageStatusId,
            callOutcome: state.callOutcome?.label ?? state.callOutcome?.value ?? null,
            conversationSummary: state.conversationSummary.trim() || state.remarks.trim() || null,
            remarks: remarksText || null,
            ...(isCounsellingStage
                ? { counselling_remark: state.conversationSummary.trim() || null }
                : { remark: state.conversationSummary.trim() || null }),
            scheduleFollowUp: Boolean(state.scheduleFollowUp),
            followUpDate: state.scheduleFollowUp ? formatApiDate(state.followUpDate) : null,
            followUpTime: state.scheduleFollowUp
                ? to12HourTime(state.followUpTime) || state.followUpTime || null
                : null,
            applicationNumber: state.applicationNo?.trim() || null,
            applicationDate: formatApiDate(state.applicationDate),
            institutionId: state.institution?.value ?? null,
            // courseId: state.interestedCourse?.value ?? null,
        };

        if (stageKey === 'new') {
            payloadBody.reason = state.reason.trim() || null;
        }
        if (stageKey === 'interested') {
            payloadBody.interestedCourse = state.interestedCourse?.label ?? null;
        }
        if (isCounsellingStage) {
            payloadBody.counsellorId = state.counsellor?.value ?? null;
            payloadBody.appointmentDate = formatApiDate(state.appointmentDate);
            payloadBody.appointmentTime =
                to12HourTime(state.appointmentTime) || state.appointmentTime || null;
            payloadBody.referralReason =
                state.counsellingReason.trim() || state.conversationSummary.trim() || null;
        }
        if (stageKey === 'applied') {
            payloadBody.applicationNumber = state.applicationNo.trim() || null;
            payloadBody.applicationDate = formatApiDate(state.applicationDate);
            payloadBody.applicationNotes = state.applicationNotes.trim() || null;
        }
        if (stageKey === 'admitted') {
            payloadBody.verificationReferenceId = state.verificationRef.trim() || null;
        }

        if (contactId == null || contactId === '' || !/^\d+$/.test(String(contactId))) {
            setState({ error: 'Contact id not found' });
            return;
        }

        try {
            setState({ isSubmitting: true, error: '' });
            const apiResponse: any = await Models.contacts.update_stage(contactId, payloadBody);
            Success(apiResponse?.message || 'Admission stage updated successfully');
            await Promise.resolve(
                onConfirm?.({
                    stage: {
                        value: confirmedStage!.value,
                        label: confirmedStage!.label.replace(/\s*\(Admin Verification Only\)\s*$/i, ''),
                    },
                    reason: remarksText,
                    callOutcome: state.callOutcome,
                    conversationSummary: state.conversationSummary,
                    institution: state.institution,
                    interestedCourse: state.interestedCourse,
                    scheduleFollowUp: state.scheduleFollowUp,
                    remarks: state.remarks,
                    counsellor: state.counsellor,
                    appointmentDate: state.appointmentDate,
                    appointmentTime: state.appointmentTime,
                    counsellingReason: state.counsellingReason,
                    applicationNo: state.applicationNo,
                    applicationDate: state.applicationDate,
                    applicationNotes: state.applicationNotes,
                    verificationRef: state.verificationRef,
                    apiResponse,
                })
            );
            setState({ isSubmitting: false });
            onClose();
        } catch (error: any) {
            setState({ isSubmitting: false });
            const message =
                error?.message ||
                error?.error ||
                (typeof error === 'string' ? error : 'Failed to update admission stage');
            setState({ error: message });
            Failure(message);
        }
    };

    const currentStageBadgeClass =
        String(currentStage).toLowerCase() === 'interested'
            ? 'badge-soft-green'
            : String(currentStage).toLowerCase() === 'new'
                ? 'inline-flex items-center rounded-md border border-gray-200 bg-gray-100 px-2.5 py-0.5 body-sub-text font-semibold text-secondary dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200'
                : 'badge-soft-green';

    const showInstitutionCourse = stageKey === 'interested' || stageKey === 'counselling';
    const isRetryOutcome =
        stageKey === 'contacted' &&
        ['Busy', 'Not Attended', 'No Response'].includes(selectedStatusValue);
    const isTerminalOutcome =
        stageKey === 'contacted' &&
        ['Wrong Number', 'Wrong Lead', 'Not Interested', 'Out of Scope'].includes(
            selectedStatusValue
        );
    const followTipText = isRetryOutcome
        ? 'Another call may be needed. Set a date and time below.'
        : isTerminalOutcome
            ? 'This result usually does not need a callback; schedule only if appropriate.'
            : stageKey === 'interested'
                ? 'Interested students can still have follow-up calls.'
                : '';

    const startOfToday = () => {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return d;
    };

    const currentHHMM = () => {
        const now = new Date();
        return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    };

    const defaultTimeForToday = () => {
        const now = new Date();
        const target = new Date(now.getTime() + 15 * 60000);
        if (target.getDate() !== now.getDate()) {
            return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        }
        return `${String(target.getHours()).padStart(2, '0')}:${String(target.getMinutes()).padStart(2, '0')}`;
    };

    const isSameCalendarDay = (date: Date | null, daysFromToday: number) => {
        if (!(date instanceof Date) || Number.isNaN(date.getTime())) return false;
        const target = new Date();
        target.setDate(target.getDate() + daysFromToday);
        return (
            date.getFullYear() === target.getFullYear() &&
            date.getMonth() === target.getMonth() &&
            date.getDate() === target.getDate()
        );
    };

    const isPastCalendarDate = (date: Date | null) => {
        if (!(date instanceof Date) || Number.isNaN(date.getTime())) return false;
        const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        return d.getTime() < startOfToday().getTime();
    };

    const isPastDateTimeForFollowUp = (date: Date | null, timeStr: string) => {
        if (!(date instanceof Date) || Number.isNaN(date.getTime())) return false;
        if (isPastCalendarDate(date)) return true;
        if (!isSameCalendarDay(date, 0)) return false;
        if (!timeStr || !/^\d{2}:\d{2}/.test(timeStr)) return false;
        const [hh, mm] = timeStr.split(':').map((n) => parseInt(n, 10));
        if (!Number.isFinite(hh) || !Number.isFinite(mm)) return false;
        const now = new Date();
        now.setSeconds(0, 0);
        const chosen = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hh, mm, 0, 0);
        return chosen.getTime() < now.getTime();
    };

    const setQuickFollowUpDay = (daysToAdd: number) => {
        const d = startOfToday();
        d.setDate(d.getDate() + daysToAdd);
        const nextTime =
            daysToAdd === 0 &&
                (!state.followUpTime || isPastDateTimeForFollowUp(d, state.followUpTime))
                ? defaultTimeForToday()
                : state.followUpTime || '10:30';
        setState({
            followUpDate: d,
            followUpTime: nextTime,
            error: '',
        });
    };

    const followUpIsToday = isSameCalendarDay(state.followUpDate, 0);
    const followUpTimeIsPast = Boolean(
        state.scheduleFollowUp &&
        state.followUpDate &&
        state.followUpTime &&
        isPastDateTimeForFollowUp(state.followUpDate, state.followUpTime)
    );

    return (
        <Modal
            open={open}
            close={() => {
                if (state.isSubmitting) return;
                onClose();
            }}
            maxWidth="max-w-xl"
            zClass="z-[80]"
            addHeader={
                <div className="py-1 pr-6">
                    <div className="section-title !text-[16px] sm:!text-[18px]">
                        Update Admission Stage
                    </div>
                    <p className="page-subtitle !mt-1">
                        {studentName} · Record No. {recordNumber} · {institutionShort}
                    </p>
                </div>
            }
            renderComponent={() => (
                <div className="space-y-4">
                    <div className="detail-strip rounded-md border border-gray-200 px-4 py-4 dark:border-gray-700">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
                            <div className="shrink-0">
                                <div className="field-label">Current Stage</div>
                                <div className="flex h-[42px] items-center">
                                    <span className={currentStageBadgeClass}>
                                        {currentStage}
                                    </span>
                                </div>
                            </div>

                            <div className="flex h-[42px] shrink-0 items-center justify-center text-gray-500">
                                <ArrowRight className="h-4 w-4 stroke-[1.75]" />
                            </div>

                            <div className="min-w-0 flex-1">
                                <CustomSelect
                                    title="Move to Stage"
                                    options={state.stageOptions}
                                    value={state.moveTo}
                                    onChange={(o) => {
                                        prefillInstitutionRef.current = false;
                                        prefillCounsellorRef.current = false;
                                        courseApplyRef.current += 1;
                                        const nextFields = inputsForStage(stageLabelKey(o));
                                        const nextCounsellor =
                                            stageLabelKey(o) === 'counselling'
                                                ? nextFields.counsellor ||
                                                  getDefaultCounsellor(state.counsellorOptions)
                                                : null;
                                        setState({
                                            error: '',
                                            moveTo: o,
                                            ...nextFields,
                                            callOutcome: null,
                                            counsellor: nextCounsellor,
                                        });
                                        loadStageStatuses(
                                            o?.value ?? null,
                                            nextFields.callOutcome?.label ??
                                            nextFields.callOutcome?.value ??
                                            null,
                                            o
                                        );
                                    }}
                                    isClearable
                                    isSearchable={false}
                                    loading={state.stageLoading}
                                    loadMore={loadMoreStageList}
                                />
                            </div>
                        </div>
                    </div>

                    <div>
                        {(() => {
                            const stageName = String(state.moveTo?.label || '')
                                .replace(/\s*\(.*?\)\s*/g, '')
                                .trim();
                            const stageStatusTitle = stageName
                                ? `${stageName} Stage's Last Call Status`
                                : 'Stage Status';
                            return (
                                <CustomSelect
                                    title={stageStatusTitle}
                                    required={
                                        !state.stageStatusLoading &&
                                        availableCallStatuses.length > 0
                                    }
                                    options={availableCallStatuses}
                                    value={state.callOutcome}
                                    onChange={(o) => {
                                        const keepCounsellor = stageKey === 'counselling';
                                        const defaultCounsellor =
                                            keepCounsellor && !state.counsellor
                                                ? getDefaultCounsellor(state.counsellorOptions)
                                                : null;
                                        setState({
                                            callOutcome: o,
                                            error: '',
                                            ...(!keepCounsellor
                                                ? { counsellor: null }
                                                : defaultCounsellor
                                                  ? { counsellor: defaultCounsellor }
                                                  : {}),
                                        });
                                    }}
                                    placeholder={
                                        state.stageStatusLoading
                                            ? 'Loading statuses...'
                                            : availableCallStatuses.length
                                              ? `Select ${stageName || 'Status'}`
                                              : 'Select a stage first'
                                    }
                                    loading={state.stageStatusLoading}
                                    loadMore={loadMoreStageStatuses}
                                    disabled={availableCallStatuses.length === 1}
                                    isClearable={availableCallStatuses.length > 1}
                                    isSearchable={false}
                                />
                            );
                        })()}
                        <p className="detail-section-helper !mt-1.5">
                            Only statuses for the selected stage appear here.
                        </p>
                    </div>

                    {isCounsellingStage && (
                        <div className="rounded-md border border-[#c9dfd0] bg-[#f0f7f2] p-3.5 dark:border-green-900/40 dark:bg-green-950/30">
                            <CustomSelect
                                title="Assign Counsellor"
                                required={requiresCounsellorAssign}
                                options={state.counsellorOptions}
                                value={state.counsellor}
                                onChange={(o) => setState({ counsellor: o, error: '' })}
                                isClearable
                                loading={state.counsellorLoading}
                                placeholder="Select Counsellor"
                            />
                            <p className="detail-section-helper !mt-1.5">
                                Choose who will handle the student&apos;s counselling.
                            </p>
                            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <CustomeDatePicker
                                    title="Appointment Date"
                                    value={state.appointmentDate}
                                    onChange={(v) => {
                                        if (v && isPastCalendarDate(v)) {
                                            setState({
                                                error: 'Appointment date cannot be in the past',
                                            });
                                            return;
                                        }
                                        const nextTime =
                                            v &&
                                            isSameCalendarDay(v, 0) &&
                                            state.appointmentTime &&
                                            isPastDateTimeForFollowUp(v, state.appointmentTime)
                                                ? defaultTimeForToday()
                                                : state.appointmentTime;
                                        setState({
                                            appointmentDate: v,
                                            appointmentTime: nextTime,
                                            error: '',
                                        });
                                    }}
                                    minDate={startOfToday()}
                                    placeholder="DD/MM/YYYY"
                                    showTimeSelect={false}
                                    dateFormat="dd/MM/yyyy"
                                    showCalendarIcon
                                />
                                <TextInput
                                    title="Appointment Time"
                                    type="time"
                                    value={state.appointmentTime}
                                    min={
                                        isSameCalendarDay(state.appointmentDate, 0)
                                            ? currentHHMM()
                                            : undefined
                                    }
                                    error={
                                        state.appointmentDate &&
                                        state.appointmentTime &&
                                        isPastDateTimeForFollowUp(
                                            state.appointmentDate,
                                            state.appointmentTime
                                        )
                                            ? 'Past time cannot be selected'
                                            : undefined
                                    }
                                    onChange={(v) => setState({ appointmentTime: v, error: '' })}
                                />
                            </div>
                        </div>
                    )}

                    {stageKey === 'new' && (
                        <TextInput
                            title="Reason for Stage Update"
                            value={state.reason}
                            onChange={(v) => setState({ reason: v })}
                            placeholder="Brief note..."
                        />
                    )}

                    {/* {showInstitutionCourse && (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <CustomSelect
                                title="Preferred Institution"
                                options={state.institutionOptions}
                                value={state.institution}
                                onChange={(o) => {
                                    setState({ institution: o, interestedCourse: null });
                                    loadCourseList(o?.value ?? null, null);
                                }}
                                isClearable
                                loading={state.institutionLoading}
                                loadMore={loadMoreInstitutionList}
                            />
                            <CustomSelect
                                title="Interested Course"
                                options={state.courseOptions}
                                value={state.interestedCourse}
                                onChange={(o) => setState({ interestedCourse: o })}
                                isClearable
                                loading={state.courseLoading}
                                loadMore={loadMoreCourseList}
                                disabled={!state.institution?.value}
                            />
                        </div>
                    )} */}

                    {stageKey === 'applied' && (
                        <>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <TextInput
                                    title="Application Number"
                                    required
                                    value={state.applicationNo}
                                    onChange={(v) => setState({ applicationNo: v })}
                                    placeholder={deriveApplicationNumber(recordNumber) || 'Application number'}
                                />
                                <CustomeDatePicker
                                    title="Application Date"
                                    value={state.applicationDate}
                                    onChange={(v) => setState({ applicationDate: v })}
                                    placeholder="DD/MM/YYYY"
                                    showTimeSelect={false}
                                    dateFormat="dd/MM/yyyy"
                                    showCalendarIcon
                                />
                            </div>
                            <TextArea
                                title="Application Notes"
                                value={state.applicationNotes}
                                onChange={(v) => setState({ applicationNotes: v })}
                                rows={2}
                                placeholder="Documents submitted, allotment quota, or fee payment status..."
                            />
                        </>
                    )}

                    {stageKey === 'admitted' && isTelecaller && (
                        <div className="rounded-md border border-[#f0d4a8] bg-[#fff4e5] px-4 py-3 dark:border-amber-800/50 dark:bg-amber-950/30">
                            <p className="body-text leading-relaxed text-[#9a3412] dark:text-amber-200">
                                Final <span className="font-semibold">Admitted</span> status requires Admin
                                verification of the fee receipt and original documents. Please mark this student
                                as <span className="font-semibold">Applied</span> and notify the Admin desk.
                            </p>
                        </div>
                    )}

                    {stageKey === 'admitted' && !isTelecaller && (
                        <>
                            <div className="flex items-start gap-2.5 rounded-md border border-[#bacfc4] bg-[#eaf5ed] px-4 py-3 dark:border-green-900/40 dark:bg-green-950/30">
                                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-dgreen" />
                                <p className="body-text leading-relaxed text-[#1e5631] dark:text-green-200">
                                    Authorized Admin verification confirms seat allotment and records the official
                                    verification reference.
                                </p>
                            </div>
                            <TextInput
                                title="Fee Receipt / Verification Reference ID"
                                required
                                value={state.verificationRef}
                                onChange={(v) => {
                                    setState({ verificationRef: v, error: '' });
                                }}
                                placeholder="e.g. KAHE-2026-9041"
                            />
                        </>
                    )}

                    {/* Schedule a Follow-up Toggle + Summary */}
                    <div className="border-t border-gray-100 pt-4 dark:border-gray-800">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <div className="detail-section-title !text-[15px]">
                                    Schedule a Follow-up
                                </div>
                                <p className="detail-section-helper !mt-0.5">
                                    Schedule the next call without changing the Stage.
                                </p>
                                {followTipText && (
                                    <p className="mt-1 body-sub-text font-medium text-dgreen">
                                        {followTipText}
                                    </p>
                                )}
                            </div>
                            <label className="relative inline-flex shrink-0 cursor-pointer items-center">
                                <input
                                    type="checkbox"
                                    className="peer sr-only"
                                    checked={Boolean(state.scheduleFollowUp)}
                                    onChange={(e) => {
                                        const checked = e.target.checked;
                                        let nextTime = state.followUpTime;
                                        if (checked) {
                                            if (isSameCalendarDay(state.followUpDate, 0)) {
                                                nextTime =
                                                    !nextTime ||
                                                        isPastDateTimeForFollowUp(
                                                            state.followUpDate,
                                                            nextTime
                                                        )
                                                        ? defaultTimeForToday()
                                                        : nextTime;
                                            } else {
                                                nextTime = nextTime || '10:30';
                                            }
                                        }
                                        setState({
                                            scheduleFollowUp: checked,
                                            followUpTime: nextTime,
                                            error: '',
                                        });
                                    }}
                                />
                                <span className="h-6 w-11 rounded-full bg-gray-300 transition after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-all peer-checked:bg-[#246B45] peer-checked:after:translate-x-5" />
                            </label>
                        </div>

                        

                        {state.scheduleFollowUp && (
                            <div className="mt-3 rounded-md border border-gray-200 bg-[#f8faf8] p-3.5 dark:border-gray-700 dark:bg-gray-900/40">
                                <div className="mb-2.5 flex flex-wrap gap-2">
                                    {[
                                        { label: 'Today', days: 0 },
                                        { label: 'Tomorrow', days: 1 },
                                        { label: 'In 2 days', days: 2 },
                                        { label: 'Next week', days: 7 },
                                    ].map((q) => {
                                        const active = isSameCalendarDay(state.followUpDate, q.days);
                                        return (
                                            <button
                                                key={q.label}
                                                type="button"
                                                onClick={() => setQuickFollowUpDay(q.days)}
                                                className={`rounded-md border px-3 py-1.5 body-sub-text font-semibold transition ${active
                                                    ? 'border-[#246B45] bg-[#eaf5ed] text-dgreen'
                                                    : 'border-gray-200 bg-white text-primary hover:border-[#246B45] hover:bg-[#eaf5ed] dark:border-gray-700 dark:bg-gray-800 dark:text-white'
                                                    }`}
                                            >
                                                {q.label}
                                            </button>
                                        );
                                    })}
                                </div>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <CustomeDatePicker
                                        title="Follow-up Date"
                                        required
                                        value={state.followUpDate}
                                        onChange={(v) => {
                                            if (v && isPastCalendarDate(v)) {
                                                setState({ error: 'Follow-up date cannot be in the past' });
                                                return;
                                            }
                                            const nextTime =
                                                v &&
                                                    isSameCalendarDay(v, 0) &&
                                                    state.followUpTime &&
                                                    isPastDateTimeForFollowUp(v, state.followUpTime)
                                                    ? defaultTimeForToday()
                                                    : state.followUpTime;
                                            setState({
                                                followUpDate: v,
                                                followUpTime: nextTime,
                                                error: '',
                                            });
                                        }}
                                        minDate={startOfToday()}
                                        placeholder="DD/MM/YYYY"
                                        showTimeSelect={false}
                                        dateFormat="dd/MM/yyyy"
                                        showCalendarIcon
                                    />
                                    <TextInput
                                        title="Follow-up Time"
                                        type="time"
                                        required
                                        value={state.followUpTime}
                                        min={followUpIsToday ? currentHHMM() : undefined}
                                        error={
                                            followUpTimeIsPast
                                                ? 'Past time cannot be selected'
                                                : undefined
                                        }
                                        onChange={(v) => setState({ followUpTime: v, error: '' })}
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    <TextArea
                        title={isCounsellingStage ? 'Counselling Summary' : "Last call's Summary"}
                        value={state.conversationSummary}
                        onChange={(v) => {
                            summaryEditedRef.current = true;
                            setState({ conversationSummary: v });
                        }}
                        rows={3}
                        placeholder={
                            isCounsellingStage
                                ? 'Record counselling summary...'
                                : 'Record student response, notes, or preferred callback summary...'
                        }
                    />

                    {state.error && <p className="body-sub-text font-medium text-red-600">{state.error}</p>}

                    <div className="flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn-modal-outline"
                            disabled={state.isSubmitting}
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleConfirm}
                            className="btn-modal-solid"
                            disabled={(stageKey === 'admitted' && isTelecaller) || state.isSubmitting}
                        >
                            {state.isSubmitting ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    <span>Updating…</span>
                                </>
                            ) : (
                                submitLabel
                            )}
                        </button>
                    </div>
                </div>
            )}
        />
    );
};

export default UpdateAdmissionStageModal;
