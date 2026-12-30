import React, { useEffect, useMemo, useRef } from 'react';
import { PrivateRouter } from '@/utils/imports.utils';
import ReactDOM from 'react-dom';
import Head from 'next/head';
import dynamic from 'next/dynamic';
import {
    Building2,
    BookOpen,
    Award,
    GraduationCap,
    GitBranch,
    Layers,
    Calendar,
    MapPin,
    Globe,
    Map as MapIcon,
    Compass,
    Share2,
    ListOrdered,
    PhoneCall,
    SlidersHorizontal,
    MessageSquare,
    Mail,
    Boxes,
    School,
    Plus,
    Search,
    Eye,
    Pencil,
    MoreHorizontal,
    Power,
    Trash2,
    CheckCircle2,
} from 'lucide-react';
import { DataTable } from 'mantine-datatable';
import TextInput from '@/components/TextInput';
import CustomSelect from '@/components/Select';
import CheckboxInput from '@/components/Checkbox';
import Pagination from '@/common_component/pagination';
import Modal from '@/common_component/modal';
import { confirmAction, Dropdown, Failure, Success, useSetState } from '@/utils/functions.utils';
import useDebounce from '@/common_component/useDebounce';
import Models from '@/imports/models.import';
import 'react-quill/dist/quill.snow.css';

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false });

const EMAIL_EDITOR_MODULES = {
    toolbar: [
        [{ header: [1, 2, 3, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ color: [] }, { background: [] }],
        [{ list: 'ordered' }, { list: 'bullet' }],
        [{ indent: '-1' }, { indent: '+1' }],
        [{ align: [] }],
        ['link'],
        ['clean'],
    ],
};

const EMAIL_EDITOR_FORMATS = [
    'header',
    'bold',
    'italic',
    'underline',
    'strike',
    'color',
    'background',
    'list',
    'bullet',
    'indent',
    'align',
    'link',
];

const isEmptyHtmlBody = (html?: string) => {
    if (!html) return true;
    const text = String(html)
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    return !text;
};

// =============================================================================
// TYPES & MASTER CATEGORIES CONFIG
// =============================================================================

type MasterCategoryKey =
    | 'institutions'
    | 'streams'
    | 'degree_levels'
    | 'courses'
    | 'specializations'
    | 'qualifications'
    | 'academic_years'
    | 'countries'
    | 'states'
    | 'districts'
    | 'cities'
    | 'lead_sources'
    | 'admission_stages'
    | 'call_outcomes'
    | 'staff_settings'
    | 'whatsapp_templates'
    | 'email_templates'
    | 'major_groups'
    | 'school_types';

interface MasterRecord {
    id: string;
    code: string;
    name: string;
    fullName?: string;
    countryId?: string;
    countryName?: string;
    stateId?: string;
    stateName?: string;
    districtId?: string;
    districtName?: string;
    cityId?: string;
    institutionId?: string;
    institutionIds?: string[];
    institutionNames?: string[];
    streamId?: string;
    streamIds?: string[];
    streamName?: string;
    degreeLevelId?: string;
    degreeLevelName?: string;
    courseId?: string;
    stageId?: string;
    stageName?: string;
    col3: string;
    col4?: string;
    degreePrefix?: string;
    duration?: string;
    startDate?: string;
    endDate?: string;
    isCurrentCycle?: boolean;
    requiresReferrer?: boolean;
    requiresAdminVerification?: boolean;
    countsAsSuccessfulContact?: boolean;
    requiresFollowUp?: boolean;
    defaultTitle?: string;
    language?: string;
    eventDateDefault?: string;
    venueDefault?: string;
    ctaDefault?: string;
    subject?: string;
    body?: string;
    isApproved?: boolean;
    watiStatus?: string;
    status: 'Active' | 'Inactive';
}

const isActiveFlag = (item: any) =>
    item?.active === true ||
    String(item?.status || '').toLowerCase() === 'active' ||
    item?.isActive === true;

const mapApiInstitution = (item: any): MasterRecord => {
    const cityObj = typeof item?.city === 'object' && item?.city ? item.city : null;
    const cityId = String(item?.cityId ?? cityObj?.id ?? item?.city ?? '').trim();
    const cityName = String(
        cityObj?.name || item?.cityName || item?.campusCity || (typeof item?.city === 'string' && !/^\d+$/.test(item.city) ? item.city : '') || ''
    ).trim();
    const code = String(item?.code || '').trim();
    const fullName = String(item?.fullName || item?.full_name || item?.name || '').trim();
    const shortName = String(item?.name || code || fullName).trim();

    return {
        id: String(item?.id ?? ''),
        code,
        name: fullName || shortName,
        fullName: fullName || shortName,
        cityId: cityId || undefined,
        col3: cityName || cityId || '—',
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiStream = (item: any): MasterRecord => {
    const name = String(item?.name || item?.streamName || item?.stream_name || '').trim();
    const rawInsts = Array.isArray(item?.institutions) ? item.institutions : [];
    const rawIds = Array.isArray(item?.institutionIds ?? item?.institution_ids)
        ? item.institutionIds ?? item.institution_ids
        : [];
    const institutionIds: string[] = [];
    const institutionNames: string[] = [];

    rawInsts.forEach((inst: any) => {
        if (inst && typeof inst === 'object') {
            if (inst.id != null) institutionIds.push(String(inst.id));
            const label = inst.code
                ? `${inst.code}${inst.fullName || inst.name ? ` — ${inst.fullName || inst.name}` : ''}`
                : inst.fullName || inst.name || '';
            if (label) institutionNames.push(String(label).trim());
        } else if (inst != null && String(inst).trim()) {
            institutionIds.push(String(inst).trim());
        }
    });

    rawIds.forEach((idVal: any) => {
        const s = String(idVal ?? '').trim();
        if (s && !institutionIds.includes(s)) {
            institutionIds.push(s);
        }
    });

    const singleInstId = String(item?.institutionId ?? item?.institution_id ?? '').trim();
    if (singleInstId && !institutionIds.includes(singleInstId)) {
        institutionIds.push(singleInstId);
    }

    return {
        id: String(item?.id ?? ''),
        code: String(item?.code || name).trim(),
        name,
        streamName: name,
        institutionIds,
        institutionNames,
        col3: institutionNames.length ? institutionNames.join(', ') : institutionIds.join(', ') || '—',
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiDegreeLevel = (item: any): MasterRecord => {
    const name = String(item?.name || item?.degreeLevelName || item?.degree_level_name || '').trim();
    const streamObj = typeof item?.stream === 'object' && item?.stream ? item.stream : null;
    const rawStreams = Array.isArray(item?.streams) ? item.streams : [];
    const streamIdsFromArray = Array.isArray(item?.streamIds)
        ? item.streamIds.map((id: any) => String(id).trim()).filter(Boolean)
        : rawStreams
            .map((s: any) => String(s?.id ?? s ?? '').trim())
            .filter(Boolean);
    const streamId = String(
        item?.streamId ?? item?.stream_id ?? streamObj?.id ?? streamIdsFromArray[0] ?? ''
    ).trim();
    const streamIds = Array.from(
        new Set([...(streamId ? [streamId] : []), ...streamIdsFromArray])
    );
    const streamName = String(
        item?.streamName ||
        item?.stream_name ||
        streamObj?.name ||
        rawStreams
            .map((s: any) => String(s?.name || '').trim())
            .filter(Boolean)
            .join(', ') ||
        (typeof item?.stream === 'string' && !/^\d+$/.test(item.stream) ? item.stream : '') ||
        ''
    ).trim();

    return {
        id: String(item?.id ?? ''),
        code: String(item?.code || name).trim(),
        name,
        streamId: streamId || undefined,
        streamIds: streamIds.length ? streamIds : undefined,
        streamName: streamName || undefined,
        degreeLevelName: name,
        col3: streamName || streamId || '—',
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiCourse = (item: any): MasterRecord => {
    const institutionObj = typeof item?.institution === 'object' && item?.institution ? item.institution : null;
    const streamObj = typeof item?.stream === 'object' && item?.stream ? item.stream : null;
    const degreeLevelObj = typeof item?.degreeLevel === 'object' && item?.degreeLevel ? item.degreeLevel : null;
    const institutionId = String(
        item?.institutionId ?? item?.institution_id ?? institutionObj?.id ?? ''
    ).trim();
    const institutionLabel = String(
        institutionObj?.code
            ? `${institutionObj.code}${institutionObj.fullName || institutionObj.name ? ` — ${institutionObj.fullName || institutionObj.name}` : ''}`
            : item?.institutionName || item?.institutionCode || institutionId || '—'
    ).trim();
    const streamId = String(
        item?.streamId ?? item?.stream_id ?? streamObj?.id ?? ''
    ).trim();
    const streamName = String(
        item?.streamName ||
        item?.stream_name ||
        streamObj?.name ||
        (typeof item?.stream === 'string' && !/^\d+$/.test(item.stream) ? item.stream : '') ||
        ''
    ).trim();
    const degreeLevelId = String(
        item?.degreeLevelId ?? item?.degree_level_id ?? degreeLevelObj?.id ?? ''
    ).trim();
    const degreeName = String(item?.degreeName || item?.degree_name || item?.degreePrefix || '').trim();
    const courseName = String(item?.courseName || item?.course_name || item?.name || '').trim();
    const degreeLevel = String(
        degreeLevelObj?.name ||
        item?.degreeLevelName ||
        item?.degree_level_name ||
        (typeof item?.degreeLevel === 'string' && !/^\d+$/.test(item.degreeLevel) ? item.degreeLevel : '') ||
        item?.degree_level ||
        item?.level ||
        ''
    ).trim();

    return {
        id: String(item?.id ?? ''),
        code: degreeName || courseName,
        name: courseName,
        degreePrefix: degreeName,
        duration: String(item?.duration || '').trim() || undefined,
        institutionId: institutionId || undefined,
        streamId: streamId || undefined,
        streamName: streamName || undefined,
        degreeLevelId: degreeLevelId || undefined,
        degreeLevelName: degreeLevel || undefined,
        col3: institutionLabel || institutionId || '—',
        col4: degreeLevel || degreeLevelId || '—',
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiSpecialization = (item: any): MasterRecord => {
    const institutionObj = typeof item?.institution === 'object' && item?.institution ? item.institution : null;
    const courseObj = typeof item?.course === 'object' && item?.course ? item.course : null;
    const institutionId = String(
        item?.institutionId ?? item?.institution_id ?? institutionObj?.id ?? ''
    ).trim();
    const courseId = String(item?.courseId ?? item?.course_id ?? courseObj?.id ?? '').trim();
    const institutionLabel = String(
        institutionObj?.code
            ? `${institutionObj.code}${institutionObj.fullName || institutionObj.name ? ` — ${institutionObj.fullName || institutionObj.name}` : ''}`
            : item?.institutionName || institutionId || '—'
    ).trim();
    const courseLabel = String(
        courseObj?.courseName || courseObj?.name || item?.courseName || item?.course_name || courseId || '—'
    ).trim();

    return {
        id: String(item?.id ?? ''),
        code: String(item?.code || '').trim(),
        name: String(item?.name || '').trim(),
        institutionId: institutionId || undefined,
        courseId: courseId || undefined,
        col3: courseLabel,
        col4: institutionLabel,
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiQualification = (item: any): MasterRecord => {
    const name = String(item?.name || '').trim();
    const level = String(item?.level || '').trim();

    return {
        id: String(item?.id ?? ''),
        code: level || name,
        name,
        col3: level || '—',
        col4: level,
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const normalizeDateOnly = (val: any) => {
    const str = String(val || '').trim();
    if (!str) return '';
    const match = str.match(/^\d{4}-\d{2}-\d{2}/);
    return match ? match[0] : str;
};

const mapApiAcademicYear = (item: any): MasterRecord => {
    const label = String(item?.label || item?.name || item?.academicYear || '').trim();
    const startDate = normalizeDateOnly(item?.startDate ?? item?.start_date);
    const endDate = normalizeDateOnly(item?.endDate ?? item?.end_date);
    const isCurrent = Boolean(item?.isCurrent ?? item?.is_current ?? item?.isCurrentCycle);
    const active = isActiveFlag(item);
    const cycleNote = String(
        item?.note ||
        item?.cycleNote ||
        (isCurrent
            ? 'Default Active Intake'
            : active
                ? 'Active Cycle'
                : 'Historical Records Preserved')
    ).trim();

    return {
        id: String(item?.id ?? ''),
        code: String(item?.code || label).trim(),
        name: label,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        isCurrentCycle: isCurrent,
        col3: cycleNote,
        status: active ? 'Active' : 'Inactive',
    };
};

const mapApiCountry = (item: any): MasterRecord => {
    const name = String(item?.name || item?.countryName || item?.country_name || '').trim();
    const code = String(item?.code || item?.countryCode || item?.country_code || '').trim();

    return {
        id: String(item?.id ?? ''),
        code: code || '—',
        name,
        countryName: name,
        col3: code || '—',
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiState = (item: any): MasterRecord => {
    const countryObj = typeof item?.country === 'object' && item?.country ? item.country : null;
    const countryId = String(item?.countryId ?? item?.country_id ?? countryObj?.id ?? '').trim();
    const countryName = String(
        countryObj?.name ||
        item?.countryName ||
        item?.country_name ||
        (typeof item?.country === 'string' && !/^\d+$/.test(item.country) ? item.country : '') ||
        ''
    ).trim();
    const name = String(item?.name || item?.stateName || item?.state_name || '').trim();

    return {
        id: String(item?.id ?? ''),
        code: String(item?.code || name).trim(),
        name,
        countryId: countryId || undefined,
        countryName: countryName || undefined,
        stateName: name,
        col3: countryName || countryId || '—',
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiDistrict = (item: any): MasterRecord => {
    const countryObj = typeof item?.country === 'object' && item?.country ? item.country : null;
    const stateObj = typeof item?.state === 'object' && item?.state ? item.state : null;
    const countryId = String(
        item?.countryId ?? item?.country_id ?? countryObj?.id ?? stateObj?.countryId ?? stateObj?.country_id ?? ''
    ).trim();
    const stateId = String(item?.stateId ?? item?.state_id ?? stateObj?.id ?? '').trim();
    const countryName = String(
        countryObj?.name ||
        item?.countryName ||
        item?.country_name ||
        (typeof item?.country === 'string' && !/^\d+$/.test(item.country) ? item.country : '') ||
        ''
    ).trim();
    const stateName = String(
        stateObj?.name ||
        item?.stateName ||
        item?.state_name ||
        (typeof item?.state === 'string' && !/^\d+$/.test(item.state) ? item.state : '') ||
        ''
    ).trim();
    const name = String(item?.name || item?.districtName || item?.district_name || '').trim();

    return {
        id: String(item?.id ?? ''),
        code: String(item?.code || name).trim(),
        name,
        countryId: countryId || undefined,
        countryName: countryName || undefined,
        stateId: stateId || undefined,
        stateName: stateName || undefined,
        districtName: name,
        col3: stateName || stateId || '—',
        col4: countryName || countryId || '—',
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiCity = (item: any): MasterRecord => {
    const countryObj = typeof item?.country === 'object' && item?.country ? item.country : null;
    const stateObj = typeof item?.state === 'object' && item?.state ? item.state : null;
    const districtObj = typeof item?.district === 'object' && item?.district ? item.district : null;
    const countryId = String(
        item?.countryId ?? item?.country_id ?? countryObj?.id ?? ''
    ).trim();
    const stateId = String(
        item?.stateId ?? item?.state_id ?? stateObj?.id ?? ''
    ).trim();
    const districtId = String(
        item?.districtId ?? item?.district_id ?? districtObj?.id ?? ''
    ).trim();
    const countryName = String(
        countryObj?.name ||
        item?.countryName ||
        item?.country_name ||
        (typeof item?.country === 'string' && !/^\d+$/.test(item.country) ? item.country : '') ||
        ''
    ).trim();
    const stateName = String(
        stateObj?.name ||
        item?.stateName ||
        item?.state_name ||
        (typeof item?.state === 'string' && !/^\d+$/.test(item.state) ? item.state : '') ||
        ''
    ).trim();
    const districtName = String(
        districtObj?.name ||
        item?.districtName ||
        item?.district_name ||
        (typeof item?.district === 'string' && !/^\d+$/.test(item.district) ? item.district : '') ||
        ''
    ).trim();
    const name = String(item?.name || item?.cityName || item?.city_name || '').trim();

    return {
        id: String(item?.id ?? ''),
        code: String(item?.code || name).trim(),
        name,
        countryId: countryId || undefined,
        countryName: countryName || undefined,
        stateId: stateId || undefined,
        stateName: stateName || undefined,
        districtId: districtId || undefined,
        districtName: districtName || undefined,
        col3: districtName || stateName || '—',
        col4: stateName || '—',
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiSource = (item: any): MasterRecord => {
    const name = String(item?.name || item?.sourceName || item?.source_name || '').trim();
    const entryType = String(
        item?.entryType || item?.entry_type || item?.categoryType || 'Enquiry Source'
    ).trim();
    const requiresDetails = Boolean(
        item?.requiresDetails ?? item?.requires_details ?? item?.requiresReferrer
    );

    return {
        id: String(item?.id ?? ''),
        code: String(item?.code || name).trim(),
        name,
        col3: entryType || 'Enquiry Source',
        requiresReferrer: requiresDetails,
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiStage = (item: any): MasterRecord => {
    const seq = item?.sequence ?? item?.order ?? item?.code ?? '';
    const name = String(item?.name || item?.stageName || item?.stage_name || '').trim();
    const description = String(item?.description || item?.rule || '').trim();
    const adminVerificationRequired = Boolean(
        item?.adminVerificationRequired ??
        item?.admin_verification_required ??
        item?.requiresAdminVerification
    );

    return {
        id: String(item?.id ?? ''),
        code: seq !== '' && seq !== null && seq !== undefined ? String(seq) : '—',
        name,
        col3: description || '—',
        requiresAdminVerification: adminVerificationRequired,
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiCallOutcome = (item: any): MasterRecord => {
    const stageObj = typeof item?.stage === 'object' && item?.stage ? item.stage : null;
    const stageId = String(item?.stageId ?? item?.stage_id ?? stageObj?.id ?? '').trim();
    const stageName = String(
        item?.stageName ||
        item?.stage_name ||
        stageObj?.name ||
        stageObj?.stageName ||
        stageObj?.stage_name ||
        ''
    ).trim();
    const name = String(
        item?.name ||
        item?.statusName ||
        item?.status_name ||
        item?.outcomeName ||
        item?.outcome_name ||
        ''
    ).trim();

    return {
        id: String(item?.id ?? ''),
        code: String(item?.code || name).trim(),
        name,
        stageId: stageId || undefined,
        stageName: stageName || undefined,
        col3: stageName || '—',
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiAssignmentSetting = (item: any): MasterRecord => {
    const name = String(item?.name || item?.settingName || item?.setting_name || '').trim();
    const settingType = String(
        item?.settingType || item?.setting_type || item?.category || ''
    ).trim();
    const value =
        item?.value !== undefined && item?.value !== null ? String(item.value).trim() : '';

    return {
        id: String(item?.id ?? ''),
        code: String(item?.code || settingType || name).trim(),
        name,
        col4: settingType || '—',
        col3: value || '—',
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiWhatsappTemplate = (item: any): MasterRecord => {
    const name = String(item?.name || item?.templateName || item?.watiTemplateName || '').trim();
    const category = String(item?.category || '').trim();
    const language = String(item?.language || 'en').trim();
    const purpose = String(item?.purpose || item?.description || '').trim();
    const title = String(item?.title || item?.defaultTitle || item?.defaultHeading || '').trim();
    const body = String(item?.body || item?.content || item?.message || '').trim();
    const eventDateDefault = String(item?.eventDateDefault ?? item?.event_date_default ?? '').trim();
    const venueDefault = String(item?.venueDefault ?? item?.venue_default ?? '').trim();
    const ctaDefault = String(item?.ctaDefault ?? item?.cta_default ?? '').trim();
    const watiStatus = String(item?.watiStatus || item?.status || '').toUpperCase();
    const isApproved =
        item?.approved !== undefined
            ? Boolean(item.approved)
            : item?.isApproved !== undefined
                ? Boolean(item.isApproved)
                : watiStatus
                    ? watiStatus === 'APPROVED'
                    : isActiveFlag(item);

    return {
        id: String(item?.id ?? ''),
        code: String(item?.code || name).trim(),
        name,
        col4: category || 'MARKETING',
        col3: purpose || '—',
        language: language || 'en',
        defaultTitle: title,
        body,
        eventDateDefault,
        venueDefault,
        ctaDefault,
        isApproved,
        watiStatus: watiStatus || (isApproved ? 'APPROVED' : 'PENDING'),
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiEmailTemplate = (item: any): MasterRecord => {
    const name = String(item?.name || item?.templateName || '').trim();
    const category = String(item?.category || '').trim();
    const subject = String(item?.subject || '').trim();
    const body = String(item?.body || item?.content || item?.html || '').trim();

    return {
        id: String(item?.id ?? ''),
        code: String(item?.code || name).trim(),
        name,
        col3: category || '—',
        subject,
        body,
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiMajorGroup = (item: any): MasterRecord => {
    const name = String(
        item?.name || item?.majorGroupName || item?.major_group_name || item?.parentGroupName || ''
    ).trim();

    return {
        id: String(item?.id ?? ''),
        code: String(item?.code || name).trim(),
        name,
        col3: name || '—',
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

const mapApiSchoolType = (item: any): MasterRecord => {
    const name = String(
        item?.name || item?.schoolTypeName || item?.school_type_name || ''
    ).trim();

    return {
        id: String(item?.id ?? ''),
        code: String(item?.code || name).trim(),
        name,
        col3: name || '—',
        status: isActiveFlag(item) ? 'Active' : 'Inactive',
    };
};

interface CategoryConfig {
    key: MasterCategoryKey;
    label: string;
    title: string;
    description: string;
    searchPlaceholder: string;
    codeLabel: string;
    nameLabel: string;
    col3Label: string;
    col4Label?: string;
    icon: React.ComponentType<{ className?: string }>;
}

const CATEGORIES: CategoryConfig[] = [
    {
        key: 'institutions',
        label: 'Institutions / Colleges',
        title: 'Institution / College',
        description: 'Karpagam constituent colleges and campuses available across enquiries.',
        searchPlaceholder: 'Search institutions / colleges...',
        codeLabel: 'Code',
        nameLabel: 'Institution / College Name',
        col3Label: 'Campus City',
        icon: Building2,
    },
    {
        key: 'streams',
        label: 'Streams',
        title: 'Streams',
        description: 'Academic streams linked to Karpagam constituent institutions.',
        searchPlaceholder: 'Search streams...',
        codeLabel: 'Code',
        nameLabel: 'Stream Name',
        col3Label: 'Institutions',
        icon: BookOpen,
    },
    {
        key: 'degree_levels',
        label: 'Degree Levels',
        title: 'Degree Levels',
        description: 'Degree levels (UG, PG, Diploma, etc.) linked to each academic stream.',
        searchPlaceholder: 'Search degree levels...',
        codeLabel: 'Code',
        nameLabel: 'Degree Level',
        col3Label: 'Stream',
        icon: Award,
    },
    {
        key: 'courses',
        label: 'Courses',
        title: 'Courses',
        description: 'Programs linked directly to institution, stream, and degree level.',
        searchPlaceholder: 'Search courses...',
        codeLabel: 'Short Code',
        nameLabel: 'Course Name',
        col3Label: 'College',
        col4Label: 'Degree Level',
        icon: GraduationCap,
    },
    // {
    //     key: 'specializations',
    //     label: 'Specializations',
    //     title: 'Specializations',
    //     description: 'Elective tracks linked to a specific Institution and Degree/Course.',
    //     searchPlaceholder: 'Search specializations...',
    //     codeLabel: 'Code',
    //     nameLabel: 'Specialization',
    //     col3Label: 'Linked Course',
    //     col4Label: 'Institution',
    //     icon: GitBranch,
    // },
    {
        key: 'qualifications',
        label: 'Qualifications',
        title: 'Qualifications',
        description: 'Prior academic eligibility levels (HSC, Diploma, UG degrees).',
        searchPlaceholder: 'Search qualifications...',
        codeLabel: 'Code',
        nameLabel: 'Qualification',
        col3Label: 'Level',
        icon: Layers,
    },
    {
        key: 'major_groups',
        label: 'Major Group',
        title: 'Major Group',
        description: 'High-level academic groups such as Science used across admissions masters.',
        searchPlaceholder: 'Search major groups...',
        codeLabel: 'Code',
        nameLabel: 'Major Group Name',
        col3Label: 'Major Group',
        icon: Boxes,
    },
    {
        key: 'school_types',
        label: 'School Type',
        title: 'School Type',
        description: 'School type classifications such as Un-aided used across admissions masters.',
        searchPlaceholder: 'Search school types...',
        codeLabel: 'Code',
        nameLabel: 'School Type Name',
        col3Label: 'School Type',
        icon: School,
    },
    {
        key: 'academic_years',
        label: 'Academic Years',
        title: 'Academic Years',
        description: 'Admission intake cycles with preserved historical year records.',
        searchPlaceholder: 'Search academic years...',
        codeLabel: 'Code',
        nameLabel: 'Academic Year',
        col3Label: 'Academic Note',
        icon: Calendar,
    },
    {
        key: 'countries',
        label: 'Countries',
        title: 'Countries',
        description: 'Countries available for regional student outreach and location hierarchy.',
        searchPlaceholder: 'Search countries...',
        codeLabel: 'Country Code',
        nameLabel: 'Country Name',
        col3Label: 'Country Code',
        icon: Globe,
    },
    {
        key: 'states',
        label: 'States',
        title: 'States',
        description: 'States and union territories linked to each country.',
        searchPlaceholder: 'Search states...',
        codeLabel: 'Code',
        nameLabel: 'State Name',
        col3Label: 'Country',
        icon: MapIcon,
    },
    {
        key: 'districts',
        label: 'Districts',
        title: 'Districts',
        description: 'Districts linked to each country and state.',
        searchPlaceholder: 'Search districts...',
        codeLabel: 'Code',
        nameLabel: 'District Name',
        col3Label: 'State',
        col4Label: 'Country',
        icon: Compass,
    },
    {
        key: 'cities',
        label: 'Cities',
        title: 'Cities',
        description: 'Regional catchment cities linked to country, state, and district.',
        searchPlaceholder: 'Search cities...',
        codeLabel: 'Code',
        nameLabel: 'City',
        col3Label: 'District',
        icon: MapPin,
    },
    {
        key: 'lead_sources',
        label: 'Lead Sources / Reference Types',
        title: 'Lead Sources / Reference Types',
        description:
            'Lead source categories (Digital Marketing, School Campaign, Education Fair, Website, Other) and reference types.',
        searchPlaceholder: 'Search lead sources / reference types...',
        codeLabel: 'Code',
        nameLabel: 'Source / Reference Name',
        col3Label: 'Category Type',
        icon: Share2,
    },
    {
        key: 'admission_stages',
        label: 'Admission Stages',
        title: 'Admission Stages',
        description: 'Clearly separated progression stages ending with Admin-verified Admitted.',
        searchPlaceholder: 'Search admission stages...',
        codeLabel: 'Order',
        nameLabel: 'Admission Stage',
        col3Label: 'Rule / Description',
        icon: ListOrdered,
    },
    {
        key: 'call_outcomes',
        label: 'Call Status',
        title: 'Call Status',
        description: 'Telecaller call dispositions distinguishing dial attempts from successful contacts.',
        searchPlaceholder: 'Search call status...',
        codeLabel: 'Code',
        nameLabel: 'Call Status',
        col3Label: 'Counts as Successful Contact',
        icon: PhoneCall,
    },
    {
        key: 'whatsapp_templates',
        label: 'WhatsApp Message Templates',
        title: 'WhatsApp Message Templates',
        description: 'Approved WhatsApp broadcast & chat templates with permitted placeholders.',
        searchPlaceholder: 'Search whatsapp message templates...',
        codeLabel: 'Code',
        nameLabel: 'Template Name',
        col3Label: 'Purpose',
        icon: MessageSquare,
    },
    {
        key: 'email_templates',
        label: 'Email Templates',
        title: 'Email Templates',
        description: 'Standard student admission email templates used in Email Communication.',
        searchPlaceholder: 'Search email templates...',
        codeLabel: 'Code',
        nameLabel: 'Template Name',
        col3Label: 'Category',
        icon: Mail,
    },

];

const INITIAL_DATA: Record<MasterCategoryKey, MasterRecord[]> = {
    institutions: [],
    streams: [],
    degree_levels: [],
    courses: [],
    specializations: [],
    qualifications: [],
    academic_years: [],
    countries: [],
    states: [],
    districts: [],
    cities: [],
    lead_sources: [],
    admission_stages: [],
    call_outcomes: [],
    staff_settings: [],
    whatsapp_templates: [],
    email_templates: [],
    major_groups: [],
    school_types: [],
};

const STATUS_FILTER_OPTIONS = [
    { value: 'All Statuses', label: 'All Statuses' },
    { value: 'Active', label: 'Active' },
    { value: 'Inactive', label: 'Inactive' },
];

const WHATSAPP_STATUS_FILTER_OPTIONS = [
    { value: 'All Statuses', label: 'All Statuses' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'PENDING', label: 'Pending' },
];

const COURSE_LEVEL_OPTIONS = [
    { value: 'UG', label: 'UG' },
    { value: 'PG', label: 'PG' },
    { value: 'Diploma', label: 'Diploma' },
];

const QUALIFICATION_LEVEL_OPTIONS = [
    { value: '+2 HSC', label: '+2 HSC' },
    { value: 'Diploma', label: 'Diploma' },
    { value: 'UG', label: 'UG' },
    { value: 'PG', label: 'PG' },
];

const LEAD_SOURCE_TYPE_OPTIONS = [
    { value: 'Enquiry Source', label: 'Lead / Enquiry Source' },
    { value: 'Reference Type', label: 'Reference Type' },
];

const SETTING_CATEGORY_OPTIONS = [
    { value: 'Capacity', label: 'Capacity' },
    { value: 'Follow-up Rule', label: 'Follow-up Rule' },
    { value: 'Deduplication', label: 'Deduplication' },
    { value: 'Routing', label: 'Routing' },
    { value: 'SLA', label: 'SLA' },
];

const MODAL_LABEL_CLASS = 'mb-1.5 block text-[14px] font-medium text-primary dark:text-gray-200';

// =============================================================================
// PAGE COMPONENT
// =============================================================================

const MastersPage = () => {
    const [state, setState] = useSetState({
        activeCategory: 'institutions' as MasterCategoryKey,
        recordsByCategory: INITIAL_DATA as Record<MasterCategoryKey, MasterRecord[]>,
        search: '',
        institutionFilter: 'All Institutions',
        streamFilter: 'All Streams',
        degreeLevelFilter: 'All Degree Levels',
        countryFilter: 'All Countries',
        stateFilter: 'All States',
        districtFilter: 'All Districts',
        stageFilter: 'All Stages',
        statusFilter: 'All Statuses',
        currentPage: 1,
        recordsPerPage: 20,
        isLoadingInstitutions: false,
        isLoadingStreams: false,
        isLoadingDegreeLevels: false,
        isLoadingCourses: false,
        isLoadingSpecializations: false,
        isLoadingQualifications: false,
        isLoadingAcademicYears: false,
        isLoadingCountries: false,
        isLoadingStates: false,
        isLoadingDistricts: false,
        isLoadingCities: false,
        isLoadingLeadSources: false,
        isLoadingAdmissionStages: false,
        isLoadingCallOutcomes: false,
        isLoadingStaffSettings: false,
        isLoadingWhatsappTemplates: false,
        isLoadingEmailTemplates: false,
        isLoadingMajorGroups: false,
        isLoadingSchoolTypes: false,
        isSavingMaster: false,
        cityOptions: [] as { value: string | number; label: string }[],

        // Row action menu portal
        openMenuId: null as string | null,
        menuPos: null as { top: number; left: number; openUp: boolean } | null,

        // Modals
        viewingRecord: null as MasterRecord | null,
        isOpenFormModal: false,
        editingRecord: null as MasterRecord | null,
        formCode: '',
        formName: '',
        formStreamInstitutionIds: [] as string[],
        formStreamId: '',
        formDegreeLevelId: '',
        formCountryId: '',
        formStateId: '',
        formDistrictId: '',
        formStageId: '',
        formCol3: '',
        formCol4: 'UG',
        formDegreePrefix: '',
        formDuration: '',
        formStartDate: '',
        formEndDate: '',
        formIsCurrentCycle: false,
        formRequiresReferrer: false,
        formRequiresAdminVerification: false,
        formCountsAsSuccessfulContact: true,
        formRequiresFollowUp: true,
        formDefaultTitle: '',
        formLanguage: 'en',
        formEventDateDefault: '',
        formVenueDefault: '',
        formCtaDefault: '',
        formSubject: '',
        formBody: '',
        formIsApproved: true,
        formStatus: 'Active' as 'Active' | 'Inactive',
        formErrors: {} as Record<string, string>,
    });

    const debouncedSearch = useDebounce(state.search, 300);
    const effectiveSearch = state.search.trim() ? debouncedSearch : '';
    const hasInitializedRef = useRef(false);
    const recordsByCategoryRef = useRef(state.recordsByCategory);
    recordsByCategoryRef.current = state.recordsByCategory;

    const getListQueryBody = (
        searchValue = effectiveSearch,
        statusValue = state.statusFilter,
        category: MasterCategoryKey = state.activeCategory,
        countryValue = state.countryFilter,
        stateValue = state.stateFilter,
        districtValue = state.districtFilter,
        institutionValue = state.institutionFilter,
        streamValue = state.streamFilter,
        degreeLevelValue = state.degreeLevelFilter,
        stageValue = state.stageFilter
    ) => {
        const body: Record<string, any> = { pagination: false };
        const trimmedSearch = String(searchValue || '').trim();
        if (trimmedSearch) {
            body.search = trimmedSearch;
        }
        if (
            (category === 'streams' || category === 'courses') &&
            institutionValue &&
            institutionValue !== 'All Institutions'
        ) {
            body.institution_id = institutionValue;
        }
        if (
            (category === 'degree_levels' || category === 'courses') &&
            streamValue &&
            streamValue !== 'All Streams'
        ) {
            body.stream_id = streamValue;
        }
        if (
            category === 'courses' &&
            degreeLevelValue &&
            degreeLevelValue !== 'All Degree Levels'
        ) {
            body.degree_level_id = degreeLevelValue;
        }
        if (
            (category === 'states' || category === 'districts' || category === 'cities') &&
            countryValue &&
            countryValue !== 'All Countries'
        ) {
            body.country_id = countryValue;
        }
        if (
            (category === 'districts' || category === 'cities') &&
            stateValue &&
            stateValue !== 'All States'
        ) {
            body.state_id = stateValue;
        }
        if (category === 'cities' && districtValue && districtValue !== 'All Districts') {
            body.district_id = districtValue;
        }
        if (category === 'call_outcomes' && stageValue && stageValue !== 'All Stages') {
            body.stage_id = stageValue;
        }
        if (category === 'whatsapp_templates') {
            if (statusValue === 'APPROVED' || statusValue === 'PENDING') {
                body.wati_status = statusValue;
            }
        } else if (statusValue === 'Active') {
            body.active = true;
        } else if (statusValue === 'Inactive') {
            body.active = false;
        }
        return body;
    };

    const loadCountries = async (body: Record<string, any> = { pagination: false }) => {
        setState({ isLoadingCountries: true });
        try {
            const res: any = await Models.masters.country_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : []).map(mapApiCountry);
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    countries: mapped,
                },
                isLoadingCountries: false,
            });
            return mapped;
        } catch (error) {
            console.log('country_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load countries.');
            setState({ isLoadingCountries: false });
            return [] as MasterRecord[];
        }
    };

    const loadStates = async (
        countryId?: string | number | null,
        customBody?: Record<string, any>
    ) => {
        const filterCountry =
            countryId !== undefined && countryId !== null && String(countryId).trim() !== '';
        if (!filterCountry) setState({ isLoadingStates: true });
        try {
            const body: Record<string, any> = customBody ? { ...customBody } : { pagination: false };
            if (filterCountry) body.countryId = countryId;
            const res: any = await Models.masters.state_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : []).map(mapApiState);
            if (filterCountry) {
                const prev = recordsByCategoryRef.current.states || [];
                const byId = new Map(prev.map((s) => [s.id, s]));
                mapped.forEach((s) => byId.set(s.id, s));
                setState({
                    recordsByCategory: {
                        ...recordsByCategoryRef.current,
                        states: Array.from(byId.values()),
                    },
                });
                return mapped;
            }
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    states: mapped,
                },
                isLoadingStates: false,
            });
            return mapped;
        } catch (error) {
            console.log('state_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load states.');
            setState({ isLoadingStates: false });
            return [] as MasterRecord[];
        }
    };

    const loadDistricts = async (
        stateId?: string | number | null,
        countryId?: string | number | null,
        customBody?: Record<string, any>
    ) => {
        const filterState =
            stateId !== undefined && stateId !== null && String(stateId).trim() !== '';
        const filterCountry =
            countryId !== undefined && countryId !== null && String(countryId).trim() !== '';
        if (!filterState && !filterCountry) setState({ isLoadingDistricts: true });
        try {
            const body: Record<string, any> = customBody ? { ...customBody } : { pagination: false };
            if (filterCountry) body.countryId = countryId;
            if (filterState) body.stateId = stateId;
            const res: any = await Models.masters.district_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : []).map(mapApiDistrict);
            if (filterState || filterCountry) {
                const prev = recordsByCategoryRef.current.districts || [];
                const byId = new Map(prev.map((d) => [d.id, d]));
                mapped.forEach((d) => byId.set(d.id, d));
                setState({
                    recordsByCategory: {
                        ...recordsByCategoryRef.current,
                        districts: Array.from(byId.values()),
                    },
                });
                return mapped;
            }
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    districts: mapped,
                },
                isLoadingDistricts: false,
            });
            return mapped;
        } catch (error) {
            console.log('district_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load districts.');
            setState({ isLoadingDistricts: false });
            return [] as MasterRecord[];
        }
    };

    const loadCities = async (body: Record<string, any> = { pagination: false }) => {
        setState({ isLoadingCities: true });
        try {
            const res: any = await Models.masters.city_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const rawList = Array.isArray(list) ? list : [];
            const mapped = rawList.map(mapApiCity);
            const hasCityFilter = Boolean(
                body?.search ||
                body?.active !== undefined ||
                body?.country_id ||
                body?.countryId ||
                body?.state_id ||
                body?.stateId ||
                body?.district_id ||
                body?.districtId
            );
            setState({
                ...(hasCityFilter ? {} : { cityOptions: Dropdown(rawList, 'name') || [] }),
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    cities: mapped,
                },
                isLoadingCities: false,
            });
        } catch (error) {
            console.log('city_list error:', error);
            Failure(typeof error === 'string' ? error : 'Unable to load cities.');
            setState({ isLoadingCities: false });
        }
    };

    const loadInstitutions = async (body: Record<string, any> = { pagination: false }) => {
        setState({ isLoadingInstitutions: true });
        try {
            const res: any = await Models.masters.institute_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : []).map(mapApiInstitution);
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    institutions: mapped,
                },
                isLoadingInstitutions: false,
            });
        } catch (error) {
            console.log('institute_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load institutions.');
            setState({ isLoadingInstitutions: false });
        }
    };

    const loadStreams = async (
        institutionId?: string | number | null,
        customBody?: Record<string, any>
    ) => {
        const filterInstitution =
            institutionId !== undefined && institutionId !== null && String(institutionId).trim() !== '';
        if (!filterInstitution) setState({ isLoadingStreams: true });
        try {
            const body: Record<string, any> = customBody ? { ...customBody } : { pagination: false };
            if (filterInstitution) body.institutionId = institutionId;
            const res: any = await Models.masters.stream_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : []).map((item: any) => {
                const rec = mapApiStream(item);
                if (filterInstitution) {
                    const instStr = String(institutionId).trim();
                    const ids = Array.isArray(rec.institutionIds) ? [...rec.institutionIds] : [];
                    if (instStr && !ids.includes(instStr)) ids.push(instStr);
                    return { ...rec, institutionIds: ids };
                }
                return rec;
            });
            if (filterInstitution) {
                const prev = (recordsByCategoryRef.current.streams || []) as MasterRecord[];
                const byId = new Map<string, MasterRecord>(prev.map((s) => [s.id, s]));
                mapped.forEach((s) => {
                    const existing = byId.get(s.id);
                    if (existing) {
                        const mergedIds = Array.from(
                            new Set([...(existing.institutionIds || []), ...(s.institutionIds || [])])
                        );
                        byId.set(s.id, { ...s, institutionIds: mergedIds });
                    } else {
                        byId.set(s.id, s);
                    }
                });
                setState({
                    recordsByCategory: {
                        ...recordsByCategoryRef.current,
                        streams: Array.from(byId.values()),
                    },
                });
                return mapped;
            }
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    streams: mapped,
                },
                isLoadingStreams: false,
            });
            return mapped;
        } catch (error) {
            console.log('stream_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load streams.');
            setState({ isLoadingStreams: false });
            return [] as MasterRecord[];
        }
    };

    const loadDegreeLevels = async (
        streamId?: string | number | null,
        customBody?: Record<string, any>
    ) => {
        const filterStream =
            streamId !== undefined && streamId !== null && String(streamId).trim() !== '';
        if (!filterStream) setState({ isLoadingDegreeLevels: true });
        try {
            const body: Record<string, any> = customBody ? { ...customBody } : { pagination: false };
            if (filterStream) body.streamId = streamId;
            const res: any = await Models.masters.degree_level_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : []).map(mapApiDegreeLevel);
            if (filterStream) {
                const prev = recordsByCategoryRef.current.degree_levels || [];
                const byId = new Map(prev.map((d) => [d.id, d]));
                mapped.forEach((d) => byId.set(d.id, d));
                setState({
                    recordsByCategory: {
                        ...recordsByCategoryRef.current,
                        degree_levels: Array.from(byId.values()),
                    },
                });
                return mapped;
            }
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    degree_levels: mapped,
                },
                isLoadingDegreeLevels: false,
            });
            return mapped;
        } catch (error) {
            console.log('degree_level_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load degree levels.');
            setState({ isLoadingDegreeLevels: false });
            return [] as MasterRecord[];
        }
    };

    const loadCourses = async (
        institutionId?: string | number | null,
        customBody?: Record<string, any>
    ) => {
        const filterInstitution =
            institutionId !== undefined && institutionId !== null && String(institutionId).trim() !== '';
        if (!filterInstitution) setState({ isLoadingCourses: true });
        try {
            const body: Record<string, any> = customBody ? { ...customBody } : { pagination: false };
            if (filterInstitution) body.institutionId = institutionId;
            const res: any = await Models.masters.course_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : []).map(mapApiCourse);
            if (filterInstitution) {
                // Merge institution-filtered courses into cache (for specialization dropdown)
                const prev = recordsByCategoryRef.current.courses || [];
                const byId = new Map(prev.map((c) => [c.id, c]));
                mapped.forEach((c) => byId.set(c.id, c));
                setState({
                    recordsByCategory: {
                        ...recordsByCategoryRef.current,
                        courses: Array.from(byId.values()),
                    },
                });
                return mapped;
            }
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    courses: mapped,
                },
                isLoadingCourses: false,
            });
            return mapped;
        } catch (error) {
            console.log('course_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load courses.');
            setState({ isLoadingCourses: false });
            return [] as MasterRecord[];
        }
    };

    const loadSpecializations = async (body: Record<string, any> = { pagination: false }) => {
        setState({ isLoadingSpecializations: true });
        try {
            const res: any = await Models.masters.specialization_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : []).map(mapApiSpecialization);
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    specializations: mapped,
                },
                isLoadingSpecializations: false,
            });
        } catch (error) {
            console.log('specialization_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load specializations.');
            setState({ isLoadingSpecializations: false });
        }
    };

    const loadQualifications = async (body: Record<string, any> = { pagination: false }) => {
        setState({ isLoadingQualifications: true });
        try {
            const res: any = await Models.masters.qualification_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : []).map(mapApiQualification);
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    qualifications: mapped,
                },
                isLoadingQualifications: false,
            });
        } catch (error) {
            console.log('qualification_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load qualifications.');
            setState({ isLoadingQualifications: false });
        }
    };

    const loadAcademicYears = async (body: Record<string, any> = { pagination: false }) => {
        setState({ isLoadingAcademicYears: true });
        try {
            const res: any = await Models.masters.academic_year_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : []).map(mapApiAcademicYear);
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    academic_years: mapped,
                },
                isLoadingAcademicYears: false,
            });
        } catch (error) {
            console.log('academic_year_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load academic years.');
            setState({ isLoadingAcademicYears: false });
        }
    };

    const loadLeadSources = async (body: Record<string, any> = { pagination: false }) => {
        setState({ isLoadingLeadSources: true });
        try {
            const res: any = await Models.masters.source_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : []).map(mapApiSource);
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    lead_sources: mapped,
                },
                isLoadingLeadSources: false,
            });
        } catch (error) {
            console.log('source_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load lead sources.');
            setState({ isLoadingLeadSources: false });
        }
    };

    const loadAdmissionStages = async (body: Record<string, any> = { pagination: false }) => {
        setState({ isLoadingAdmissionStages: true });
        try {
            const res: any = await Models.masters.stage_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : []).map(mapApiStage);
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    admission_stages: mapped,
                },
                isLoadingAdmissionStages: false,
            });
        } catch (error) {
            console.log('stage_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load admission stages.');
            setState({ isLoadingAdmissionStages: false });
        }
    };

    const loadCallOutcomes = async (body: Record<string, any> = { pagination: false }) => {
        setState({ isLoadingCallOutcomes: true });
        try {
            const res: any = await Models.masters.stage_status_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : []).map(mapApiCallOutcome);
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    call_outcomes: mapped,
                },
                isLoadingCallOutcomes: false,
            });
        } catch (error) {
            console.log('stage_status_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load call status.');
            setState({ isLoadingCallOutcomes: false });
        }
    };

    const loadStaffSettings = async (body: Record<string, any> = { pagination: false }) => {
        setState({ isLoadingStaffSettings: true });
        try {
            const res: any = await Models.masters.assignment_setting_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : []).map(mapApiAssignmentSetting);
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    staff_settings: mapped,
                },
                isLoadingStaffSettings: false,
            });
        } catch (error) {
            console.log('assignment_setting_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load assignment settings.');
            setState({ isLoadingStaffSettings: false });
        }
    };

    const loadWhatsappTemplates = async (body: Record<string, any> = { pagination: false }) => {
        setState({ isLoadingWhatsappTemplates: true });
        try {
            const res: any = await Models.masters.whatsapp_template_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : [])
                .filter((item: any) => String(item?.watiStatus || '').trim().toUpperCase() !== 'DELETED')
                .map(mapApiWhatsappTemplate);
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    whatsapp_templates: mapped,
                },
                isLoadingWhatsappTemplates: false,
            });
        } catch (error) {
            console.log('whatsapp_template_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load WhatsApp templates.');
            setState({ isLoadingWhatsappTemplates: false });
        }
    };

    const loadEmailTemplates = async (body: Record<string, any> = { pagination: false }) => {
        setState({ isLoadingEmailTemplates: true });
        try {
            const res: any = await Models.masters.email_template_list(null, body);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : []).map(mapApiEmailTemplate);
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    email_templates: mapped,
                },
                isLoadingEmailTemplates: false,
            });
        } catch (error) {
            console.log('email_template_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load email templates.');
            setState({ isLoadingEmailTemplates: false });
        }
    };

    const loadMajorGroups = async (body: Record<string, any> = { pagination: false }) => {
        setState({ isLoadingMajorGroups: true });
        try {
            const res: any = await Models.masters.parent_group_list(null, body);
            const raw = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const list = Array.isArray(raw)
                ? raw
                : Array.isArray(raw?.results)
                    ? raw.results
                    : Array.isArray(raw?.data)
                        ? raw.data
                        : [];
            const mapped = list.map(mapApiMajorGroup);
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    major_groups: mapped,
                },
                isLoadingMajorGroups: false,
            });
        } catch (error) {
            console.log('parent_group_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load major groups.');
            setState({ isLoadingMajorGroups: false });
        }
    };

    const loadSchoolTypes = async (body: Record<string, any> = { pagination: false }) => {
        setState({ isLoadingSchoolTypes: true });
        try {
            const res: any = await Models.masters.school_type_list(null, body);
            const raw = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const list = Array.isArray(raw)
                ? raw
                : Array.isArray(raw?.results)
                    ? raw.results
                    : Array.isArray(raw?.data)
                        ? raw.data
                        : [];
            const mapped = list.map(mapApiSchoolType);
            setState({
                recordsByCategory: {
                    ...recordsByCategoryRef.current,
                    school_types: mapped,
                },
                isLoadingSchoolTypes: false,
            });
        } catch (error) {
            console.log('school_type_list error:', error);
            // Failure(typeof error === 'string' ? error : 'Unable to load school types.');
            setState({ isLoadingSchoolTypes: false });
        }
    };

    const loadActiveCategoryData = async (
        category: MasterCategoryKey = state.activeCategory,
        searchValue: string = effectiveSearch,
        statusValue: string = state.statusFilter,
        countryValue: string = state.countryFilter,
        stateValue: string = state.stateFilter,
        districtValue: string = state.districtFilter,
        institutionValue: string = state.institutionFilter,
        streamValue: string = state.streamFilter,
        degreeLevelValue: string = state.degreeLevelFilter,
        stageValue: string = state.stageFilter
    ) => {
        const body = getListQueryBody(
            searchValue,
            statusValue,
            category,
            countryValue,
            stateValue,
            districtValue,
            institutionValue,
            streamValue,
            degreeLevelValue,
            stageValue
        );
        if (category === 'institutions') return loadInstitutions(body);
        if (category === 'streams') {
            if (!recordsByCategoryRef.current.institutions?.length) loadInstitutions();
            return loadStreams(null, body);
        }
        if (category === 'degree_levels') {
            if (!recordsByCategoryRef.current.streams?.length) loadStreams();
            return loadDegreeLevels(null, body);
        }
        if (category === 'courses') {
            if (!recordsByCategoryRef.current.institutions?.length) loadInstitutions();
            if (!recordsByCategoryRef.current.streams?.length) loadStreams();
            if (!recordsByCategoryRef.current.degree_levels?.length) loadDegreeLevels();
            return loadCourses(null, body);
        }
        if (category === 'specializations') {
            if (!recordsByCategoryRef.current.institutions?.length) loadInstitutions();
            if (!recordsByCategoryRef.current.courses?.length) loadCourses();
            return loadSpecializations(body);
        }
        if (category === 'qualifications') return loadQualifications(body);
        if (category === 'academic_years') return loadAcademicYears(body);
        if (category === 'countries') return loadCountries(body);
        if (category === 'states') {
            if (!recordsByCategoryRef.current.countries?.length) loadCountries();
            return loadStates(null, body);
        }
        if (category === 'districts') {
            if (!recordsByCategoryRef.current.countries?.length) loadCountries();
            if (!recordsByCategoryRef.current.states?.length) loadStates();
            return loadDistricts(null, null, body);
        }
        if (category === 'cities') {
            if (!recordsByCategoryRef.current.countries?.length) loadCountries();
            if (!recordsByCategoryRef.current.states?.length) loadStates();
            if (!recordsByCategoryRef.current.districts?.length) loadDistricts();
            return loadCities(body);
        }
        if (category === 'lead_sources') return loadLeadSources(body);
        if (category === 'admission_stages') return loadAdmissionStages(body);
        if (category === 'call_outcomes') {
            if (!recordsByCategoryRef.current.admission_stages?.length) loadAdmissionStages();
            return loadCallOutcomes(body);
        }
        if (category === 'staff_settings') return loadStaffSettings(body);
        if (category === 'whatsapp_templates') return loadWhatsappTemplates(body);
        if (category === 'email_templates') return loadEmailTemplates(body);
        if (category === 'major_groups') return loadMajorGroups(body);
        if (category === 'school_types') return loadSchoolTypes(body);
    };

    useEffect(() => {
        loadCountries();
        loadStates();
        loadDistricts();
        loadCities();
        loadInstitutions();
        loadStreams();
        loadDegreeLevels();
        loadCourses();
        loadSpecializations();
        loadQualifications();
        loadAcademicYears();
        loadLeadSources();
        loadAdmissionStages();
        loadCallOutcomes();
        loadWhatsappTemplates();
        loadEmailTemplates();
        loadMajorGroups();
        loadSchoolTypes();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!hasInitializedRef.current) {
            hasInitializedRef.current = true;
            return;
        }
        loadActiveCategoryData(
            state.activeCategory,
            effectiveSearch,
            state.statusFilter,
            state.countryFilter,
            state.stateFilter,
            state.districtFilter,
            state.institutionFilter,
            state.streamFilter,
            state.degreeLevelFilter,
            state.stageFilter
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        state.activeCategory,
        effectiveSearch,
        state.statusFilter,
        state.countryFilter,
        state.stateFilter,
        state.districtFilter,
        state.institutionFilter,
        state.streamFilter,
        state.degreeLevelFilter,
        state.stageFilter,
    ]);

    const activeConfig = useMemo(
        () => CATEGORIES.find((c) => c.key === state.activeCategory) || CATEGORIES[0],
        [state.activeCategory]
    );

    const institutionRecords = state.recordsByCategory.institutions || [];

    const institutionFilterOptions = useMemo(
        () => [
            { value: 'All Institutions', label: 'All Institutions' },
            ...institutionRecords.map((inst) => ({
                value: inst.id,
                label: `${inst.code || inst.id} — ${inst.fullName || inst.name}`,
            })),
        ],
        [institutionRecords]
    );

    const institutionSelectOptions = useMemo(
        () =>
            institutionRecords.map((inst) => ({
                value: inst.id,
                label: `${inst.code || inst.id} — ${inst.fullName || inst.name}`,
            })),
        [institutionRecords]
    );

    const courseRecords = state.recordsByCategory.courses || [];

    const getSpecializationCourseOptions = (institutionId: string) => {
        const instId = String(institutionId || '').trim();
        if (!instId) return [] as { value: string; label: string }[];
        return courseRecords
            .filter((c) => String(c.institutionId || '') === instId)
            .map((c) => ({ value: c.id, label: c.name }));
    };

    const getInstitutionDisplay = (idOrCode: string) => {
        const key = String(idOrCode || '').trim();
        const inst = institutionRecords.find((i) => i.id === key || i.code === key);
        return inst ? `${inst.code || inst.id} — ${inst.fullName || inst.name}` : key;
    };

    const streamRecords = state.recordsByCategory.streams || [];
    const degreeLevelRecords = state.recordsByCategory.degree_levels || [];

    const streamSelectOptions = useMemo(
        () =>
            streamRecords.map((s) => ({
                value: s.id,
                label: s.name,
            })),
        [streamRecords]
    );

    const streamFilterOptions = useMemo(() => {
        const instId =
            state.activeCategory === 'courses' &&
                state.institutionFilter &&
                state.institutionFilter !== 'All Institutions'
                ? String(state.institutionFilter)
                : '';
        const list = instId
            ? streamRecords.filter(
                (s) => !s.institutionIds?.length || s.institutionIds.includes(instId)
            )
            : streamRecords;
        return [
            { value: 'All Streams', label: 'All Streams' },
            ...list.map((s) => ({
                value: s.id,
                label: s.name,
            })),
        ];
    }, [streamRecords, state.activeCategory, state.institutionFilter]);

    const degreeLevelFilterOptions = useMemo(() => {
        const sid =
            state.streamFilter && state.streamFilter !== 'All Streams'
                ? String(state.streamFilter)
                : '';
        const list = sid
            ? degreeLevelRecords.filter(
                (d) =>
                    String(d.streamId || '') === sid ||
                    Boolean(d.streamIds?.includes(sid))
            )
            : [];
        return [
            { value: 'All Degree Levels', label: 'All Degree Levels' },
            ...list.map((d) => ({
                value: d.id,
                label: d.name,
            })),
        ];
    }, [degreeLevelRecords, state.streamFilter]);

    const getCourseStreamOptions = (institutionId: string) => {
        const instId = String(institutionId || '').trim();
        if (!instId) return [] as { value: string; label: string }[];
        return streamRecords
            .filter((s) => !s.institutionIds?.length || s.institutionIds.includes(instId))
            .map((s) => ({ value: s.id, label: s.name }));
    };

    const getCourseDegreeLevelOptions = (streamId: string) => {
        const sid = String(streamId || '').trim();
        if (!sid) return [] as { value: string; label: string }[];
        return degreeLevelRecords
            .filter(
                (d) =>
                    String(d.streamId || '') === sid || Boolean(d.streamIds?.includes(sid))
            )
            .map((d) => ({ value: d.id, label: d.name }));
    };

    const getStreamDisplay = (idOrName?: string) => {
        const key = String(idOrName || '').trim();
        if (!key) return '—';
        const match = streamRecords.find(
            (s) => s.id === key || s.name.toLowerCase() === key.toLowerCase()
        );
        return match ? match.name : key;
    };

    const getDegreeLevelDisplay = (idOrName?: string) => {
        const key = String(idOrName || '').trim();
        if (!key) return '—';
        const match = degreeLevelRecords.find(
            (d) => d.id === key || d.name.toLowerCase() === key.toLowerCase()
        );
        return match ? match.name : key;
    };

    const getStreamInstitutionsDisplay = (row: MasterRecord) => {
        if (row.institutionIds?.length) {
            return row.institutionIds
                .map((id) => getInstitutionDisplay(id))
                .filter(Boolean)
                .join(', ');
        }
        if (row.institutionNames?.length) {
            return row.institutionNames.join(', ');
        }
        return row.col3 || '—';
    };

    const countryRecords = state.recordsByCategory.countries || [];
    const stateRecords = state.recordsByCategory.states || [];
    const districtRecords = state.recordsByCategory.districts || [];

    const countrySelectOptions = useMemo(
        () =>
            countryRecords.map((c) => ({
                value: c.id,
                label: c.name,
            })),
        [countryRecords]
    );

    const countryFilterOptions = useMemo(
        () => [
            { value: 'All Countries', label: 'All Countries' },
            ...countryRecords.map((c) => ({
                value: c.id,
                label: c.name,
            })),
        ],
        [countryRecords]
    );

    const stateFilterOptions = useMemo(() => {
        const cid =
            state.countryFilter && state.countryFilter !== 'All Countries'
                ? String(state.countryFilter)
                : '';
        const list = cid
            ? stateRecords.filter((s) => String(s.countryId || '') === cid)
            : stateRecords;
        return [
            { value: 'All States', label: 'All States' },
            ...list.map((s) => ({
                value: s.id,
                label: s.name,
            })),
        ];
    }, [stateRecords, state.countryFilter]);

    const districtFilterOptions = useMemo(() => {
        const cid =
            state.countryFilter && state.countryFilter !== 'All Countries'
                ? String(state.countryFilter)
                : '';
        const sid =
            state.stateFilter && state.stateFilter !== 'All States'
                ? String(state.stateFilter)
                : '';
        const list = districtRecords.filter((d) => {
            if (sid && String(d.stateId || '') !== sid) return false;
            if (cid) {
                const dCountryId =
                    d.countryId ||
                    (d.stateId ? stateRecords.find((s) => s.id === d.stateId)?.countryId : '') ||
                    '';
                if (dCountryId && String(dCountryId) !== cid) return false;
            }
            return true;
        });
        return [
            { value: 'All Districts', label: 'All Districts' },
            ...list.map((d) => ({
                value: d.id,
                label: d.name,
            })),
        ];
    }, [districtRecords, stateRecords, state.countryFilter, state.stateFilter]);

    const getStateSelectOptions = (countryId: string) => {
        const cid = String(countryId || '').trim();
        if (!cid) return [] as { value: string; label: string }[];
        return stateRecords
            .filter((s) => String(s.countryId || '') === cid)
            .map((s) => ({ value: s.id, label: s.name }));
    };

    const getDistrictSelectOptions = (stateId: string, countryId?: string) => {
        const sid = String(stateId || '').trim();
        const cid = String(countryId || '').trim();
        if (!sid) return [] as { value: string; label: string }[];
        return districtRecords
            .filter((d) => {
                if (String(d.stateId || '') !== sid) return false;
                if (cid && d.countryId && String(d.countryId) !== cid) return false;
                return true;
            })
            .map((d) => ({ value: d.id, label: d.name }));
    };

    const getCountryDisplay = (idOrName?: string) => {
        const key = String(idOrName || '').trim();
        if (!key) return '—';
        const match = countryRecords.find(
            (c) => c.id === key || c.name.toLowerCase() === key.toLowerCase()
        );
        return match ? match.name : key;
    };

    const getStateDisplay = (idOrName?: string) => {
        const key = String(idOrName || '').trim();
        if (!key) return '—';
        const match = stateRecords.find(
            (s) => s.id === key || s.name.toLowerCase() === key.toLowerCase()
        );
        return match ? match.name : key;
    };

    const getDistrictDisplay = (idOrName?: string) => {
        const key = String(idOrName || '').trim();
        if (!key) return '—';
        const match = districtRecords.find(
            (d) => d.id === key || d.name.toLowerCase() === key.toLowerCase()
        );
        return match ? match.name : key;
    };

    const stageRecords = state.recordsByCategory.admission_stages || [];

    const stageSelectOptions = useMemo(
        () =>
            stageRecords.map((s) => ({
                value: s.id,
                label: s.name,
            })),
        [stageRecords]
    );

    const stageFilterOptions = useMemo(
        () => [
            { value: 'All Stages', label: 'All Stages' },
            ...stageSelectOptions,
        ],
        [stageSelectOptions]
    );

    const getStageDisplay = (idOrName?: string) => {
        const key = String(idOrName || '').trim();
        if (!key) return '—';
        const match = stageRecords.find(
            (s) => s.id === key || s.name.toLowerCase() === key.toLowerCase()
        );
        return match ? match.name : key;
    };

    const categoryRows = state.recordsByCategory[state.activeCategory] || [];

    const filteredRows = useMemo(() => {
        return categoryRows.filter((row) => {
            if (state.statusFilter !== 'All Statuses') {
                if (state.activeCategory === 'whatsapp_templates') {
                    const rowWatiStatus = String(
                        row.watiStatus || (row.isApproved ? 'APPROVED' : 'PENDING')
                    ).toUpperCase();
                    if (rowWatiStatus !== state.statusFilter) return false;
                } else if (row.status !== state.statusFilter) {
                    return false;
                }
            }
            if (state.institutionFilter !== 'All Institutions') {
                const filterId = String(state.institutionFilter);
                if (
                    state.activeCategory === 'streams' &&
                    row.institutionIds?.length &&
                    !row.institutionIds.includes(filterId)
                ) {
                    return false;
                }
                if (
                    state.activeCategory === 'courses' &&
                    row.institutionId &&
                    String(row.institutionId) !== filterId
                ) {
                    return false;
                }
                if (state.activeCategory === 'specializations' && String(row.institutionId || '') !== filterId) {
                    return false;
                }
            }
            if (
                (state.activeCategory === 'degree_levels' || state.activeCategory === 'courses') &&
                state.streamFilter !== 'All Streams'
            ) {
                const filterStreamId = String(state.streamFilter);
                if (row.streamId && String(row.streamId) !== filterStreamId) return false;
            }
            if (state.activeCategory === 'courses' && state.degreeLevelFilter !== 'All Degree Levels') {
                const filterDlId = String(state.degreeLevelFilter);
                if (row.degreeLevelId && String(row.degreeLevelId) !== filterDlId) return false;
            }
            if (
                (state.activeCategory === 'states' ||
                    state.activeCategory === 'districts' ||
                    state.activeCategory === 'cities') &&
                state.countryFilter !== 'All Countries'
            ) {
                const filterCid = String(state.countryFilter);
                const resolvedSid =
                    row.stateId ||
                    (row.districtId
                        ? districtRecords.find((d) => d.id === row.districtId)?.stateId
                        : '') ||
                    '';
                const rowCid =
                    row.countryId ||
                    (resolvedSid ? stateRecords.find((s) => s.id === resolvedSid)?.countryId : '') ||
                    '';
                if (rowCid && String(rowCid) !== filterCid) return false;
            }
            if (
                (state.activeCategory === 'districts' || state.activeCategory === 'cities') &&
                state.stateFilter !== 'All States'
            ) {
                const filterSid = String(state.stateFilter);
                const rowSid =
                    row.stateId ||
                    (row.districtId
                        ? districtRecords.find((d) => d.id === row.districtId)?.stateId
                        : '') ||
                    '';
                if (rowSid && String(rowSid) !== filterSid) return false;
            }
            if (state.activeCategory === 'cities' && state.districtFilter !== 'All Districts') {
                const filterDid = String(state.districtFilter);
                if (row.districtId && String(row.districtId) !== filterDid) return false;
            }
            if (state.activeCategory === 'call_outcomes' && state.stageFilter !== 'All Stages') {
                const filterStageId = String(state.stageFilter);
                if (row.stageId && String(row.stageId) !== filterStageId) return false;
            }
            return true;
        });
    }, [
        categoryRows,
        state.statusFilter,
        state.activeCategory,
        state.institutionFilter,
        state.streamFilter,
        state.degreeLevelFilter,
        state.countryFilter,
        state.stateFilter,
        state.districtFilter,
        state.stageFilter,
        stateRecords,
        districtRecords,
    ]);

    const paginatedRows = useMemo(() => {
        const start = (state.currentPage - 1) * state.recordsPerPage;
        return filteredRows.slice(start, start + state.recordsPerPage);
    }, [filteredRows, state.currentPage, state.recordsPerPage]);

    const handleSelectCategory = (key: MasterCategoryKey) => {
        setState({
            activeCategory: key,
            search: '',
            institutionFilter: 'All Institutions',
            streamFilter: 'All Streams',
            degreeLevelFilter: 'All Degree Levels',
            countryFilter: 'All Countries',
            stateFilter: 'All States',
            districtFilter: 'All Districts',
            stageFilter: 'All Stages',
            statusFilter: 'All Statuses',
            currentPage: 1,
            openMenuId: null,
            menuPos: null,
        });
    };

    const openAddModal = () => {
        const defaultInstId = institutionRecords[0]?.id || '';
        const defaultCityId = state.cityOptions[0]?.value != null ? String(state.cityOptions[0].value) : '';
        setState({
            isOpenFormModal: true,
            editingRecord: null,
            formCode:
                state.activeCategory === 'admission_stages' ? String(categoryRows.length + 1) : '',
            formName: '',
            formStreamInstitutionIds: [] as string[],
            formStreamId: '',
            formDegreeLevelId: '',
            formCountryId: '',
            formStateId: '',
            formDistrictId: '',
            formStageId: '',
            formCol3:
                state.activeCategory === 'courses'
                    ? defaultInstId
                    : state.activeCategory === 'specializations'
                        ? '' // course — enabled only after institution
                        : state.activeCategory === 'lead_sources'
                            ? 'Enquiry Source'
                            : '',
            formCol4:
                state.activeCategory === 'courses'
                    ? 'UG'
                    : state.activeCategory === 'qualifications'
                        ? ''
                        : state.activeCategory === 'specializations'
                            ? '' // institution — required first
                            : state.activeCategory === 'staff_settings'
                                ? ''
                                : state.activeCategory === 'whatsapp_templates'
                                    ? 'MARKETING'
                                    : state.activeCategory === 'email_templates'
                                        ? 'Follow-up'
                                        : '',
            formDegreePrefix: '',
            // formDuration: state.activeCategory === 'courses' ? '4 Years' : '',
            formDuration: '',
            formStartDate: state.activeCategory === 'academic_years' ? '2028-04-01' : '',
            formEndDate: state.activeCategory === 'academic_years' ? '2029-03-31' : '',
            formIsCurrentCycle: false,
            formRequiresReferrer: false,
            formRequiresAdminVerification: false,
            formCountsAsSuccessfulContact: true,
            formRequiresFollowUp: true,
            formDefaultTitle: '',
            formLanguage: 'en',
            formEventDateDefault: '',
            formVenueDefault: '',
            formCtaDefault: '',
            formSubject: '',
            formBody: '',
            formIsApproved: true,
            formStatus: 'Active',
            formErrors: {},
            openMenuId: null,
            menuPos: null,
        });
    };

    const openEditModal = async (row: MasterRecord) => {
        const isInstitution = state.activeCategory === 'institutions';
        const isStream = state.activeCategory === 'streams';
        const isDegreeLevel = state.activeCategory === 'degree_levels';
        const isCourse = state.activeCategory === 'courses';
        const isSpecialization = state.activeCategory === 'specializations';
        const isQualification = state.activeCategory === 'qualifications';
        const isAcademicYear = state.activeCategory === 'academic_years';
        const isCountry = state.activeCategory === 'countries';
        const isState = state.activeCategory === 'states';
        const isDistrict = state.activeCategory === 'districts';
        const isCity = state.activeCategory === 'cities';
        const isLeadSource = state.activeCategory === 'lead_sources';
        const isAdmissionStage = state.activeCategory === 'admission_stages';
        const isCallOutcome = state.activeCategory === 'call_outcomes';
        const isStaffSetting = state.activeCategory === 'staff_settings';
        const isWhatsappTemplate = state.activeCategory === 'whatsapp_templates';
        const isEmailTemplate = state.activeCategory === 'email_templates';
        const isMajorGroup = state.activeCategory === 'major_groups';
        const isSchoolType = state.activeCategory === 'school_types';
        const resolvedStateId =
            row.stateId ||
            (row.districtId ? districtRecords.find((d) => d.id === row.districtId)?.stateId : '') ||
            '';
        const resolvedCountryId =
            row.countryId ||
            (resolvedStateId ? stateRecords.find((s) => s.id === resolvedStateId)?.countryId : '') ||
            '';
        setState({
            isOpenFormModal: true,
            editingRecord: row,
            formCode:
                (isAdmissionStage || isCountry) && row.code === '—' ? '' : row.code,
            formName: isInstitution ? row.fullName || row.name : row.name,
            formStreamInstitutionIds: row.institutionIds || [],
            formStreamId: row.streamId || '',
            formDegreeLevelId: row.degreeLevelId || '',
            formCountryId: resolvedCountryId,
            formStateId: resolvedStateId,
            formDistrictId: row.districtId || '',
            formStageId: row.stageId || '',
            formCol3: isInstitution
                ? row.cityId || ''
                : isCourse
                    ? row.institutionId || ''
                    : isSpecialization
                        ? row.courseId || ''
                        : isCity || isAdmissionStage || isStaffSetting || isWhatsappTemplate || isEmailTemplate
                            ? row.col3 === '—'
                                ? ''
                                : row.col3
                            : row.col3,
            formCol4: isSpecialization
                ? row.institutionId || ''
                : isQualification
                    ? row.col4 || ''
                    : isStaffSetting
                        ? row.col4 === '—'
                            ? ''
                            : row.col4 || ''
                        : isWhatsappTemplate
                            ? row.col4 || 'MARKETING'
                            : row.col4 || 'UG',
            formDegreePrefix: row.degreePrefix || '',
            formDuration: row.duration || '',
            formStartDate: row.startDate || '',
            formEndDate: row.endDate || '',
            formIsCurrentCycle: Boolean(row.isCurrentCycle),
            formRequiresReferrer: Boolean(row.requiresReferrer),
            formRequiresAdminVerification: Boolean(row.requiresAdminVerification),
            formCountsAsSuccessfulContact: Boolean(row.countsAsSuccessfulContact),
            formRequiresFollowUp: Boolean(row.requiresFollowUp),
            formDefaultTitle: row.defaultTitle || '',
            formLanguage: row.language || 'en',
            formEventDateDefault: row.eventDateDefault || '',
            formVenueDefault: row.venueDefault || '',
            formCtaDefault: row.ctaDefault || '',
            formSubject: row.subject || '',
            formBody: row.body || '',
            formIsApproved: row.isApproved !== false,
            formStatus: row.status,
            formErrors: {},
            viewingRecord: null,
            openMenuId: null,
            menuPos: null,
        });

        // Institutions and school types have no details API — edit uses list row data only
        if (isInstitution || isSchoolType || !row.id) return;
        try {
            if (isStream) {
                const res: any = await Models.masters.stream_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiStream(detail);
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formStreamInstitutionIds: mapped.institutionIds || [],
                    formStatus: mapped.status,
                });
                return;
            }
            if (isDegreeLevel) {
                const res: any = await Models.masters.degree_level_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiDegreeLevel(detail);
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formStreamId: mapped.streamId || '',
                    formStatus: mapped.status,
                });
                return;
            }
            if (isCourse) {
                const res: any = await Models.masters.course_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiCourse(detail);
                if (mapped.institutionId) {
                    await loadStreams(mapped.institutionId);
                }
                if (mapped.streamId) {
                    await loadDegreeLevels(mapped.streamId);
                }
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formCol3: mapped.institutionId || '',
                    formStreamId: mapped.streamId || '',
                    formDegreeLevelId: mapped.degreeLevelId || '',
                    formCol4: mapped.col4 || '',
                    formDegreePrefix: mapped.degreePrefix || '',
                    formDuration: mapped.duration || '',
                    formStatus: mapped.status,
                });
                return;
            }
            if (isSpecialization) {
                const res: any = await Models.masters.specialization_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiSpecialization(detail);
                if (mapped.institutionId) {
                    await loadCourses(mapped.institutionId);
                }
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formCol3: mapped.courseId || '',
                    formCol4: mapped.institutionId || '',
                    formStatus: mapped.status,
                });
                return;
            }
            if (isQualification) {
                const res: any = await Models.masters.qualification_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiQualification(detail);
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formCol3: mapped.col3,
                    formCol4: mapped.col4 || '',
                    formStatus: mapped.status,
                });
                return;
            }
            if (isAcademicYear) {
                const res: any = await Models.masters.academic_year_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiAcademicYear(detail);
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formStartDate: mapped.startDate || '',
                    formEndDate: mapped.endDate || '',
                    formIsCurrentCycle: Boolean(mapped.isCurrentCycle),
                    formCol3: mapped.col3,
                    formStatus: mapped.status,
                });
                return;
            }
            if (isCountry) {
                const res: any = await Models.masters.country_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiCountry(detail);
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formCode: mapped.code === '—' ? '' : mapped.code,
                    formStatus: mapped.status,
                });
                return;
            }
            if (isState) {
                const res: any = await Models.masters.state_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiState(detail);
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formCountryId: mapped.countryId || '',
                    formStatus: mapped.status,
                });
                return;
            }
            if (isDistrict) {
                const res: any = await Models.masters.district_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiDistrict(detail);
                const nextCountryId =
                    mapped.countryId ||
                    (mapped.stateId
                        ? stateRecords.find((s) => s.id === mapped.stateId)?.countryId || ''
                        : '');
                if (nextCountryId) {
                    await loadStates(nextCountryId);
                }
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formCountryId: nextCountryId,
                    formStateId: mapped.stateId || '',
                    formStatus: mapped.status,
                });
                return;
            }
            if (isCity) {
                const res: any = await Models.masters.city_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiCity(detail);
                const nextStateId =
                    mapped.stateId ||
                    (mapped.districtId
                        ? districtRecords.find((d) => d.id === mapped.districtId)?.stateId || ''
                        : '');
                const nextCountryId =
                    mapped.countryId ||
                    (nextStateId
                        ? stateRecords.find((s) => s.id === nextStateId)?.countryId || ''
                        : '');
                if (nextCountryId) {
                    await loadStates(nextCountryId);
                }
                if (nextStateId) {
                    await loadDistricts(nextStateId, nextCountryId);
                }
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formCountryId: nextCountryId,
                    formStateId: nextStateId,
                    formDistrictId: mapped.districtId || '',
                    formStatus: mapped.status,
                });
                return;
            }
            if (isLeadSource) {
                const res: any = await Models.masters.source_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiSource(detail);
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formCol3: mapped.col3 || 'Enquiry Source',
                    formRequiresReferrer: Boolean(mapped.requiresReferrer),
                    formStatus: mapped.status,
                });
                return;
            }
            if (isAdmissionStage) {
                const res: any = await Models.masters.stage_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiStage(detail);
                setState({
                    editingRecord: mapped,
                    formCode: mapped.code === '—' ? '' : mapped.code,
                    formName: mapped.name,
                    formCol3: mapped.col3 === '—' ? '' : mapped.col3,
                    formRequiresAdminVerification: Boolean(mapped.requiresAdminVerification),
                    formStatus: mapped.status,
                });
                return;
            }
            if (isCallOutcome) {
                const res: any = await Models.masters.stage_status_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiCallOutcome(detail);
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formStageId: mapped.stageId || '',
                    formCol3: mapped.col3,
                    formStatus: mapped.status,
                });
                return;
            }
            if (isStaffSetting) {
                const res: any = await Models.masters.assignment_setting_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiAssignmentSetting(detail);
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formCol4: mapped.col4 === '—' ? '' : mapped.col4 || '',
                    formCol3: mapped.col3 === '—' ? '' : mapped.col3,
                    formStatus: mapped.status,
                });
                return;
            }
            if (isWhatsappTemplate) {
                const res: any = await Models.masters.whatsapp_template_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiWhatsappTemplate(detail);
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formCol4: mapped.col4 || 'MARKETING',
                    formLanguage: mapped.language || 'en',
                    formCol3: mapped.col3 === '—' ? '' : mapped.col3,
                    formDefaultTitle: mapped.defaultTitle || '',
                    formBody: mapped.body || '',
                    formEventDateDefault: mapped.eventDateDefault || '',
                    formVenueDefault: mapped.venueDefault || '',
                    formCtaDefault: mapped.ctaDefault || '',
                    formIsApproved: mapped.isApproved !== false,
                    formStatus: mapped.status,
                });
                return;
            }
            if (isEmailTemplate) {
                const res: any = await Models.masters.email_template_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiEmailTemplate(detail);
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formCol3: mapped.col3 === '—' ? '' : mapped.col3,
                    formSubject: mapped.subject || '',
                    formBody: mapped.body || '',
                    formStatus: mapped.status,
                });
                return;
            }
            if (isMajorGroup) {
                const res: any = await Models.masters.parent_group_details(row.id);
                const detail = res?.data ?? res;
                if (!detail) return;
                const mapped = mapApiMajorGroup(detail);
                setState({
                    editingRecord: mapped,
                    formName: mapped.name,
                    formStatus: mapped.status,
                });
            }
        } catch (error) {
            console.log('master details error:', error);
        }
    };

    const buildInstitutionPayload = () => {
        const code = state.formCode.trim();
        const fullName = state.formName.trim();
        return {
            code,
            name: code || fullName,
            fullName,
            active: state.formStatus === 'Active',
        };
    };

    const buildStreamPayload = () => ({
        name: state.formName.trim(),
        institutionIds: (state.formStreamInstitutionIds || [])
            .map((id: string) => Number(id))
            .filter((n: number) => Number.isFinite(n)),
        active: state.formStatus === 'Active',
    });

    const buildDegreeLevelPayload = () => {
        const selectedStream = streamSelectOptions.find(
            (o) => String(o.value) === String(state.formStreamId)
        );
        return {
            name: state.formName.trim(),
            streamId: Number(state.formStreamId),
            streamName: String(selectedStream?.label || '').trim(),
            active: state.formStatus === 'Active',
        };
    };

    const buildCoursePayload = () => ({
        institutionId: Number(state.formCol3),
        streamId: Number(state.formStreamId),
        degreeLevelId: Number(state.formDegreeLevelId),
        degreeName: String(state.formDegreePrefix || '').trim(),
        courseName: state.formName.trim(),
        active: state.formStatus === 'Active',
    });

    const buildSpecializationPayload = () => ({
        institutionId: Number(state.formCol4),
        courseId: Number(state.formCol3),
        name: state.formName.trim(),
        active: state.formStatus === 'Active',
    });

    const buildQualificationPayload = () => ({
        name: state.formName.trim(),
        level: String(state.formCol4 || '').trim(),
        active: state.formStatus === 'Active',
    });

    const buildAcademicYearPayload = () => ({
        label: state.formName.trim(),
        startDate: state.formStartDate,
        endDate: state.formEndDate,
        isCurrent: Boolean(state.formIsCurrentCycle),
        active: state.formStatus === 'Active',
    });

    const buildCountryPayload = () => ({
        name: state.formName.trim(),
        code: state.formCode.trim(),
        active: state.formStatus === 'Active',
    });

    const buildStatePayload = () => {
        const selectedCountry = countrySelectOptions.find(
            (o) => String(o.value) === String(state.formCountryId)
        );
        return {
            countryId: Number(state.formCountryId),
            country: String(selectedCountry?.label || '').trim(),
            name: state.formName.trim(),
            active: state.formStatus === 'Active',
        };
    };

    const buildDistrictPayload = () => ({
        countryId: Number(state.formCountryId),
        stateId: Number(state.formStateId),
        name: state.formName.trim(),
        active: state.formStatus === 'Active',
    });

    const buildCityPayload = () => ({
        countryId: Number(state.formCountryId),
        stateId: Number(state.formStateId),
        districtId: Number(state.formDistrictId),
        name: state.formName.trim(),
        active: state.formStatus === 'Active',
    });

    const buildSourcePayload = () => ({
        name: state.formName.trim(),
        entryType: String(state.formCol3 || 'Enquiry Source').trim(),
        requiresDetails: Boolean(state.formRequiresReferrer),
        active: state.formStatus === 'Active',
    });

    const buildStagePayload = () => ({
        name: state.formName.trim(),
        sequence: Number(state.formCode) || 1,
        adminVerificationRequired: Boolean(state.formRequiresAdminVerification),
        description: state.formCol3 === '—' ? '' : state.formCol3.trim(),
        active: state.formStatus === 'Active',
    });

    const buildCallOutcomePayload = () => ({
        stageId: Number(state.formStageId),
        name: state.formName.trim(),
        active: state.formStatus === 'Active',
    });

    const buildAssignmentSettingPayload = () => ({
        name: state.formName.trim(),
        settingType: String(state.formCol4 || '').trim(),
        value: state.formCol3 === '—' ? '' : state.formCol3.trim(),
        active: state.formStatus === 'Active',
    });

    const buildWhatsappTemplatePayload = () => ({
        name: state.formName.trim(),
        category: String(state.formCol4 || 'MARKETING').trim(),
        language: String(state.formLanguage || 'en').trim(),
        purpose: state.formCol3 === '—' ? '' : state.formCol3.trim(),
        title: state.formDefaultTitle.trim(),
        body: state.formBody.trim(),
        eventDateDefault: state.formEventDateDefault.trim(),
        venueDefault: state.formVenueDefault.trim(),
        ctaDefault: state.formCtaDefault.trim(),
        active: state.formStatus === 'Active',
    });

    const buildEmailTemplatePayload = () => ({
        name: state.formName.trim(),
        category: state.formCol3 === '—' ? '' : state.formCol3.trim(),
        subject: state.formSubject.trim(),
        body: state.formBody.trim(),
        active: state.formStatus === 'Active',
    });

    const buildMajorGroupPayload = () => ({
        name: state.formName.trim(),
        active: state.formStatus === 'Active',
    });

    const buildSchoolTypePayload = () => ({
        name: state.formName.trim(),
        active: state.formStatus === 'Active',
    });

    const setFormField = (patch: Record<string, any>, ...errorKeys: string[]) => {
        const nextErrors = { ...state.formErrors };
        errorKeys.forEach((key) => {
            delete nextErrors[key];
        });
        setState({ ...patch, formErrors: nextErrors });
    };

    const validateMasterForm = (category: MasterCategoryKey): Record<string, string> => {
        const errors: Record<string, string> = {};
        switch (category) {
            case 'institutions':
                if (!state.formCode.trim()) errors.formCode = 'Short Code is required';
                if (!state.formName.trim()) errors.formName = 'Institution Name is required';
                break;
            case 'streams':
                if (!state.formName.trim()) errors.formName = 'Stream Name is required';
                if (!state.formStreamInstitutionIds?.length) {
                    errors.formStreamInstitutionIds = 'Select at least one Institution';
                }
                break;
            case 'degree_levels':
                if (!String(state.formStreamId || '').trim()) errors.formStreamId = 'Stream is required';
                if (!state.formName.trim()) errors.formName = 'Degree Level is required';
                break;
            case 'courses':
                if (!String(state.formCol3 || '').trim()) errors.formCol3 = 'Institution is required';
                if (!String(state.formStreamId || '').trim()) errors.formStreamId = 'Stream is required';
                if (!String(state.formDegreeLevelId || '').trim()) errors.formDegreeLevelId = 'Degree Level is required';
                if (!state.formDegreePrefix.trim()) errors.formDegreePrefix = 'Short Code is required';
                if (!state.formName.trim()) errors.formName = 'Course Name is required';
                break;
            case 'specializations':
                if (!String(state.formCol4 || '').trim()) errors.formCol4 = 'Linked Institution is required';
                if (!String(state.formCol3 || '').trim()) errors.formCol3 = 'Linked Course is required';
                if (!state.formName.trim()) errors.formName = 'Specialization Name is required';
                break;
            case 'qualifications':
                if (!state.formName.trim()) errors.formName = 'Qualification Name is required';
                if (!String(state.formCol4 || '').trim()) errors.formCol4 = 'Level is required';
                break;
            case 'academic_years':
                if (!state.formName.trim()) errors.formName = 'Academic Year is required';
                if (!state.formStartDate) errors.formStartDate = 'Academic Start Date is required';
                if (!state.formEndDate) {
                    errors.formEndDate = 'Academic End Date is required';
                } else if (state.formStartDate && state.formEndDate < state.formStartDate) {
                    errors.formEndDate = 'Academic End Date must be after Academic Start Date';
                }
                break;
            case 'countries':
                if (!state.formName.trim()) errors.formName = 'Country Name is required';
                if (!state.formCode.trim()) errors.formCode = 'Country Code is required';
                break;
            case 'states':
                if (!String(state.formCountryId || '').trim()) errors.formCountryId = 'Country is required';
                if (!state.formName.trim()) errors.formName = 'State Name is required';
                break;
            case 'districts':
                if (!String(state.formCountryId || '').trim()) errors.formCountryId = 'Country is required';
                if (!String(state.formStateId || '').trim()) errors.formStateId = 'State is required';
                if (!state.formName.trim()) errors.formName = 'District Name is required';
                break;
            case 'cities':
                if (!String(state.formCountryId || '').trim()) errors.formCountryId = 'Country is required';
                if (!String(state.formStateId || '').trim()) errors.formStateId = 'State is required';
                if (!String(state.formDistrictId || '').trim()) errors.formDistrictId = 'District is required';
                if (!state.formName.trim()) errors.formName = 'City Name is required';
                break;
            case 'lead_sources':
                if (!state.formName.trim()) errors.formName = 'Source From is required';
                if (!String(state.formCol3 || '').trim()) errors.formCol3 = 'Master Type is required';
                break;
            case 'admission_stages':
                if (!state.formName.trim()) errors.formName = 'Stage Name is required';
                break;
            case 'call_outcomes':
                if (!String(state.formStageId || '').trim()) {
                    errors.formStageId = 'Admission Stage is required';
                }
                if (!state.formName.trim()) errors.formName = 'Call Status is required';
                break;
            case 'staff_settings':
                if (!state.formName.trim()) errors.formName = 'Setting Name is required';
                if (!String(state.formCol4 || '').trim()) errors.formCol4 = 'Setting Type is required';
                if (!state.formCol3.trim()) errors.formCol3 = 'Configured Value is required';
                break;
            case 'whatsapp_templates':
                if (!state.formName.trim()) errors.formName = 'Template Name is required';
                if (!String(state.formCol4 || '').trim()) errors.formCol4 = 'Category is required';
                if (!String(state.formLanguage || '').trim()) errors.formLanguage = 'Language is required';
                if (!state.formBody.trim()) errors.formBody = 'Template Message Body is required';
                break;
            case 'email_templates':
                if (!state.formName.trim()) errors.formName = 'Template Name is required';
                if (!state.formCol3.trim()) errors.formCol3 = 'Category is required';
                if (!state.formSubject.trim()) errors.formSubject = 'Email Subject is required';
                if (isEmptyHtmlBody(state.formBody)) errors.formBody = 'Email Body is required';
                break;
            case 'major_groups':
                if (!state.formName.trim()) errors.formName = 'Major Group Name is required';
                break;
            case 'school_types':
                if (!state.formName.trim()) errors.formName = 'School Type Name is required';
                break;
        }
        return errors;
    };

    const mapMasterApiErrors = (category: MasterCategoryKey, error: any): Record<string, string> => {
        const fieldErrors: Record<string, string> = {};
        const pickMessage = (val: any): string => {
            if (typeof val === 'string') return val.trim();
            if (Array.isArray(val) && val.length > 0) return pickMessage(val[0]);
            if (val && typeof val === 'object' && typeof val.message === 'string') return val.message.trim();
            return '';
        };

        const resolveFieldTarget = (rawKey: string): string | null => {
            const key = String(rawKey || '').toLowerCase();
            if (['code', 'shortcode', 'short_code', 'sequence', 'order'].includes(key)) return 'formCode';
            if (['fullname', 'full_name', 'institutionname', 'institution_name', 'coursename', 'course_name', 'label', 'name'].includes(key)) return 'formName';
            if (['degreename', 'degree_name', 'degreeprefix'].includes(key)) return 'formDegreePrefix';
            // if (['duration'].includes(key)) return 'formDuration';
            if (['startdate', 'start_date'].includes(key)) return 'formStartDate';
            if (['enddate', 'end_date'].includes(key)) return 'formEndDate';
            if (['language'].includes(key)) return 'formLanguage';
            if (['title', 'defaulttitle', 'default_title'].includes(key)) return 'formDefaultTitle';
            if (['subject'].includes(key)) return 'formSubject';
            if (['body', 'message', 'content'].includes(key)) return 'formBody';
            if (['eventdatedefault', 'event_date_default'].includes(key)) return 'formEventDateDefault';
            if (['venuedefault', 'venue_default'].includes(key)) return 'formVenueDefault';
            if (['ctadefault', 'cta_default'].includes(key)) return 'formCtaDefault';
            if (['institutionid', 'institution_id', 'institution'].includes(key)) {
                return category === 'specializations' ? 'formCol4' : 'formCol3';
            }
            if (['institutionids', 'institution_ids', 'institutions'].includes(key)) {
                if (category === 'streams') return 'formStreamInstitutionIds';
            }
            if (['streamid', 'stream_id', 'stream', 'streamname', 'stream_name'].includes(key)) {
                if (category === 'degree_levels' || category === 'courses') {
                    return 'formStreamId';
                }
            }
            if (['degreelevelid', 'degree_level_id'].includes(key)) {
                if (category === 'courses') return 'formDegreeLevelId';
            }
            if (['courseid', 'course_id', 'course'].includes(key)) return 'formCol3';
            if (['category'].includes(key)) {
                return category === 'email_templates' ? 'formCol3' : 'formCol4';
            }
            if (['degreelevel', 'degree_level', 'level', 'settingtype', 'setting_type'].includes(key)) {
                return category === 'courses' ? 'formDegreeLevelId' : 'formCol4';
            }
            if (['countryid', 'country_id', 'country'].includes(key)) {
                if (category === 'states' || category === 'districts' || category === 'cities') {
                    return 'formCountryId';
                }
            }
            if (['stateid', 'state_id', 'state'].includes(key)) {
                if (category === 'districts' || category === 'cities') {
                    return 'formStateId';
                }
            }
            if (['districtid', 'district_id', 'district'].includes(key)) {
                if (category === 'cities') {
                    return 'formDistrictId';
                }
            }
            if (['stageid', 'stage_id', 'stage', 'stagename', 'stage_name'].includes(key)) {
                if (category === 'call_outcomes') {
                    return 'formStageId';
                }
            }
            if (['city', 'cityid', 'city_id', 'campuscity', 'campus_city', 'entrytype', 'entry_type', 'description', 'value', 'purpose'].includes(key)) {
                return 'formCol3';
            }
            return null;
        };

        const normalizeInstitutionErrorMsg = (rawKey: string, msg: string): string => {
            if (category === 'institutions') {
                if (
                    /idx_master_institutions_code/i.test(msg) ||
                    (/23505|duplicate key|unique constraint|already exists/i.test(msg) &&
                        (['code', 'shortcode', 'short_code'].includes(rawKey.toLowerCase()) ||
                            /(?:^|[\W_])code(?:$|[\W_])/i.test(msg)))
                ) {
                    return 'Short Code must be unique. This Short Code already exists.';
                }
                if (
                    /idx_master_institutions_name/i.test(msg) ||
                    (/23505|duplicate key|unique constraint|already exists/i.test(msg) &&
                        (['name', 'fullname', 'full_name', 'institutionname', 'institution_name'].includes(
                            rawKey.toLowerCase()
                        ) ||
                            /(?:^|[\W_])(full_?name|institution_?name|name)(?:$|[\W_])/i.test(msg)))
                ) {
                    return 'Institution Name must be unique. This Institution Name already exists.';
                }
            }
            return msg;
        };

        const assignFieldKey = (rawKey: string, msg: string) => {
            if (!msg) return;
            const target = resolveFieldTarget(rawKey);
            if (target && !fieldErrors[target]) {
                fieldErrors[target] = normalizeInstitutionErrorMsg(rawKey, msg);
            }
        };

        const sources = [error?.errors, error?.fieldErrors, error?.fields, error?.data, error];
        sources.forEach((src) => {
            if (!src || typeof src !== 'object') return;
            if (Array.isArray(src)) {
                src.forEach((entry: any) => {
                    if (entry && typeof entry === 'object') {
                        assignFieldKey(
                            entry.field || entry.path || entry.param || entry.name || '',
                            pickMessage(entry.message || entry.msg || entry.error || '')
                        );
                    }
                });
                return;
            }
            Object.entries(src).forEach(([k, v]) => {
                assignFieldKey(k, pickMessage(v));
            });
        });

        if (Object.keys(fieldErrors).length === 0) {
            const rawMsg =
                typeof error === 'string'
                    ? error.trim()
                    : String(
                        error?.error ||
                        error?.message ||
                        error?.detail ||
                        error?.data?.error ||
                        error?.data?.message ||
                        ''
                    ).trim();
            if (rawMsg) {
                if (
                    category === 'institutions' &&
                    (/idx_master_institutions_code/i.test(rawMsg) ||
                        (/23505|duplicate key|unique constraint|already exists/i.test(rawMsg) &&
                            /(?:^|[\W_])code(?:$|[\W_])/i.test(rawMsg)))
                ) {
                    fieldErrors.formCode = 'Short Code must be unique. This Short Code already exists.';
                } else if (
                    category === 'institutions' &&
                    (/idx_master_institutions_name/i.test(rawMsg) ||
                        (/23505|duplicate key|unique constraint|already exists/i.test(rawMsg) &&
                            /(?:^|[\W_])(full_?name|institution_?name|name)(?:$|[\W_])/i.test(rawMsg)))
                ) {
                    fieldErrors.formName =
                        'Institution Name must be unique. This Institution Name already exists.';
                } else if (/\b(short\s*code|code|sequence|order)\b/i.test(rawMsg)) {
                    fieldErrors.formCode = rawMsg;
                } else if (/\b(degree\s*name|degree\s*prefix)\b/i.test(rawMsg)) {
                    fieldErrors.formDegreePrefix = rawMsg;
                } else if (/\b(start\s*date)\b/i.test(rawMsg)) {
                    fieldErrors.formStartDate = rawMsg;
                } else if (/\b(end\s*date)\b/i.test(rawMsg)) {
                    fieldErrors.formEndDate = rawMsg;
                } else if (/\b(subject)\b/i.test(rawMsg)) {
                    fieldErrors.formSubject = rawMsg;
                } else if (/\b(body|message)\b/i.test(rawMsg)) {
                    fieldErrors.formBody = rawMsg;
                } else if (/\b(language)\b/i.test(rawMsg)) {
                    fieldErrors.formLanguage = rawMsg;
                } else if (/\b(institution)\b/i.test(rawMsg) && category === 'streams') {
                    fieldErrors.formStreamInstitutionIds = rawMsg;
                } else if (
                    /\b(stream)\b/i.test(rawMsg) &&
                    (category === 'degree_levels' || category === 'courses')
                ) {
                    fieldErrors.formStreamId = rawMsg;
                } else if (/\b(degree\s*level|level)\b/i.test(rawMsg) && category === 'courses') {
                    fieldErrors.formDegreeLevelId = rawMsg;
                } else if (/\b(setting\s*type|degree\s*level|level)\b/i.test(rawMsg)) {
                    fieldErrors.formCol4 = rawMsg;
                } else if (/\b(category)\b/i.test(rawMsg)) {
                    fieldErrors[category === 'email_templates' ? 'formCol3' : 'formCol4'] = rawMsg;
                } else if (
                    /\b(country)\b/i.test(rawMsg) &&
                    (category === 'states' || category === 'districts' || category === 'cities')
                ) {
                    fieldErrors.formCountryId = rawMsg;
                } else if (
                    /\b(state)\b/i.test(rawMsg) &&
                    (category === 'districts' || category === 'cities')
                ) {
                    fieldErrors.formStateId = rawMsg;
                } else if (/\b(district)\b/i.test(rawMsg) && category === 'cities') {
                    fieldErrors.formDistrictId = rawMsg;
                } else if (/\b(stage)\b/i.test(rawMsg) && category === 'call_outcomes') {
                    fieldErrors.formStageId = rawMsg;
                } else if (/\b(campus\s*city|city|configured\s*value|value|course)\b/i.test(rawMsg)) {
                    fieldErrors.formCol3 = rawMsg;
                } else if (/\b(institution\s*name|full\s*name|course\s*name|specialization\s*name|qualification\s*name|stage\s*name|setting\s*name|template\s*name|source\s*from|call\s*status|country\s*name|state\s*name|district\s*name|city\s*name|label|name)\b/i.test(rawMsg)) {
                    fieldErrors.formName = rawMsg;
                }
            }
        }
        return fieldErrors;
    };

    const handleSaveForm = async (e: React.FormEvent) => {
        e.preventDefault();
        const category = state.activeCategory;
        const validationErrors = validateMasterForm(category);
        if (Object.keys(validationErrors).length > 0) {
            setState({ formErrors: validationErrors });
            return;
        }

        const MASTER_SAVE_CONFIG: Record<
            MasterCategoryKey,
            {
                buildPayload: () => Record<string, any>;
                create: (payload: any) => Promise<any>;
                update: (payload: any, id: any) => Promise<any>;
                createdMsg: string;
                updatedMsg: string;
                fallbackError: string;
            }
        > = {
            institutions: {
                buildPayload: buildInstitutionPayload,
                create: Models.masters.institute_create,
                update: Models.masters.institute_update,
                createdMsg: 'Institution added',
                updatedMsg: 'Institution updated',
                fallbackError: 'Unable to save institution.',
            },
            streams: {
                buildPayload: buildStreamPayload,
                create: Models.masters.stream_create,
                update: Models.masters.stream_update,
                createdMsg: 'Stream added',
                updatedMsg: 'Stream updated',
                fallbackError: 'Unable to save stream.',
            },
            degree_levels: {
                buildPayload: buildDegreeLevelPayload,
                create: Models.masters.degree_level_create,
                update: Models.masters.degree_level_update,
                createdMsg: 'Degree Level added',
                updatedMsg: 'Degree Level updated',
                fallbackError: 'Unable to save degree level.',
            },
            courses: {
                buildPayload: buildCoursePayload,
                create: Models.masters.course_create,
                update: Models.masters.course_update,
                createdMsg: 'Course added',
                updatedMsg: 'Course updated',
                fallbackError: 'Unable to save course.',
            },
            specializations: {
                buildPayload: buildSpecializationPayload,
                create: Models.masters.specialization_create,
                update: Models.masters.specialization_update,
                createdMsg: 'Specialization added',
                updatedMsg: 'Specialization updated',
                fallbackError: 'Unable to save specialization.',
            },
            qualifications: {
                buildPayload: buildQualificationPayload,
                create: Models.masters.qualification_create,
                update: Models.masters.qualification_update,
                createdMsg: 'Qualification added',
                updatedMsg: 'Qualification updated',
                fallbackError: 'Unable to save qualification.',
            },
            academic_years: {
                buildPayload: buildAcademicYearPayload,
                create: Models.masters.academic_year_create,
                update: Models.masters.academic_year_update,
                createdMsg: 'Academic Year added',
                updatedMsg: 'Academic Year updated',
                fallbackError: 'Unable to save academic year.',
            },
            countries: {
                buildPayload: buildCountryPayload,
                create: Models.masters.country_create,
                update: Models.masters.country_update,
                createdMsg: 'Country added',
                updatedMsg: 'Country updated',
                fallbackError: 'Unable to save country.',
            },
            states: {
                buildPayload: buildStatePayload,
                create: Models.masters.state_create,
                update: Models.masters.state_update,
                createdMsg: 'State added',
                updatedMsg: 'State updated',
                fallbackError: 'Unable to save state.',
            },
            districts: {
                buildPayload: buildDistrictPayload,
                create: Models.masters.district_create,
                update: Models.masters.district_update,
                createdMsg: 'District added',
                updatedMsg: 'District updated',
                fallbackError: 'Unable to save district.',
            },
            cities: {
                buildPayload: buildCityPayload,
                create: Models.masters.city_create,
                update: Models.masters.city_update,
                createdMsg: 'City added',
                updatedMsg: 'City updated',
                fallbackError: 'Unable to save city.',
            },
            lead_sources: {
                buildPayload: buildSourcePayload,
                create: Models.masters.source_create,
                update: Models.masters.source_update,
                createdMsg: 'Lead Source added',
                updatedMsg: 'Lead Source updated',
                fallbackError: 'Unable to save lead source.',
            },
            admission_stages: {
                buildPayload: buildStagePayload,
                create: Models.masters.stage_create,
                update: Models.masters.stage_update,
                createdMsg: 'Admission Stage added',
                updatedMsg: 'Admission Stage updated',
                fallbackError: 'Unable to save admission stage.',
            },
            call_outcomes: {
                buildPayload: buildCallOutcomePayload,
                create: Models.masters.stage_status_create,
                update: Models.masters.stage_status_update,
                createdMsg: 'Call Status added',
                updatedMsg: 'Call Status updated',
                fallbackError: 'Unable to save call status.',
            },
            staff_settings: {
                buildPayload: buildAssignmentSettingPayload,
                create: Models.masters.assignment_setting_create,
                update: Models.masters.assignment_setting_update,
                createdMsg: 'Assignment Setting added',
                updatedMsg: 'Assignment Setting updated',
                fallbackError: 'Unable to save assignment setting.',
            },
            whatsapp_templates: {
                buildPayload: buildWhatsappTemplatePayload,
                create: Models.masters.whatsapp_template_create,
                update: Models.masters.whatsapp_template_update,
                createdMsg: 'WhatsApp Template added',
                updatedMsg: 'WhatsApp Template updated',
                fallbackError: 'Unable to save WhatsApp template.',
            },
            email_templates: {
                buildPayload: buildEmailTemplatePayload,
                create: Models.masters.email_template_create,
                update: Models.masters.email_template_update,
                createdMsg: 'Email Template added',
                updatedMsg: 'Email Template updated',
                fallbackError: 'Unable to save email template.',
            },
            major_groups: {
                buildPayload: buildMajorGroupPayload,
                create: Models.masters.parent_group_create,
                update: Models.masters.parent_group_update,
                createdMsg: 'Major Group added',
                updatedMsg: 'Major Group updated',
                fallbackError: 'Unable to save major group.',
            },
            school_types: {
                buildPayload: buildSchoolTypePayload,
                create: Models.masters.school_type_create,
                update: Models.masters.school_type_update,
                createdMsg: 'School Type added',
                updatedMsg: 'School Type updated',
                fallbackError: 'Unable to save school type.',
            },
        };

        const saveCfg = MASTER_SAVE_CONFIG[category];
        try {
            setState({ isSavingMaster: true, formErrors: {} });
            const payload = saveCfg.buildPayload();
            if (state.editingRecord?.id) {
                await saveCfg.update(payload, state.editingRecord.id);
                Success(saveCfg.updatedMsg);
            } else {
                await saveCfg.create(payload);
                Success(saveCfg.createdMsg);
            }
            setState({
                isOpenFormModal: false,
                editingRecord: null,
                formErrors: {},
                isSavingMaster: false,
            });
            await loadActiveCategoryData(category);
        } catch (error) {
            console.log(`${category} save error:`, error);
            const apiFieldErrors = mapMasterApiErrors(category, error);
            if (Object.keys(apiFieldErrors).length > 0) {
                setState({ formErrors: apiFieldErrors, isSavingMaster: false });
                const firstFieldError = Object.values(apiFieldErrors)[0];
                if (firstFieldError) {
                    Failure(firstFieldError);
                }
            } else {
                Failure(typeof error === 'string' ? error : saveCfg.fallbackError);
                setState({ isSavingMaster: false });
            }
        }
    };

    const handleToggleStatus = (row: MasterRecord) => {
        const nextStatus = row.status === 'Active' ? 'Inactive' : 'Active';
        const actionWord = nextStatus === 'Active' ? 'Activate' : 'Deactivate';
        setState({ openMenuId: null, menuPos: null });
        confirmAction({
            title: `${actionWord} "${row.name}"?`,
            text: `Are you sure you want to ${actionWord.toLowerCase()} this record?`,
            confirmButtonText: `Yes, ${actionWord}`,
            onConfirm: async () => {
                try {
                    if (state.activeCategory === 'institutions') {
                        await Models.masters.institute_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('institutions');
                        return;
                    }
                    if (state.activeCategory === 'streams') {
                        await Models.masters.stream_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('streams');
                        return;
                    }
                    if (state.activeCategory === 'degree_levels') {
                        await Models.masters.degree_level_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('degree_levels');
                        return;
                    }
                    if (state.activeCategory === 'courses') {
                        await Models.masters.course_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('courses');
                        return;
                    }
                    if (state.activeCategory === 'specializations') {
                        await Models.masters.specialization_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('specializations');
                        return;
                    }
                    if (state.activeCategory === 'qualifications') {
                        await Models.masters.qualification_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('qualifications');
                        return;
                    }
                    if (state.activeCategory === 'academic_years') {
                        await Models.masters.academic_year_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('academic_years');
                        return;
                    }
                    if (state.activeCategory === 'countries') {
                        await Models.masters.country_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('countries');
                        return;
                    }
                    if (state.activeCategory === 'states') {
                        await Models.masters.state_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('states');
                        return;
                    }
                    if (state.activeCategory === 'districts') {
                        await Models.masters.district_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('districts');
                        return;
                    }
                    if (state.activeCategory === 'cities') {
                        await Models.masters.city_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('cities');
                        return;
                    }
                    if (state.activeCategory === 'lead_sources') {
                        await Models.masters.source_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('lead_sources');
                        return;
                    }
                    if (state.activeCategory === 'admission_stages') {
                        await Models.masters.stage_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('admission_stages');
                        return;
                    }
                    if (state.activeCategory === 'call_outcomes') {
                        await Models.masters.stage_status_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('call_outcomes');
                        return;
                    }
                    if (state.activeCategory === 'staff_settings') {
                        await Models.masters.assignment_setting_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('staff_settings');
                        return;
                    }
                    if (state.activeCategory === 'whatsapp_templates') {
                        await Models.masters.whatsapp_template_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('whatsapp_templates');
                        return;
                    }
                    if (state.activeCategory === 'email_templates') {
                        await Models.masters.email_template_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('email_templates');
                        return;
                    }
                    if (state.activeCategory === 'major_groups') {
                        await Models.masters.parent_group_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('major_groups');
                        return;
                    }
                    if (state.activeCategory === 'school_types') {
                        await Models.masters.school_type_toggle_active(row.id);
                        Success(`${row.name} marked ${nextStatus}`);
                        await loadActiveCategoryData('school_types');
                        return;
                    }
                    setState({
                        recordsByCategory: {
                            ...recordsByCategoryRef.current,
                            [state.activeCategory]: categoryRows.map((r) =>
                                r.id === row.id ? { ...r, status: nextStatus } : r
                            ),
                        },
                    });
                    Success(`${row.name} marked ${nextStatus}`);
                } catch (error) {
                    console.log('toggle status error:', error);
                    Failure(typeof error === 'string' ? error : 'Unable to update status.');
                }
            },
        });
    };

    const handleDeleteRecord = (row: MasterRecord) => {
        setState({ openMenuId: null, menuPos: null });
        confirmAction({
            title: `Delete "${row.name}"?`,
            text: 'This action cannot be undone.',
            confirmButtonText: 'Yes, Delete',
            onConfirm: async () => {
                try {
                    if (state.activeCategory === 'institutions') {
                        await Models.masters.institute_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('institutions');
                        return;
                    }
                    if (state.activeCategory === 'streams') {
                        await Models.masters.stream_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('streams');
                        return;
                    }
                    if (state.activeCategory === 'degree_levels') {
                        await Models.masters.degree_level_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('degree_levels');
                        return;
                    }
                    if (state.activeCategory === 'courses') {
                        await Models.masters.course_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('courses');
                        return;
                    }
                    if (state.activeCategory === 'specializations') {
                        await Models.masters.specialization_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('specializations');
                        return;
                    }
                    if (state.activeCategory === 'qualifications') {
                        await Models.masters.qualification_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('qualifications');
                        return;
                    }
                    if (state.activeCategory === 'academic_years') {
                        await Models.masters.academic_year_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('academic_years');
                        return;
                    }
                    if (state.activeCategory === 'countries') {
                        await Models.masters.country_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('countries');
                        return;
                    }
                    if (state.activeCategory === 'states') {
                        await Models.masters.state_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('states');
                        return;
                    }
                    if (state.activeCategory === 'districts') {
                        await Models.masters.district_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('districts');
                        return;
                    }
                    if (state.activeCategory === 'cities') {
                        await Models.masters.city_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('cities');
                        return;
                    }
                    if (state.activeCategory === 'lead_sources') {
                        await Models.masters.source_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('lead_sources');
                        return;
                    }
                    if (state.activeCategory === 'admission_stages') {
                        await Models.masters.stage_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('admission_stages');
                        return;
                    }
                    if (state.activeCategory === 'call_outcomes') {
                        await Models.masters.stage_status_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('call_outcomes');
                        return;
                    }
                    if (state.activeCategory === 'staff_settings') {
                        await Models.masters.assignment_setting_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('staff_settings');
                        return;
                    }
                    if (state.activeCategory === 'whatsapp_templates') {
                        await Models.masters.whatsapp_template_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('whatsapp_templates');
                        return;
                    }
                    if (state.activeCategory === 'email_templates') {
                        await Models.masters.email_template_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('email_templates');
                        return;
                    }
                    if (state.activeCategory === 'major_groups') {
                        await Models.masters.parent_group_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('major_groups');
                        return;
                    }
                    if (state.activeCategory === 'school_types') {
                        await Models.masters.school_type_delete(row.id);
                        Success(`${row.name} removed`);
                        await loadActiveCategoryData('school_types');
                        return;
                    }
                    setState({
                        recordsByCategory: {
                            ...recordsByCategoryRef.current,
                            [state.activeCategory]: categoryRows.filter((r) => r.id !== row.id),
                        },
                    });
                    Success(`${row.name} removed`);
                } catch (error) {
                    console.log('delete error:', error);
                    Failure(typeof error === 'string' ? error : 'Unable to delete record.');
                }
            },
        });
    };

    const openViewMaster = async (row: MasterRecord) => {
        setState({ viewingRecord: row, openMenuId: null, menuPos: null });
        // Institutions and school types have no details API — show list row only
        if (state.activeCategory === 'institutions' || state.activeCategory === 'school_types' || !row.id) return;
        try {
            if (state.activeCategory === 'streams') {
                const res: any = await Models.masters.stream_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiStream(detail) });
                return;
            }
            if (state.activeCategory === 'degree_levels') {
                const res: any = await Models.masters.degree_level_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiDegreeLevel(detail) });
                return;
            }
            if (state.activeCategory === 'courses') {
                const res: any = await Models.masters.course_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiCourse(detail) });
                return;
            }
            if (state.activeCategory === 'specializations') {
                const res: any = await Models.masters.specialization_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiSpecialization(detail) });
                return;
            }
            if (state.activeCategory === 'qualifications') {
                const res: any = await Models.masters.qualification_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiQualification(detail) });
                return;
            }
            if (state.activeCategory === 'academic_years') {
                const res: any = await Models.masters.academic_year_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiAcademicYear(detail) });
                return;
            }
            if (state.activeCategory === 'countries') {
                const res: any = await Models.masters.country_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiCountry(detail) });
                return;
            }
            if (state.activeCategory === 'states') {
                const res: any = await Models.masters.state_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiState(detail) });
                return;
            }
            if (state.activeCategory === 'districts') {
                const res: any = await Models.masters.district_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiDistrict(detail) });
                return;
            }
            if (state.activeCategory === 'cities') {
                const res: any = await Models.masters.city_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiCity(detail) });
                return;
            }
            if (state.activeCategory === 'lead_sources') {
                const res: any = await Models.masters.source_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiSource(detail) });
                return;
            }
            if (state.activeCategory === 'admission_stages') {
                const res: any = await Models.masters.stage_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiStage(detail) });
                return;
            }
            if (state.activeCategory === 'call_outcomes') {
                const res: any = await Models.masters.stage_status_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiCallOutcome(detail) });
                return;
            }
            if (state.activeCategory === 'staff_settings') {
                const res: any = await Models.masters.assignment_setting_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiAssignmentSetting(detail) });
                return;
            }
            if (state.activeCategory === 'whatsapp_templates') {
                const res: any = await Models.masters.whatsapp_template_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiWhatsappTemplate(detail) });
                return;
            }
            if (state.activeCategory === 'email_templates') {
                const res: any = await Models.masters.email_template_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiEmailTemplate(detail) });
                return;
            }
            if (state.activeCategory === 'major_groups') {
                const res: any = await Models.masters.parent_group_details(row.id);
                const detail = res?.data ?? res;
                if (detail) setState({ viewingRecord: mapApiMajorGroup(detail) });
            }
        } catch (error) {
            console.log('master details error:', error);
        }
    };

    const statusBadge = (status: 'Active' | 'Inactive') => (
        <span
            className={`inline-flex items-center rounded border px-2 py-0.5 text-[12px] font-medium ${status === 'Active'
                ? 'border-[#cce5d5] bg-[#eaf5ed] text-dgreen'
                : 'border-[#e2e8f0] bg-[#f8fafc] text-secondary dark:border-gray-700 dark:bg-gray-800'
                }`}
        >
            {status}
        </span>
    );

    const isWhatsappTemplateTab = state.activeCategory === 'whatsapp_templates';

    const actionsColumn = {
        accessor: 'actions',
        title: 'Actions',
        titleClassName: '!text-center',
        textAlignment: 'center' as const,
        width: isWhatsappTemplateTab ? 96 : 196,
        render: (row: MasterRecord) => {
            const menuOpen = state.openMenuId === row.id;
            return (
                <div
                    className="relative flex items-center justify-center gap-1.5 whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                >
                    <button
                        type="button"
                        className="btn-sm-outline"
                        onClick={() => openViewMaster(row)}
                    >
                        <Eye />
                        <span>View</span>
                    </button>
                    {!isWhatsappTemplateTab && (
                        <>
                            <button
                                type="button"
                                className="btn-sm-outline"
                                onClick={() => openEditModal(row)}
                            >
                                <Pencil />
                                <span>Edit</span>
                            </button>
                            <button
                                type="button"
                                className="btn-icon shrink-0"
                                aria-label="More actions"
                                onClick={(e) => {
                                    if (menuOpen) {
                                        setState({ openMenuId: null, menuPos: null });
                                        return;
                                    }
                                    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                                    const menuHeight = 100;
                                    const openUp = rect.bottom + menuHeight > window.innerHeight - 12;
                                    setState({
                                        openMenuId: row.id,
                                        menuPos: {
                                            top: openUp ? rect.top - 6 : rect.bottom + 6,
                                            left: Math.max(8, rect.right - 176),
                                            openUp,
                                        },
                                    });
                                }}
                            >
                                <MoreHorizontal />
                            </button>
                        </>
                    )}
                </div>
            );
        },
    };

    const columns =
        state.activeCategory === 'streams'
            ? [
                {
                    accessor: 'name',
                    title: 'Stream Name',
                    render: (row: MasterRecord) => (
                        <button
                            type="button"
                            onClick={() => openViewMaster(row)}
                            className="text-left text-[13px] font-medium leading-snug text-primary hover:text-dgreen dark:text-white"
                        >
                            {row.name}
                        </button>
                    ),
                },
                {
                    accessor: 'col3',
                    title: 'Institutions',
                    render: (row: MasterRecord) => (
                        <span className="text-[13px] leading-snug text-secondary">
                            {getStreamInstitutionsDisplay(row)}
                        </span>
                    ),
                },
                {
                    accessor: 'status',
                    title: 'Status',
                    render: (row: MasterRecord) => statusBadge(row.status),
                },
                actionsColumn,
            ]
            : state.activeCategory === 'degree_levels'
                ? [
                    {
                        accessor: 'name',
                        title: 'Degree Level',
                        render: (row: MasterRecord) => (
                            <button
                                type="button"
                                onClick={() => openViewMaster(row)}
                                className="text-left text-[13px] font-medium leading-snug text-primary hover:text-dgreen dark:text-white"
                            >
                                {row.name}
                            </button>
                        ),
                    },
                    {
                        accessor: 'streamName',
                        title: 'Stream',
                        render: (row: MasterRecord) => (
                            <span className="text-[13px] text-secondary">
                                {row.streamName || getStreamDisplay(row.streamId || row.col3)}
                            </span>
                        ),
                    },
                    {
                        accessor: 'status',
                        title: 'Status',
                        render: (row: MasterRecord) => statusBadge(row.status),
                    },
                    actionsColumn,
                ]
                : state.activeCategory === 'courses'
                    ? [
                        {
                            accessor: 'name',
                            title: 'Course Name',
                            render: (row: MasterRecord) => (
                                <button
                                    type="button"
                                    onClick={() => openViewMaster(row)}
                                    className="text-left text-[13px] font-medium leading-snug text-primary hover:text-dgreen dark:text-white"
                                >
                                    {row.name}
                                </button>
                            ),
                        },
                        {
                            accessor: 'degreePrefix',
                            title: 'Short Code',
                            render: (row: MasterRecord) => (
                                <span className="font-mono text-[13px] font-semibold text-dgreen">
                                    {row.degreePrefix || '—'}
                                </span>
                            ),
                        },
                        {
                            accessor: 'streamName',
                            title: 'Stream',
                            render: (row: MasterRecord) => (
                                <span className="text-[13px] text-secondary">
                                    {row.streamName || getStreamDisplay(row.streamId)}
                                </span>
                            ),
                        },
                        {
                            accessor: 'degreeLevelName',
                            title: 'Degree Level',
                            render: (row: MasterRecord) => (
                                <span className="text-[13px] text-secondary">
                                    {row.degreeLevelName || getDegreeLevelDisplay(row.degreeLevelId || row.col4)}
                                </span>
                            ),
                        },
                        {
                            accessor: 'col3',
                            title: 'College',
                            render: (row: MasterRecord) => (
                                <span className="text-[13px] text-secondary">
                                    {getInstitutionDisplay(row.institutionId || row.col3)}
                                </span>
                            ),
                        },
                        {
                            accessor: 'status',
                            title: 'Status',
                            render: (row: MasterRecord) => statusBadge(row.status),
                        },
                        actionsColumn,
                    ]
                    : state.activeCategory === 'specializations'
                        ? [
                            {
                                accessor: 'name',
                                title: 'Specialization',
                                render: (row: MasterRecord) => (
                                    <button
                                        type="button"
                                        onClick={() => openViewMaster(row)}
                                        className="text-left text-[13px] font-medium leading-snug text-primary hover:text-dgreen dark:text-white"
                                    >
                                        {row.name}
                                    </button>
                                ),
                            },
                            {
                                accessor: 'col3',
                                title: 'Linked Course',
                                render: (row: MasterRecord) => (
                                    <span className="text-[13px] leading-snug text-secondary">{row.col3}</span>
                                ),
                            },
                            {
                                accessor: 'col4',
                                title: 'Institution',
                                render: (row: MasterRecord) => (
                                    <span className="text-[13px] text-secondary">
                                        {getInstitutionDisplay(row.institutionId || row.col4 || '')}
                                    </span>
                                ),
                            },
                            {
                                accessor: 'status',
                                title: 'Status',
                                render: (row: MasterRecord) => statusBadge(row.status),
                            },
                            actionsColumn,
                        ]
                        : state.activeCategory === 'qualifications'
                            ? [
                                {
                                    accessor: 'name',
                                    title: 'Qualification',
                                    render: (row: MasterRecord) => (
                                        <button
                                            type="button"
                                            onClick={() => openViewMaster(row)}
                                            className="text-left text-[13px] font-medium text-primary hover:text-dgreen dark:text-white"
                                        >
                                            {row.name}
                                        </button>
                                    ),
                                },
                                {
                                    accessor: 'col3',
                                    title: 'Level',
                                    render: (row: MasterRecord) => (
                                        <span className="text-[13px] text-secondary">{row.col3}</span>
                                    ),
                                },
                                {
                                    accessor: 'status',
                                    title: 'Status',
                                    render: (row: MasterRecord) => statusBadge(row.status),
                                },
                                actionsColumn,
                            ]
                            : state.activeCategory === 'academic_years'
                                ? [
                                    {
                                        accessor: 'name',
                                        title: 'Academic Year',
                                        render: (row: MasterRecord) => (
                                            <button
                                                type="button"
                                                onClick={() => openViewMaster(row)}
                                                className="whitespace-nowrap text-left text-[13px] font-semibold text-primary hover:text-dgreen dark:text-white"
                                            >
                                                {row.name}
                                            </button>
                                        ),
                                    },
                                    {
                                        accessor: 'startDate',
                                        title: 'Academic Dates',
                                        render: (row: MasterRecord) => (
                                            <span className="whitespace-nowrap font-mono text-[13px] text-secondary">
                                                {row.startDate && row.endDate ? `${row.startDate} to ${row.endDate}` : '—'}
                                            </span>
                                        ),
                                    },
                                    {
                                        accessor: 'col3',
                                        title: 'Academic Note',
                                        render: (row: MasterRecord) => (
                                            <span className="text-[13px] leading-snug text-secondary">{row.col3}</span>
                                        ),
                                    },
                                    {
                                        accessor: 'status',
                                        title: 'Status',
                                        render: (row: MasterRecord) => statusBadge(row.status),
                                    },
                                    actionsColumn,
                                ]
                                : state.activeCategory === 'countries'
                                    ? [
                                        {
                                            accessor: 'name',
                                            title: 'Country Name',
                                            render: (row: MasterRecord) => (
                                                <button
                                                    type="button"
                                                    onClick={() => openViewMaster(row)}
                                                    className="text-left text-[13px] font-medium text-primary hover:text-dgreen dark:text-white"
                                                >
                                                    {row.name}
                                                </button>
                                            ),
                                        },
                                        {
                                            accessor: 'code',
                                            title: 'Country Code',
                                            render: (row: MasterRecord) => (
                                                <span className="font-mono text-[13px] font-semibold text-dgreen">
                                                    {row.code || '—'}
                                                </span>
                                            ),
                                        },
                                        {
                                            accessor: 'status',
                                            title: 'Status',
                                            render: (row: MasterRecord) => statusBadge(row.status),
                                        },
                                        actionsColumn,
                                    ]
                                    : state.activeCategory === 'states'
                                        ? [
                                            {
                                                accessor: 'name',
                                                title: 'State Name',
                                                render: (row: MasterRecord) => (
                                                    <button
                                                        type="button"
                                                        onClick={() => openViewMaster(row)}
                                                        className="text-left text-[13px] font-medium text-primary hover:text-dgreen dark:text-white"
                                                    >
                                                        {row.name}
                                                    </button>
                                                ),
                                            },
                                            {
                                                accessor: 'countryName',
                                                title: 'Country',
                                                render: (row: MasterRecord) => (
                                                    <span className="text-[13px] text-secondary">
                                                        {row.countryName || getCountryDisplay(row.countryId || row.col3)}
                                                    </span>
                                                ),
                                            },
                                            {
                                                accessor: 'status',
                                                title: 'Status',
                                                render: (row: MasterRecord) => statusBadge(row.status),
                                            },
                                            actionsColumn,
                                        ]
                                        : state.activeCategory === 'districts'
                                            ? [
                                                {
                                                    accessor: 'name',
                                                    title: 'District Name',
                                                    render: (row: MasterRecord) => (
                                                        <button
                                                            type="button"
                                                            onClick={() => openViewMaster(row)}
                                                            className="text-left text-[13px] font-medium text-primary hover:text-dgreen dark:text-white"
                                                        >
                                                            {row.name}
                                                        </button>
                                                    ),
                                                },
                                                {
                                                    accessor: 'stateName',
                                                    title: 'State',
                                                    render: (row: MasterRecord) => (
                                                        <span className="text-[13px] text-secondary">
                                                            {row.stateName || getStateDisplay(row.stateId || row.col3)}
                                                        </span>
                                                    ),
                                                },
                                                {
                                                    accessor: 'countryName',
                                                    title: 'Country',
                                                    render: (row: MasterRecord) => (
                                                        <span className="text-[13px] text-secondary">
                                                            {row.countryName ||
                                                                getCountryDisplay(
                                                                    row.countryId ||
                                                                    (row.stateId
                                                                        ? stateRecords.find((s) => s.id === row.stateId)?.countryId
                                                                        : '') ||
                                                                    row.col4
                                                                )}
                                                        </span>
                                                    ),
                                                },
                                                {
                                                    accessor: 'status',
                                                    title: 'Status',
                                                    render: (row: MasterRecord) => statusBadge(row.status),
                                                },
                                                actionsColumn,
                                            ]
                                            : state.activeCategory === 'cities'
                                                ? [
                                                    {
                                                        accessor: 'name',
                                                        title: 'City',
                                                        render: (row: MasterRecord) => (
                                                            <button
                                                                type="button"
                                                                onClick={() => openViewMaster(row)}
                                                                className="text-left text-[13px] font-medium text-primary hover:text-dgreen dark:text-white"
                                                            >
                                                                {row.name}
                                                            </button>
                                                        ),
                                                    },
                                                    {
                                                        accessor: 'districtName',
                                                        title: 'District',
                                                        render: (row: MasterRecord) => (
                                                            <span className="text-[13px] text-secondary">
                                                                {row.districtName || getDistrictDisplay(row.districtId)}
                                                            </span>
                                                        ),
                                                    },
                                                    {
                                                        accessor: 'stateName',
                                                        title: 'State',
                                                        render: (row: MasterRecord) => (
                                                            <span className="text-[13px] text-secondary">
                                                                {row.stateName ||
                                                                    getStateDisplay(
                                                                        row.stateId ||
                                                                        (row.districtId
                                                                            ? districtRecords.find((d) => d.id === row.districtId)?.stateId
                                                                            : '')
                                                                    )}
                                                            </span>
                                                        ),
                                                    },
                                                    {
                                                        accessor: 'countryName',
                                                        title: 'Country',
                                                        render: (row: MasterRecord) => (
                                                            <span className="text-[13px] text-secondary">
                                                                {row.countryName ||
                                                                    getCountryDisplay(
                                                                        row.countryId ||
                                                                        (row.stateId
                                                                            ? stateRecords.find((s) => s.id === row.stateId)?.countryId
                                                                            : '')
                                                                    )}
                                                            </span>
                                                        ),
                                                    },
                                                    {
                                                        accessor: 'status',
                                                        title: 'Status',
                                                        render: (row: MasterRecord) => statusBadge(row.status),
                                                    },
                                                    actionsColumn,
                                                ]
                                                : state.activeCategory === 'lead_sources'
                                                    ? [
                                                        {
                                                            accessor: 'name',
                                                            title: 'Source / Reference Name',
                                                            render: (row: MasterRecord) => (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openViewMaster(row)}
                                                                    className="text-left text-[13px] font-medium text-primary hover:text-dgreen dark:text-white"
                                                                >
                                                                    {row.name}
                                                                </button>
                                                            ),
                                                        },
                                                        {
                                                            accessor: 'col3',
                                                            title: 'Category Type',
                                                            render: (row: MasterRecord) => (
                                                                <span className="text-[13px] text-secondary">{row.col3}</span>
                                                            ),
                                                        },
                                                        {
                                                            accessor: 'requiresReferrer',
                                                            title: 'Captures Referrer Details',
                                                            render: (row: MasterRecord) => (
                                                                <span className="text-[13px] text-secondary">
                                                                    {row.requiresReferrer ? 'Yes (Referrer info)' : 'No'}
                                                                </span>
                                                            ),
                                                        },
                                                        {
                                                            accessor: 'status',
                                                            title: 'Status',
                                                            render: (row: MasterRecord) => statusBadge(row.status),
                                                        },
                                                        actionsColumn,
                                                    ]
                                                    : state.activeCategory === 'admission_stages'
                                                        ? [
                                                            {
                                                                accessor: 'name',
                                                                title: 'Admission Stage',
                                                                render: (row: MasterRecord) => (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openViewMaster(row)}
                                                                        className="text-left text-[13px] font-semibold text-primary hover:text-dgreen dark:text-white"
                                                                    >
                                                                        {row.name}
                                                                    </button>
                                                                ),
                                                            },
                                                            {
                                                                accessor: 'col3',
                                                                title: 'Rule / Description',
                                                                render: (row: MasterRecord) => (
                                                                    <span className="text-[13px] leading-snug text-secondary">{row.col3}</span>
                                                                ),
                                                            },
                                                            {
                                                                accessor: 'status',
                                                                title: 'Status',
                                                                render: (row: MasterRecord) => statusBadge(row.status),
                                                            },
                                                            actionsColumn,
                                                        ]
                                                        : state.activeCategory === 'call_outcomes'
                                                            ? [
                                                                {
                                                                    accessor: 'name',
                                                                    title: 'Call Status',
                                                                    render: (row: MasterRecord) => (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => openViewMaster(row)}
                                                                            className="text-left text-[13px] font-medium text-primary hover:text-dgreen dark:text-white"
                                                                        >
                                                                            {row.name}
                                                                        </button>
                                                                    ),
                                                                },
                                                                {
                                                                    accessor: 'stageName',
                                                                    title: 'Admission Stage',
                                                                    render: (row: MasterRecord) => (
                                                                        <span className="text-[13px] text-secondary">
                                                                            {row.stageName || getStageDisplay(row.stageId)}
                                                                        </span>
                                                                    ),
                                                                },
                                                                {
                                                                    accessor: 'status',
                                                                    title: 'Status',
                                                                    render: (row: MasterRecord) => statusBadge(row.status),
                                                                },
                                                                actionsColumn,
                                                            ]
                                                            : state.activeCategory === 'staff_settings'
                                                                ? [
                                                                    {
                                                                        accessor: 'name',
                                                                        title: 'Setting Name',
                                                                        render: (row: MasterRecord) => (
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => openViewMaster(row)}
                                                                                className="text-left text-[13px] font-medium leading-snug text-primary hover:text-dgreen dark:text-white"
                                                                            >
                                                                                {row.name}
                                                                            </button>
                                                                        ),
                                                                    },
                                                                    {
                                                                        accessor: 'col4',
                                                                        title: 'Category',
                                                                        render: (row: MasterRecord) => (
                                                                            <span className="text-[13px] text-secondary">{row.col4 || '—'}</span>
                                                                        ),
                                                                    },
                                                                    {
                                                                        accessor: 'col3',
                                                                        title: 'Configured Rule',
                                                                        render: (row: MasterRecord) => (
                                                                            <span className="text-[13px] leading-snug text-secondary">{row.col3}</span>
                                                                        ),
                                                                    },
                                                                    {
                                                                        accessor: 'status',
                                                                        title: 'Status',
                                                                        render: (row: MasterRecord) => statusBadge(row.status),
                                                                    },
                                                                    actionsColumn,
                                                                ]
                                                                : state.activeCategory === 'whatsapp_templates'
                                                                    ? [
                                                                        {
                                                                            accessor: 'name',
                                                                            title: 'Template Name',
                                                                            render: (row: MasterRecord) => (
                                                                                <div className="max-w-[260px]">
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => openViewMaster(row)}
                                                                                        className="text-left text-[13px] font-semibold text-primary hover:text-dgreen dark:text-white"
                                                                                    >
                                                                                        {row.name}
                                                                                    </button>
                                                                                    {row.body && (
                                                                                        <div className="mt-0.5 truncate text-[12px] text-secondary">
                                                                                            {row.body}
                                                                                        </div>
                                                                                    )}
                                                                                </div>
                                                                            ),
                                                                        },
                                                                        {
                                                                            accessor: 'col3',
                                                                            title: 'Purpose',
                                                                            render: (row: MasterRecord) => (
                                                                                <span className="text-[13px] leading-snug text-secondary">{row.col3}</span>
                                                                            ),
                                                                        },
                                                                        {
                                                                            accessor: 'isApproved',
                                                                            title: 'Approval',
                                                                            render: (row: MasterRecord) => (
                                                                                <span
                                                                                    className={`text-[13px] font-medium ${row.isApproved !== false ? 'text-dgreen' : 'text-amber-600'
                                                                                        }`}
                                                                                >
                                                                                    {row.isApproved !== false ? 'Approved' : 'Pending'}
                                                                                </span>
                                                                            ),
                                                                        },
                                                                        {
                                                                            accessor: 'status',
                                                                            title: 'Status',
                                                                            render: (row: MasterRecord) => statusBadge(row.status),
                                                                        },
                                                                        actionsColumn,
                                                                    ]
                                                                    : state.activeCategory === 'email_templates'
                                                                        ? [
                                                                            {
                                                                                accessor: 'name',
                                                                                title: 'Template Name',
                                                                                render: (row: MasterRecord) => (
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => openViewMaster(row)}
                                                                                        className="text-left text-[13px] font-medium leading-snug text-primary hover:text-dgreen dark:text-white"
                                                                                    >
                                                                                        {row.name}
                                                                                    </button>
                                                                                ),
                                                                            },
                                                                            {
                                                                                accessor: 'col3',
                                                                                title: 'Category',
                                                                                render: (row: MasterRecord) => (
                                                                                    <span className="text-[13px] text-secondary">{row.col3}</span>
                                                                                ),
                                                                            },
                                                                            {
                                                                                accessor: 'subject',
                                                                                title: 'Subject Line',
                                                                                render: (row: MasterRecord) => (
                                                                                    <div className="max-w-[260px] truncate text-[13px] text-primary dark:text-gray-200">
                                                                                        {row.subject || '—'}
                                                                                    </div>
                                                                                ),
                                                                            },
                                                                            {
                                                                                accessor: 'status',
                                                                                title: 'Status',
                                                                                render: (row: MasterRecord) => statusBadge(row.status),
                                                                            },
                                                                            actionsColumn,
                                                                        ]
                                                                        : state.activeCategory === 'major_groups'
                                                                            ? [
                                                                                {
                                                                                    accessor: 'name',
                                                                                    title: 'Major Group Name',
                                                                                    render: (row: MasterRecord) => (
                                                                                        <button
                                                                                            type="button"
                                                                                            onClick={() => openViewMaster(row)}
                                                                                            className="text-left text-[13px] font-medium text-primary hover:text-dgreen dark:text-white"
                                                                                        >
                                                                                            {row.name}
                                                                                        </button>
                                                                                    ),
                                                                                },
                                                                                {
                                                                                    accessor: 'status',
                                                                                    title: 'Status',
                                                                                    render: (row: MasterRecord) => statusBadge(row.status),
                                                                                },
                                                                                actionsColumn,
                                                                            ]
                                                                            : state.activeCategory === 'school_types'
                                                                                ? [
                                                                                    {
                                                                                        accessor: 'name',
                                                                                        title: 'School Type Name',
                                                                                        render: (row: MasterRecord) => (
                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={() => openViewMaster(row)}
                                                                                                className="text-left text-[13px] font-medium text-primary hover:text-dgreen dark:text-white"
                                                                                            >
                                                                                                {row.name}
                                                                                            </button>
                                                                                        ),
                                                                                    },
                                                                                    {
                                                                                        accessor: 'status',
                                                                                        title: 'Status',
                                                                                        render: (row: MasterRecord) => statusBadge(row.status),
                                                                                    },
                                                                                    actionsColumn,
                                                                                ]
                                                                                : [
                                                                            {
                                                                                accessor: 'code',
                                                                                title: activeConfig.codeLabel,
                                                                                render: (row: MasterRecord) => (
                                                                                    <span className="font-mono text-[13px] font-semibold text-dgreen">{row.code}</span>
                                                                                ),
                                                                            },
                                                                            {
                                                                                accessor: 'name',
                                                                                title: activeConfig.nameLabel,
                                                                                render: (row: MasterRecord) => (
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => openViewMaster(row)}
                                                                                        className="text-left text-[13px] font-medium text-primary hover:text-dgreen dark:text-white"
                                                                                    >
                                                                                        {row.fullName || row.name}
                                                                                    </button>
                                                                                ),
                                                                            },
                                                                            ...(state.activeCategory !== 'institutions'
                                                                                ? [
                                                                                    {
                                                                                        accessor: 'col3',
                                                                                        title: activeConfig.col3Label,
                                                                                        render: (row: MasterRecord) => (
                                                                                            <span className="text-[13px] text-secondary">{row.col3}</span>
                                                                                        ),
                                                                                    },
                                                                                ]
                                                                                : []),
                                                                            {
                                                                                accessor: 'status',
                                                                                title: 'Status',
                                                                                render: (row: MasterRecord) => statusBadge(row.status),
                                                                            },
                                                                            actionsColumn,
                                                                        ];

    const menuRow = state.openMenuId
        ? categoryRows.find((r) => r.id === state.openMenuId) || null
        : null;

    const rowMenuPortal =
        typeof window !== 'undefined' && menuRow && state.menuPos
            ? ReactDOM.createPortal(
                <>
                    <button
                        type="button"
                        className="fixed inset-0 z-[90] cursor-default"
                        aria-label="Close menu"
                        onClick={() => setState({ openMenuId: null, menuPos: null })}
                    />
                    <div
                        className="fixed z-[100] w-44 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-[#0e1726]"
                        style={{
                            top: state.menuPos.openUp ? undefined : state.menuPos.top,
                            bottom: state.menuPos.openUp
                                ? window.innerHeight - state.menuPos.top
                                : undefined,
                            left: state.menuPos.left,
                        }}
                    >
                        <button
                            type="button"
                            className="btn-menu-item"
                            onClick={() => handleToggleStatus(menuRow)}
                        >
                            <Power />
                            <span>{menuRow.status === 'Active' ? 'Deactivate' : 'Activate'}</span>
                        </button>
                        <button
                            type="button"
                            className="btn-menu-item !text-red-600"
                            onClick={() => handleDeleteRecord(menuRow)}
                        >
                            <Trash2 />
                            <span>Delete</span>
                        </button>
                    </div>
                </>,
                document.body
            )
            : null;

    return (
        <div className="main-page">
            <Head>
                <title>Masters - KAHE CRM</title>
            </Head>
            {rowMenuPortal}

            {/* Page Header */}
            <div>
                <h1 className="page-title">Masters</h1>
                <p className="page-subtitle">
                    Institutions, linked courses, specializations, academic years, and operational rules
                </p>
            </div>

            {/* Two-Column Masters Workspace */}
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[276px_minmax(0,1fr)]">
                {/* Left Sidebar: Master Categories */}
                <div className="overview-panel !p-3">
                    <div className="px-3 pb-2.5 pt-1 text-[12px] font-semibold uppercase tracking-wider text-secondary">
                        Master Categories
                    </div>
                    <div className="space-y-1">
                        {CATEGORIES.map((cat) => {
                            const Icon = cat.icon;
                            const isActive = state.activeCategory === cat.key;
                            const count = (state.recordsByCategory[cat.key] || []).length;
                            return (
                                <button
                                    key={cat.key}
                                    type="button"
                                    onClick={() => handleSelectCategory(cat.key)}
                                    className={`flex w-full items-center justify-between gap-2.5 rounded-md px-3 py-2.5 text-left text-[14.5px] transition ${isActive
                                        ? 'bg-[#eaf5ed] font-semibold text-dgreen dark:bg-[#14281c] dark:text-emerald-300'
                                        : 'font-medium text-primary hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800/40'
                                        }`}
                                >
                                    <span className="flex min-w-0 items-center gap-3">
                                        <Icon
                                            className={`h-5 w-5 shrink-0 ${isActive ? 'text-dgreen' : 'text-secondary'
                                                }`}
                                        />
                                        <span className="truncate">{cat.label}</span>
                                    </span>
                                    <span
                                        className={`shrink-0 text-[13.5px] ${isActive ? 'font-semibold text-dgreen' : 'font-medium text-secondary'
                                            }`}
                                    >
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Right Content Panel */}
                <div
                    className={`overview-panel contacts-data-table-wrap !p-0 ${state.openMenuId ? 'is-menu-open' : ''
                        }`}
                >
                    {/* Active Category Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4 pb-3.5">
                        <div>
                            <h2 className="section-title !text-[16px]">{activeConfig.title}</h2>
                            <p className="page-subtitle !mt-0.5 !text-[12.5px]">{activeConfig.description}</p>
                        </div>
                        {state.activeCategory !== 'whatsapp_templates' && (
                            <button
                                type="button"
                                className="btn-action-solid masters-add-btn shrink-0"
                                onClick={openAddModal}
                            >
                                <Plus />
                                <span>Add New</span>
                            </button>
                        )}
                    </div>

                    {/* Search, Filters & Showing Count */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 pb-3.5 dark:border-gray-800">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="masters-filter-control w-full sm:w-60">
                                <TextInput
                                    value={state.search}
                                    onChange={(v: string) => setState({ search: v, currentPage: 1 })}
                                    placeholder={activeConfig.searchPlaceholder}
                                    bgColor="#f7f9f7"
                                    icon={<Search />}
                                />
                            </div>
                            {(state.activeCategory === 'streams' ||
                                state.activeCategory === 'courses' ||
                                state.activeCategory === 'specializations') && (
                                    <div className="masters-filter-control w-full sm:w-56">
                                        <CustomSelect
                                            options={institutionFilterOptions}
                                            value={
                                                institutionFilterOptions.find(
                                                    (o) => String(o.value) === String(state.institutionFilter)
                                                ) || institutionFilterOptions[0]
                                            }
                                            onChange={async (opt) => {
                                                const nextInst = opt ? String(opt.value) : 'All Institutions';
                                                setState({
                                                    institutionFilter: nextInst,
                                                    streamFilter: 'All Streams',
                                                    degreeLevelFilter: 'All Degree Levels',
                                                    currentPage: 1,
                                                });
                                                if (
                                                    nextInst !== 'All Institutions' &&
                                                    state.activeCategory === 'courses'
                                                ) {
                                                    await loadStreams(nextInst);
                                                }
                                            }}
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#f7f9f7"
                                        />
                                    </div>
                                )}
                            {(state.activeCategory === 'degree_levels' ||
                                state.activeCategory === 'courses') && (
                                    <div className="masters-filter-control w-full sm:w-44">
                                        <CustomSelect
                                            options={streamFilterOptions}
                                            value={
                                                streamFilterOptions.find(
                                                    (o) => String(o.value) === String(state.streamFilter)
                                                ) || streamFilterOptions[0]
                                            }
                                            onChange={async (opt) => {
                                                const nextStream = opt ? String(opt.value) : 'All Streams';
                                                setState({
                                                    streamFilter: nextStream,
                                                    degreeLevelFilter: 'All Degree Levels',
                                                    currentPage: 1,
                                                });
                                                if (
                                                    nextStream !== 'All Streams' &&
                                                    state.activeCategory === 'courses'
                                                ) {
                                                    await loadDegreeLevels(nextStream);
                                                }
                                            }}
                                            placeholder="All Streams"
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#f7f9f7"
                                        />
                                    </div>
                                )}
                            {state.activeCategory === 'courses' && (
                                <div className="masters-filter-control w-full sm:w-44">
                                    <CustomSelect
                                        options={degreeLevelFilterOptions}
                                        value={
                                            degreeLevelFilterOptions.find(
                                                (o) => String(o.value) === String(state.degreeLevelFilter)
                                            ) || degreeLevelFilterOptions[0]
                                        }
                                        onChange={(opt) =>
                                            setState({
                                                degreeLevelFilter: opt ? String(opt.value) : 'All Degree Levels',
                                                currentPage: 1,
                                            })
                                        }
                                        placeholder={
                                            !state.streamFilter || state.streamFilter === 'All Streams'
                                                ? 'Select stream first'
                                                : 'All Degree Levels'
                                        }
                                        disabled={!state.streamFilter || state.streamFilter === 'All Streams'}
                                        isClearable={false}
                                        isSearchable
                                        bgColor="#f7f9f7"
                                    />
                                </div>
                            )}
                            {(state.activeCategory === 'states' ||
                                state.activeCategory === 'districts' ||
                                state.activeCategory === 'cities') && (
                                    <div className="masters-filter-control w-full sm:w-44">
                                        <CustomSelect
                                            options={countryFilterOptions}
                                            value={
                                                countryFilterOptions.find(
                                                    (o) => String(o.value) === String(state.countryFilter)
                                                ) || countryFilterOptions[0]
                                            }
                                            onChange={async (opt) => {
                                                const nextCountry = opt ? String(opt.value) : 'All Countries';
                                                setState({
                                                    countryFilter: nextCountry,
                                                    stateFilter: 'All States',
                                                    districtFilter: 'All Districts',
                                                    currentPage: 1,
                                                });
                                                if (
                                                    nextCountry !== 'All Countries' &&
                                                    (state.activeCategory === 'districts' ||
                                                        state.activeCategory === 'cities')
                                                ) {
                                                    await loadStates(nextCountry);
                                                }
                                            }}
                                            placeholder="All Countries"
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#f7f9f7"
                                        />
                                    </div>
                                )}
                            {(state.activeCategory === 'districts' ||
                                state.activeCategory === 'cities') && (
                                    <div className="masters-filter-control w-full sm:w-44">
                                        <CustomSelect
                                            options={stateFilterOptions}
                                            value={
                                                stateFilterOptions.find(
                                                    (o) => String(o.value) === String(state.stateFilter)
                                                ) || stateFilterOptions[0]
                                            }
                                            onChange={async (opt) => {
                                                const nextState = opt ? String(opt.value) : 'All States';
                                                setState({
                                                    stateFilter: nextState,
                                                    districtFilter: 'All Districts',
                                                    currentPage: 1,
                                                });
                                                if (
                                                    nextState !== 'All States' &&
                                                    state.activeCategory === 'cities'
                                                ) {
                                                    await loadDistricts(
                                                        nextState,
                                                        state.countryFilter !== 'All Countries'
                                                            ? state.countryFilter
                                                            : null
                                                    );
                                                }
                                            }}
                                            placeholder="All States"
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#f7f9f7"
                                        />
                                    </div>
                                )}
                            {state.activeCategory === 'cities' && (
                                <div className="masters-filter-control w-full sm:w-44">
                                    <CustomSelect
                                        options={districtFilterOptions}
                                        value={
                                            districtFilterOptions.find(
                                                (o) => String(o.value) === String(state.districtFilter)
                                            ) || districtFilterOptions[0]
                                        }
                                        onChange={(opt) =>
                                            setState({
                                                districtFilter: opt ? String(opt.value) : 'All Districts',
                                                currentPage: 1,
                                            })
                                        }
                                        placeholder="All Districts"
                                        isClearable={false}
                                        isSearchable
                                        bgColor="#f7f9f7"
                                    />
                                </div>
                            )}
                            {state.activeCategory === 'call_outcomes' && (
                                <div className="masters-filter-control w-full sm:w-44">
                                    <CustomSelect
                                        options={stageFilterOptions}
                                        value={
                                            stageFilterOptions.find(
                                                (o) => String(o.value) === String(state.stageFilter)
                                            ) || stageFilterOptions[0]
                                        }
                                        onChange={(opt) =>
                                            setState({
                                                stageFilter: opt ? String(opt.value) : 'All Stages',
                                                currentPage: 1,
                                            })
                                        }
                                        placeholder="All Stages"
                                        isClearable={false}
                                        isSearchable
                                        bgColor="#f7f9f7"
                                    />
                                </div>
                            )}
                            <div className="masters-filter-control w-full sm:w-36">
                                <CustomSelect
                                    options={
                                        state.activeCategory === 'whatsapp_templates'
                                            ? WHATSAPP_STATUS_FILTER_OPTIONS
                                            : STATUS_FILTER_OPTIONS
                                    }
                                    value={
                                        (state.activeCategory === 'whatsapp_templates'
                                            ? WHATSAPP_STATUS_FILTER_OPTIONS
                                            : STATUS_FILTER_OPTIONS
                                        ).find((o) => o.value === state.statusFilter) ||
                                        (state.activeCategory === 'whatsapp_templates'
                                            ? WHATSAPP_STATUS_FILTER_OPTIONS[0]
                                            : STATUS_FILTER_OPTIONS[0])
                                    }
                                    onChange={(opt) =>
                                        setState({
                                            statusFilter: opt ? String(opt.value) : 'All Statuses',
                                            currentPage: 1,
                                        })
                                    }
                                    isClearable={false}
                                    isSearchable={false}
                                    bgColor="#f7f9f7"
                                />
                            </div>
                        </div>
                        <span className="text-[12.5px] font-medium text-secondary">
                            Showing {filteredRows.length} of {categoryRows.length}
                        </span>
                    </div>

                    {/* Table */}
                    <DataTable
                        className="contacts-data-table masters-data-table table-responsive no-rounded"
                        minHeight={240}
                        records={paginatedRows}
                        columns={columns as any}

                        withBorder={false}
                        highlightOnHover
                        fetching={
                            (state.activeCategory === 'institutions' && state.isLoadingInstitutions) ||
                            (state.activeCategory === 'streams' && state.isLoadingStreams) ||
                            (state.activeCategory === 'degree_levels' && state.isLoadingDegreeLevels) ||
                            (state.activeCategory === 'courses' && state.isLoadingCourses) ||
                            (state.activeCategory === 'specializations' && state.isLoadingSpecializations) ||
                            (state.activeCategory === 'qualifications' && state.isLoadingQualifications) ||
                            (state.activeCategory === 'academic_years' && state.isLoadingAcademicYears) ||
                            (state.activeCategory === 'countries' && state.isLoadingCountries) ||
                            (state.activeCategory === 'states' && state.isLoadingStates) ||
                            (state.activeCategory === 'districts' && state.isLoadingDistricts) ||
                            (state.activeCategory === 'cities' && state.isLoadingCities) ||
                            (state.activeCategory === 'lead_sources' && state.isLoadingLeadSources) ||
                            (state.activeCategory === 'admission_stages' && state.isLoadingAdmissionStages) ||
                            (state.activeCategory === 'call_outcomes' && state.isLoadingCallOutcomes) ||
                            (state.activeCategory === 'staff_settings' && state.isLoadingStaffSettings) ||
                            (state.activeCategory === 'whatsapp_templates' && state.isLoadingWhatsappTemplates) ||
                            (state.activeCategory === 'email_templates' && state.isLoadingEmailTemplates) ||
                            (state.activeCategory === 'major_groups' && state.isLoadingMajorGroups) ||
                            (state.activeCategory === 'school_types' && state.isLoadingSchoolTypes)
                        }
                        noRecordsText={
                            (state.activeCategory === 'institutions' && state.isLoadingInstitutions) ||
                                (state.activeCategory === 'streams' && state.isLoadingStreams) ||
                                (state.activeCategory === 'degree_levels' && state.isLoadingDegreeLevels) ||
                                (state.activeCategory === 'courses' && state.isLoadingCourses) ||
                                (state.activeCategory === 'specializations' && state.isLoadingSpecializations) ||
                                (state.activeCategory === 'qualifications' && state.isLoadingQualifications) ||
                                (state.activeCategory === 'academic_years' && state.isLoadingAcademicYears) ||
                                (state.activeCategory === 'countries' && state.isLoadingCountries) ||
                                (state.activeCategory === 'states' && state.isLoadingStates) ||
                                (state.activeCategory === 'districts' && state.isLoadingDistricts) ||
                                (state.activeCategory === 'cities' && state.isLoadingCities) ||
                                (state.activeCategory === 'lead_sources' && state.isLoadingLeadSources) ||
                                (state.activeCategory === 'admission_stages' && state.isLoadingAdmissionStages) ||
                                (state.activeCategory === 'call_outcomes' && state.isLoadingCallOutcomes) ||
                                (state.activeCategory === 'staff_settings' && state.isLoadingStaffSettings) ||
                                (state.activeCategory === 'whatsapp_templates' && state.isLoadingWhatsappTemplates) ||
                                (state.activeCategory === 'email_templates' && state.isLoadingEmailTemplates) ||
                                (state.activeCategory === 'major_groups' && state.isLoadingMajorGroups) ||
                                (state.activeCategory === 'school_types' && state.isLoadingSchoolTypes)
                                ? `Loading ${activeConfig.title.toLowerCase()}...`
                                : `No ${activeConfig.title.toLowerCase()} match your filters.`
                        }
                        onRowClick={(row: any) => {
                            const record = (row?.record || row) as MasterRecord;
                            if (
                                state.activeCategory === 'institutions' ||
                                state.activeCategory === 'streams' ||
                                state.activeCategory === 'degree_levels' ||
                                state.activeCategory === 'courses' ||
                                state.activeCategory === 'specializations' ||
                                state.activeCategory === 'qualifications' ||
                                state.activeCategory === 'academic_years' ||
                                state.activeCategory === 'countries' ||
                                state.activeCategory === 'states' ||
                                state.activeCategory === 'districts' ||
                                state.activeCategory === 'cities' ||
                                state.activeCategory === 'lead_sources' ||
                                state.activeCategory === 'admission_stages' ||
                                state.activeCategory === 'call_outcomes' ||
                                state.activeCategory === 'staff_settings' ||
                                state.activeCategory === 'whatsapp_templates' ||
                                state.activeCategory === 'email_templates' ||
                                state.activeCategory === 'major_groups' ||
                                state.activeCategory === 'school_types'
                            ) {
                                openViewMaster(record);
                                return;
                            }
                            setState({
                                viewingRecord: record,
                                openMenuId: null,
                                menuPos: null,
                            });
                        }}
                    />

                    {filteredRows.length > 0 && (
                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={filteredRows.length}
                                pageSize={state.recordsPerPage}
                                currentPages={state.currentPage}
                                activeNumber={(page: number) => setState({ currentPage: page })}
                                infoLabel="records"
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
                                                    value: String(state.recordsPerPage),
                                                    label: String(state.recordsPerPage),
                                                }}
                                                onChange={(opt) =>
                                                    setState({
                                                        recordsPerPage: Number(opt?.value || 10),
                                                        currentPage: 1,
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
                    )}
                </div>
            </div>

            {/* View Master Record Modal */}
            <Modal
                open={Boolean(state.viewingRecord)}
                close={() => setState({ viewingRecord: null })}
                maxWidth="max-w-md"
                addHeader={
                    <div className="py-1 pr-6 text-[16px] font-semibold text-[#111827] dark:text-white">
                        {state.viewingRecord?.name || `${activeConfig.title} Details`}
                    </div>
                }
                renderComponent={() => {
                    const rec = state.viewingRecord;
                    if (!rec) return null;
                    const viewFields =
                        state.activeCategory === 'institutions'
                            ? [
                                { label: 'Short Code', value: rec.code },
                                { label: 'Name', value: rec.code },
                                { label: 'Full Name', value: rec.fullName || rec.name },
                                { label: 'Status', value: rec.status },
                            ]
                            : state.activeCategory === 'streams'
                                ? [
                                    { label: 'Stream Name', value: rec.name },
                                    { label: 'Institutions', value: getStreamInstitutionsDisplay(rec) },
                                ]
                                : state.activeCategory === 'degree_levels'
                                    ? [
                                        { label: 'Degree Level', value: rec.name },
                                        {
                                            label: 'Stream',
                                            value: rec.streamName || getStreamDisplay(rec.streamId || rec.col3),
                                        },
                                    ]
                                    : state.activeCategory === 'courses'
                                        ? [
                                            { label: 'Course Name', value: rec.name },
                                            { label: 'Short Code', value: rec.degreePrefix || '—' },
                                            {
                                                label: 'Institution',
                                                value: getInstitutionDisplay(rec.institutionId || rec.col3),
                                            },
                                            {
                                                label: 'Stream',
                                                value: rec.streamName || getStreamDisplay(rec.streamId),
                                            },
                                            {
                                                label: 'Degree Level',
                                                value:
                                                    rec.degreeLevelName ||
                                                    getDegreeLevelDisplay(rec.degreeLevelId || rec.col4),
                                            },
                                        ]
                                        : state.activeCategory === 'specializations'
                                            ? [
                                                { label: 'Specialization', value: rec.name },
                                                { label: 'Course', value: rec.col3 },
                                                {
                                                    label: 'Institution',
                                                    value: getInstitutionDisplay(rec.institutionId || rec.col4 || ''),
                                                },
                                                { label: 'Status', value: rec.status },
                                            ]
                                            : state.activeCategory === 'qualifications'
                                                ? [
                                                    { label: 'Qualification', value: rec.name },
                                                    { label: 'Level', value: rec.col4 || rec.col3 || '—' },
                                                ]
                                                : state.activeCategory === 'academic_years'
                                                    ? [
                                                        { label: 'Academic Year', value: rec.name },
                                                        {
                                                            label: 'Academic Dates',
                                                            value:
                                                                rec.startDate && rec.endDate
                                                                    ? `${rec.startDate} to ${rec.endDate}`
                                                                    : '—',
                                                        },
                                                        { label: 'Current Academic', value: rec.isCurrentCycle ? 'Yes' : 'No' },
                                                    ]
                                                    : state.activeCategory === 'countries'
                                                        ? [
                                                            { label: 'Country Name', value: rec.name },
                                                            { label: 'Country Code', value: rec.code || '—' },
                                                        ]
                                                        : state.activeCategory === 'states'
                                                            ? [
                                                                { label: 'State Name', value: rec.name },
                                                                {
                                                                    label: 'Country',
                                                                    value:
                                                                        rec.countryName ||
                                                                        getCountryDisplay(rec.countryId || rec.col3),
                                                                },
                                                            ]
                                                            : state.activeCategory === 'districts'
                                                                ? [
                                                                    { label: 'District Name', value: rec.name },
                                                                    {
                                                                        label: 'State',
                                                                        value:
                                                                            rec.stateName ||
                                                                            getStateDisplay(rec.stateId || rec.col3),
                                                                    },
                                                                    {
                                                                        label: 'Country',
                                                                        value:
                                                                            rec.countryName ||
                                                                            getCountryDisplay(
                                                                                rec.countryId ||
                                                                                (rec.stateId
                                                                                    ? stateRecords.find((s) => s.id === rec.stateId)?.countryId
                                                                                    : '') ||
                                                                                rec.col4
                                                                            ),
                                                                    },
                                                                ]
                                                                : state.activeCategory === 'cities'
                                                                    ? [
                                                                        { label: 'City', value: rec.name },
                                                                        {
                                                                            label: 'District',
                                                                            value:
                                                                                rec.districtName ||
                                                                                getDistrictDisplay(rec.districtId),
                                                                        },
                                                                        {
                                                                            label: 'State',
                                                                            value:
                                                                                rec.stateName ||
                                                                                getStateDisplay(
                                                                                    rec.stateId ||
                                                                                    (rec.districtId
                                                                                        ? districtRecords.find((d) => d.id === rec.districtId)?.stateId
                                                                                        : '')
                                                                                ),
                                                                        },
                                                                        {
                                                                            label: 'Country',
                                                                            value:
                                                                                rec.countryName ||
                                                                                getCountryDisplay(
                                                                                    rec.countryId ||
                                                                                    (rec.stateId
                                                                                        ? stateRecords.find((s) => s.id === rec.stateId)?.countryId
                                                                                        : '')
                                                                                ),
                                                                        },
                                                                    ]
                                                                    : state.activeCategory === 'lead_sources'
                                                                        ? [
                                                                            { label: 'Source / Reference', value: rec.name },
                                                                            { label: 'Category Type', value: rec.col3 },
                                                                            {
                                                                                label: 'Referrer Details Required',
                                                                                value: rec.requiresReferrer ? 'Yes' : 'No',
                                                                            },
                                                                        ]
                                                                        : state.activeCategory === 'admission_stages'
                                                                            ? [
                                                                                { label: 'Stage Name', value: rec.name },
                                                                                { label: 'Description', value: rec.col3 },
                                                                            ]
                                                                            : state.activeCategory === 'call_outcomes'
                                                                                ? [
                                                                                    {
                                                                                        label: 'Admission Stage',
                                                                                        value: rec.stageName || getStageDisplay(rec.stageId),
                                                                                    },
                                                                                    { label: 'Call Status', value: rec.name },
                                                                                ]
                                                                                : state.activeCategory === 'staff_settings'
                                                                                    ? [
                                                                                        { label: 'Setting Name', value: rec.name },
                                                                                        { label: 'Category', value: rec.col4 || 'Capacity' },
                                                                                        { label: 'Configured Value', value: rec.col3 },
                                                                                    ]
                                                                                    : state.activeCategory === 'whatsapp_templates'
                                                                                        ? [
                                                                                            { label: 'Template Name', value: rec.name },
                                                                                            { label: 'Category', value: rec.col4 || 'MARKETING' },
                                                                                            { label: 'Language', value: rec.language || 'en' },
                                                                                            { label: 'Purpose', value: rec.col3 || '—' },
                                                                                            { label: 'Title', value: rec.defaultTitle || '—' },
                                                                                            { label: 'Message Body', value: rec.body || '—', preLine: true },
                                                                                            ...(rec.eventDateDefault
                                                                                                ? [{ label: 'Event Date Default', value: rec.eventDateDefault }]
                                                                                                : []),
                                                                                            ...(rec.venueDefault
                                                                                                ? [{ label: 'Venue Default', value: rec.venueDefault }]
                                                                                                : []),
                                                                                            ...(rec.ctaDefault
                                                                                                ? [{ label: 'CTA Default', value: rec.ctaDefault }]
                                                                                                : []),
                                                                                        ]
                                                                                        : state.activeCategory === 'email_templates'
                                                                                            ? [
                                                                                                { label: 'Template Name', value: rec.name },
                                                                                                { label: 'Category', value: rec.col3 },
                                                                                                { label: 'Subject', value: rec.subject || '—' },
                                                                                                { label: 'Body', value: rec.body || '—', isHtml: true },
                                                                                            ]
                            : state.activeCategory === 'major_groups'
                                ? [
                                    { label: 'Major Group Name', value: rec.name },
                                ]
                                : state.activeCategory === 'school_types'
                                    ? [
                                        { label: 'School Type Name', value: rec.name },
                                    ]
                                    : [
                                                                                                    { label: activeConfig.codeLabel, value: rec.code },
                                                                                                    { label: activeConfig.nameLabel, value: rec.name },
                                                                                                    { label: activeConfig.col3Label, value: rec.col3 },
                                                                                                ];

                    return (
                        <div className="space-y-4">
                            <div className="max-h-[65vh] space-y-3.5 overflow-y-auto pr-1">
                                {viewFields.map((item: { label: string; value: string; preLine?: boolean; isHtml?: boolean }) => (
                                    <div key={item.label}>
                                        <div className="text-[12px] font-medium text-secondary">
                                            {item.label}
                                        </div>
                                        {item.isHtml && item.value && item.value !== '—' ? (
                                            <div
                                                className="prose prose-sm mt-1 max-w-none rounded-md border border-gray-100 bg-gray-50/70 p-3 text-[13.5px] leading-relaxed text-primary dark:border-gray-800 dark:bg-gray-900/40 dark:text-white"
                                                dangerouslySetInnerHTML={{ __html: item.value }}
                                            />
                                        ) : (
                                            <div
                                                className={`mt-0.5 text-[13.5px] font-normal text-primary dark:text-white ${item.preLine ? 'whitespace-pre-line leading-relaxed' : ''
                                                    }`}
                                            >
                                                {item.value}
                                            </div>
                                        )}
                                    </div>
                                ))}
                                <div>
                                    <div className="text-[12px] font-medium text-secondary">Status</div>
                                    <div className="mt-1">{statusBadge(rec.status)}</div>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                                {state.activeCategory !== 'whatsapp_templates' && (
                                    <button
                                        type="button"
                                        className="btn-modal-outline !h-9 !px-3.5 !text-[13px]"
                                        onClick={() => openEditModal(rec)}
                                    >
                                        <Pencil className="h-3.5 w-3.5" />
                                        <span>Edit</span>
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className="btn-modal-outline !h-9 !px-3.5 !text-[13px]"
                                    onClick={() => setState({ viewingRecord: null })}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    );
                }}
            />

            {/* Add / Edit Master Record Modal */}
            <Modal
                open={state.isOpenFormModal}
                close={() => setState({ isOpenFormModal: false, editingRecord: null, formErrors: {} })}
                maxWidth={state.activeCategory === 'email_templates' ? 'max-w-2xl' : 'max-w-md'}
                addHeader={
                    <div className="py-1 pr-6 text-[16px] font-semibold text-[#111827] dark:text-white">
                        {state.editingRecord ? `Edit ${activeConfig.title}` : `Add ${activeConfig.title}`}
                    </div>
                }
                renderComponent={() => {
                    const selectedInstitutionId = String(state.formCol4 || '').trim();
                    const specializationCourses = getSpecializationCourseOptions(selectedInstitutionId);
                    const courseSelectEnabled = Boolean(selectedInstitutionId);
                    return (
                        <form onSubmit={handleSaveForm} className="space-y-4" noValidate>
                            {state.activeCategory === 'streams' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Stream Name *</label>
                                        <TextInput
                                            name="streamName"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. Engineering"
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Institutions *</label>
                                        <CustomSelect
                                            options={institutionSelectOptions}
                                            value={institutionSelectOptions.filter((o) =>
                                                (state.formStreamInstitutionIds || []).includes(String(o.value))
                                            )}
                                            onChange={(opts: any) =>
                                                setFormField(
                                                    {
                                                        formStreamInstitutionIds: Array.isArray(opts)
                                                            ? opts.map((o: any) => String(o.value))
                                                            : [],
                                                    },
                                                    'formStreamInstitutionIds'
                                                )
                                            }
                                            placeholder="Select institutions..."
                                            isMulti
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#ffffff"
                                            error={state.formErrors?.formStreamInstitutionIds}
                                        />
                                    </div>
                                </>
                            ) : state.activeCategory === 'degree_levels' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Stream *</label>
                                        <CustomSelect
                                            options={streamSelectOptions}
                                            value={
                                                streamSelectOptions.find(
                                                    (o) => String(o.value) === String(state.formStreamId)
                                                ) || null
                                            }
                                            onChange={(opt) =>
                                                setFormField(
                                                    { formStreamId: opt ? String(opt.value) : '' },
                                                    'formStreamId'
                                                )
                                            }
                                            placeholder="Select stream..."
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#ffffff"
                                            error={state.formErrors?.formStreamId}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Degree Level *</label>
                                        <TextInput
                                            name="degreeLevelName"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. UG"
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                </>
                            ) : state.activeCategory === 'courses' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            College *
                                        </label>
                                        <CustomSelect
                                            options={institutionSelectOptions}
                                            value={
                                                institutionSelectOptions.find(
                                                    (o) => String(o.value) === String(state.formCol3)
                                                ) || null
                                            }
                                            onChange={async (opt) => {
                                                const nextInst = opt ? String(opt.value) : '';
                                                setFormField(
                                                    {
                                                        formCol3: nextInst,
                                                        formStreamId: '',
                                                        formDegreeLevelId: '',
                                                    },
                                                    'formCol3',
                                                    'formStreamId',
                                                    'formDegreeLevelId'
                                                );
                                                if (nextInst) {
                                                    await loadStreams(nextInst);
                                                }
                                            }}
                                            placeholder="Select institution..."
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#ffffff"
                                            error={state.formErrors?.formCol3}
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label className={MODAL_LABEL_CLASS}>
                                                Stream *
                                            </label>
                                            <CustomSelect
                                                options={getCourseStreamOptions(state.formCol3)}
                                                value={
                                                    getCourseStreamOptions(state.formCol3).find(
                                                        (o) => String(o.value) === String(state.formStreamId)
                                                    ) || null
                                                }
                                                onChange={async (opt) => {
                                                    const nextStream = opt ? String(opt.value) : '';
                                                    setFormField(
                                                        {
                                                            formStreamId: nextStream,
                                                            formDegreeLevelId: '',
                                                        },
                                                        'formStreamId',
                                                        'formDegreeLevelId'
                                                    );
                                                    if (nextStream) {
                                                        await loadDegreeLevels(nextStream);
                                                    }
                                                }}
                                                placeholder={
                                                    state.formCol3
                                                        ? getCourseStreamOptions(state.formCol3).length
                                                            ? 'Select stream...'
                                                            : 'No streams for this college'
                                                        : 'Select college first'
                                                }
                                                disabled={!state.formCol3}
                                                isClearable={false}
                                                isSearchable
                                                bgColor="#ffffff"
                                                error={state.formErrors?.formStreamId}
                                            />
                                        </div>
                                        <div>
                                            <label className={MODAL_LABEL_CLASS}>
                                                Degree Level *
                                            </label>
                                            <CustomSelect
                                                options={getCourseDegreeLevelOptions(state.formStreamId)}
                                                value={
                                                    getCourseDegreeLevelOptions(state.formStreamId).find(
                                                        (o) =>
                                                            String(o.value) ===
                                                            String(state.formDegreeLevelId)
                                                    ) || null
                                                }
                                                onChange={(opt) =>
                                                    setFormField(
                                                        { formDegreeLevelId: opt ? String(opt.value) : '' },
                                                        'formDegreeLevelId'
                                                    )
                                                }
                                                placeholder={
                                                    state.formStreamId
                                                        ? getCourseDegreeLevelOptions(state.formStreamId)
                                                            .length
                                                            ? 'Select degree level...'
                                                            : 'No degree levels for this stream'
                                                        : 'Select stream first'
                                                }
                                                disabled={!state.formStreamId}
                                                isClearable={false}
                                                isSearchable
                                                bgColor="#ffffff"
                                                error={state.formErrors?.formDegreeLevelId}
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label className={MODAL_LABEL_CLASS}>
                                                Short Code *
                                            </label>
                                            <TextInput
                                                name="courseDegreeName"
                                                required
                                                value={state.formDegreePrefix}
                                                onChange={(v: string) =>
                                                    setFormField({ formDegreePrefix: v }, 'formDegreePrefix')
                                                }
                                                placeholder="e.g. B.E."
                                                error={state.formErrors?.formDegreePrefix}
                                            />
                                        </div>
                                        <div>
                                            <label className={MODAL_LABEL_CLASS}>
                                                Course Name *
                                            </label>
                                            <TextInput
                                                name="courseName"
                                                required
                                                value={state.formName}
                                                onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                                placeholder="e.g. B.E. Computer Science and Engineering"
                                                error={state.formErrors?.formName}
                                            />
                                        </div>
                                    </div>
                                </>
                            ) : state.activeCategory === 'specializations' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            College *
                                        </label>
                                        <CustomSelect
                                            options={institutionSelectOptions}
                                            value={
                                                institutionSelectOptions.find(
                                                    (o) => String(o.value) === String(state.formCol4)
                                                ) || null
                                            }
                                            onChange={async (opt) => {
                                                const nextInst = opt ? String(opt.value) : '';
                                                setFormField(
                                                    {
                                                        formCol4: nextInst,
                                                        formCol3: '',
                                                    },
                                                    'formCol4',
                                                    'formCol3'
                                                );
                                                if (nextInst) {
                                                    await loadCourses(nextInst);
                                                }
                                            }}
                                            placeholder="Select institution first..."
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#ffffff"
                                            error={state.formErrors?.formCol4}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            Linked Course *
                                        </label>
                                        <CustomSelect
                                            options={specializationCourses}
                                            value={
                                                specializationCourses.find(
                                                    (o) => String(o.value) === String(state.formCol3)
                                                ) || null
                                            }
                                            onChange={(opt) =>
                                                setFormField(
                                                    { formCol3: opt ? String(opt.value) : '' },
                                                    'formCol3'
                                                )
                                            }
                                            placeholder={
                                                courseSelectEnabled
                                                    ? specializationCourses.length
                                                        ? 'Select course...'
                                                        : 'No courses for this institution'
                                                    : 'Select institution first'
                                            }
                                            disabled={!courseSelectEnabled}
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#ffffff"
                                            error={state.formErrors?.formCol3}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            Specialization Name *
                                        </label>
                                        <TextInput
                                            name="specializationName"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. Artificial Intelligence"
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                </>
                            ) : state.activeCategory === 'qualifications' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            Qualification Name *
                                        </label>
                                        <TextInput
                                            name="qualificationName"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. 12th / HSC or B.Sc."
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            Level *
                                        </label>
                                        <CustomSelect
                                            options={QUALIFICATION_LEVEL_OPTIONS}
                                            value={
                                                QUALIFICATION_LEVEL_OPTIONS.find(
                                                    (o) =>
                                                        o.value.toLowerCase() ===
                                                        String(state.formCol4 || '').trim().toLowerCase()
                                                ) ||
                                                (state.formCol4
                                                    ? { value: state.formCol4, label: state.formCol4 }
                                                    : null)
                                            }
                                            onChange={(opt) =>
                                                setFormField(
                                                    { formCol4: opt ? String(opt.value) : '' },
                                                    'formCol4'
                                                )
                                            }
                                            placeholder="Select level..."
                                            isSearchable={false}
                                            bgColor="#ffffff"
                                            error={state.formErrors?.formCol4}
                                        />
                                    </div>
                                </>
                            ) : state.activeCategory === 'academic_years' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            Academic Year *
                                        </label>
                                        <TextInput
                                            name="academicYearLabel"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. AY 2028–29"
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label className={MODAL_LABEL_CLASS}>
                                                Academic Start Date *
                                            </label>
                                            <input
                                                type="date"
                                                value={state.formStartDate}
                                                onChange={(e) =>
                                                    setFormField(
                                                        { formStartDate: e.target.value },
                                                        'formStartDate',
                                                        'formEndDate'
                                                    )
                                                }
                                                className={`w-full rounded-md border bg-white p-2.5 text-[13px] font-medium text-gray-800 focus:outline-none focus:ring-1 dark:bg-gray-800 dark:text-white ${state.formErrors?.formStartDate
                                                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                                                    : 'border-gray-200 focus:border-[#246B45] focus:ring-[#246B45] dark:border-gray-700'
                                                    }`}
                                            />
                                            {state.formErrors?.formStartDate && (
                                                <p className="mt-1.5 text-xs text-red-600">
                                                    {state.formErrors.formStartDate}
                                                </p>
                                            )}
                                        </div>
                                        <div>
                                            <label className={MODAL_LABEL_CLASS}>
                                                Academic End Date *
                                            </label>
                                            <input
                                                type="date"
                                                value={state.formEndDate}
                                                onChange={(e) =>
                                                    setFormField({ formEndDate: e.target.value }, 'formEndDate')
                                                }
                                                className={`w-full rounded-md border bg-white p-2.5 text-[13px] font-medium text-gray-800 focus:outline-none focus:ring-1 dark:bg-gray-800 dark:text-white ${state.formErrors?.formEndDate
                                                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                                                    : 'border-gray-200 focus:border-[#246B45] focus:ring-[#246B45] dark:border-gray-700'
                                                    }`}
                                            />
                                            {state.formErrors?.formEndDate && (
                                                <p className="mt-1.5 text-xs text-red-600">
                                                    {state.formErrors.formEndDate}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    {/* <CheckboxInput
                                    checked={state.formIsCurrentCycle}
                                    onChange={(checked) => setState({ formIsCurrentCycle: checked })}
                                    label="Mark as Current Admission Cycle"
                                /> */}
                                </>
                            ) : state.activeCategory === 'countries' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            Country Name *
                                        </label>
                                        <TextInput
                                            name="countryName"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. India"
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            Country Code *
                                        </label>
                                        <TextInput
                                            name="countryCode"
                                            required
                                            value={state.formCode}
                                            onChange={(v: string) => setFormField({ formCode: v }, 'formCode')}
                                            placeholder="e.g. IN"
                                            error={state.formErrors?.formCode}
                                        />
                                    </div>
                                </>
                            ) : state.activeCategory === 'states' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Country *</label>
                                        <CustomSelect
                                            options={countrySelectOptions}
                                            value={
                                                countrySelectOptions.find(
                                                    (o) => String(o.value) === String(state.formCountryId)
                                                ) || null
                                            }
                                            onChange={(opt) =>
                                                setFormField(
                                                    { formCountryId: opt ? String(opt.value) : '' },
                                                    'formCountryId'
                                                )
                                            }
                                            placeholder="Select country..."
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#ffffff"
                                            error={state.formErrors?.formCountryId}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            State Name *
                                        </label>
                                        <TextInput
                                            name="stateName"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. Tamil Nadu"
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                </>
                            ) : state.activeCategory === 'districts' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Country *</label>
                                        <CustomSelect
                                            options={countrySelectOptions}
                                            value={
                                                countrySelectOptions.find(
                                                    (o) => String(o.value) === String(state.formCountryId)
                                                ) || null
                                            }
                                            onChange={async (opt) => {
                                                const nextCountry = opt ? String(opt.value) : '';
                                                setFormField(
                                                    {
                                                        formCountryId: nextCountry,
                                                        formStateId: '',
                                                    },
                                                    'formCountryId',
                                                    'formStateId'
                                                );
                                                if (nextCountry) {
                                                    await loadStates(nextCountry);
                                                }
                                            }}
                                            placeholder="Select country first..."
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#ffffff"
                                            error={state.formErrors?.formCountryId}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>State *</label>
                                        <CustomSelect
                                            options={getStateSelectOptions(state.formCountryId)}
                                            value={
                                                getStateSelectOptions(state.formCountryId).find(
                                                    (o) => String(o.value) === String(state.formStateId)
                                                ) || null
                                            }
                                            onChange={(opt) =>
                                                setFormField(
                                                    { formStateId: opt ? String(opt.value) : '' },
                                                    'formStateId'
                                                )
                                            }
                                            placeholder={
                                                state.formCountryId
                                                    ? getStateSelectOptions(state.formCountryId).length
                                                        ? 'Select state...'
                                                        : 'No states for this country'
                                                    : 'Select country first'
                                            }
                                            disabled={!state.formCountryId}
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#ffffff"
                                            error={state.formErrors?.formStateId}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            District Name *
                                        </label>
                                        <TextInput
                                            name="districtName"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. Coimbatore"
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                </>
                            ) : state.activeCategory === 'cities' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Country *</label>
                                        <CustomSelect
                                            options={countrySelectOptions}
                                            value={
                                                countrySelectOptions.find(
                                                    (o) => String(o.value) === String(state.formCountryId)
                                                ) || null
                                            }
                                            onChange={async (opt) => {
                                                const nextCountry = opt ? String(opt.value) : '';
                                                setFormField(
                                                    {
                                                        formCountryId: nextCountry,
                                                        formStateId: '',
                                                        formDistrictId: '',
                                                    },
                                                    'formCountryId',
                                                    'formStateId',
                                                    'formDistrictId'
                                                );
                                                if (nextCountry) {
                                                    await loadStates(nextCountry);
                                                }
                                            }}
                                            placeholder="Select country first..."
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#ffffff"
                                            error={state.formErrors?.formCountryId}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>State *</label>
                                        <CustomSelect
                                            options={getStateSelectOptions(state.formCountryId)}
                                            value={
                                                getStateSelectOptions(state.formCountryId).find(
                                                    (o) => String(o.value) === String(state.formStateId)
                                                ) || null
                                            }
                                            onChange={async (opt) => {
                                                const nextState = opt ? String(opt.value) : '';
                                                setFormField(
                                                    {
                                                        formStateId: nextState,
                                                        formDistrictId: '',
                                                    },
                                                    'formStateId',
                                                    'formDistrictId'
                                                );
                                                if (nextState) {
                                                    await loadDistricts(nextState, state.formCountryId);
                                                }
                                            }}
                                            placeholder={
                                                state.formCountryId
                                                    ? getStateSelectOptions(state.formCountryId).length
                                                        ? 'Select state...'
                                                        : 'No states for this country'
                                                    : 'Select country first'
                                            }
                                            disabled={!state.formCountryId}
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#ffffff"
                                            error={state.formErrors?.formStateId}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>District *</label>
                                        <CustomSelect
                                            options={getDistrictSelectOptions(
                                                state.formStateId,
                                                state.formCountryId
                                            )}
                                            value={
                                                getDistrictSelectOptions(
                                                    state.formStateId,
                                                    state.formCountryId
                                                ).find(
                                                    (o) => String(o.value) === String(state.formDistrictId)
                                                ) || null
                                            }
                                            onChange={(opt) =>
                                                setFormField(
                                                    { formDistrictId: opt ? String(opt.value) : '' },
                                                    'formDistrictId'
                                                )
                                            }
                                            placeholder={
                                                state.formStateId
                                                    ? getDistrictSelectOptions(
                                                        state.formStateId,
                                                        state.formCountryId
                                                    ).length
                                                        ? 'Select district...'
                                                        : 'No districts for this state'
                                                    : 'Select state first'
                                            }
                                            disabled={!state.formStateId}
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#ffffff"
                                            error={state.formErrors?.formDistrictId}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            City Name *
                                        </label>
                                        <TextInput
                                            name="cityName"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. Coimbatore"
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                </>
                            ) : state.activeCategory === 'lead_sources' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            Source From *
                                        </label>
                                        <TextInput
                                            name="leadSourceName"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. WhatsApp Inquiry or Alumni"
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                    {/* <div>
                                    <label className={MODAL_LABEL_CLASS}>Master Type</label>
                                    <CustomSelect
                                        options={LEAD_SOURCE_TYPE_OPTIONS}
                                        value={
                                            LEAD_SOURCE_TYPE_OPTIONS.find((o) => o.value === state.formCol3) || null
                                        }
                                        onChange={(opt) =>
                                            setFormField(
                                                { formCol3: opt ? String(opt.value) : '' },
                                                'formCol3'
                                            )
                                        }
                                        isClearable
                                        isSearchable={false}
                                        bgColor="#ffffff"
                                        error={state.formErrors?.formCol3}
                                    />
                                </div> */}
                                    {/* <CheckboxInput
                                        checked={state.formRequiresReferrer}
                                        onChange={(checked) => setState({ formRequiresReferrer: checked })}
                                        label="Capture referrer name / institution / register number"
                                    /> */}
                                </>
                            ) : state.activeCategory === 'admission_stages' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Stage Name *</label>
                                        <TextInput
                                            name="stageName"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. Counselling"
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Stage Definition</label>
                                        <TextInput
                                            name="stageDefinition"
                                            value={state.formCol3}
                                            onChange={(v: string) => setFormField({ formCol3: v }, 'formCol3')}
                                            placeholder="Describe stage progression rule..."
                                            error={state.formErrors?.formCol3}
                                        />
                                    </div>
                                </>
                            ) : state.activeCategory === 'call_outcomes' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            Admission Stage *
                                        </label>
                                        <CustomSelect
                                            options={stageSelectOptions}
                                            value={
                                                stageSelectOptions.find(
                                                    (o) => String(o.value) === String(state.formStageId)
                                                ) || null
                                            }
                                            onChange={(opt) =>
                                                setFormField(
                                                    { formStageId: opt ? String(opt.value) : '' },
                                                    'formStageId'
                                                )
                                            }
                                            placeholder="Select admission stage"
                                            isClearable
                                            isSearchable
                                            error={state.formErrors?.formStageId}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            Call Status *
                                        </label>
                                        <TextInput
                                            name="callOutcomeName"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. Busy"
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                </>
                            ) : state.activeCategory === 'staff_settings' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Setting Name *</label>
                                        <TextInput
                                            name="staffSettingName"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. Round Robin Enabled"
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Setting Type *</label>
                                        <TextInput
                                            name="staffSettingType"
                                            required
                                            value={state.formCol4}
                                            onChange={(v: string) => setFormField({ formCol4: v }, 'formCol4')}
                                            placeholder="e.g. distribution, capacity, routing, sla"
                                            error={state.formErrors?.formCol4}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Configured Value *</label>
                                        <TextInput
                                            name="staffSettingValue"
                                            required
                                            value={state.formCol3}
                                            onChange={(v: string) => setFormField({ formCol3: v }, 'formCol3')}
                                            placeholder="e.g. true"
                                            error={state.formErrors?.formCol3}
                                        />
                                    </div>
                                </>
                            ) : state.activeCategory === 'whatsapp_templates' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Template Name *</label>
                                        <TextInput
                                            name="whatsappTemplateName"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. admission_welcome_2026"
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label className={MODAL_LABEL_CLASS}>Category *</label>
                                            <TextInput
                                                name="whatsappTemplateCategory"
                                                required
                                                value={state.formCol4}
                                                onChange={(v: string) => setFormField({ formCol4: v }, 'formCol4')}
                                                placeholder="e.g. MARKETING"
                                                error={state.formErrors?.formCol4}
                                            />
                                        </div>
                                        <div>
                                            <label className={MODAL_LABEL_CLASS}>Language *</label>
                                            <TextInput
                                                name="whatsappTemplateLanguage"
                                                required
                                                value={state.formLanguage}
                                                onChange={(v: string) =>
                                                    setFormField({ formLanguage: v }, 'formLanguage')
                                                }
                                                placeholder="e.g. en"
                                                error={state.formErrors?.formLanguage}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Purpose</label>
                                        <TextInput
                                            name="whatsappTemplatePurpose"
                                            value={state.formCol3}
                                            onChange={(v: string) => setFormField({ formCol3: v }, 'formCol3')}
                                            placeholder="e.g. Welcome enquiry message"
                                            error={state.formErrors?.formCol3}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Title</label>
                                        <TextInput
                                            name="whatsappTemplateTitle"
                                            value={state.formDefaultTitle}
                                            onChange={(v: string) =>
                                                setFormField({ formDefaultTitle: v }, 'formDefaultTitle')
                                            }
                                            placeholder="e.g. Welcome to Karpagam"
                                            error={state.formErrors?.formDefaultTitle}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Template Message Body *</label>
                                        <textarea
                                            rows={4}
                                            value={state.formBody}
                                            onChange={(e) => setFormField({ formBody: e.target.value }, 'formBody')}
                                            placeholder="e.g. Hi {{1}}, thanks for contacting Karpagam!"
                                            className={`w-full rounded-md border bg-white p-2.5 text-[13px] font-medium text-gray-800 placeholder:font-normal placeholder:text-gray-400 focus:outline-none focus:ring-1 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500 ${state.formErrors?.formBody
                                                ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                                                : 'border-gray-200 focus:border-[#246B45] focus:ring-[#246B45] dark:border-gray-700'
                                                }`}
                                        />
                                        {state.formErrors?.formBody && (
                                            <p className="mt-1.5 text-xs text-red-600">
                                                {state.formErrors.formBody}
                                            </p>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div>
                                            <label className={MODAL_LABEL_CLASS}>Event Date Default</label>
                                            <TextInput
                                                name="whatsappEventDateDefault"
                                                value={state.formEventDateDefault}
                                                onChange={(v: string) =>
                                                    setFormField(
                                                        { formEventDateDefault: v },
                                                        'formEventDateDefault'
                                                    )
                                                }
                                                placeholder="Optional"
                                                error={state.formErrors?.formEventDateDefault}
                                            />
                                        </div>
                                        <div>
                                            <label className={MODAL_LABEL_CLASS}>Venue Default</label>
                                            <TextInput
                                                name="whatsappVenueDefault"
                                                value={state.formVenueDefault}
                                                onChange={(v: string) =>
                                                    setFormField({ formVenueDefault: v }, 'formVenueDefault')
                                                }
                                                placeholder="Optional"
                                                error={state.formErrors?.formVenueDefault}
                                            />
                                        </div>
                                        <div>
                                            <label className={MODAL_LABEL_CLASS}>CTA Default</label>
                                            <TextInput
                                                name="whatsappCtaDefault"
                                                value={state.formCtaDefault}
                                                onChange={(v: string) =>
                                                    setFormField({ formCtaDefault: v }, 'formCtaDefault')
                                                }
                                                placeholder="Optional"
                                                error={state.formErrors?.formCtaDefault}
                                            />
                                        </div>
                                    </div>
                                </>
                            ) : state.activeCategory === 'email_templates' ? (
                                <>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label className={MODAL_LABEL_CLASS}>Template Name *</label>
                                            <TextInput
                                                name="emailTemplateName"
                                                required
                                                value={state.formName}
                                                onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                                placeholder="e.g. Admission Enquiry Follow-up"
                                                error={state.formErrors?.formName}
                                            />
                                        </div>
                                        <div>
                                            <label className={MODAL_LABEL_CLASS}>Category *</label>
                                            <TextInput
                                                name="emailTemplateCategory"
                                                required
                                                value={state.formCol3}
                                                onChange={(v: string) => setFormField({ formCol3: v }, 'formCol3')}
                                                placeholder="e.g. Enquiry"
                                                error={state.formErrors?.formCol3}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Email Subject *</label>
                                        <TextInput
                                            name="emailTemplateSubject"
                                            required
                                            value={state.formSubject}
                                            onChange={(v: string) =>
                                                setFormField({ formSubject: v }, 'formSubject')
                                            }
                                            placeholder="e.g. Welcome to Karpagam Institutions"
                                            error={state.formErrors?.formSubject}
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Email Body *</label>
                                        <div
                                            className={`email-compose-editor mt-1 ${state.formErrors?.formBody
                                                ? 'rounded-md ring-1 ring-red-500'
                                                : ''
                                                }`}
                                        >
                                            <ReactQuill
                                                theme="snow"
                                                value={state.formBody || ''}
                                                onChange={(content: string) =>
                                                    setFormField({ formBody: content }, 'formBody')
                                                }
                                                modules={EMAIL_EDITOR_MODULES}
                                                formats={EMAIL_EDITOR_FORMATS}
                                                placeholder="Supports {{student_name}}, {{record_number}}, {{course}}, {{institution}}, {{academic_year}}"
                                            />
                                        </div>
                                        {state.formErrors?.formBody && (
                                            <p className="mt-1.5 text-xs text-red-600">
                                                {state.formErrors.formBody}
                                            </p>
                                        )}
                                    </div>
                                </>
                            ) : state.activeCategory === 'major_groups' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Major Group Name *</label>
                                        <TextInput
                                            name="majorGroupName"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. Science"
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                </>
                            ) : state.activeCategory === 'school_types' ? (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>School Type Name *</label>
                                        <TextInput
                                            name="schoolTypeName"
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setFormField({ formName: v }, 'formName')}
                                            placeholder="e.g. Un-aided"
                                            error={state.formErrors?.formName}
                                        />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            {state.activeCategory === 'institutions'
                                                ? 'Short Code *'
                                                : `${activeConfig.codeLabel} *`}
                                        </label>
                                        <TextInput
                                            name={state.activeCategory === 'institutions' ? 'institutionCode' : undefined}
                                            required
                                            value={state.formCode}
                                            onChange={(v: string) =>
                                                setState({
                                                    formCode: v,
                                                    formErrors: { ...state.formErrors, formCode: '' },
                                                })
                                            }
                                            placeholder={
                                                state.activeCategory === 'institutions' ? 'e.g. KAHE' : 'Enter code...'
                                            }
                                            error={
                                                state.activeCategory === 'institutions'
                                                    ? state.formErrors?.formCode
                                                    : undefined
                                            }
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            {state.activeCategory === 'institutions'
                                                ? 'Institution Name *'
                                                : `${activeConfig.nameLabel} *`}
                                        </label>
                                        <TextInput
                                            name={state.activeCategory === 'institutions' ? 'institutionName' : undefined}
                                            required
                                            value={state.formName}
                                            onChange={(v: string) =>
                                                setState({
                                                    formName: v,
                                                    formErrors: { ...state.formErrors, formName: '' },
                                                })
                                            }
                                            placeholder={
                                                state.activeCategory === 'institutions'
                                                    ? 'Full institution name'
                                                    : `Enter ${activeConfig.nameLabel.toLowerCase()}...`
                                            }
                                            error={
                                                state.activeCategory === 'institutions'
                                                    ? state.formErrors?.formName
                                                    : undefined
                                            }
                                        />
                                    </div>
                                    {state.activeCategory !== 'institutions' && (
                                        <div>
                                            <label className={MODAL_LABEL_CLASS}>
                                                {activeConfig.col3Label}
                                            </label>
                                            <TextInput
                                                value={state.formCol3}
                                                onChange={(v: string) => setState({ formCol3: v })}
                                                placeholder={`Enter ${activeConfig.col3Label.toLowerCase()}...`}
                                            />
                                        </div>
                                    )}
                                </>
                            )}

                            <CheckboxInput
                                checked={state.formStatus === 'Active'}
                                onChange={(checked) =>
                                    setState({ formStatus: checked ? 'Active' : 'Inactive' })
                                }
                                label="Active in CRM dropdowns"
                            />

                            <div className="flex justify-end gap-2.5 border-t border-gray-100 pt-4 dark:border-gray-800">
                                <button
                                    type="button"
                                    className="btn-modal-outline !h-9 !px-4 !text-[13px]"
                                    onClick={() => setState({ isOpenFormModal: false, editingRecord: null, formErrors: {} })}
                                    disabled={state.isSavingMaster}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="btn-modal-solid !h-9 !px-4 !text-[13px]"
                                    disabled={state.isSavingMaster}
                                >
                                    <CheckCircle2 className="h-4 w-4" />
                                    <span>
                                        {state.isSavingMaster
                                            ? 'Saving...'
                                            : state.editingRecord
                                                ? 'Save Changes'
                                                : 'Add Record'}
                                    </span>
                                </button>
                            </div>
                        </form>
                    );
                }}
            />
        </div>
    );
};

export default PrivateRouter(MastersPage);
