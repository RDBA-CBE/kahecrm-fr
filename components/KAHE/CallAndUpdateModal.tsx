import React, { useEffect, useState } from 'react';
import { ChevronDown, Loader2, Phone, Save } from 'lucide-react';
import * as Yup from 'yup';
import Modal from '@/common_component/modal';
import TextInput from '@/components/TextInput';
import TextArea from '@/components/TextArea';
import CustomSelect from '@/components/Select';
import CheckboxInput from '@/components/Checkbox';
import CustomeDatePicker from '@/common_component/datePicker';
import Models from '@/imports/models.import';
import { Validation } from '@/utils/imports.utils';
import {
    capitalizeFLetter,
    Dropdown,
    Failure,
    Success,
    useSetState,
} from '@/utils/functions.utils';
import {
    CONTACT_GENDER_OPTIONS_WITH_UNKNOWN,
    CONTACT_REFERENCE_OPTIONS,
    CONTACT_RELATION_OPTIONS,
    CONTACT_SESSION_MODE_OPTIONS,
} from '@/components/KAHE/ContactsFilterData';

type Option = { value: string | number; label: string };

type CallOutcomeRow = {
    id: string | number;
    name?: string;
    outcome_name?: string;
    hint?: string;
    description?: string;
    suggested_next_action?: string;
    requires_callback?: boolean;
};

const NEXT_ACTIONS = [
    { id: 'complete', label: 'Complete Follow-up' },
    { id: 'schedule', label: 'Schedule Next Follow-up' },
    { id: 'refer', label: 'Refer to Counsellor' },
] as const;

type NextActionId = (typeof NEXT_ACTIONS)[number]['id'];

const ACADEMIC_TRACKS = ['12th Completed / UG Admission', 'UG Completed / PG Admission', 'Diploma / Lateral Entry'] as const;

const GENDER_OPTIONS: Option[] = CONTACT_GENDER_OPTIONS_WITH_UNKNOWN;
const RELATION_OPTIONS: Option[] = CONTACT_RELATION_OPTIONS;
const REFERENCE_OPTIONS: Option[] = CONTACT_REFERENCE_OPTIONS;
const SESSION_OPTIONS: Option[] = CONTACT_SESSION_MODE_OPTIONS;

const normalizeOutcomeRows = (list: any[]): CallOutcomeRow[] =>
    (list || []).map((item) => ({
        ...item,
        name: item?.name || item?.outcome_name || '',
    }));

const outcomeHint = (item: CallOutcomeRow | undefined) =>
    item?.hint || item?.description || item?.suggested_next_action || '';

const nextActionForOutcome = (outcomeId: string | number | undefined, rows: CallOutcomeRow[]): NextActionId => {
    if (outcomeId == null || !rows?.length) return 'complete';
    const item = rows.find((r) => String(r.id) === String(outcomeId));
    const outcomeName = String(item?.name || item?.outcome_name || '').toLowerCase();
    const action = String(item?.suggested_next_action || '').toLowerCase();
    if (
        outcomeName.includes('counselling') ||
        outcomeName.includes('counseling') ||
        outcomeName.includes('refer') ||
        action.includes('refer') ||
        action.includes('counsellor') ||
        action.includes('counselor')
    ) {
        return 'refer';
    }
    if (item?.requires_callback) return 'schedule';
    if (
        outcomeName.includes('call back') ||
        outcomeName.includes('callback') ||
        action.includes('schedule') ||
        action.includes('callback') ||
        action.includes('call back') ||
        action.includes('follow')
    ) {
        return 'schedule';
    }
    return 'complete';
};

const toYyyyMmDd = (d: Date | null) => {
    if (!d || Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

const fromYyyyMmDd = (value: string): Date | null => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) || toYyyyMmDd(date) !== value ? null : date;
};

const to12HourTime = (value: string) => {
    const match = value.match(/^(\d{2}):(\d{2})$/);
    if (!match) return value.trim();
    const hour24 = Number(match[1]);
    const hour12 = hour24 % 12 || 12;
    return `${hour12}:${match[2]} ${hour24 < 12 ? 'AM' : 'PM'}`;
};

const formatDobForApi = (dob: Date | null) => {
    if (!dob || Number.isNaN(dob.getTime())) return null;
    return `${String(dob.getDate()).padStart(2, '0')}-${String(dob.getMonth() + 1).padStart(2, '0')}-${dob.getFullYear()}`;
};

const parseScheduledDateAndTime = (scheduledAtStr: string): { date: Date | null; time: string } => {
    const trimmed = String(scheduledAtStr || '').trim();
    const iso = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(.+))?$/);
    if (iso) {
        const [, y, m, d, t] = iso;
        return { date: new Date(Number(y), Number(m) - 1, Number(d)), time: t || '' };
    }
    const dmy = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(.+))?$/);
    if (dmy) {
        const [, d, m, y, t] = dmy;
        return { date: new Date(Number(y), Number(m) - 1, Number(d)), time: t || '' };
    }
    return { date: null, time: '' };
};

const matchRelation = (parentRelation?: string) => {
    if (!parentRelation) return RELATION_OPTIONS[0];
    return (
        RELATION_OPTIONS.find((r) => r.label.toLowerCase() === parentRelation.toLowerCase()) ||
        RELATION_OPTIONS.find((r) => String(r.value).toLowerCase() === parentRelation.toLowerCase()) ||
        RELATION_OPTIONS[0]
    );
};

const matchGender = (gender?: string) => {
    if (!gender) return GENDER_OPTIONS[0];
    return (
        GENDER_OPTIONS.find((g) => g.label.toLowerCase() === gender.toLowerCase()) ||
        GENDER_OPTIONS.find((g) => String(g.value).toLowerCase() === gender.toLowerCase()) ||
        GENDER_OPTIONS[0]
    );
};

const parseDob = (raw: any): Date | null => {
    if (!raw || raw === '-') return null;
    if (raw instanceof Date) return raw;
    const str = String(raw).trim();
    const m = str.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
    if (m) {
        const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
        return Number.isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(str);
    return Number.isNaN(d.getTime()) ? null : d;
};

const toInitialOption = (id?: string | number | null, label?: string) => {
    if (id == null || id === '') return null;
    return { value: id, label: label || String(id) };
};

export interface CallAndUpdateModalProps {
    open: boolean;
    onClose: () => void;
    contactId?: string | number | null;
    studentName?: string;
    recordNumber?: string;
    mobile?: string;
    email?: string;
    parentName?: string;
    parentRelation?: string;
    parentMobile?: string;
    qualification?: string;
    qualificationId?: string | number | null;
    statusBadge?: string;
    institutionShort?: string;
    course?: string;
    city?: string;
    institutionId?: string | number | null;
    courseId?: string | number | null;
    specializationId?: string | number | null;
    specialization?: string;
    leadSourceId?: string | number | null;
    dob?: string | Date | null;
    gender?: string;
    school?: string;
    board?: string;
    stream?: string;
    marks10th?: string;
    batch?: string;
    resultPendingProp?: boolean;
    callsAttempted?: number;
    callsConnected?: number;
    scheduledAt?: string;
    referredCounsellor?: string;
    submitLabel?: string;
    onContactUpdated?: () => void;
    onSaved?: (payload: Record<string, unknown>) => void;
    onSave?: (payload: {
        outcome: string;
        outcomeLabel: string;
        remarks: string;
        nextAction: string;
        followUpDate: Date | null;
        followUpTime: string;
        countsConnected: boolean;
        referredCounsellor?: string;
    }) => void;
}

const CallAndUpdateModal: React.FC<CallAndUpdateModalProps> = ({
    open,
    onClose,
    contactId,
    studentName = '',
    recordNumber = '',
    mobile = '',
    email = '',
    parentName = '',
    parentRelation = '',
    parentMobile = '',
    qualification = '',
    qualificationId = null,
    statusBadge = '',
    institutionShort = '',
    course = '',
    city = '',
    institutionId,
    courseId,
    specializationId,
    specialization = '',
    leadSourceId,
    dob,
    gender,
    school = '',
    board = '',
    stream = '',
    marks10th = '',
    batch = '',
    resultPendingProp,
    callsAttempted = 0,
    callsConnected = 0,
    scheduledAt = '',
    referredCounsellor,
    submitLabel = 'Save Activity & Update',
    onContactUpdated,
    onSaved,
    onSave,
}) => {
    const [listState, setListState] = useSetState({
        outcomeRows: [] as CallOutcomeRow[],
        outcomeOptions: [] as Option[],
        outcomePage: 1,
        outcomeHasNext: null as string | null,
        outcomeLoading: false,
        counsellorOptions: [] as Option[],
        counsellorPage: 1,
        counsellorHasNext: null as string | null,
        counsellorLoading: false,
        institutionOptions: [] as Option[],
        institutionPage: 1,
        institutionHasNext: null as string | null,
        institutionLoading: false,
        courseOptions: [] as Option[],
        coursePage: 1,
        courseHasNext: null as string | null,
        courseLoading: false,
        specializationOptions: [] as Option[],
        specializationPage: 1,
        specializationHasNext: null as string | null,
        specializationLoading: false,
        referenceOptions: [] as Option[],
        referencePage: 1,
        referenceHasNext: null as string | null,
        referenceLoading: false,
        qualificationOptions: [] as Option[],
        qualificationPage: 1,
        qualificationHasNext: null as string | null,
        qualificationLoading: false,
        isSavingPartial: false,
        isSavingActivity: false,
    });

    const [infoOpen, setInfoOpen] = useState(false);
    const [selectedOutcome, setSelectedOutcome] = useState<Option | null>(null);
    const [remarks, setRemarks] = useState('');
    const [errors, setErrors] = useState<{
        outcome?: string;
        remarks?: string;
        nextAction?: string;
        followUpDate?: string;
        followUpTime?: string;
        counsellor?: string;
        referralReason?: string;
    }>({});
    const [nextAction, setNextAction] = useState<NextActionId>('complete');
    const [academicTrack, setAcademicTrack] = useState<(typeof ACADEMIC_TRACKS)[number]>('12th Completed / UG Admission');
    const [resultPending, setResultPending] = useState(Boolean(resultPendingProp));
    const [entryType, setEntryType] = useState<'regular' | 'lateral'>('regular');
    const [followUpDate, setFollowUpDate] = useState<Date | null>(null);
    const [followUpTime, setFollowUpTime] = useState('');
    const [apptDate, setApptDate] = useState<Date | null>(null);
    const [apptTime, setApptTime] = useState('');
    const [referralReason, setReferralReason] = useState('');
    const [counsellor, setCounsellor] = useState<Option | null>(null);
    const [sessionMode, setSessionMode] = useState<Option | null>(SESSION_OPTIONS[0]);

    const [form, setForm] = useState({
        studentName,
        mobile,
        email,
        dob: parseDob(dob) as Date | null,
        gender: matchGender(gender) as Option | null,
        city,
        parentName,
        relation: matchRelation(parentRelation) as Option | null,
        parentMobile,
        qualification: toInitialOption(qualificationId, qualification) as Option | null,
        school,
        board,
        stream,
        marks10th,
        marks12th: '',
        ugMarks: '',
        entranceScore: '',
        diplomaMarks: '',
        cutoff: '',
        year: batch || '',
        institution: toInitialOption(institutionId, institutionShort) as Option | null,
        course: toInitialOption(courseId, course) as Option | null,
        specialization: toInitialOption(specializationId, specialization) as Option | null,
        reference: toInitialOption(leadSourceId, '') as Option | null,
        schoolDesk: '',
        contactNotes: '',
    });

    const loadCallOutcomeList = async () => {
        try {
            setListState({ outcomeLoading: true });
            const res: any = await Models.masters.call_outcome_list(1);
            const list = normalizeOutcomeRows(res?.data ?? []);
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setListState({
                outcomeRows: list,
                outcomeOptions: opts,
                outcomePage: 1,
                outcomeHasNext: hasNext,
                outcomeLoading: false,
            });
        } catch (error) {
            setListState({ outcomeLoading: false });
            console.error('loadCallOutcomeList error:', error);
        }
    };

    const loadMoreCallOutcomeList = async () => {
        if (!listState.outcomeHasNext || listState.outcomeLoading) return;
        try {
            setListState({ outcomeLoading: true });
            const nextPage = (listState.outcomePage || 1) + 1;
            const res: any = await Models.masters.call_outcome_list(nextPage);
            const list = normalizeOutcomeRows(res?.data ?? []);
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setListState({
                outcomeRows: [...listState.outcomeRows, ...list],
                outcomeOptions: [...listState.outcomeOptions, ...opts],
                outcomePage: nextPage,
                outcomeHasNext: hasNext,
                outcomeLoading: false,
            });
        } catch (error) {
            setListState({ outcomeLoading: false });
            console.error('loadMoreCallOutcomeList error:', error);
        }
    };

    const loadCounsellorList = async () => {
        try {
            setListState({ counsellorLoading: true });
            const res: any = await Models.user.userList(1, { role: 'counsellor' });
            const list = res?.data ?? res?.results ?? [];
            const opts = (list || []).map((item: any) => ({
                value: item?.id,
                label: capitalizeFLetter(
                    item?.name ||
                        `${item?.first_name || ''} ${item?.last_name || ''}`.trim() ||
                        item?.username ||
                        `Staff #${item?.id}`
                ),
            }));
            const hasNext = res?.meta?.next ? res?.meta?.next : res?.next || null;
            setListState({
                counsellorOptions: opts,
                counsellorPage: 1,
                counsellorHasNext: hasNext,
                counsellorLoading: false,
            });
        } catch (error) {
            setListState({ counsellorLoading: false });
            console.error('loadCounsellorList error:', error);
        }
    };

    const loadMoreCounsellorList = async () => {
        if (!listState.counsellorHasNext || listState.counsellorLoading) return;
        try {
            setListState({ counsellorLoading: true });
            const nextPage = (listState.counsellorPage || 1) + 1;
            const res: any = await Models.user.userList(nextPage, { role: 'counsellor' });
            const list = res?.data ?? res?.results ?? [];
            const opts = (list || []).map((item: any) => ({
                value: item?.id,
                label: capitalizeFLetter(
                    item?.name ||
                        `${item?.first_name || ''} ${item?.last_name || ''}`.trim() ||
                        item?.username ||
                        `Staff #${item?.id}`
                ),
            }));
            const hasNext = res?.meta?.next ? res?.meta?.next : res?.next || null;
            setListState({
                counsellorOptions: [...listState.counsellorOptions, ...opts],
                counsellorPage: nextPage,
                counsellorHasNext: hasNext,
                counsellorLoading: false,
            });
        } catch (error) {
            setListState({ counsellorLoading: false });
            console.error('loadMoreCounsellorList error:', error);
        }
    };

    const loadInstitutionList = async () => {
        try {
            setListState({ institutionLoading: true });
            const res: any = await Models.masters.institute_list(1);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setListState({
                institutionOptions: opts,
                institutionPage: 1,
                institutionHasNext: hasNext,
                institutionLoading: false,
            });
        } catch (error) {
            setListState({ institutionLoading: false });
            console.error('loadInstitutionList error:', error);
        }
    };

    const loadMoreInstitutionList = async () => {
        if (!listState.institutionHasNext || listState.institutionLoading) return;
        try {
            setListState({ institutionLoading: true });
            const nextPage = (listState.institutionPage || 1) + 1;
            const res: any = await Models.masters.institute_list(nextPage);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setListState({
                institutionOptions: [...listState.institutionOptions, ...opts],
                institutionPage: nextPage,
                institutionHasNext: hasNext,
                institutionLoading: false,
            });
        } catch (error) {
            setListState({ institutionLoading: false });
            console.error('loadMoreInstitutionList error:', error);
        }
    };

    const loadCourseList = async (instId?: string | number | null) => {
        if (!instId) {
            setListState({ courseOptions: [], coursePage: 1, courseHasNext: null });
            return;
        }
        try {
            setListState({ courseLoading: true });
            const res: any = await Models.masters.course_list(1, { institution_id: instId });
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'courseName');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setListState({ courseOptions: opts, coursePage: 1, courseHasNext: hasNext, courseLoading: false });
        } catch (error) {
            setListState({ courseOptions: [], courseLoading: false });
            console.error('loadCourseList error:', error);
        }
    };

    const loadMoreCourseList = async () => {
        if (!listState.courseHasNext || listState.courseLoading) return;
        const institutionValue = form.institution?.value;
        if (!institutionValue) return;
        try {
            setListState({ courseLoading: true });
            const nextPage = (listState.coursePage || 1) + 1;
            const res: any = await Models.masters.course_list(nextPage, { institution_id: institutionValue });
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'courseName');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setListState({
                courseOptions: [...listState.courseOptions, ...opts],
                coursePage: nextPage,
                courseHasNext: hasNext,
                courseLoading: false,
            });
        } catch (error) {
            setListState({ courseLoading: false });
            console.error('loadMoreCourseList error:', error);
        }
    };

    const loadSpecializationList = async () => {
        try {
            setListState({ specializationLoading: true });
            const res: any = await Models.masters.specialization_list(1);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setListState({
                specializationOptions: opts,
                specializationPage: 1,
                specializationHasNext: hasNext,
                specializationLoading: false,
            });
        } catch (error) {
            setListState({ specializationLoading: false });
            console.error('loadSpecializationList error:', error);
        }
    };

    const loadMoreSpecializationList = async () => {
        if (!listState.specializationHasNext || listState.specializationLoading) return;
        try {
            setListState({ specializationLoading: true });
            const nextPage = (listState.specializationPage || 1) + 1;
            const res: any = await Models.masters.specialization_list(nextPage);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setListState({
                specializationOptions: [...listState.specializationOptions, ...opts],
                specializationPage: nextPage,
                specializationHasNext: hasNext,
                specializationLoading: false,
            });
        } catch (error) {
            setListState({ specializationLoading: false });
            console.error('loadMoreSpecializationList error:', error);
        }
    };

    const loadReferenceList = async () => {
        try {
            setListState({ referenceLoading: true });
            const res: any = await Models.masters.source_list(1);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setListState({
                referenceOptions: opts.length ? opts : REFERENCE_OPTIONS,
                referencePage: 1,
                referenceHasNext: hasNext,
                referenceLoading: false,
            });
        } catch (error) {
            setListState({ referenceOptions: REFERENCE_OPTIONS, referenceLoading: false });
            console.error('loadReferenceList error:', error);
        }
    };

    const loadMoreReferenceList = async () => {
        if (!listState.referenceHasNext || listState.referenceLoading) return;
        try {
            setListState({ referenceLoading: true });
            const nextPage = (listState.referencePage || 1) + 1;
            const res: any = await Models.masters.source_list(nextPage);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setListState({
                referenceOptions: [...listState.referenceOptions, ...opts],
                referencePage: nextPage,
                referenceHasNext: hasNext,
                referenceLoading: false,
            });
        } catch (error) {
            setListState({ referenceLoading: false });
            console.error('loadMoreReferenceList error:', error);
        }
    };

    const loadQualificationList = async () => {
        try {
            setListState({ qualificationLoading: true });
            const res: any = await Models.masters.qualification_list(1);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setListState({
                qualificationOptions: opts,
                qualificationPage: 1,
                qualificationHasNext: hasNext,
                qualificationLoading: false,
            });
        } catch (error) {
            setListState({ qualificationLoading: false });
            console.error('loadQualificationList error:', error);
        }
    };

    const loadMoreQualificationList = async () => {
        if (!listState.qualificationHasNext || listState.qualificationLoading) return;
        try {
            setListState({ qualificationLoading: true });
            const nextPage = (listState.qualificationPage || 1) + 1;
            const res: any = await Models.masters.qualification_list(nextPage);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setListState({
                qualificationOptions: [...listState.qualificationOptions, ...opts],
                qualificationPage: nextPage,
                qualificationHasNext: hasNext,
                qualificationLoading: false,
            });
        } catch (error) {
            setListState({ qualificationLoading: false });
            console.error('loadMoreQualificationList error:', error);
        }
    };

    const loadAdmissionDropdowns = (instId?: string | number | null) => {
        loadInstitutionList();
        loadSpecializationList();
        loadReferenceList();
        loadQualificationList();
        if (instId) loadCourseList(instId);
        else setListState({ courseOptions: [], coursePage: 1, courseHasNext: null });
    };

    const buildPartialUpdatePayload = () => {
        const track = String(academicTrack || '');
        let educationLevel: string | null = null;
        if (track.includes('PG')) educationLevel = 'PG';
        else if (track.includes('Diploma')) educationLevel = 'Diploma';
        else if (track.includes('UG') || track.includes('12th')) educationLevel = 'UG';

        return {
            studentName: form.studentName?.trim() || '',
            mobile: String(form.mobile || '')
                .replace(/\D/g, '')
                .slice(0, 10),
            email: form.email?.trim() || '',
            parentName: form.parentName?.trim() || '',
            parentRelation: form.relation?.value ?? null,
            parentMobile: String(form.parentMobile || '')
                .replace(/\D/g, '')
                .slice(0, 10),
            city: form.city?.trim() || null,
            gender: form.gender?.value ?? null,
            dateOfBirth: formatDobForApi(form.dob),
            educationLevel,
            currentQualification: form.qualification?.value ?? null,
            schoolOrCollege: form.school?.trim() || '',
            boardOrUniversity: form.board?.trim() || '',
            streamOrDegree: form.stream?.trim() || '',
            resultPending: Boolean(resultPending),
            tenthPercentage: form.marks10th?.trim() || '',
            passingYear: form.year?.trim() || '',
            interestedInstitution: form.institution?.value ?? null,
            interestedCourse: form.course?.value ?? null,
            interestedSpecialization: form.specialization?.value ?? null,
            refSourceType: form.reference?.value ?? null,
        };
    };

    const handleSavePartialDetails = async () => {
        if (contactId == null || contactId === '') {
            Failure('Contact id not found.');
            return;
        }
        try {
            setListState({ isSavingPartial: true });
            const body = buildPartialUpdatePayload();
            await Validation.createStudentContactValidation.validate(
                {
                    studentName: body.studentName,
                    mobile: body.mobile,
                    email: body.email,
                    parentMobile: body.parentMobile,
                },
                { abortEarly: false }
            );
            await Models.contacts.update(body, contactId);
            Success('Contact details saved');
            await Promise.resolve(onContactUpdated?.());
        } catch (error: any) {
            if (error instanceof Yup.ValidationError) {
                Failure(error.inner?.[0]?.message || 'Please enter valid contact details');
                return;
            }
            Failure(
                typeof error === 'string'
                    ? error
                    : error?.message || error?.error || 'Failed to save contact details'
            );
        } finally {
            setListState({ isSavingPartial: false });
        }
    };

    const handleSaveActivity = async () => {
        if (contactId == null || contactId === '') {
            Failure('Contact id not found.');
            return;
        }

        const validationAction =
            nextAction === 'refer' ? 'refer_counsellor' : nextAction;
        try {
            await Validation.callLogValidation(validationAction).validate(
                {
                    outcomeId: selectedOutcome?.value,
                    remarks,
                    followUpDate: toYyyyMmDd(followUpDate),
                    followUpTime: to12HourTime(followUpTime),
                    referToCounsellorId: counsellor?.value,
                    referralReason,
                },
                { abortEarly: false }
            );
        } catch (error) {
            if (!(error instanceof Yup.ValidationError)) throw error;

            const fieldNames: Record<string, keyof typeof errors> = {
                outcomeId: 'outcome',
                remarks: 'remarks',
                followUpDate: 'followUpDate',
                followUpTime: 'followUpTime',
                referToCounsellorId: 'counsellor',
                referralReason: 'referralReason',
            };
            const validationErrors: typeof errors = {};
            error.inner.forEach((validationError) => {
                const field = validationError.path ? fieldNames[validationError.path] : undefined;
                if (field && !validationErrors[field]) {
                    validationErrors[field] = validationError.message;
                }
            });
            setErrors(validationErrors);
            return;
        }
        setErrors({});

        const outcomeId = selectedOutcome!.value;
        let body: Record<string, unknown> = {
            outcomeId,
            remarks: remarks.trim(),
        };

        if (nextAction === 'schedule') {
            body = {
                ...body,
                nextActionType: 'Schedule Next Follow-up',
                followUpDate: toYyyyMmDd(followUpDate),
                followUpTime: to12HourTime(followUpTime),
            };
        } else if (nextAction === 'refer') {
            const appointmentDate = toYyyyMmDd(apptDate);
            const appointmentTime = to12HourTime(apptTime);
            if (!appointmentDate) {
                setErrors((prev) => ({ ...prev, followUpDate: 'Please select appointment date' }));
                return;
            }
            if (!appointmentTime) {
                setErrors((prev) => ({ ...prev, followUpTime: 'Please select appointment time' }));
                return;
            }
            body = {
                ...body,
                nextActionType: 'Refer to Counsellor',
                referToCounsellorId: counsellor!.value,
                referralReason: referralReason.trim(),
                appointmentDate,
                appointmentTime,
                appointmentMode: sessionMode?.label || sessionMode?.value || undefined,
            };
        } else {
            body = {
                ...body,
                nextActionType: 'Complete Follow-Up',
            };
        }

        try {
            setListState({ isSavingActivity: true });
            await Models.contacts.call_log(contactId, body);

            if (nextAction === 'refer') {
                await Models.contacts.counselling_appointments({
                    contactId,
                    date: toYyyyMmDd(apptDate),
                    time: to12HourTime(apptTime),
                    mode: String(sessionMode?.label || sessionMode?.value || 'On-Campus'),
                    counsellorId: counsellor!.value,
                    status: 'Scheduled',
                    notes: referralReason.trim() || remarks.trim() || '',
                });
            }

            Success(
                nextAction === 'refer'
                    ? 'Call activity and counselling appointment saved'
                    : 'Call activity saved'
            );

            const legacyPayload = {
                outcome: String(outcomeId),
                outcomeLabel: selectedOutcome?.label || '',
                remarks: remarks.trim(),
                nextAction,
                followUpDate,
                followUpTime: to12HourTime(followUpTime),
                countsConnected: false,
                referredCounsellor: nextAction === 'refer' ? counsellor?.label : referredCounsellor,
            };
            onSave?.(legacyPayload);
            onSaved?.(body);
            await Promise.resolve(onContactUpdated?.());
            onClose();
        } catch (error: any) {
            Failure(
                typeof error === 'string'
                    ? error
                    : error?.message || error?.error || 'Failed to save call activity'
            );
        } finally {
            setListState({ isSavingActivity: false });
        }
    };

    useEffect(() => {
        if (!open) return;
        loadCallOutcomeList();
        loadCounsellorList();
        loadAdmissionDropdowns(institutionId ?? form.institution?.value ?? null);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    useEffect(() => {
        if (!open || !listState.qualificationOptions.length || !form.qualification) return;
        const byValue = listState.qualificationOptions.find(
            (o) => String(o.value) === String(form.qualification?.value)
        );
        const byLabel = listState.qualificationOptions.find(
            (o) =>
                String(o.label).toLowerCase() === String(form.qualification?.label || '').toLowerCase()
        );
        const matched = byValue || byLabel;
        if (!matched) return;
        if (
            String(matched.value) === String(form.qualification.value) &&
            String(matched.label) === String(form.qualification.label)
        ) {
            return;
        }
        setForm((p) => ({ ...p, qualification: matched }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, listState.qualificationOptions]);

    useEffect(() => {
        if (!open) return;
        const parsed = parseScheduledDateAndTime(scheduledAt);
        setInfoOpen(false);
        setRemarks('');
        setErrors({});
        setAcademicTrack('12th Completed / UG Admission');
        setResultPending(resultPendingProp != null ? Boolean(resultPendingProp) : true);
        setEntryType('regular');
        setFollowUpDate(parsed.date);
        setFollowUpTime(parsed.time);
        setApptDate(parsed.date);
        setApptTime('');
        setReferralReason('');
        setSessionMode(SESSION_OPTIONS[0]);
        setForm({
            studentName,
            mobile,
            email,
            dob: parseDob(dob),
            gender: matchGender(gender),
            city,
            parentName,
            relation: matchRelation(parentRelation),
            parentMobile,
            qualification: toInitialOption(qualificationId, qualification),
            school,
            board,
            stream,
            marks10th,
            marks12th: '',
            ugMarks: '',
            entranceScore: '',
            diplomaMarks: '',
            cutoff: '',
            year: batch || '',
            institution: toInitialOption(institutionId, institutionShort),
            course: toInitialOption(courseId, course),
            specialization: toInitialOption(specializationId, specialization),
            reference: toInitialOption(leadSourceId, ''),
            schoolDesk: '',
            contactNotes: '',
        });
    }, [
        open,
        studentName,
        mobile,
        email,
        city,
        parentName,
        parentRelation,
        parentMobile,
        qualification,
        qualificationId,
        scheduledAt,
        institutionId,
        courseId,
        specializationId,
        specialization,
        institutionShort,
        course,
        leadSourceId,
        dob,
        gender,
        school,
        board,
        stream,
        marks10th,
        batch,
        resultPendingProp,
    ]);

    useEffect(() => {
        if (!open || !listState.counsellorOptions.length) return;
        const matched = referredCounsellor
            ? listState.counsellorOptions.find((c) =>
                  c.label.toLowerCase().includes(String(referredCounsellor).toLowerCase())
              ) || { value: referredCounsellor, label: referredCounsellor }
            : listState.counsellorOptions[0] || null;
        setCounsellor(matched);
    }, [open, referredCounsellor, listState.counsellorOptions]);

    useEffect(() => {
        if (!open) return;
        const firstOutcome = listState.outcomeOptions[0];
        if (firstOutcome) {
            setSelectedOutcome(firstOutcome);
            setNextAction(nextActionForOutcome(firstOutcome.value, listState.outcomeRows));
        }
    }, [open, listState.outcomeOptions, listState.outcomeRows]);

    const selectedOutcomeRow = listState.outcomeRows.find(
        (r) => String(r.id) === String(selectedOutcome?.value)
    );

    const pendingLabel =
        academicTrack === '12th Completed / UG Admission'
            ? '12th Result Pending'
            : academicTrack === 'UG Completed / PG Admission'
              ? 'UG Result Pending'
              : 'Diploma Result Pending';

    const institutionOpts =
        listState.institutionOptions.length > 0 ? listState.institutionOptions : [];
    const courseOpts = listState.courseOptions.length > 0 ? listState.courseOptions : [];
    const specializationOpts =
        listState.specializationOptions.length > 0 ? listState.specializationOptions : [];
    const referenceOpts =
        listState.referenceOptions.length > 0 ? listState.referenceOptions : REFERENCE_OPTIONS;

    return (
        <Modal
            open={open}
            close={onClose}
            maxWidth="max-w-3xl"
            zClass="z-[80]"
            addHeader={
                <div className="flex items-start gap-3 py-1 pr-6">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-soft-green text-[#125d3b]">
                        <Phone className="h-4 w-4" />
                    </div>
                    <div>
                        <div className="detail-section-title !text-[16px]">Call &amp; Update</div>
                        <p className="detail-section-helper !mt-1">
                            {recordNumber ? `Record No. ${recordNumber}` : 'Contact'}
                            {mobile ? (
                                <>
                                    <span className="detail-meta-sep">·</span>
                                    {mobile}
                                </>
                            ) : null}
                        </p>
                    </div>
                </div>
            }
            renderComponent={() => (
                <div className="max-h-[72vh] space-y-4 overflow-y-auto pr-1">
                    <div className="detail-strip rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="detail-meta-strong text-[14px]">{studentName || '—'}</span>
                            {statusBadge ? (
                                <span className="badge-stage-warning !py-0.5 !text-[11px]">{statusBadge}</span>
                            ) : null}
                            {referredCounsellor && (
                                <span className="badge-soft-green !py-0.5 !text-[11px] font-semibold">
                                    Referred Counsellor: {referredCounsellor}
                                </span>
                            )}
                        </div>
                        {(institutionShort || course || city) && (
                            <p className="detail-field-label mt-1">
                                {[institutionShort, course, city].filter(Boolean).join(' · ')}
                            </p>
                        )}
                        <p className="detail-field-label mt-1">
                            <span className="font-bold text-primary">
                                {callsAttempted ?? 0} attempts · {callsConnected ?? 0} connected
                            </span>
                        </p>
                        {scheduledAt ? <p className="detail-field-label mt-0.5">Scheduled: {scheduledAt}</p> : null}
                    </div>

                    <div className="overflow-hidden rounded-md border border-gray-200 dark:border-gray-700">
                        <button
                            type="button"
                            onClick={() => setInfoOpen((v) => !v)}
                            className="flex w-full items-center justify-between gap-3 bg-white px-4 py-3 text-left dark:bg-[#0e1726]"
                        >
                            <span className="detail-section-title">Student Information Collection</span>
                            <span className="btn-modal-outline !gap-1 !px-2.5 !py-1.5 !text-[12px]">
                                Save Partial or Full
                                <ChevronDown className={`h-3.5 w-3.5 transition ${infoOpen ? 'rotate-180' : ''}`} />
                            </span>
                        </button>

                        {infoOpen && (
                            <div className="space-y-4 border-t border-gray-100 px-4 py-4 dark:border-gray-800">
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                    <TextInput title="Student Name" value={form.studentName} onChange={(v: string) => setForm((p) => ({ ...p, studentName: v }))} />
                                    <TextInput title="Mobile Number" value={form.mobile} onChange={(v: string) => setForm((p) => ({ ...p, mobile: v }))} />
                                    <TextInput title="Email Address" value={form.email} onChange={(v: string) => setForm((p) => ({ ...p, email: v }))} />
                                    <CustomeDatePicker title="Date of Birth" value={form.dob} onChange={(d: Date | null) => setForm((p) => ({ ...p, dob: d }))} placeholder="DD/MM/YYYY" showTimeSelect={false} dateFormat="dd/MM/yyyy" showCalendarIcon />
                                    <CustomSelect title="Gender" options={GENDER_OPTIONS} value={form.gender} onChange={(o) => setForm((p) => ({ ...p, gender: o }))} isClearable />
                                    <TextInput title="City / District" value={form.city} onChange={(v: string) => setForm((p) => ({ ...p, city: v }))} />
                                </div>

                                <div className="border-t border-gray-100 pt-4 dark:border-gray-800">
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                        <TextInput title="Parent / Guardian Name" value={form.parentName} onChange={(v: string) => setForm((p) => ({ ...p, parentName: v }))} />
                                        <CustomSelect title="Relation" options={RELATION_OPTIONS} value={form.relation} onChange={(o) => setForm((p) => ({ ...p, relation: o }))} isClearable />
                                        <TextInput title="Parent Mobile" value={form.parentMobile} onChange={(v: string) => setForm((p) => ({ ...p, parentMobile: v }))} />
                                    </div>
                                </div>

                                <div className="border-t border-gray-100 pt-4 dark:border-gray-800">
                                    <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                        <div className="inline-flex max-w-full flex-wrap gap-0.5 rounded-md bg-[#F1F5F3] p-1">
                                            {ACADEMIC_TRACKS.map((track) => (
                                                <button
                                                    key={track}
                                                    type="button"
                                                    onClick={() => setAcademicTrack(track)}
                                                    className={`rounded-md px-3 py-1.5 text-[12px] transition ${
                                                        academicTrack === track
                                                            ? 'border border-gray-300 bg-white font-bold text-gray-900 shadow-sm'
                                                            : 'font-semibold text-gray-500'
                                                    }`}
                                                >
                                                    {track}
                                                </button>
                                            ))}
                                        </div>
                                        <CheckboxInput checked={resultPending} onChange={setResultPending} label={pendingLabel} />
                                    </div>

                                    {academicTrack === 'Diploma / Lateral Entry' && (
                                        <div className="mb-4 flex flex-col gap-2 rounded-md border border-gray-200 bg-[#F8FAF9] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between dark:border-gray-700">
                                            <span className="text-[13px] font-medium text-gray-700">Admission Entry Type</span>
                                            <div className="inline-flex gap-1 rounded-md bg-[#F1F5F3] p-0.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setEntryType('regular')}
                                                    className={`rounded-md px-3 py-1.5 text-[12px] font-semibold ${
                                                        entryType === 'regular' ? 'border border-[#246B45] bg-white text-dgreen' : 'text-gray-500'
                                                    }`}
                                                >
                                                    Regular
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setEntryType('lateral')}
                                                    className={`rounded-md px-3 py-1.5 text-[12px] font-semibold ${
                                                        entryType === 'lateral' ? 'border border-[#246B45] bg-white text-dgreen' : 'text-gray-500'
                                                    }`}
                                                >
                                                    Lateral Entry – Direct Second Year
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        {academicTrack === '12th Completed / UG Admission' && (
                                            <>
                                                <CustomSelect
                                                    title="Qualification / Exam"
                                                    options={listState.qualificationOptions}
                                                    value={form.qualification}
                                                    onChange={(opt) => setForm((p) => ({ ...p, qualification: opt }))}
                                                    placeholder="Select qualification"
                                                    loadMore={loadMoreQualificationList}
                                                    loading={listState.qualificationLoading}
                                                />
                                                <TextInput title="School Name" value={form.school} onChange={(v: string) => setForm((p) => ({ ...p, school: v }))} />
                                                <TextInput title="Board" value={form.board} onChange={(v: string) => setForm((p) => ({ ...p, board: v }))} />
                                                <TextInput title="Stream / Subjects" value={form.stream} onChange={(v: string) => setForm((p) => ({ ...p, stream: v }))} />
                                                <TextInput title="10th Marks (%)" value={form.marks10th} onChange={(v: string) => setForm((p) => ({ ...p, marks10th: v }))} placeholder="e.g. 88.5%" />
                                                <TextInput title="Passing / Appearing Year" value={form.year} onChange={(v: string) => setForm((p) => ({ ...p, year: v }))} />
                                                {!resultPending && (
                                                    <>
                                                        <TextInput title="12th Marks (%)" value={form.marks12th} onChange={(v: string) => setForm((p) => ({ ...p, marks12th: v }))} placeholder="e.g. 88.5%" />
                                                        <TextInput title="Cutoff / Entrance Score" value={form.cutoff} onChange={(v: string) => setForm((p) => ({ ...p, cutoff: v }))} placeholder="e.g. 176.5 / 200" />
                                                    </>
                                                )}
                                            </>
                                        )}

                                        {academicTrack === 'UG Completed / PG Admission' && (
                                            <>
                                                <CustomSelect
                                                    title="UG Qualification / Degree"
                                                    options={listState.qualificationOptions}
                                                    value={form.qualification}
                                                    onChange={(opt) => setForm((p) => ({ ...p, qualification: opt }))}
                                                    placeholder="Select qualification"
                                                    loadMore={loadMoreQualificationList}
                                                    loading={listState.qualificationLoading}
                                                />
                                                <TextInput title="UG Institution / College" value={form.school} onChange={(v: string) => setForm((p) => ({ ...p, school: v }))} />
                                                <TextInput title="University" value={form.board} onChange={(v: string) => setForm((p) => ({ ...p, board: v }))} />
                                                <TextInput title="Branch / Specialization" value={form.stream} onChange={(v: string) => setForm((p) => ({ ...p, stream: v }))} />
                                                <TextInput title="10th Marks (%)" value={form.marks10th} onChange={(v: string) => setForm((p) => ({ ...p, marks10th: v }))} placeholder="e.g. 88.5%" />
                                                <TextInput title="12th Marks (%) — Optional" value={form.marks12th} onChange={(v: string) => setForm((p) => ({ ...p, marks12th: v }))} placeholder="e.g. 85.0%" />
                                                <TextInput title="Passing / Appearing Year" value={form.year} onChange={(v: string) => setForm((p) => ({ ...p, year: v }))} />
                                                {!resultPending && (
                                                    <>
                                                        <TextInput title="UG Marks / CGPA" value={form.ugMarks} onChange={(v: string) => setForm((p) => ({ ...p, ugMarks: v }))} placeholder="e.g. 8.2 CGPA" />
                                                        <div className="sm:col-span-2">
                                                            <TextInput title="Entrance Score (TANCET / MAT / GATE)" value={form.entranceScore} onChange={(v: string) => setForm((p) => ({ ...p, entranceScore: v }))} placeholder="e.g. TANCET 58" />
                                                        </div>
                                                    </>
                                                )}
                                            </>
                                        )}

                                        {academicTrack === 'Diploma / Lateral Entry' && (
                                            <>
                                                <CustomSelect
                                                    title="Diploma Programme"
                                                    options={listState.qualificationOptions}
                                                    value={form.qualification}
                                                    onChange={(opt) => setForm((p) => ({ ...p, qualification: opt }))}
                                                    placeholder="Select qualification"
                                                    loadMore={loadMoreQualificationList}
                                                    loading={listState.qualificationLoading}
                                                />
                                                <TextInput title="Diploma Institution / Polytechnic" value={form.school} onChange={(v: string) => setForm((p) => ({ ...p, school: v }))} />
                                                <TextInput title="Board (e.g. DOTE)" value={form.board} onChange={(v: string) => setForm((p) => ({ ...p, board: v }))} />
                                                <TextInput title="Branch / Specialization" value={form.stream} onChange={(v: string) => setForm((p) => ({ ...p, stream: v }))} />
                                                <TextInput title="10th Marks (%) — Optional" value={form.marks10th} onChange={(v: string) => setForm((p) => ({ ...p, marks10th: v }))} placeholder="e.g. 88.5%" />
                                                <TextInput title="Passing / Appearing Year" value={form.year} onChange={(v: string) => setForm((p) => ({ ...p, year: v }))} />
                                                {!resultPending && (
                                                    <>
                                                        <TextInput title="Diploma Marks / CGPA" value={form.diplomaMarks} onChange={(v: string) => setForm((p) => ({ ...p, diplomaMarks: v }))} placeholder="e.g. 8.2 CGPA" />
                                                        <TextInput title="Cutoff / Entrance Score" value={form.cutoff} onChange={(v: string) => setForm((p) => ({ ...p, cutoff: v }))} placeholder="e.g. 87.5%" />
                                                    </>
                                                )}
                                            </>
                                        )}
                                    </div>

                                    <div className="mt-4 space-y-4 border-t border-gray-100 pt-4 dark:border-gray-800">
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <CustomSelect
                                                title="Preferred Institution"
                                                options={institutionOpts}
                                                value={form.institution}
                                                onChange={(o) => {
                                                    setForm((p) => ({
                                                        ...p,
                                                        institution: o,
                                                        course: null,
                                                    }));
                                                    loadCourseList(o?.value ?? null);
                                                }}
                                                loadMore={loadMoreInstitutionList}
                                                isClearable
                                            />
                                            <CustomSelect
                                                title="Interested Course"
                                                options={courseOpts}
                                                value={form.course}
                                                onChange={(o) => setForm((p) => ({ ...p, course: o }))}
                                                loadMore={loadMoreCourseList}
                                                isClearable
                                            />
                                        </div>
                                        <CustomSelect
                                            title="Specialization"
                                            options={specializationOpts}
                                            value={form.specialization}
                                            onChange={(o) => setForm((p) => ({ ...p, specialization: o }))}
                                            loadMore={loadMoreSpecializationList}
                                            isClearable
                                        />
                                        <CustomSelect
                                            title="Reference Source"
                                            options={referenceOpts}
                                            value={form.reference}
                                            onChange={(o) =>
                                                setForm((p) => ({
                                                    ...p,
                                                    reference: o,
                                                }))
                                            }
                                            loadMore={loadMoreReferenceList}
                                            isClearable
                                        />
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <TextInput title="School / Guidance Desk Name" value={form.schoolDesk} onChange={(v: string) => setForm((p) => ({ ...p, schoolDesk: v }))} />
                                            <TextInput title="Contact / Notes" value={form.contactNotes} onChange={(v: string) => setForm((p) => ({ ...p, contactNotes: v }))} />
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <p className="detail-field-label">Save available fields now without requiring unavailable details.</p>
                                            <button
                                                type="button"
                                                className="btn-soft-green"
                                                disabled={listState.isSavingPartial}
                                                onClick={handleSavePartialDetails}
                                            >
                                                {listState.isSavingPartial ? (
                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                ) : (
                                                    <Save className="h-3.5 w-3.5" />
                                                )}
                                                Save Partial Details
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <label className="field-label !mb-0">
                                Call Status <span className="text-red-500">*</span>
                            </label>
                            <span className="detail-field-label">{outcomeHint(selectedOutcomeRow)}</span>
                        </div>
                        {listState.outcomeLoading && !listState.outcomeOptions.length ? (
                            <p className="text-xs text-gray-500">Loading call outcomes…</p>
                        ) : (
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {listState.outcomeOptions.map((item) => {
                                    const active = String(selectedOutcome?.value) === String(item.value);
                                    return (
                                        <button
                                            key={String(item.value)}
                                            type="button"
                                            onClick={() => {
                                                setSelectedOutcome(item);
                                                setNextAction(
                                                    nextActionForOutcome(item.value, listState.outcomeRows)
                                                );
                                                setErrors((prev) => ({ ...prev, outcome: undefined }));
                                            }}
                                            className={`rounded-md border px-3 py-2.5 text-[13px] font-semibold transition ${
                                                active
                                                    ? 'border-[#246B45] bg-[#e8f3ee] text-dgreen'
                                                    : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                                            }`}
                                        >
                                            {item.label}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                        {listState.outcomeHasNext ? (
                            <button
                                type="button"
                                className="mt-2 text-xs font-semibold text-dgreen"
                                onClick={loadMoreCallOutcomeList}
                                disabled={listState.outcomeLoading}
                            >
                                Load more outcomes
                            </button>
                        ) : null}
                        {errors.outcome && (
                            <p className="mt-1 text-xs text-red-600">{errors.outcome}</p>
                        )}
                    </div>

                    <TextArea
                        title="Call Remarks"
                        required
                        value={remarks}
                        onChange={(v: string) => {
                            setRemarks(v);
                            if (errors.remarks) setErrors((prev) => ({ ...prev, remarks: undefined }));
                        }}
                        error={errors.remarks}
                        rows={3}
                        placeholder="Summarize call attempt or conversation with student/parent..."
                    />

                    <div>
                        <label className="field-label">
                            Next Action <span className="text-red-500">*</span>
                        </label>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            {NEXT_ACTIONS.map((action) => {
                                const active = nextAction === action.id;
                                return (
                                    <button
                                        key={action.id}
                                        type="button"
                                        onClick={() => {
                                            setNextAction(action.id);
                                            setErrors((prev) => ({
                                                ...prev,
                                                nextAction: undefined,
                                                followUpDate: undefined,
                                                followUpTime: undefined,
                                                counsellor: undefined,
                                                referralReason: undefined,
                                            }));
                                        }}
                                        className={`rounded-md border px-3 py-2.5 text-[13px] font-semibold transition ${
                                            active
                                                ? 'border-[#246B45] bg-green text-white'
                                                : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                                        }`}
                                    >
                                        {action.label}
                                    </button>
                                );
                            })}
                        </div>
                        {errors.nextAction && (
                            <p className="mt-1 text-xs text-red-600">{errors.nextAction}</p>
                        )}

                        {nextAction === 'schedule' && (
                            <div className="mt-3 grid grid-cols-1 gap-4 rounded-md border border-gray-200 p-4 sm:grid-cols-2 dark:border-gray-700">
                                <div>
                                    <label className="field-label">
                                        Follow-up Date <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={toYyyyMmDd(followUpDate)}
                                        onChange={(e) => {
                                            setFollowUpDate(fromYyyyMmDd(e.target.value));
                                            if (errors.followUpDate) {
                                                setErrors((prev) => ({ ...prev, followUpDate: undefined }));
                                            }
                                        }}
                                        className={`w-full rounded-md border bg-white p-2.5 text-[13px] font-medium text-gray-800 focus:border-[#246B45] focus:outline-none focus:ring-1 focus:ring-[#246B45] dark:bg-gray-800 dark:text-white ${
                                            errors.followUpDate ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                                        }`}
                                    />
                                    {errors.followUpDate && (
                                        <p className="mt-1.5 text-xs text-red-600">{errors.followUpDate}</p>
                                    )}
                                </div>
                                <TextInput
                                    title="Preferred Time"
                                    type="time"
                                    required
                                    value={followUpTime}
                                    onChange={(v: string) => {
                                        setFollowUpTime(v);
                                        if (errors.followUpTime) {
                                            setErrors((prev) => ({ ...prev, followUpTime: undefined }));
                                        }
                                    }}
                                    error={errors.followUpTime}
                                />
                            </div>
                        )}

                        {nextAction === 'refer' && (
                            <div className="referral-panel mt-3 space-y-4">
                                <div className="referral-panel-title">Counsellor Referral &amp; Appointment</div>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <CustomSelect
                                        title="Counsellor"
                                        options={listState.counsellorOptions}
                                        value={counsellor}
                                        onChange={(o) => {
                                            setCounsellor(o);
                                            if (errors.counsellor) setErrors((prev) => ({ ...prev, counsellor: undefined }));
                                        }}
                                        loadMore={loadMoreCounsellorList}
                                        isClearable
                                    />
                                    <CustomSelect title="Session Mode" options={SESSION_OPTIONS} value={sessionMode} onChange={(o) => setSessionMode(o)} isClearable />
                                    <div>
                                        <label className="field-label">
                                            Appointment Date <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="date"
                                            required
                                            value={toYyyyMmDd(apptDate)}
                                            onChange={(e) => {
                                                setApptDate(fromYyyyMmDd(e.target.value));
                                                if (errors.followUpDate) {
                                                    setErrors((prev) => ({ ...prev, followUpDate: undefined }));
                                                }
                                            }}
                                            className={`w-full rounded-md border bg-white p-2.5 text-[13px] font-medium text-gray-800 focus:border-[#246B45] focus:outline-none focus:ring-1 focus:ring-[#246B45] dark:bg-gray-800 dark:text-white ${
                                                errors.followUpDate
                                                    ? 'border-red-500'
                                                    : 'border-gray-200 dark:border-gray-700'
                                            }`}
                                        />
                                        {errors.followUpDate && (
                                            <p className="mt-1.5 text-xs text-red-600">{errors.followUpDate}</p>
                                        )}
                                    </div>
                                    <TextInput
                                        title="Appointment Time"
                                        type="time"
                                        required
                                        value={apptTime}
                                        onChange={(v: string) => {
                                            setApptTime(v);
                                            if (errors.followUpTime) {
                                                setErrors((prev) => ({ ...prev, followUpTime: undefined }));
                                            }
                                        }}
                                        error={errors.followUpTime}
                                    />
                                </div>
                                <TextInput
                                    title="Referral Reason"
                                    required
                                    value={referralReason}
                                    onChange={(v) => {
                                        setReferralReason(v);
                                        if (errors.referralReason) {
                                            setErrors((prev) => ({ ...prev, referralReason: undefined }));
                                        }
                                    }}
                                    error={errors.referralReason}
                                    placeholder="e.g. Scholarship slab evaluation / branch comparison"
                                />
                                {errors.counsellor && (
                                    <p className="text-xs text-red-600">{errors.counsellor}</p>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                        <button type="button" onClick={onClose} className="btn-modal-outline" disabled={listState.isSavingActivity}>
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleSaveActivity}
                            className="btn-modal-solid"
                            disabled={listState.isSavingActivity}
                        >
                            {listState.isSavingActivity ? (
                                <>
                                    <Loader2 className="mr-1 inline h-4 w-4 animate-spin" />
                                    Saving…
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

export default CallAndUpdateModal;