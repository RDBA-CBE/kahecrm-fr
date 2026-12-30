import { useRouter } from 'next/router';
import React, { useEffect, useRef } from 'react';
import * as Yup from 'yup';
import { ChevronDown, ChevronUp, Pencil, Plus, Upload, UserPlus } from 'lucide-react';
import Modal from '@/common_component/modal';
import TextInput from '@/components/TextInput';
import TextArea from '@/components/TextArea';
import CustomSelect from '@/components/Select';
import CheckboxInput from '@/components/Checkbox';
import Models from '@/imports/models.import';
import SiblingConflictModal from '@/components/KAHE/SiblingConflictModal';
import {
    capitalizeFLetter,
    Dropdown,
    Failure,
    getActiveAcademicYearId,
    getActiveAcademicYearLabel,
    useSetState,
} from '@/utils/functions.utils';
import {
    normalizeMatchedContacts,
    parseSiblingConflict,
    type SiblingConflictInfo,
} from '@/utils/siblingConflict.utils';
import { Validation } from '@/utils/imports.utils';
import {
    fromAdmissionEntryType,
    contactHasSavedQualification,
    isTwelfthQualificationOption,
    extractMajorGroup,
    extractSchoolType,
    qualificationOptionsForTrack,
    resolveQualificationSelection,
} from '@/utils/academicContact.utils';

type Option = { value: string | number; label: string; level?: string };

const mapQualificationOptions = (list: any): Option[] =>
    (Array.isArray(list) ? list : []).map((item) => ({
        value: item?.id,
        label: capitalizeFLetter(item?.name),
        level: String(item?.level || '').trim(),
    }));

const RELATION_OPTIONS: Option[] = [
    { value: 'Father', label: 'Father' },
    { value: 'Mother', label: 'Mother' },
    { value: 'Guardian', label: 'Guardian' },
];

const DOCUMENT_OPTIONS: Option[] = [
    { value: '10th Marksheet', label: '10th Marksheet' },
    { value: '12th Marksheet', label: '12th Marksheet' },
    { value: 'Diploma Certificate', label: 'Diploma Certificate' },
    { value: 'UG Marksheet / Degree', label: 'UG Marksheet / Degree' },
    { value: 'Aadhaar Card', label: 'Aadhaar Card' },
    { value: 'Transfer Certificate', label: 'Transfer Certificate' },
    { value: 'Other Documents', label: 'Other Documents' },
];

const ACADEMIC_TRACKS = ['12th Completed / UG Admission', 'UG Completed / PG Admission', 'Diploma / Lateral Entry'] as const;

const isTwelfthHscOption = (option: Option) => {
    const label = String(option?.label || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .replace(/\s*\/\s*/g, ' / ');
    return label === '12th / hsc';
};

interface AddStudentContactModalProps {
    open: boolean;
    onClose: () => void;
    onSave?: (payload: Record<string, any>) => void | Promise<void>;
    /** When set, modal prefills and updates this contact instead of creating. */
    editContact?: Record<string, any> | null;
    /** Admin keeps assignment controls; telecaller/counsellor saves into My Contacts. */
    mode?: 'admin' | 'telecaller' | 'counsellor';
}

const CollapsibleSection: React.FC<{
    title: string;
    badge?: string;
    open: boolean;
    onToggle: () => void;
    children: React.ReactNode;
}> = ({ title, badge = 'Optional', open, onToggle, children }) => (
    <div className="overflow-hidden rounded-md border border-gray-200 dark:border-gray-700">
        <button
            type="button"
            onClick={onToggle}
            className="flex w-full items-center justify-between gap-3 bg-[#F8FAF9] px-4 py-3 text-left dark:bg-gray-800/60"
        >
            <span className="text-[14px] font-semibold text-gray-900 dark:text-white">{title}</span>
            <span className="inline-flex items-center gap-1.5 text-[12px] font-normal text-gray-500">
                {badge}
                {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </span>
        </button>
        {open && <div className="space-y-4 border-t border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-[#0e1726]">{children}</div>}
    </div>
);

const emptyForm = () => ({
    studentName: '',
    mobile: '',
    leadSource: null as Option | null,
    email: '',
    country: null as Option | null,
    state: null as Option | null,
    district: null as Option | null,
    city: null as Option | null,
    parentName: '',
    relation: null as Option | null,
    parentMobile: '',
    academicTrack: null as (typeof ACADEMIC_TRACKS)[number] | null,
    resultPending: false,
    admissionEntryType: 'regular' as 'regular' | 'lateral',
    qualifyingBoard: null as Option | null,
    schoolName: '',
    board: '',
    majorGroup: null as Option | null,
    stream: '',
    tenthMarks: '',
    twelfthMarks: '',
    cutoffScore: '',
    degreeMarks: '',
    entranceScore: '',
    passingYear: '',
    schoolType: null as Option | null,
    institution: null as Option | null,
    interestStream: null as Option | null,
    degreeLevel: null as Option | null,
    course: null as Option | null,
    reference: null as Option | null,
    documentType: null as Option | null,
    documentFile: null as File | null,
    notes: '',
    assignment: 'telecaller' as 'telecaller' | 'counsellor' | 'unassigned',
    telecaller: null as Option | null,
    counsellor: null as Option | null,
    whatsappOptIn: true,
    errors: {} as Record<string, string>,
});

const toOption = (value: any, label?: any): Option | null => {
    if (value === null || value === undefined || value === '') return null;
    const resolvedLabel = label === null || label === undefined || label === '' ? String(value) : String(label);
    return { value, label: capitalizeFLetter(resolvedLabel) };
};

const mapCourseOptions = (list: any[]): Option[] =>
    (Array.isArray(list) ? list : [])
        .map((item) => {
            const id = item?.id;
            if (id === null || id === undefined || id === '') return null;
            const label = item?.courseName || item?.course_name || item?.name || String(id);
            return { value: id, label: capitalizeFLetter(label) } as Option;
        })
        .filter(Boolean) as Option[];

const extractStreamOption = (item: any): Option | null => {
    if (!item) return null;
    const streamObj = typeof item?.stream === 'object' && item?.stream ? item.stream : null;
    const id = item?.streamId ?? item?.stream_id ?? streamObj?.id ?? null;
    const label =
        item?.streamName ||
        item?.stream_name ||
        streamObj?.name ||
        (typeof item?.stream === 'string' && !/^\d+$/.test(item.stream) ? item.stream : '') ||
        '';
    return toOption(id, label);
};

const extractDegreeLevelOption = (item: any): Option | null => {
    if (!item) return null;
    const degreeObj = typeof item?.degreeLevel === 'object' && item?.degreeLevel ? item.degreeLevel : null;
    const id = item?.degreeLevelId ?? item?.degree_level_id ?? degreeObj?.id ?? null;
    const label =
        degreeObj?.name ||
        item?.degreeLevelName ||
        item?.degree_level_name ||
        (typeof item?.degreeLevel === 'string' && !/^\d+$/.test(item.degreeLevel) ? item.degreeLevel : '') ||
        item?.degree_level ||
        '';
    return toOption(id, label);
};

const educationLevelToTrack = (level: any): (typeof ACADEMIC_TRACKS)[number] | null => {
    const raw = String(level || '').trim().toLowerCase();
    if (!raw) return null;
    if (raw.includes('pg') || raw.includes('post')) return 'UG Completed / PG Admission';
    if (raw.includes('diploma')) return 'Diploma / Lateral Entry';
    if (raw.includes('ug') || raw.includes('12') || raw.includes('hsc')) return '12th Completed / UG Admission';
    return null;
};

const formFromContact = (contact: Record<string, any> | null | undefined) => {
    if (!contact) return emptyForm();

    const countryObj = typeof contact.country === 'object' && contact.country ? contact.country : null;
    const countryName =
        countryObj?.name ||
        contact.countryName ||
        contact.country_name ||
        (typeof contact.country === 'string' && !/^\d+$/.test(contact.country) ? contact.country : '');
    const countryId =
        contact.countryId ??
        contact.country_id ??
        countryObj?.id ??
        (typeof contact.country === 'number' || (typeof contact.country === 'string' && /^\d+$/.test(contact.country))
            ? contact.country
            : null);

    const stateObj = typeof contact.state === 'object' && contact.state ? contact.state : null;
    const stateName =
        stateObj?.name ||
        contact.stateName ||
        contact.state_name ||
        (typeof contact.state === 'string' && !/^\d+$/.test(contact.state) ? contact.state : '');
    const stateId =
        contact.stateId ??
        contact.state_id ??
        stateObj?.id ??
        (typeof contact.state === 'number' || (typeof contact.state === 'string' && /^\d+$/.test(contact.state))
            ? contact.state
            : null);

    const districtObj = typeof contact.district === 'object' && contact.district ? contact.district : null;
    const districtName =
        districtObj?.name ||
        contact.districtName ||
        contact.district_name ||
        (typeof contact.district === 'string' && !/^\d+$/.test(contact.district) ? contact.district : '');
    const districtId =
        contact.districtId ??
        contact.district_id ??
        districtObj?.id ??
        (typeof contact.district === 'number' ||
        (typeof contact.district === 'string' && /^\d+$/.test(contact.district))
            ? contact.district
            : null);

    const cityObj = typeof contact.city === 'object' && contact.city ? contact.city : null;
    const cityName =
        cityObj?.name ||
        cityObj?.city_name ||
        contact.cityName ||
        contact.city_name ||
        (typeof contact.city === 'string' && !/^\d+$/.test(contact.city) ? contact.city : '');
    const cityId =
        contact.cityId ??
        contact.city_id ??
        cityObj?.id ??
        (typeof contact.city === 'number' || (typeof contact.city === 'string' && /^\d+$/.test(contact.city))
            ? contact.city
            : null);
    const relationRaw = contact.parentRelation || contact.parent_relation || '';
    const relation =
        RELATION_OPTIONS.find((o : any) => o.value.toLowerCase() === String(relationRaw).toLowerCase()) ||
        (relationRaw ? toOption(relationRaw, relationRaw) : null);

    const institutionId = contact.interestedInstitutionId ?? contact.interested_institution_id ?? null;
    const institutionLabel = contact.interestedInstitution || contact.institution || '';
    const streamId =
        contact.interestedStreamId ??
        contact.interested_stream_id ??
        contact.streamId ??
        contact.stream_id ??
        null;
    const streamLabel =
        contact.interestedStream ||
        contact.interested_stream ||
        contact.streamName ||
        contact.stream_name ||
        '';
    const degreeLevelId =
        contact.interestedDegreeLevelId ??
        contact.interested_degree_level_id ??
        contact.degreeLevelId ??
        contact.degree_level_id ??
        null;
    const degreeLevelLabel =
        contact.interestedDegreeLevel ||
        contact.interested_degree_level ||
        contact.degreeLevelName ||
        contact.degree_level_name ||
        contact.degreeLevel ||
        '';
    const courseId = contact.interestedCourseId ?? contact.interested_course_id ?? null;
    const courseLabel = contact.interestedCourse || contact.target_course || '';
    const sourceId = contact.enquirySourceId ?? contact.enquiry_source_id ?? null;
    const sourceLabel = contact.enquirySource || contact.lead_source || '';
    const refRaw = contact.refSourceType || contact.referenceType || '';
    const assignedToId = contact.assignedToId ?? contact.assigned_to_id ?? null;
    const assignedLabel =
        contact.assignedToName ||
        contact.assigned_to ||
        (assignedToId ? `Staff #${assignedToId}` : '');
    const assignedRole = String(
        contact.assignedToRole || contact.assigned_role || contact.assignedByRole || ''
    ).toLowerCase();
    const isAssignedCounsellor = assignedRole.includes('counsellor') || assignedRole.includes('counselor');
    const qualificationId =
        contact.currentQualificationId ??
        contact.current_qualification_id ??
        contact.qualificationId ??
        contact.qualification_id ??
        null;
    const levelLabel = String(contact.educationLevel || '').trim().toLowerCase();
    const rawQualificationLabel = String(
        contact.currentQualification || contact.qualification || ''
    ).trim();
    const qualificationLabel =
        qualificationId === null &&
        levelLabel &&
        rawQualificationLabel.toLowerCase() === levelLabel &&
        !contact.currentQualification
            ? ''
            : rawQualificationLabel;
    const majorGroup = extractMajorGroup(contact);
    const schoolType = extractSchoolType(contact);

    const academicTrack =
        educationLevelToTrack(contact.educationLevel) ||
        educationLevelToTrack(contact.qualification) ||
        null;

    return {
        ...emptyForm(),
        studentName: contact.studentName || contact.student_name || '',
        mobile: String(contact.mobile || contact.phone_number || '')
            .replace(/\D/g, '')
            .slice(0, 10),
        leadSource: toOption(sourceId, sourceLabel),
        email: contact.email || '',
        country: countryId ? toOption(countryId, countryName) : countryName ? toOption(countryName, countryName) : null,
        state: stateId ? toOption(stateId, stateName) : stateName ? toOption(stateName, stateName) : null,
        district: districtId
            ? toOption(districtId, districtName)
            : districtName
              ? toOption(districtName, districtName)
              : null,
        city: cityId ? toOption(cityId, cityName) : cityName ? toOption(cityName, cityName) : null,
        parentName: contact.parentName || contact.parent_name || '',
        relation,
        parentMobile: String(contact.parentMobile || contact.parent_phone || '')
            .replace(/\D/g, '')
            .slice(0, 10),
        academicTrack,
        resultPending: Boolean(contact.resultPending ?? contact.result_pending),
        admissionEntryType: fromAdmissionEntryType(contact.admissionEntryType),
        qualifyingBoard: qualificationId
            ? toOption(qualificationId, qualificationLabel)
            : qualificationLabel
              ? toOption(qualificationLabel, qualificationLabel)
              : null,
        schoolName: contact.schoolOrCollege || contact.school || '',
        board: contact.boardOrUniversity || contact.board || '',
        majorGroup: majorGroup.id != null ? toOption(majorGroup.id, majorGroup.name || String(majorGroup.id)) : majorGroup.name ? toOption(majorGroup.name, majorGroup.name) : null,
        stream: contact.streamOrDegree || contact.stream || '',
        tenthMarks: contact.tenthPercentage || contact.marks10th || '',
        twelfthMarks: contact.twelfthPercentage || contact.twelfthMarks || '',
        cutoffScore:
            academicTrack === 'UG Completed / PG Admission'
                ? ''
                : contact.cutoffScore || contact.cutoff_score || '',
        degreeMarks:
            academicTrack === 'UG Completed / PG Admission' ||
            academicTrack === 'Diploma / Lateral Entry'
                ? contact.marksPercentage || contact.degreeMarks || contact.degree_marks || ''
                : '',
        entranceScore:
            academicTrack === 'UG Completed / PG Admission' ||
            academicTrack === 'Diploma / Lateral Entry'
                ? contact.cutoffScore || contact.entranceScore || contact.entrance_score || ''
                : '',
        passingYear: contact.passingYear || contact.passing_year || contact.batch || '',
        schoolType:
            schoolType.id != null
                ? toOption(schoolType.id, schoolType.name || String(schoolType.id))
                : schoolType.name
                  ? toOption(schoolType.name, schoolType.name)
                  : null,
        institution: toOption(institutionId, institutionLabel),
        interestStream: toOption(streamId, streamLabel),
        degreeLevel: toOption(degreeLevelId, degreeLevelLabel),
        course: courseId
            ? toOption(courseId, courseLabel)
            : courseLabel
              ? toOption(courseLabel, courseLabel)
              : null,
        reference: refRaw ? toOption(refRaw, refRaw) : null,
        notes: contact.notes || contact.admissionNotes || '',
        assignment: assignedToId
            ? isAssignedCounsellor
                ? ('counsellor' as const)
                : ('telecaller' as const)
            : ('unassigned' as const),
        telecaller:
            assignedToId && !isAssignedCounsellor ? toOption(assignedToId, assignedLabel) : null,
        counsellor:
            assignedToId && isAssignedCounsellor ? toOption(assignedToId, assignedLabel) : null,
        whatsappOptIn: contact.whatsappOptIn ?? true,
        errors: {},
    };
};

const AddStudentContactModal: React.FC<AddStudentContactModalProps> = ({
    open,
    onClose,
    onSave,
    editContact = null,
    mode = 'admin',
}) => {
    const isTelecaller = mode === 'telecaller' || mode === 'counsellor';
    const isEdit = Boolean(editContact?.id);
    const router = useRouter();
    const [state, setState] = useSetState({
        form: emptyForm(),
        siblingConflict: null as SiblingConflictInfo | null,
        pendingSiblingPayload: null as Record<string, any> | null,
        siblingApproving: false,
        activeAcademicYearLabel: getActiveAcademicYearLabel(),
        activeAcademicYearId: getActiveAcademicYearId(),
        countryOptions: [] as Option[],
        countryPage: 1,
        countryHasNext: null as any,
        countryLoading: false,
        stateOptions: [] as Option[],
        statePage: 1,
        stateHasNext: null as any,
        stateLoading: false,
        districtOptions: [] as Option[],
        districtPage: 1,
        districtHasNext: null as any,
        districtLoading: false,
        cityOptions: [] as Option[],
        cityPage: 1,
        cityHasNext: null as any,
        cityLoading: false,
        institutionOptions: [] as Option[],
        institutionPage: 1,
        institutionHasNext: null as any,
        institutionLoading: false,
        streamOptions: [] as Option[],
        streamPage: 1,
        streamHasNext: null as any,
        streamLoading: false,
        degreeLevelOptions: [] as Option[],
        degreeLevelPage: 1,
        degreeLevelHasNext: null as any,
        degreeLevelLoading: false,
        courseOptions: [] as Option[],
        coursePage: 1,
        courseHasNext: null as any,
        courseLoading: false,
        leadSourceOptions: [] as Option[],
        leadSourcePage: 1,
        leadSourceHasNext: null as any,
        leadSourceLoading: false,
        qualificationOptions: [] as Option[],
        qualificationPage: 1,
        qualificationHasNext: null as any,
        qualificationLoading: false,
        majorGroupOptions: [] as Option[],
        majorGroupPage: 1,
        majorGroupHasNext: null as any,
        majorGroupLoading: false,
        schoolTypeOptions: [] as Option[],
        schoolTypePage: 1,
        schoolTypeHasNext: null as any,
        schoolTypeLoading: false,
        telecallerOptions: [] as Option[],
        telecallerPage: 1,
        telecallerHasNext: null as any,
        telecallerLoading: false,
        counsellorOptions: [] as Option[],
        counsellorPage: 1,
        counsellorHasNext: null as any,
        counsellorLoading: false,
        referenceOptions: [] as Option[],
        referencePage: 1,
        referenceHasNext: null as any,
        referenceLoading: false,
        isOpenAddLeadSource: false,
        newLeadSourceName: '',
        newLeadSourceError: '',
        sections: {
            emailCity: false,
            parent: false,
            academic: false,
            interest: false,
            reference: false,
            documents: false,
        },
    });

    const form = state.form;
    const pendingSiblingPayloadRef = useRef<Record<string, any> | null>(null);
    const alreadyLinkedSiblingRef = useRef(false);
    const sections = state.sections;
    const formRef = useRef(state.form);
    formRef.current = state.form;
    const isOpenRef = useRef(open);
    isOpenRef.current = open;

    const setFormState = (nextForm: ReturnType<typeof emptyForm>) => {
        formRef.current = nextForm;
        setState({ form: nextForm });
    };

    const setField = (patch: Partial<ReturnType<typeof emptyForm>>) => {
        setFormState({ ...formRef.current, ...patch });
    };

    const loadCountryList = async (): Promise<Option[]> => {
        try {
            setState({ countryLoading: true });
            const res: any = await Models.masters.country_list(null, { pagination: false });
            const list = res?.data ?? res?.results ?? [];
            const opts: Option[] = Dropdown(list, 'name') || [];
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                countryOptions: opts,
                countryPage: 1,
                countryHasNext: hasNext,
                countryLoading: false,
            });
            return opts;
        } catch (error) {
            setState({ countryLoading: false });
            console.error('loadCountryList error:', error);
            return [];
        }
    };

    const loadMoreCountryList = async () => {
        if (!state.countryHasNext || state.countryLoading) return;
        try {
            setState({ countryLoading: true });
            const nextPage = (state.countryPage || 1) + 1;
            const res: any = await Models.masters.country_list(nextPage);
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                countryOptions: [...state.countryOptions, ...opts],
                countryPage: nextPage,
                countryHasNext: hasNext,
                countryLoading: false,
            });
        } catch (error) {
            setState({ countryLoading: false });
            console.error('loadMoreCountryList error:', error);
        }
    };

    const loadStateList = async (countryId?: string | number | null): Promise<Option[]> => {
        try {
            setState({ stateLoading: true });
            const body: Record<string, any> = { pagination: false };
            if (countryId) body.countryId = countryId;
            const res: any = await Models.masters.state_list(null, body);
            const list = res?.data ?? res?.results ?? [];
            const opts: Option[] = Dropdown(list, 'name') || [];
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                stateOptions: opts,
                statePage: 1,
                stateHasNext: hasNext,
                stateLoading: false,
            });
            return opts;
        } catch (error) {
            setState({ stateLoading: false });
            console.error('loadStateList error:', error);
            return [];
        }
    };

    const loadMoreStateList = async () => {
        if (!state.stateHasNext || state.stateLoading) return;
        try {
            setState({ stateLoading: true });
            const nextPage = (state.statePage || 1) + 1;
            const countryId = form.country?.value ?? null;
            const body = countryId ? { countryId } : undefined;
            const res: any = await Models.masters.state_list(nextPage, body);
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                stateOptions: [...state.stateOptions, ...opts],
                statePage: nextPage,
                stateHasNext: hasNext,
                stateLoading: false,
            });
        } catch (error) {
            setState({ stateLoading: false });
            console.error('loadMoreStateList error:', error);
        }
    };

    const loadDistrictList = async (
        stateId?: string | number | null,
        countryId?: string | number | null
    ) => {
        try {
            setState({ districtLoading: true });
            const body: Record<string, any> = {};
            if (countryId) body.countryId = countryId;
            if (stateId) body.stateId = stateId;
            const res: any = await Models.masters.district_list(
                1,
                Object.keys(body).length ? body : undefined
            );
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                districtOptions: opts,
                districtPage: 1,
                districtHasNext: hasNext,
                districtLoading: false,
            });
        } catch (error) {
            setState({ districtLoading: false });
            console.error('loadDistrictList error:', error);
        }
    };

    const loadMoreDistrictList = async () => {
        if (!state.districtHasNext || state.districtLoading) return;
        try {
            setState({ districtLoading: true });
            const nextPage = (state.districtPage || 1) + 1;
            const body: Record<string, any> = {};
            if (form.country?.value) body.countryId = form.country.value;
            if (form.state?.value) body.stateId = form.state.value;
            const res: any = await Models.masters.district_list(
                nextPage,
                Object.keys(body).length ? body : undefined
            );
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                districtOptions: [...state.districtOptions, ...opts],
                districtPage: nextPage,
                districtHasNext: hasNext,
                districtLoading: false,
            });
        } catch (error) {
            setState({ districtLoading: false });
            console.error('loadMoreDistrictList error:', error);
        }
    };

    const loadCityList = async (
        districtId?: string | number | null,
        stateId?: string | number | null,
        countryId?: string | number | null
    ) => {
        try {
            setState({ cityLoading: true });
            const body: Record<string, any> = {};
            if (countryId) body.countryId = countryId;
            if (stateId) body.stateId = stateId;
            if (districtId) body.districtId = districtId;
            const res: any = await Models.masters.city_list(
                1,
                Object.keys(body).length ? body : undefined
            );
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({ cityOptions: opts, cityPage: 1, cityHasNext: hasNext, cityLoading: false });
        } catch (error) {
            setState({ cityLoading: false });
            console.error('loadCityList error:', error);
        }
    };

    const loadMoreCityList = async () => {
        if (!state.cityHasNext || state.cityLoading) return;
        try {
            setState({ cityLoading: true });
            const nextPage = (state.cityPage || 1) + 1;
            const body: Record<string, any> = {};
            if (form.country?.value) body.countryId = form.country.value;
            if (form.state?.value) body.stateId = form.state.value;
            if (form.district?.value) body.districtId = form.district.value;
            const res: any = await Models.masters.city_list(
                nextPage,
                Object.keys(body).length ? body : undefined
            );
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                cityOptions: [...state.cityOptions, ...opts],
                cityPage: nextPage,
                cityHasNext: hasNext,
                cityLoading: false,
            });
        } catch (error) {
            setState({ cityLoading: false });
            console.error('loadMoreCityList error:', error);
        }
    };

    const loadInstitutionList = async () => {
        try {
            setState({ institutionLoading: true });
            const res: any = await Models.masters.institute_list(1);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                institutionOptions: opts,
                institutionPage: 1,
                institutionHasNext: hasNext,
                institutionLoading: false,
            });
        } catch (error) {
            setState({ institutionLoading: false });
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

    const loadStreamList = async (institutionId?: string | number | null) => {
        if (!institutionId) {
            setState({
                streamOptions: [],
                streamPage: 1,
                streamHasNext: null,
                streamLoading: false,
                degreeLevelOptions: [],
                degreeLevelPage: 1,
                degreeLevelHasNext: null,
                courseOptions: [],
                coursePage: 1,
                courseHasNext: null,
            });
            return;
        }
        try {
            setState({ streamLoading: true });
            const res: any = await Models.masters.stream_list(1, { institution_id: institutionId });
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                streamOptions: opts,
                streamPage: 1,
                streamHasNext: hasNext,
                streamLoading: false,
            });
        } catch (error) {
            setState({ streamOptions: [], streamLoading: false });
            console.error('loadStreamList error:', error);
        }
    };

    const loadMoreStreamList = async () => {
        if (!state.streamHasNext || state.streamLoading) return;
        const institutionId = state.form?.institution?.value;
        if (!institutionId) return;
        try {
            setState({ streamLoading: true });
            const nextPage = (state.streamPage || 1) + 1;
            const res: any = await Models.masters.stream_list(nextPage, { institution_id: institutionId });
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                streamOptions: [...state.streamOptions, ...opts],
                streamPage: nextPage,
                streamHasNext: hasNext,
                streamLoading: false,
            });
        } catch (error) {
            setState({ streamLoading: false });
            console.error('loadMoreStreamList error:', error);
        }
    };

    const loadDegreeLevelList = async (streamId?: string | number | null) => {
        if (!streamId) {
            setState({
                degreeLevelOptions: [],
                degreeLevelPage: 1,
                degreeLevelHasNext: null,
                degreeLevelLoading: false,
                courseOptions: [],
                coursePage: 1,
                courseHasNext: null,
            });
            return;
        }
        try {
            setState({ degreeLevelLoading: true });
            const res: any = await Models.masters.degree_level_list(1, { stream_id: streamId });
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                degreeLevelOptions: opts,
                degreeLevelPage: 1,
                degreeLevelHasNext: hasNext,
                degreeLevelLoading: false,
            });
        } catch (error) {
            setState({ degreeLevelOptions: [], degreeLevelLoading: false });
            console.error('loadDegreeLevelList error:', error);
        }
    };

    const loadMoreDegreeLevelList = async () => {
        if (!state.degreeLevelHasNext || state.degreeLevelLoading) return;
        const streamId = state.form?.interestStream?.value;
        if (!streamId) return;
        try {
            setState({ degreeLevelLoading: true });
            const nextPage = (state.degreeLevelPage || 1) + 1;
            const res: any = await Models.masters.degree_level_list(nextPage, { stream_id: streamId });
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                degreeLevelOptions: [...state.degreeLevelOptions, ...opts],
                degreeLevelPage: nextPage,
                degreeLevelHasNext: hasNext,
                degreeLevelLoading: false,
            });
        } catch (error) {
            setState({ degreeLevelLoading: false });
            console.error('loadMoreDegreeLevelList error:', error);
        }
    };

    const loadCourseList = async (
        institutionId?: string | number | null,
        streamId?: string | number | null,
        degreeLevelId?: string | number | null
    ) => {
        if (!institutionId) {
            setState({ courseOptions: [], coursePage: 1, courseHasNext: null, courseLoading: false });
            return;
        }
        try {
            setState({ courseLoading: true });
            const body: Record<string, any> = { institution_id: institutionId };
            if (streamId) body.stream_id = streamId;
            if (degreeLevelId) body.degree_level_id = degreeLevelId;
            const res: any = await Models.masters.course_list(1, body);
            const list = res?.data ?? [];
            const opts = mapCourseOptions(list);
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({ courseOptions: opts, coursePage: 1, courseHasNext: hasNext, courseLoading: false });
        } catch (error) {
            setState({ courseOptions: [], courseLoading: false });
            console.error('loadCourseList error:', error);
        }
    };

    const loadMoreCourseList = async () => {
        if (!state.courseHasNext || state.courseLoading) return;
        const institutionId = state.form?.institution?.value;
        if (!institutionId) return;
        try {
            setState({ courseLoading: true });
            const nextPage = (state.coursePage || 1) + 1;
            const body: Record<string, any> = { institution_id: institutionId };
            if (state.form?.interestStream?.value) body.stream_id = state.form.interestStream.value;
            if (state.form?.degreeLevel?.value) body.degree_level_id = state.form.degreeLevel.value;
            const res: any = await Models.masters.course_list(nextPage, body);
            const list = res?.data ?? [];
            const opts = mapCourseOptions(list);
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

    const hydrateInterestFromCourse = async (
        courseId?: string | number | null,
        institutionId?: string | number | null
    ) => {
        if (!courseId || !institutionId) {
            if (institutionId) {
                await loadCourseList(
                    institutionId,
                    formRef.current.interestStream?.value,
                    formRef.current.degreeLevel?.value
                );
            }
            return;
        }
        try {
            const res: any = await Models.masters.course_details(courseId);
            const item = res?.data ?? res;
            const streamOpt = extractStreamOption(item) || formRef.current.interestStream;
            const degreeOpt = extractDegreeLevelOption(item) || formRef.current.degreeLevel;
            setFormState({
                ...formRef.current,
                interestStream: streamOpt,
                degreeLevel: degreeOpt,
            });
            if (streamOpt?.value) {
                await loadStreamList(institutionId);
                await loadDegreeLevelList(streamOpt.value);
            } else {
                await loadStreamList(institutionId);
            }
            await loadCourseList(institutionId, streamOpt?.value, degreeOpt?.value);
        } catch (error) {
            console.error('hydrateInterestFromCourse error:', error);
            await loadStreamList(institutionId);
            if (formRef.current.interestStream?.value) {
                await loadDegreeLevelList(formRef.current.interestStream.value);
            }
            await loadCourseList(
                institutionId,
                formRef.current.interestStream?.value,
                formRef.current.degreeLevel?.value
            );
        }
    };

    const loadLeadSourceList = async () => {
        try {
            setState({ leadSourceLoading: true });
            const res: any = await Models.masters.source_list(1);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                leadSourceOptions: opts,
                leadSourcePage: 1,
                leadSourceHasNext: hasNext,
                leadSourceLoading: false,
            });
        } catch (error) {
            setState({ leadSourceLoading: false });
            console.error('loadLeadSourceList error:', error);
        }
    };

    const loadMoreLeadSourceList = async () => {
        if (!state.leadSourceHasNext || state.leadSourceLoading) return;
        try {
            setState({ leadSourceLoading: true });
            const nextPage = (state.leadSourcePage || 1) + 1;
            const res: any = await Models.masters.source_list(nextPage);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                leadSourceOptions: [...state.leadSourceOptions, ...opts],
                leadSourcePage: nextPage,
                leadSourceHasNext: hasNext,
                leadSourceLoading: false,
            });
        } catch (error) {
            setState({ leadSourceLoading: false });
            console.error('loadMoreLeadSourceList error:', error);
        }
    };

    const loadMajorGroupList = async () => {
        try {
            setState({ majorGroupLoading: true });
            const res: any = await Models.masters.parent_group_list(1, { active: true });
            const raw = res?.data ?? res?.results ?? [];
            const list = Array.isArray(raw) ? raw : Array.isArray(raw?.results) ? raw.results : [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                majorGroupOptions: opts,
                majorGroupPage: 1,
                majorGroupHasNext: hasNext,
                majorGroupLoading: false,
            });
        } catch (error) {
            setState({ majorGroupOptions: [], majorGroupLoading: false });
            console.error('loadMajorGroupList error:', error);
        }
    };

    const loadMoreMajorGroupList = async () => {
        if (!state.majorGroupHasNext || state.majorGroupLoading) return;
        try {
            setState({ majorGroupLoading: true });
            const nextPage = (state.majorGroupPage || 1) + 1;
            const res: any = await Models.masters.parent_group_list(nextPage, { active: true });
            const raw = res?.data ?? res?.results ?? [];
            const list = Array.isArray(raw) ? raw : Array.isArray(raw?.results) ? raw.results : [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                majorGroupOptions: [...state.majorGroupOptions, ...opts],
                majorGroupPage: nextPage,
                majorGroupHasNext: hasNext,
                majorGroupLoading: false,
            });
        } catch (error) {
            setState({ majorGroupLoading: false });
            console.error('loadMoreMajorGroupList error:', error);
        }
    };

    const loadSchoolTypeList = async () => {
        try {
            setState({ schoolTypeLoading: true });
            const res: any = await Models.masters.school_type_list(1, { active: true });
            const raw = res?.data ?? res?.results ?? [];
            const list = Array.isArray(raw) ? raw : Array.isArray(raw?.results) ? raw.results : [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                schoolTypeOptions: opts,
                schoolTypePage: 1,
                schoolTypeHasNext: hasNext,
                schoolTypeLoading: false,
            });
        } catch (error) {
            setState({ schoolTypeOptions: [], schoolTypeLoading: false });
            console.error('loadSchoolTypeList error:', error);
        }
    };

    const loadMoreSchoolTypeList = async () => {
        if (!state.schoolTypeHasNext || state.schoolTypeLoading) return;
        try {
            setState({ schoolTypeLoading: true });
            const nextPage = (state.schoolTypePage || 1) + 1;
            const res: any = await Models.masters.school_type_list(nextPage, { active: true });
            const raw = res?.data ?? res?.results ?? [];
            const list = Array.isArray(raw) ? raw : Array.isArray(raw?.results) ? raw.results : [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                schoolTypeOptions: [...state.schoolTypeOptions, ...opts],
                schoolTypePage: nextPage,
                schoolTypeHasNext: hasNext,
                schoolTypeLoading: false,
            });
        } catch (error) {
            setState({ schoolTypeLoading: false });
            console.error('loadMoreSchoolTypeList error:', error);
        }
    };

    const loadQualificationList = async () => {
        try {
            setState({ qualificationLoading: true });
            const res: any = await Models.masters.qualification_list(1, { pagination: false });
            const list = res?.data ?? [];
            const opts = mapQualificationOptions(list);
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                qualificationOptions: opts,
                qualificationPage: 1,
                qualificationHasNext: hasNext,
                qualificationLoading: false,
            });
        } catch (error) {
            setState({ qualificationLoading: false });
            console.error('loadQualificationList error:', error);
        }
    };

    const loadMoreQualificationList = async () => {
        if (!state.qualificationHasNext || state.qualificationLoading) return;
        try {
            setState({ qualificationLoading: true });
            const nextPage = (state.qualificationPage || 1) + 1;
            const res: any = await Models.masters.qualification_list(nextPage, { pagination: false });
            const list = res?.data ?? [];
            const opts = mapQualificationOptions(list);
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                qualificationOptions: [...state.qualificationOptions, ...opts],
                qualificationPage: nextPage,
                qualificationHasNext: hasNext,
                qualificationLoading: false,
            });
        } catch (error) {
            setState({ qualificationLoading: false });
            console.error('loadMoreQualificationList error:', error);
        }
    };

    const loadTelecallerList = async () => {
        try {
            setState({ telecallerLoading: true });
            const res: any = await Models.user.userList(1, {role: 'telecaller'});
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
            setState({
                telecallerOptions: opts,
                telecallerPage: 1,
                telecallerHasNext: hasNext,
                telecallerLoading: false,
            });
        } catch (error) {
            setState({ telecallerLoading: false });
            console.error('loadTelecallerList error:', error);
        }
    };

    const loadMoreTelecallerList = async () => {
        if (!state.telecallerHasNext || state.telecallerLoading) return;
        try {
            setState({ telecallerLoading: true });
            const nextPage = (state.telecallerPage || 1) + 1;
            const res: any = await Models.user.userList(nextPage, {role:"telecaller"});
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
            setState({
                telecallerOptions: [...state.telecallerOptions, ...opts],
                telecallerPage: nextPage,
                telecallerHasNext: hasNext,
                telecallerLoading: false,
            });
        } catch (error) {
            setState({ telecallerLoading: false });
            console.error('loadMoreTelecallerList error:', error);
        }
    };

    const loadCounsellorList = async () => {
        try {
            setState({ counsellorLoading: true });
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
            setState({
                counsellorOptions: opts,
                counsellorPage: 1,
                counsellorHasNext: hasNext,
                counsellorLoading: false,
            });
        } catch (error) {
            setState({ counsellorLoading: false });
            console.error('loadCounsellorList error:', error);
        }
    };

    const loadMoreCounsellorList = async () => {
        if (!state.counsellorHasNext || state.counsellorLoading) return;
        try {
            setState({ counsellorLoading: true });
            const nextPage = (state.counsellorPage || 1) + 1;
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
            setState({
                counsellorOptions: [...state.counsellorOptions, ...opts],
                counsellorPage: nextPage,
                counsellorHasNext: hasNext,
                counsellorLoading: false,
            });
        } catch (error) {
            setState({ counsellorLoading: false });
            console.error('loadMoreCounsellorList error:', error);
        }
    };

    

    useEffect(() => {
        if (!open) return;

        const nextForm = isEdit ? formFromContact(editContact) : emptyForm();
        alreadyLinkedSiblingRef.current =
            isEdit &&
            (normalizeMatchedContacts(
                editContact?.matchedContacts || editContact?.matched_contacts
            ).length > 0 ||
                Number(editContact?.siblings_count || editContact?.siblingsCount || 0) > 0);

        if (isEdit && editContact?.id) {
            Models.contacts
                .details(editContact.id)
                .then((res: any) => {
                    const d = res?.data ?? res;
                    const matches = normalizeMatchedContacts(
                        d?.matchedContacts || d?.matched_contacts
                    );
                    if (matches.length) alreadyLinkedSiblingRef.current = true;
                })
                .catch(() => { });
        }
        const hasEmailCity = Boolean(
            nextForm.email || nextForm.country || nextForm.state || nextForm.district || nextForm.city
        );
        const hasParent = Boolean(nextForm.parentName || nextForm.parentMobile || nextForm.relation);
        const hasAcademic = Boolean(
            nextForm.academicTrack ||
                nextForm.qualifyingBoard ||
                nextForm.schoolName ||
                nextForm.board ||
                nextForm.majorGroup ||
                nextForm.stream ||
                nextForm.tenthMarks ||
                nextForm.passingYear
        );
        const hasInterest = Boolean(
            nextForm.schoolType ||
                nextForm.institution ||
                nextForm.interestStream ||
                nextForm.degreeLevel ||
                nextForm.course
        );
        const hasReference = Boolean(nextForm.reference);

        formRef.current = nextForm;
        setState({
            form: nextForm,
            activeAcademicYearLabel: getActiveAcademicYearLabel(),
            activeAcademicYearId: getActiveAcademicYearId(),
            streamOptions: [],
            streamPage: 1,
            streamHasNext: null,
            degreeLevelOptions: [],
            degreeLevelPage: 1,
            degreeLevelHasNext: null,
            courseOptions: [],
            coursePage: 1,
            courseHasNext: null,
            sections: {
                emailCity: isEdit ? hasEmailCity : false,
                parent: isEdit ? hasParent : false,
                academic: isEdit ? hasAcademic : false,
                interest: isEdit ? hasInterest : false,
                reference: isEdit ? hasReference : false,
                documents: false,
            },
            isOpenAddLeadSource: false,
            newLeadSourceName: '',
            newLeadSourceError: '',
        });

        const initCreateLocations = async () => {
            const countries = await loadCountryList();
            if (!isOpenRef.current) return;

            const indiaOpt =
                countries.find(
                    (o) => String(o.label || '').trim().toLowerCase() === 'india'
                ) || null;
            if (indiaOpt && !formRef.current.country) {
                setFormState({ ...formRef.current, country: indiaOpt });
            }

            const targetCountryId = (formRef.current.country?.value ?? indiaOpt?.value) ?? null;
            const states = await loadStateList(targetCountryId);
            if (!isOpenRef.current) return;

            const tnOpt =
                states.find(
                    (o) => String(o.label || '').trim().toLowerCase() === 'tamil nadu'
                ) || null;
            if (tnOpt && !formRef.current.state) {
                setFormState({ ...formRef.current, state: tnOpt });
            }

            const targetStateId = (formRef.current.state?.value ?? tnOpt?.value) ?? null;
            await Promise.all([
                loadDistrictList(targetStateId, targetCountryId),
                loadCityList(null, targetStateId, targetCountryId),
            ]);
        };

        if (isEdit) {
            loadCountryList();
            loadStateList(nextForm.country?.value ?? null);
            loadDistrictList(nextForm.state?.value ?? null, nextForm.country?.value ?? null);
            loadCityList(
                nextForm.district?.value ?? null,
                nextForm.state?.value ?? null,
                nextForm.country?.value ?? null
            );
        } else {
            initCreateLocations();
        }
        loadInstitutionList();
        loadLeadSourceList();
        loadQualificationList();
        loadMajorGroupList();
        loadSchoolTypeList();
        loadTelecallerList();
        loadCounsellorList();
        if (nextForm.institution?.value) {
            const initInterest = async () => {
                if (
                    nextForm.course?.value &&
                    (!nextForm.interestStream?.value || !nextForm.degreeLevel?.value)
                ) {
                    await hydrateInterestFromCourse(nextForm.course.value, nextForm.institution?.value);
                    return;
                }
                await loadStreamList(nextForm.institution?.value);
                if (nextForm.interestStream?.value) {
                    await loadDegreeLevelList(nextForm.interestStream.value);
                }
                if (nextForm.degreeLevel?.value || nextForm.interestStream?.value) {
                    await loadCourseList(
                        nextForm.institution?.value,
                        nextForm.interestStream?.value,
                        nextForm.degreeLevel?.value
                    );
                }
            };
            initInterest();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editContact?.id, isEdit]);

    const rematchOption = (current: Option | null, options: Option[]) => {
        if (!current || !options?.length) return current;
        const byValue = options.find((o) => String(o.value) === String(current.value));
        if (byValue) return byValue;
        const byLabel = options.find(
            (o) => String(o.label).toLowerCase() === String(current.label).toLowerCase()
        );
        return byLabel || current;
    };

    const optionChanged = (prev: Option | null, next: Option | null) => {
        if (!prev && !next) return false;
        if (!prev || !next) return true;
        return String(prev.value) !== String(next.value) || String(prev.label) !== String(next.label);
    };

    useEffect(() => {
        if (!open || !isEdit) return;
        const nextCountry = rematchOption(state.form.country, state.countryOptions);
        const nextState = rematchOption(state.form.state, state.stateOptions);
        const nextDistrict = rematchOption(state.form.district, state.districtOptions);
        const nextCity = rematchOption(state.form.city, state.cityOptions);
        const nextLead = rematchOption(state.form.leadSource, state.leadSourceOptions);
        const nextQualification = resolveQualificationSelection(
            state.form.academicTrack || '',
            rematchOption(state.form.qualifyingBoard, state.qualificationOptions),
            state.qualificationOptions
        );
        const nextMajorGroup = rematchOption(state.form.majorGroup, state.majorGroupOptions);
        const nextSchoolType = rematchOption(state.form.schoolType, state.schoolTypeOptions);
        const nextInstitution = rematchOption(state.form.institution, state.institutionOptions);
        const nextInterestStream = rematchOption(state.form.interestStream, state.streamOptions);
        const nextDegreeLevel = rematchOption(state.form.degreeLevel, state.degreeLevelOptions);
        const nextCourse = rematchOption(state.form.course, state.courseOptions);
        const nextRef = rematchOption(state.form.reference, state.referenceOptions);
        const nextTelecaller = rematchOption(state.form.telecaller, state.telecallerOptions);
        const nextCounsellor = rematchOption(state.form.counsellor, state.counsellorOptions);

        const changed =
            optionChanged(state.form.country, nextCountry) ||
            optionChanged(state.form.state, nextState) ||
            optionChanged(state.form.district, nextDistrict) ||
            optionChanged(state.form.city, nextCity) ||
            optionChanged(state.form.leadSource, nextLead) ||
            optionChanged(state.form.qualifyingBoard, nextQualification) ||
            optionChanged(state.form.majorGroup, nextMajorGroup) ||
            optionChanged(state.form.schoolType, nextSchoolType) ||
            optionChanged(state.form.institution, nextInstitution) ||
            optionChanged(state.form.interestStream, nextInterestStream) ||
            optionChanged(state.form.degreeLevel, nextDegreeLevel) ||
            optionChanged(state.form.course, nextCourse) ||
            optionChanged(state.form.reference, nextRef) ||
            optionChanged(state.form.telecaller, nextTelecaller) ||
            optionChanged(state.form.counsellor, nextCounsellor);

        if (!changed) return;
        setState({
            form: {
                ...state.form,
                country: nextCountry,
                state: nextState,
                district: nextDistrict,
                city: nextCity,
                leadSource: nextLead,
                qualifyingBoard: nextQualification,
                majorGroup: nextMajorGroup,
                schoolType: nextSchoolType,
                institution: nextInstitution,
                interestStream: nextInterestStream,
                degreeLevel: nextDegreeLevel,
                course: nextCourse,
                reference: nextRef,
                telecaller: nextTelecaller,
                counsellor: nextCounsellor,
            },
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        open,
        isEdit,
        state.countryOptions,
        state.stateOptions,
        state.districtOptions,
        state.cityOptions,
        state.leadSourceOptions,
        state.qualificationOptions,
        state.majorGroupOptions,
        state.schoolTypeOptions,
        state.institutionOptions,
        state.streamOptions,
        state.degreeLevelOptions,
        state.courseOptions,
        state.referenceOptions,
        state.telecallerOptions,
        state.counsellorOptions,
    ]);

    useEffect(() => {
        if (!open || isEdit) return;
        const nextQualification = resolveQualificationSelection(
            state.form.academicTrack || '',
            state.form.qualifyingBoard,
            state.qualificationOptions
        );
        if (!optionChanged(state.form.qualifyingBoard, nextQualification)) return;
        setField({ qualifyingBoard: nextQualification });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, isEdit, state.form.academicTrack, state.form.qualifyingBoard, state.qualificationOptions]);

    const handleAcademicTrack = (track: (typeof ACADEMIC_TRACKS)[number]) => {
        if (track === form.academicTrack) return;
        const qualifyingBoard = null;
        setField({
            academicTrack: track,
            qualifyingBoard,
            resultPending: false,
            admissionEntryType: 'regular',
            schoolName: '',
            board: '',
            majorGroup: null,
            stream: '',
            tenthMarks: '',
            twelfthMarks: '',
            cutoffScore: '',
            degreeMarks: '',
            entranceScore: '',
            passingYear: '',
        });
    };

    const handleMajorGroupChange = (opt: Option | null) => {
        setField({
            majorGroup: opt,
            stream: opt ? form.stream : '',
        });
    };

    const handleCountryChange = (opt: Option | null) => {
        setField({ country: opt, state: null, district: null, city: null });
        const countryId = opt?.value ?? null;
        loadStateList(countryId);
        loadDistrictList(null, countryId);
        loadCityList(null, null, countryId);
    };

    const handleStateChange = (opt: Option | null) => {
        setField({ state: opt, district: null, city: null });
        const stateId = opt?.value ?? null;
        const countryId = form.country?.value ?? null;
        loadDistrictList(stateId, countryId);
        loadCityList(null, stateId, countryId);
    };

    const handleDistrictChange = (opt: Option | null) => {
        setField({ district: opt, city: null });
        const districtId = opt?.value ?? null;
        loadCityList(districtId, form.state?.value ?? null, form.country?.value ?? null);
    };

    const handleInstitutionChange = (opt: Option | null) => {
        setField({ institution: opt, interestStream: null, degreeLevel: null, course: null });
        setState({
            streamOptions: [],
            streamPage: 1,
            streamHasNext: null,
            degreeLevelOptions: [],
            degreeLevelPage: 1,
            degreeLevelHasNext: null,
            courseOptions: [],
            coursePage: 1,
            courseHasNext: null,
        });
        loadStreamList(opt?.value ?? null);
    };

    const handleInterestStreamChange = (opt: Option | null) => {
        setField({ interestStream: opt, degreeLevel: null, course: null });
        setState({
            degreeLevelOptions: [],
            degreeLevelPage: 1,
            degreeLevelHasNext: null,
            courseOptions: [],
            coursePage: 1,
            courseHasNext: null,
        });
        loadDegreeLevelList(opt?.value ?? null);
    };

    const handleDegreeLevelChange = (opt: Option | null) => {
        setField({ degreeLevel: opt, course: null });
        loadCourseList(form.institution?.value, form.interestStream?.value, opt?.value ?? null);
    };

    const handleCourseChange = (opt: Option | null) => {
        setField({ course: opt });
    };

    const toggleSection = (key: keyof typeof sections) =>
        setState({ sections: { ...state.sections, [key]: !state.sections[key] } });

    const resetAndClose = () => {
        setState({
            form: emptyForm(),
            siblingConflict: null,
            pendingSiblingPayload: null,
            siblingApproving: false,
            isOpenAddLeadSource: false,
            newLeadSourceName: '',
            newLeadSourceError: '',
            streamOptions: [],
            streamPage: 1,
            streamHasNext: null,
            degreeLevelOptions: [],
            degreeLevelPage: 1,
            degreeLevelHasNext: null,
            courseOptions: [],
            coursePage: 1,
            courseHasNext: null,
        });
        onClose();
    };

    const clearSiblingConflict = () => {
        pendingSiblingPayloadRef.current = null;
        setState({
            siblingConflict: null,
            pendingSiblingPayload: null,
            siblingApproving: false,
        });
    };

    const finishSaveSuccess = () => {
        resetAndClose();
        if (!isEdit) {
            try {
                const u = JSON.parse(localStorage.getItem('crmUser') || '{}');
                const role = (
                    localStorage.getItem('role') ||
                    localStorage.getItem('crmRole') ||
                    u?.role_name ||
                    u?.role ||
                    u?.group ||
                    'admin'
                ).toLowerCase();
                if (role === 'telecaller') {
                    router.push('/telecaller/contacts');
                } else if (role === 'counsellor') {
                    router.push('/counsellor/contact');
                } else {
                    router.push({ pathname: '/contacts/all_contacts', query: { scope: 'own' } });
                }
            } catch {
                router.push({ pathname: '/contacts/all_contacts', query: { scope: 'own' } });
            }
        }
    };

    const handleSaveLeadSource = async (e: React.FormEvent) => {
        e.preventDefault();
        const name = state.newLeadSourceName.trim();
        if (!name) {
            setState({ newLeadSourceError: 'Lead source category name is required' });
            return;
        }
        const exists = state.leadSourceOptions.some((o) => o.label.toLowerCase() === name.toLowerCase());
        if (exists) {
            setState({ newLeadSourceError: 'This lead source already exists' });
            return;
        }
        try {
            const res: any = await Models.masters.source_create({ name, isActive: true });
            const created = res?.data ?? res;
            const option: Option = {
                value: created?.id ?? name.toLowerCase().replace(/\s+/g, '_'),
                label: capitalizeFLetter(created?.name || name),
            };
            setState({
                leadSourceOptions: [...state.leadSourceOptions, option],
                form: { ...state.form, leadSource: option },
                newLeadSourceName: '',
                newLeadSourceError: '',
                isOpenAddLeadSource: false,
            });
        } catch (error) {
            const option: Option = { value: name.toLowerCase().replace(/\s+/g, '_'), label: name };
            setState({
                leadSourceOptions: [...state.leadSourceOptions, option],
                form: { ...state.form, leadSource: option },
                newLeadSourceName: '',
                newLeadSourceError: '',
                isOpenAddLeadSource: false,
            });
        }
    };

    const handleMobileChange = (v: string) => {
        const digits = v.replace(/\D/g, '').slice(0, 10);
        setField({ mobile: digits, errors: { ...form.errors, mobile: '' } });
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        let payload: Record<string, any> | null = null;
        try {
            await Validation.createStudentContactValidation.validate(
                {
                    studentName: form.studentName?.trim() || '',
                    mobile: form.mobile?.trim() || '',
                    email: form.email?.trim() || '',
                    parentMobile: form.parentMobile?.trim() || '',
                },
                { abortEarly: false }
            );

            const academicYearId = state.activeAcademicYearId ?? getActiveAcademicYearId();
            const academicYear = state.activeAcademicYearLabel || getActiveAcademicYearLabel();
            const basePayload = {
                ...form,
                academicYearId,
                academicYear: academicYear || null,
                includeEmptyQualification:
                    isEdit && contactHasSavedQualification(editContact),
            };
            payload = isTelecaller
                ? (() => {
                      let selfId: string | number | null = null;
                      try {
                          const u = JSON.parse(localStorage.getItem('crmUser') || '{}');
                          selfId = u?.id ?? null;
                      } catch {
                          selfId = null;
                      }
                      return {
                          ...basePayload,
                          assignment: 'telecaller' as const,
                          assignToSelf: true,
                          saveTo: 'my_contacts',
                          ...(selfId != null ? { assignedToId: selfId, telecaller: { value: selfId, label: 'Self' } } : {}),
                      };
                  })()
                : basePayload;

            const savePayload =
                alreadyLinkedSiblingRef.current && payload
                    ? { ...payload, approveSibling: true }
                    : payload;
            try {
                await Promise.resolve(onSave?.(savePayload));
            } catch (saveError) {
                const siblingOnSave = parseSiblingConflict(saveError);
                if (siblingOnSave && alreadyLinkedSiblingRef.current && payload) {
                    await Promise.resolve(onSave?.({ ...payload, approveSibling: true }));
                } else {
                    throw saveError;
                }
            }
            finishSaveSuccess();
        } catch (error) {
            if (error instanceof Yup.ValidationError) {
                const validationErrors: Record<string, string> = {};
                error.inner.forEach((err) => {
                    if (err.path) validationErrors[err.path] = err.message;
                });
                setField({ errors: validationErrors });
                Failure('Please enter all required fields');
                return;
            }
            const sibling = parseSiblingConflict(error);
            if (sibling && payload && !alreadyLinkedSiblingRef.current) {
                pendingSiblingPayloadRef.current = payload;
                setState({
                    siblingConflict: sibling,
                    pendingSiblingPayload: payload,
                    siblingApproving: false,
                });
                return;
            }
            Failure(
                typeof error === 'string'
                    ? error
                    : (error as any)?.message ||
                          (error as any)?.error ||
                          'Failed to save contact'
            );
        }
    };

    const handleApproveSibling = async () => {
        const payload = pendingSiblingPayloadRef.current || state.pendingSiblingPayload;
        if (!payload) {
            Failure('Unable to approve sibling. Please try saving again.');
            return;
        }
        try {
            setState({ siblingApproving: true });
            // Backend requires explicit approveSibling=true to proceed past sibling check.
            await Promise.resolve(
                onSave?.({
                    ...payload,
                    approveSibling: true,
                })
            );
            alreadyLinkedSiblingRef.current = true;
            setState({ siblingApproving: false });
            clearSiblingConflict();
            finishSaveSuccess();
        } catch (error) {
            setState({ siblingApproving: false });
            const sibling = parseSiblingConflict(error);
            if (sibling && !alreadyLinkedSiblingRef.current) {
                pendingSiblingPayloadRef.current = payload;
                setState({ siblingConflict: sibling, pendingSiblingPayload: payload });
                return;
            }
            Failure(
                typeof error === 'string'
                    ? error
                    : (error as any)?.message ||
                          (error as any)?.error ||
                          'Failed to approve sibling contact'
            );
        }
    };

    return (
        <>
        <Modal
            open={open}
            close={() => {
                if (state.isOpenAddLeadSource || state.siblingConflict) return;
                resetAndClose();
            }}
            maxWidth="max-w-3xl"
            zClass="z-[80]"
            addHeader={
                <div className="flex items-start gap-3 py-1">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#EAF5ED] text-dgreen">
                        {isEdit ? <Pencil className="h-5 w-5" /> : <UserPlus className="h-5 w-5" />}
                    </div>
                    <div>
                        <div className="section-title !text-[16px] sm:!text-[18px]">
                            {isEdit ? 'Edit Student Contact' : 'Add Student Contact'}
                        </div>
                        <p className="page-subtitle !mt-0.5">
                            {isEdit
                                ? `${editContact?.enquiryId || editContact?.enquiry_id || editContact?.record_number || 'Contact'} · Update enquiry details`
                                : `${state.activeAcademicYearLabel || getActiveAcademicYearLabel('Academic Year')} · A unique Record Number will be generated automatically`}
                        </p>
                    </div>
                </div>
            }
            renderComponent={() => (
                <>
                <form onSubmit={handleSave} className="max-h-[70vh] space-y-4 overflow-y-auto pr-1" noValidate>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <TextInput
                            title="Student Name"
                            required
                            value={form.studentName}
                            onChange={(v: string) => setField({ studentName: v, errors: { ...form.errors, studentName: '' } })}
                            placeholder="e.g. Karthik Subramanian"
                            error={form.errors.studentName}
                        />
                        <TextInput
                            title="Mobile Number"
                            required
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            value={form.mobile}
                            onChange={handleMobileChange}
                            placeholder="10-digit mobile number"
                            error={form.errors.mobile}
                        />
                    </div>

                    <div className="rounded-md border border-gray-200 bg-[#F8F9F8] p-4 dark:border-gray-700 dark:bg-gray-800/50">
                        <div className="mb-2 flex items-center justify-between gap-3">
                            <span className="field-label !mb-0">Lead Source Category</span>
                            <button
                                type="button"
                                onClick={() => {
                                    setState({
                                        newLeadSourceName: '',
                                        newLeadSourceError: '',
                                        isOpenAddLeadSource: true,
                                    });
                                }}
                                className="inline-flex items-center gap-1 text-[13px] font-medium text-dgreen hover:text-[#1a5234]"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Add New Source
                            </button>
                        </div>
                        <CustomSelect
                            options={state.leadSourceOptions}
                            value={form.leadSource}
                            onChange={(opt) => setField({ leadSource: opt })}
                            placeholder="Select lead source"
                            isClearable
                            loadMore={loadMoreLeadSourceList}
                            loading={state.leadSourceLoading}
                        />
                    </div>

                    <CollapsibleSection title="Email & City / District" open={sections.emailCity} onToggle={() => toggleSection('emailCity')}>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                                <TextInput
                                    title="Email Address"
                                    value={form.email}
                                    onChange={(v: string) =>
                                        setField({ email: v, errors: { ...form.errors, email: '' } })
                                    }
                                    placeholder="student@email.com"
                                    error={form.errors.email}
                                />
                            </div>
                            <CustomSelect
                                title="Country"
                                options={state.countryOptions}
                                value={form.country}
                                onChange={handleCountryChange}
                                placeholder="Select country"
                                isClearable
                                isSearchable
                                loadMore={loadMoreCountryList}
                                loading={state.countryLoading}
                            />
                            <CustomSelect
                                title="State"
                                options={state.stateOptions}
                                value={form.state}
                                onChange={handleStateChange}
                                placeholder="Select state"
                                isClearable
                                isSearchable
                                loadMore={loadMoreStateList}
                                loading={state.stateLoading}
                            />
                            <CustomSelect
                                title="District"
                                options={state.districtOptions}
                                value={form.district}
                                onChange={handleDistrictChange}
                                placeholder="Select district"
                                isClearable
                                isSearchable
                                loadMore={loadMoreDistrictList}
                                loading={state.districtLoading}
                            />
                            <CustomSelect
                                title="City"
                                options={state.cityOptions}
                                value={form.city}
                                onChange={(opt) => setField({ city: opt })}
                                placeholder="Select or type city"
                                isClearable
                                isSearchable
                                loadMore={loadMoreCityList}
                                loading={state.cityLoading}
                            />
                        </div>
                    </CollapsibleSection>

                    <CollapsibleSection title="Parent / Guardian Details" open={sections.parent} onToggle={() => toggleSection('parent')}>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <TextInput
                                title="Parent Name"
                                value={form.parentName}
                                onChange={(v: string) => setField({ parentName: v })}
                                placeholder="Father / Mother / Guardian"
                            />
                            <CustomSelect
                                title="Relation"
                                options={RELATION_OPTIONS}
                                value={form.relation}
                                onChange={(opt) => setField({ relation: opt })}
                            />
                            <TextInput
                                title="Parent Mobile"
                                type="tel"
                                inputMode="numeric"
                                maxLength={10}
                                value={form.parentMobile}
                                onChange={(v: string) =>
                                    setField({
                                        parentMobile: v.replace(/\D/g, '').slice(0, 10),
                                        errors: { ...form.errors, parentMobile: '' },
                                    })
                                }
                                placeholder="10-digit mobile"
                                error={form.errors.parentMobile}
                            />
                        </div>
                    </CollapsibleSection>

                    <CollapsibleSection
                        title="Academic Details"
                        badge="Optional · Editable later"
                        open={sections.academic}
                        onToggle={() => toggleSection('academic')}
                    >
                        <div className="inline-flex max-w-full flex-wrap items-center gap-0.5 rounded-md bg-[#F1F5F3] p-1 dark:bg-gray-800">
                            {ACADEMIC_TRACKS.map((track) => {
                                const active = form.academicTrack === track;
                                return (
                                    <button
                                        key={track}
                                        type="button"
                                        onClick={() => handleAcademicTrack(track)}
                                        className={`rounded-md px-3 py-1.5 text-[12px] transition sm:text-[13px] ${
                                            active
                                                ? 'bg-white font-bold text-gray-900 shadow-sm dark:bg-[#1a2942] dark:text-white'
                                                : 'font-semibold text-gray-500 hover:text-gray-800'
                                        }`}
                                    >
                                        {track}
                                    </button>
                                );
                            })}
                        </div>

                        {form.academicTrack && (
                        <CheckboxInput
                            checked={form.resultPending}
                            onChange={(checked) => setField({ resultPending: checked })}
                            label={
                                form.academicTrack === 'UG Completed / PG Admission'
                                    ? 'UG Final Result Pending'
                                    : form.academicTrack === 'Diploma / Lateral Entry'
                                    ? 'Diploma Result Pending'
                                    : '12th Result Pending'
                            }
                        />
                        )}

                        {form.academicTrack === 'Diploma / Lateral Entry' && (
                            <div className="rounded-lg border border-gray-200 bg-[#F8FAF9] p-3.5 dark:border-gray-700 dark:bg-gray-800/40">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <span className="text-[13px] font-bold text-gray-900 dark:text-white">
                                        Admission Entry Type
                                    </span>
                                    <div className="inline-flex items-center rounded-md bg-[#EEF2EF] p-0.5 dark:bg-gray-800">
                                        <button
                                            type="button"
                                            onClick={() => setField({ admissionEntryType: 'regular' })}
                                            className={`rounded px-3 py-1.5 text-[12px] font-semibold transition ${
                                                form.admissionEntryType === 'regular'
                                                    ? 'bg-white text-dgreen shadow-sm dark:bg-[#1a2942]'
                                                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-300'
                                            }`}
                                        >
                                            Regular
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setField({ admissionEntryType: 'lateral' })}
                                            className={`rounded px-3 py-1.5 text-[12px] font-semibold transition ${
                                                form.admissionEntryType === 'lateral'
                                                    ? 'bg-white text-dgreen shadow-sm dark:bg-[#1a2942]'
                                                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-300'
                                            }`}
                                        >
                                            Lateral Entry – Direct Second Year
                                        </button>
                                    </div>
                                </div>
                                {form.admissionEntryType === 'lateral' && (
                                    <p className="mt-2.5 text-[12px] font-medium leading-relaxed text-dgreen">
                                        Eligible for direct 2nd-year B.E. / B.Tech. lateral entry admission across KCE, KIT, and KAHE engineering programmes.
                                    </p>
                                )}
                            </div>
                        )}

                        {form.academicTrack && (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <CustomSelect
                                title={
                                    form.academicTrack === 'UG Completed / PG Admission'
                                        ? 'UG Qualification / Degree'
                                        : form.academicTrack === 'Diploma / Lateral Entry'
                                        ? 'Diploma Course '
                                        : 'Qualifying Board / Exam'
                                }
                                options={
                                    form.academicTrack === '12th Completed / UG Admission'
                                        ? state.qualificationOptions.filter(isTwelfthHscOption)
                                        : qualificationOptionsForTrack(form.academicTrack, state.qualificationOptions)
                                }
                                value={form.qualifyingBoard}
                                onChange={(opt) => setField({ qualifyingBoard: opt })}
                                placeholder="Select qualification"
                                loadMore={loadMoreQualificationList}
                                loading={state.qualificationLoading}
                            />
                            <TextInput
                                title={
                                    form.academicTrack === 'UG Completed / PG Admission'
                                        ? 'UG Institution / College'
                                        : form.academicTrack === 'Diploma / Lateral Entry'
                                        ? 'Diploma Institution / Polytechnic'
                                        : 'School Name'
                                }
                                value={form.schoolName}
                                onChange={(v: string) => setField({ schoolName: v })}
                                placeholder={
                                    form.academicTrack === 'UG Completed / PG Admission'
                                        ? 'Optional UG college name'
                                        : form.academicTrack === 'Diploma / Lateral Entry'
                                        ? 'Optional polytechnic college'
                                        : 'Optional school name'
                                }
                            />
                            <TextInput
                                title={
                                    form.academicTrack === 'UG Completed / PG Admission'
                                        ? 'University'
                                        : form.academicTrack === 'Diploma / Lateral Entry'
                                        ? 'Board (e.g. DOTE)'
                                        : 'Board'
                                }
                                value={form.board}
                                onChange={(v: string) => setField({ board: v })}
                                placeholder={
                                    form.academicTrack === 'UG Completed / PG Admission'
                                        ? 'e.g. Anna University / Bharathiar'
                                        : form.academicTrack === 'Diploma / Lateral Entry'
                                        ? 'e.g. DOTE Tamil Nadu'
                                        : 'e.g. Tamil Nadu State Board / CBSE'
                                }
                            />
                            {form.academicTrack === '12th Completed / UG Admission' && (
                                <CustomSelect
                                    title="Select Parent Group"
                                    options={state.majorGroupOptions}
                                    value={form.majorGroup}
                                    onChange={handleMajorGroupChange}
                                    placeholder="Select Parent Group"
                                    loadMore={loadMoreMajorGroupList}
                                    loading={state.majorGroupLoading}
                                />
                            )}
                            <TextInput
                                title={
                                    form.academicTrack === '12th Completed / UG Admission'
                                        ? 'Group Name'
                                        : 'Stream / Branch '
                                }
                                value={form.stream}
                                onChange={(v: string) => setField({ stream: v })}
                                disabled={
                                    form.academicTrack === '12th Completed / UG Admission' &&
                                    !form.majorGroup?.value
                                }
                                placeholder={
                                    form.academicTrack === '12th Completed / UG Admission'
                                        ? form.majorGroup?.value
                                            ? 'e.g. Maths, Physics, Chemistry, CS'
                                            : 'Select parent group first'
                                        : 'e.g. Mechanical / Computer Science'
                                }
                            />
                            <TextInput
                                title={
                                    form.academicTrack === 'Diploma / Lateral Entry'
                                        ? '10th Marks / Percentage (Optional)'
                                        : '10th Marks / Percentage'
                                }
                                value={form.tenthMarks}
                                onChange={(v: string) => setField({ tenthMarks: v })}
                                placeholder="e.g. 91.4% (optional)"
                            />
                            {form.academicTrack === 'UG Completed / PG Admission' && (
                                <TextInput
                                    title="12th Marks / Percentage (Optional)"
                                    value={form.twelfthMarks}
                                    onChange={(v: string) => setField({ twelfthMarks: v })}
                                    placeholder="e.g. 86.2% (optional)"
                                />
                            )}
                            <TextInput
                                title={
                                    form.academicTrack === 'UG Completed / PG Admission'
                                        ? 'UG Passing Year'
                                        : form.academicTrack === 'Diploma / Lateral Entry'
                                        ? 'Diploma Passing Year'
                                        : '12th Passing Year'
                                }
                                value={form.passingYear}
                                onChange={(v: string) => setField({ passingYear: v })}
                            />
                            {form.academicTrack === '12th Completed / UG Admission' && !form.resultPending && (
                                <>
                                    <TextInput
                                        title="12th Marks (%)"
                                        value={form.twelfthMarks}
                                        onChange={(v: string) => setField({ twelfthMarks: v })}
                                        placeholder="e.g. 89.5%"
                                    />
                                    <TextInput
                                        title="Cutoff / Entrance Score"
                                        value={form.cutoffScore}
                                        onChange={(v: string) => setField({ cutoffScore: v })}
                                        placeholder="e.g. 178.5 / 200"
                                    />
                                </>
                            )}
                            {form.academicTrack === 'UG Completed / PG Admission' && !form.resultPending && (
                                <>
                                    <TextInput
                                        title="Degree Marks / CGPA"
                                        value={form.degreeMarks}
                                        onChange={(v: string) => setField({ degreeMarks: v })}
                                        placeholder="e.g. 8.2 CGPA or 82%"
                                    />
                                    <div className="sm:col-span-2">
                                        <TextInput
                                            title="Entrance Exam Score (TANCET / MAT / GATE)"
                                            value={form.entranceScore}
                                            onChange={(v: string) => setField({ entranceScore: v })}
                                            placeholder="e.g. TANCET 58"
                                        />
                                    </div>
                                </>
                            )}
                            {form.academicTrack === 'Diploma / Lateral Entry' && !form.resultPending && (
                                <>
                                    <TextInput
                                        title="Diploma Marks / CGPA"
                                        value={form.degreeMarks}
                                        onChange={(v: string) => setField({ degreeMarks: v })}
                                        placeholder="e.g. 8.2 CGPA or 82%"
                                    />
                                    <TextInput
                                        title="Cutoff / Entrance Score"
                                        value={form.entranceScore}
                                        onChange={(v: string) => setField({ entranceScore: v })}
                                        placeholder="e.g. 87.5%"
                                    />
                                </>
                            )}
                        </div>
                        )}
                    </CollapsibleSection>

                    <CollapsibleSection
                        title="Interested Institution & Course"
                        open={sections.interest}
                        onToggle={() => toggleSection('interest')}
                    >
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <CustomSelect
                                title="School Type"
                                options={state.schoolTypeOptions}
                                value={form.schoolType}
                                onChange={(opt) => setField({ schoolType: opt })}
                                loadMore={loadMoreSchoolTypeList}
                                loading={state.schoolTypeLoading}
                                placeholder="Select School Type"
                            />
                            <CustomSelect
                                title="Institution / College"
                                options={state.institutionOptions}
                                value={form.institution}
                                onChange={handleInstitutionChange}
                                loadMore={loadMoreInstitutionList}
                                loading={state.institutionLoading}
                            />
                            <CustomSelect
                                title="Stream"
                                options={state.streamOptions}
                                value={form.interestStream}
                                onChange={handleInterestStreamChange}
                                loadMore={loadMoreStreamList}
                                loading={state.streamLoading}
                                disabled={!form.institution?.value}
                            />
                            <CustomSelect
                                title="Degree Level"
                                options={state.degreeLevelOptions}
                                value={form.degreeLevel}
                                onChange={handleDegreeLevelChange}
                                loadMore={loadMoreDegreeLevelList}
                                loading={state.degreeLevelLoading}
                                disabled={!form.interestStream?.value}
                            />
                            <CustomSelect
                                title="Course"
                                options={state.courseOptions}
                                value={form.course}
                                onChange={handleCourseChange}
                                loadMore={loadMoreCourseList}
                                loading={state.courseLoading}
                                disabled={!form.degreeLevel?.value}
                            />
                        </div>
                    </CollapsibleSection>


                    <CollapsibleSection
                        title="Documents"
                        badge="Optional · Can upload later"
                        open={sections.documents}
                        onToggle={() => toggleSection('documents')}
                    >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                            <div className="min-w-0 flex-1">
                                <CustomSelect
                                    options={DOCUMENT_OPTIONS}
                                    value={form.documentType}
                                    onChange={(opt) => setField({ documentType: opt })}
                                />
                            </div>
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2.5 text-[13px] font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-[#121e32] dark:text-gray-200">
                                <Upload className="h-4 w-4 text-dgreen" />
                                Attach File
                                <input
                                    type="file"
                                    className="hidden"
                                    onChange={(e) => setField({ documentFile: e.target.files?.[0] || null })}
                                />
                            </label>
                        </div>
                        {form.documentFile && (
                            <p className="text-[12px] font-medium text-gray-600 dark:text-gray-300">{form.documentFile.name}</p>
                        )}
                        <p className="text-[12px] font-normal leading-snug text-gray-500">
                            Supports 10th/12th Marksheet, Diploma Certificate, UG Marksheet/Degree, Aadhaar Card, Transfer Certificate, and Other
                            Documents. Not required to create the record.
                        </p>
                    </CollapsibleSection>

                    <TextArea
                        title="Notes (Optional)"
                        value={form.notes}
                        onChange={(v: string) => setField({ notes: v })}
                        placeholder="Initial enquiry remark..."
                        rows={2}
                    />

                    {isTelecaller ? (
                        <div className="rounded-md border border-gray-200 bg-[#F4F7F5] px-4 py-3 dark:border-gray-700 dark:bg-gray-800/50">
                            <p className="body-text text-secondary">
                                This contact will be saved directly to{' '}
                                <span className="font-semibold text-primary">My Contacts</span>.
                            </p>
                        </div>
                    ) : (
                        <div className="rounded-md border border-gray-200 p-4 dark:border-gray-700">
                            <div className="mb-3 text-[14px] font-semibold text-gray-900 dark:text-white">
                                Assignment Option
                            </div>
                            <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setField({
                                            assignment: 'telecaller',
                                            counsellor: null,
                                        })
                                    }
                                    className={`rounded-md border px-3 py-2.5 text-[13px] font-semibold transition ${
                                        form.assignment === 'telecaller'
                                            ? 'border-[#246B45] bg-[#EAF5ED] text-dgreen'
                                            : 'border-gray-200 bg-white text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:bg-[#121e32] dark:text-gray-200'
                                    }`}
                                >
                                    Assign to Telecaller
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setField({
                                            assignment: 'counsellor',
                                            telecaller: null,
                                        })
                                    }
                                    className={`rounded-md border px-3 py-2.5 text-[13px] font-semibold transition ${
                                        form.assignment === 'counsellor'
                                            ? 'border-[#246B45] bg-[#EAF5ED] text-dgreen'
                                            : 'border-gray-200 bg-white text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:bg-[#121e32] dark:text-gray-200'
                                    }`}
                                >
                                    Assign to Counsellor
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setField({
                                            assignment: 'unassigned',
                                            telecaller: null,
                                            counsellor: null,
                                        })
                                    }
                                    className={`rounded-md border px-3 py-2.5 text-[13px] font-semibold transition ${
                                        form.assignment === 'unassigned'
                                            ? 'border-[#246B45] bg-[#EAF5ED] text-dgreen'
                                            : 'border-gray-200 bg-white text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:bg-[#121e32] dark:text-gray-200'
                                    }`}
                                >
                                    Keep Unassigned
                                </button>
                            </div>
                            {form.assignment === 'telecaller' && (
                                <CustomSelect
                                    title="Select Telecaller"
                                    options={state.telecallerOptions}
                                    value={form.telecaller}
                                    onChange={(opt) => setField({ telecaller: opt, counsellor: null })}
                                    loadMore={loadMoreTelecallerList}
                                    loading={state.telecallerLoading}
                                />
                            )}
                            {form.assignment === 'counsellor' && (
                                <CustomSelect
                                    title="Select Counsellor"
                                    options={state.counsellorOptions}
                                    value={form.counsellor}
                                    onChange={(opt) => setField({ counsellor: opt, telecaller: null })}
                                    loadMore={loadMoreCounsellorList}
                                    loading={state.counsellorLoading}
                                />
                            )}
                        </div>
                    )}

                    <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                        <button type="button" onClick={resetAndClose} className="btn-modal-outline">
                            Cancel
                        </button>
                        <button type="submit" className="btn-modal-solid">
                            {isEdit ? 'Update Contact' : 'Save Contact'}
                        </button>
                    </div>
                </form>

                    <Modal
                        open={state.isOpenAddLeadSource}
                        close={() => {
                            setState({
                                isOpenAddLeadSource: false,
                                newLeadSourceName: '',
                                newLeadSourceError: '',
                            });
                        }}
                        maxWidth="max-w-md"
                        zClass="z-[90]"
                        addHeader={
                            <div className="py-1">
                                <div className="section-title !text-[16px]">Add New Lead Source Category</div>
                                <p className="page-subtitle !mt-0.5">Saves to Lead Source Masters and selects it immediately.</p>
                            </div>
                        }
                        renderComponent={() => (
                            <form onSubmit={handleSaveLeadSource} className="space-y-5" noValidate>
                                <TextInput
                                    title="Lead Source Category Name"
                                    required
                                    value={state.newLeadSourceName}
                                    onChange={(v: string) => {
                                        setState({ newLeadSourceName: v, newLeadSourceError: '' });
                                    }}
                                    placeholder="e.g. Digital Marketing, School Campaign, Instagram Ads"
                                    error={state.newLeadSourceError}
                                    className="!border-[#246B45] focus:!border-[#246B45]"
                                    autoFocus
                                />
                                <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setState({
                                                isOpenAddLeadSource: false,
                                                newLeadSourceName: '',
                                                newLeadSourceError: '',
                                            });
                                        }}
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
                </>
            )}
        />

        <SiblingConflictModal
            open={Boolean(state.siblingConflict)}
            conflict={state.siblingConflict}
            approving={state.siblingApproving}
            onCancel={clearSiblingConflict}
            onApproveSibling={() => {
                void handleApproveSibling();
            }}
        />
        </>
    );
};

export default AddStudentContactModal;
