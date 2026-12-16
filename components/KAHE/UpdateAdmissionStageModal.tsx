import React, { useEffect, useRef } from 'react';
import { ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import * as Yup from 'yup';
import Modal from '@/common_component/modal';
import TextInput from '@/components/TextInput';
import TextArea from '@/components/TextArea';
import CustomSelect from '@/components/Select';
import CheckboxInput from '@/components/Checkbox';
import CustomeDatePicker from '@/common_component/datePicker';
import Models from '@/imports/models.import';
import {
    CONTACT_SESSION_MODE_OPTIONS,
} from '@/components/KAHE/ContactsFilterData';
import {
    Dropdown,
    Failure,
    Success,
    useSetState,
} from '@/utils/functions.utils';

type Option = { value: string | number; label: string };

const CALL_OUTCOME_OPTIONS: Option[] = [
    { value: 'Interested', label: 'Interested' },
    { value: 'Callback', label: 'Callback' },
    { value: 'Busy', label: 'Busy' },
    { value: 'No Answer', label: 'No Answer' },
    { value: 'Not Interested', label: 'Not Interested' },
    { value: 'Wrong Number', label: 'Wrong Number' },
];

const SESSION_MODE_OPTIONS: Option[] = CONTACT_SESSION_MODE_OPTIONS;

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
    /** Admin can finalize Admitted; telecaller sees verification warning. */
    mode?: 'admin' | 'telecaller';
    onConfirm?: (payload: UpdateAdmissionStagePayload) => void | Promise<void>;
    /** Submit button label — page can override (default: Confirm Stage Update) */
    submitLabel?: string;
}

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
    sessionMode: null as Option | null,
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
    const isTelecaller = mode === 'telecaller';
    const [state, setState] = useSetState({
        stageOptions: [] as Option[],
        stagePage: 1,
        stageHasNext: null as any,
        stageLoading: false,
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
        callOutcome: CALL_OUTCOME_OPTIONS[0] as Option | null,
        conversationSummary: '',
        scheduleFollowUp: false,
        followUpDate: null as Date | null,
        followUpTime: '',
        remarks: '',
        counsellor: null as Option | null,
        sessionMode: SESSION_MODE_OPTIONS[0] as Option | null,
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

    const inputsForStage = (selectedKey: string) => {
        const snap = stageSnapshotRef.current;
        if (!snap.currentKey || selectedKey !== snap.currentKey) return blankStageInputs();
        return { ...snap.fields };
    };

    const stageKey = stageLabelKey(state.moveTo);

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
            prefillCounsellorRef.current = showSaved && matchedKey === 'counselling';
            setState({
                stageOptions: decorated,
                stagePage: 1,
                stageHasNext: hasNext,
                stageLoading: false,
                moveTo: matched,
                ...inputsForStage(matchedKey),
            });
        } catch (error) {
            setState({ stageLoading: false, stageOptions: [] });
            console.error('loadStageList error:', error);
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
            console.error('loadMoreStageList error:', error);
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
            console.error('loadInstitutionList error:', error);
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
            console.error('loadMoreInstitutionList error:', error);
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
            console.error('loadCourseList error:', error);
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
            console.error('loadMoreCourseList error:', error);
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
            const preferred =
                preferCounsellor ||
                (initialCounsellorId != null || initialCounsellorName
                    ? {
                          value: initialCounsellorId ?? initialCounsellorName ?? '',
                          label: initialCounsellorName || String(initialCounsellorId ?? ''),
                      }
                    : null);
            const matched =
                resolveOptionByValueOrLabel(
                    preferred?.value ?? null,
                    options,
                    preferred?.label || null
                ) ||
                preferred ||
                null;
            setState({
                counsellorOptions: options,
                counsellorLoading: false,
                ...(prefillCounsellorRef.current ? { counsellor: matched } : {}),
            });
        } catch (error) {
            console.error('loadCounsellorList error:', error);
            setState({ counsellorOptions: [], counsellor: null, counsellorLoading: false });
            Failure('Unable to load counsellors.');
        }
    };

    useEffect(() => {
        if (!open) return;

        const followUpDate = parseDateValue(initialFollowUpDate);
        const appointmentDate = parseDateValue(initialAppointmentDate);
        const callOutcome =
            resolveOptionByValueOrLabel(initialCallOutcome, CALL_OUTCOME_OPTIONS) ||
            CALL_OUTCOME_OPTIONS[0];
        const sessionMode =
            resolveOptionByValueOrLabel(initialSessionMode, SESSION_MODE_OPTIONS) ||
            SESSION_MODE_OPTIONS[0];
        const remarksText = String(initialRemarks || '').trim();
        const counsellorSeed =
            initialCounsellorId != null || initialCounsellorName
                ? {
                      value: initialCounsellorId ?? initialCounsellorName ?? '',
                      label: initialCounsellorName || String(initialCounsellorId ?? ''),
                  }
                : null;
        const currentKey = stageLabelKey({
            label: String(currentStage || ''),
            value: String(currentStage || ''),
        });
        const fields = blankStageInputs();
        if (currentKey === 'new') {
            fields.reason = String(initialReason || remarksText || '');
        }
        if (currentKey === 'contacted') {
            fields.callOutcome = callOutcome;
            fields.conversationSummary = String(initialConversationSummary || remarksText || '');
        }
        if (currentKey === 'interested' || currentKey === 'counselling') {
            fields.institution = initialInstitution;
            fields.interestedCourse = initialCourse;
        }
        if (currentKey === 'interested') {
            fields.scheduleFollowUp =
                typeof initialScheduleFollowUp === 'boolean'
                    ? initialScheduleFollowUp
                    : Boolean(followUpDate);
            fields.followUpDate = followUpDate;
            fields.followUpTime = to24HourTime(String(initialFollowUpTime || ''));
            fields.remarks = remarksText;
        }
        if (currentKey === 'counselling') {
            fields.counsellor = counsellorSeed;
            fields.sessionMode = sessionMode;
            fields.appointmentDate = appointmentDate;
            fields.appointmentTime = to24HourTime(String(initialAppointmentTime || ''));
            fields.counsellingReason = String(initialCounsellingReason || remarksText || '');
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
        prefillCounsellorRef.current = showSavedOnOpen && currentKey === 'counselling';
        courseApplyRef.current += 1;

        setState({
            ...inputsForStage(showSavedOnOpen ? currentKey : openingKey),
            error: '',
            isSubmitting: false,
            courseOptions: [],
        });
        loadStageList();
        loadInstitutionList();
        loadCounsellorList(showSavedOnOpen && currentKey === 'counselling' ? counsellorSeed : null);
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
        initialApplicationNo,
    ]);

    const handleConfirm = async () => {
        const validationSchema = Yup.object().shape({
            moveTo: Yup.object().nullable().required('Please select a stage to move to'),
            ...(stageKey === 'contacted'
                ? { callOutcome: Yup.mixed().required('Call Status is required') }
                : {}),
            ...(stageKey === 'interested' && state.scheduleFollowUp
                ? {
                      followUpDate: Yup.mixed().required('Follow-up date is required'),
                      followUpTime: Yup.string().trim().required('Follow-up time is required'),
                  }
                : {}),
            ...(stageKey === 'counselling'
                ? {
                      counsellor: Yup.mixed().required('Assign counsellor is required'),
                      counsellingReason: Yup.string()
                          .trim()
                          .required('Counselling referral reason is required'),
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

        // Telecaller cannot finalize Admitted — guide them to Applied.
        let confirmedStage = state.moveTo;
        if (stageKey === 'admitted' && isTelecaller) {
            confirmedStage =
                state.stageOptions.find((s) => stageLabelKey(s) === 'applied') || state.moveTo;
        }

        const remarksText =
            state.remarks?.trim() ||
            state.reason?.trim() ||
            state.counsellingReason?.trim() ||
            state.applicationNotes?.trim() ||
            state.conversationSummary?.trim() ||
            state.verificationRef?.trim() ||
            '';

        const payloadBody: Record<string, string | number | boolean | null> = {
            targetStageId: confirmedStage?.value ?? null,
            stageId: confirmedStage?.value ?? null,
            remarks: remarksText || null,
            applicationNumber: state.applicationNo?.trim() || null,
            applicationDate: formatApiDate(state.applicationDate),
            institutionId: state.institution?.value ?? null,
            courseId: state.interestedCourse?.value ?? null,
        };

        if (stageKey === 'new') {
            payloadBody.reason = state.reason.trim() || null;
        }
        if (stageKey === 'contacted') {
            payloadBody.callOutcome = state.callOutcome?.value ?? null;
            payloadBody.conversationSummary = state.conversationSummary.trim() || null;
        }
        if (stageKey === 'interested') {
            payloadBody.interestedCourse = state.interestedCourse?.label ?? null;
            payloadBody.scheduleFollowUp = Boolean(state.scheduleFollowUp);
            payloadBody.followUpDate = state.scheduleFollowUp
                ? formatApiDate(state.followUpDate)
                : null;
            payloadBody.followUpTime = state.scheduleFollowUp
                ? to12HourTime(state.followUpTime) || null
                : null;
            payloadBody.remarks = state.remarks.trim() || null;
        }
        if (stageKey === 'counselling') {
            payloadBody.counsellorId = state.counsellor?.value ?? null;
            payloadBody.sessionMode = state.sessionMode?.label ?? null;
            payloadBody.appointmentDate = formatApiDate(state.appointmentDate);
            payloadBody.appointmentTime = to12HourTime(state.appointmentTime) || null;
            payloadBody.referralReason = state.counsellingReason.trim() || null;
        }
        if (stageKey === 'applied') {
            payloadBody.applicationNumber = state.applicationNo.trim() || null;
            payloadBody.applicationDate = formatApiDate(state.applicationDate);
            payloadBody.applicationNotes = state.applicationNotes.trim() || null;
        }
        if (stageKey === 'admitted') {
            payloadBody.verificationReferenceId = state.verificationRef.trim() || null;
        }

        if (contactId == null || contactId === '') {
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
                    sessionMode: state.sessionMode,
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
              ? 'bg-gray-100 text-secondary'
              : 'badge-soft-green';

    const showInstitutionCourse = stageKey === 'interested' || stageKey === 'counselling';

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
                    <div className="detail-section-title !text-[16px]">Update Admission Stage</div>
                    <p className="detail-section-helper !mt-1">
                        {studentName}
                        <span className="detail-meta-sep">·</span>
                        Record No. {recordNumber}
                        <span className="detail-meta-sep">·</span>
                        {institutionShort}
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
                                    <span
                                        className={`${currentStageBadgeClass} rounded-md px-2.5 py-1 font-semibold`}
                                    >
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
                                        setState({
                                            error: '',
                                            moveTo: o,
                                            ...inputsForStage(stageLabelKey(o)),
                                        });
                                    }}
                                    isClearable
                                    isSearchable={false}
                                    loading={state.stageLoading}
                                    loadMore={loadMoreStageList}
                                />
                            </div>
                        </div>
                    </div>

                    {stageKey === 'new' && (
                        <TextInput
                            title="Reason for Stage Update"
                            value={state.reason}
                            onChange={(v) => setState({ reason: v })}
                            placeholder="Brief note..."
                        />
                    )}

                    {stageKey === 'contacted' && (
                        <>
                            <CustomSelect
                                title="Call Status"
                                required
                                options={CALL_OUTCOME_OPTIONS}
                                value={state.callOutcome}
                                onChange={(o) => setState({ callOutcome: o })}
                                isClearable
                            />
                            <TextArea
                                title="Conversation Summary"
                                value={state.conversationSummary}
                                onChange={(v) => setState({ conversationSummary: v })}
                                rows={3}
                                placeholder="Record student response or preferred callback time..."
                            />
                        </>
                    )}

                    {showInstitutionCourse && (
                        <>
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
                        </>
                    )}

                    {stageKey === 'interested' && (
                        <>
                            <CheckboxInput
                                checked={state.scheduleFollowUp}
                                onChange={(v) => setState({ scheduleFollowUp: v })}
                                label="Schedule next follow-up call"
                            />
                            {state.scheduleFollowUp && (
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <CustomeDatePicker
                                        title="Follow-up Date"
                                        required
                                        value={state.followUpDate}
                                        onChange={(v) => setState({ followUpDate: v })}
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
                                        onChange={(v) => setState({ followUpTime: v })}
                                    />
                                </div>
                            )}
                            <TextArea
                                title="Remarks"
                                value={state.remarks}
                                onChange={(v) => setState({ remarks: v })}
                                rows={3}
                                placeholder="Course preference, hostel/scholarship query..."
                            />
                        </>
                    )}

                    {stageKey === 'counselling' && (
                        <>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <CustomSelect
                                    title="Assign Counsellor"
                                    required
                                    options={state.counsellorOptions}
                                    value={state.counsellor}
                                    onChange={(o) => setState({ counsellor: o })}
                                    isClearable
                                    loading={state.counsellorLoading}
                                />
                                <CustomSelect
                                    title="Session Mode"
                                    options={SESSION_MODE_OPTIONS}
                                    value={state.sessionMode}
                                    onChange={(o) => setState({ sessionMode: o })}
                                    isClearable
                                />
                                <CustomeDatePicker
                                    title="Appointment Date"
                                    value={state.appointmentDate}
                                    onChange={(v) => setState({ appointmentDate: v })}
                                    placeholder="DD/MM/YYYY"
                                    showTimeSelect={false}
                                    dateFormat="dd/MM/yyyy"
                                    showCalendarIcon
                                />
                                <TextInput
                                    title="Appointment Time"
                                    type="time"
                                    value={state.appointmentTime}
                                    onChange={(v) => setState({ appointmentTime: v })}
                                />
                            </div>
                            <TextArea
                                title="Counselling Referral Reason"
                                required
                                value={state.counsellingReason}
                                onChange={(v) => setState({ counsellingReason: v })}
                                rows={3}
                                placeholder="Why does this student require Counsellor guidance?"
                            />
                        </>
                    )}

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
                                rows={3}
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
