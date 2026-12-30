type QualificationOption = { value?: string | number | null; label?: string | null; level?: string | null } | null | undefined;

const cleanText = (value: unknown) => String(value ?? '').trim();

export const isTwelfthQualificationOption = (option?: QualificationOption) => {
    const label = cleanText(option?.label).toLowerCase().replace(/\s+/g, ' ');
    if (!label) return false;
    if (
        label === '12th' ||
        label === '12 th' ||
        label === 'hsc' ||
        label === 'xii' ||
        label === 'class 12' ||
        label === 'class xii'
    ) {
        return true;
    }
    return (
        label.includes('12th') ||
        label.includes('higher secondary') ||
        label.includes('class 12') ||
        label.includes('class xii')
    );
};

export const findTwelfthQualification = <T extends { label?: string | null; value?: string | number | null }>(options: T[]): T | null => {
    const exact = options.find((option) => cleanText(option.label).toLowerCase() === '12th');
    if (exact) return exact;
    return options.find((option) => isTwelfthQualificationOption(option)) || null;
};

export const isDiplomaQualificationOption = (option?: QualificationOption) => {
    const level = cleanText(option?.level).toLowerCase();
    if (level) {
        return level.includes('diploma') || level.includes('polytechnic');
    }
    return cleanText(option?.label).toLowerCase().includes('diploma');
};

export const qualificationOptionsForTrack = <T extends { label?: string | null; level?: string | null }>(
    track: string,
    options: T[]
) => {
    if (track === 'UG Completed / PG Admission') {
        return options.filter((option) => !isTwelfthQualificationOption(option));
    }
    if (track === 'Diploma / Lateral Entry') {
        return options.filter((option) => isDiplomaQualificationOption(option));
    }
    return options;
};

/** Keep a saved qualification. Leave the qualifying dropdown empty when nothing is chosen. */
export const resolveQualificationSelection = <T extends { label?: string | null; level?: string | null; value?: string | number | null }>(
    track: string,
    current: T | null,
    options: T[]
): T | null => {
    if (track === 'UG Completed / PG Admission' && isTwelfthQualificationOption(current)) {
        return null;
    }
    if (track === 'Diploma / Lateral Entry' && current && options.length) {
        const known = options.find(
            (option) =>
                (current.value !== null &&
                    current.value !== undefined &&
                    option.value !== null &&
                    option.value !== undefined &&
                    String(option.value) === String(current.value)) ||
                cleanText(option.label).toLowerCase() === cleanText(current.label).toLowerCase()
        );
        if (known && !isDiplomaQualificationOption(known)) {
            return null;
        }
    }
    return current;
};

export const academicTrackFromEducation = (level?: string | null) => {
    const raw = cleanText(level).toLowerCase();
    if (raw.includes('pg') || raw.includes('post')) return 'UG Completed / PG Admission' as const;
    if (raw.includes('diploma')) return 'Diploma / Lateral Entry' as const;
    return '12th Completed / UG Admission' as const;
};

export const toAdmissionEntryType = (value?: string | null) =>
    cleanText(value).toLowerCase().includes('lateral') ? 'Lateral Entry – Direct Second Year' : 'Regular';

export const fromAdmissionEntryType = (value?: string | null): 'regular' | 'lateral' =>
    cleanText(value).toLowerCase().includes('lateral') ? 'lateral' : 'regular';

const isBlankQualificationText = (value: unknown) => {
    const text = cleanText(value);
    return !text || text === '-' || text === '—' || text === '–';
};

/** True when the contact already has a qualification saved from the qualifying dropdown. */
export const contactHasSavedQualification = (contact?: Record<string, any> | null) => {
    if (!contact) return false;
    const id =
        contact.currentQualificationId ??
        contact.current_qualification_id ??
        contact.qualificationId ??
        contact.qualification_id;
    if (id !== null && id !== undefined && id !== '' && id !== '-') return true;

    if (contact.currentQualification !== undefined && contact.currentQualification !== null) {
        if (typeof contact.currentQualification === 'object') {
            return Boolean(contact.currentQualification.id || contact.currentQualification.name);
        }
        return !isBlankQualificationText(contact.currentQualification);
    }

    const label = cleanText(contact.qualification);
    if (isBlankQualificationText(label)) return false;
    const level = cleanText(contact.educationLevel).toLowerCase();
    const normalized = label.toLowerCase();
    if (level && normalized === level) return false;
    if (['ug', 'pg', 'diploma'].includes(normalized)) return false;
    return true;
};

/**
 * Build qualification fields for the save payload.
 * When the qualifying dropdown is unselected, leave qualificationId and
 * currentQualification out of the payload. Send the empty values only when
 * a previously saved qualification was cleared.
 */
export const qualificationPayload = (option?: QualificationOption, includeEmpty = false) => {
    if (option?.value === null || option?.value === undefined || option?.value === '') {
        if (!includeEmpty) return {};
        return { qualificationId: null as number | string | null, currentQualification: '' };
    }
    const label = cleanText(option.label);
    const raw = option.value;
    const rawText = cleanText(raw);
    if (label && rawText.toLowerCase() === label.toLowerCase()) {
        return { qualificationId: null as number | string | null, currentQualification: label };
    }
    const asNumber = typeof raw === 'number' ? raw : Number(rawText);
    const qualificationId = rawText !== '' && Number.isFinite(asNumber) ? asNumber : raw;
    return {
        qualificationId,
        currentQualification: label || rawText,
    };
};

export const extractSchoolType = (contact: any) => {
    const obj = typeof contact?.schoolType === 'object' && contact?.schoolType ? contact.schoolType : null;
    const id =
        contact?.schoolTypeId ??
        contact?.school_type_id ??
        contact?.SchoolTypeID ??
        obj?.id ??
        (typeof contact?.schoolType === 'number' ? contact.schoolType : null);
    const name = String(
        obj?.name ||
            contact?.schoolTypeName ||
            contact?.school_type_name ||
            (typeof contact?.schoolType === 'string' && !/^\d+$/.test(contact.schoolType)
                ? contact.schoolType
                : '') ||
            ''
    ).trim();
    return {
        id: id === null || id === undefined || id === '' ? null : id,
        name,
    };
};

export const extractMajorGroup = (contact: any) => {
    const obj = typeof contact?.majorGroup === 'object' && contact?.majorGroup ? contact.majorGroup : null;
    const id =
        contact?.majorGroupId ??
        contact?.major_group_id ??
        obj?.id ??
        (typeof contact?.majorGroup === 'number' ? contact.majorGroup : null);
    const name = String(
        obj?.name ||
            contact?.majorGroupName ||
            contact?.major_group_name ||
            (typeof contact?.majorGroup === 'string' && !/^\d+$/.test(contact.majorGroup)
                ? contact.majorGroup
                : '') ||
            ''
    ).trim();
    return {
        id: id === null || id === undefined || id === '' ? null : id,
        name,
    };
};

export const buildAcademicContactFields = (input: {
    academicTrack?: string | null;
    resultPending?: boolean;
    qualification?: QualificationOption;
    schoolOrCollege?: string | null;
    boardOrUniversity?: string | null;
    streamOrDegree?: string | null;
    tenthPercentage?: string | null;
    twelfthPercentage?: string | null;
    passingYear?: string | null;
    cutoffScore?: string | null;
    degreeMarks?: string | null;
    entranceScore?: string | null;
    admissionEntryType?: string | null;
    majorGroupId?: string | number | null;
    includeEmptyQualification?: boolean;
}) => {
    const track = cleanText(input.academicTrack);
    const pending = Boolean(input.resultPending);
    const isTwelfthTrack = track === '12th Completed / UG Admission';
    const isUgTrack = track === 'UG Completed / PG Admission';
    const isDiplomaTrack = track === 'Diploma / Lateral Entry';
    const twelfthMarks = pending || !isTwelfthTrack ? '' : cleanText(input.twelfthPercentage);
    const ugTwelfthMarks = isUgTrack ? cleanText(input.twelfthPercentage) : '';
    const degreeMarks = pending || (!isUgTrack && !isDiplomaTrack) ? '' : cleanText(input.degreeMarks);
    const cutoff = pending || !isTwelfthTrack ? '' : cleanText(input.cutoffScore);
    const entrance = pending || (!isUgTrack && !isDiplomaTrack) ? '' : cleanText(input.entranceScore);

    return {
        ...qualificationPayload(input.qualification, Boolean(input.includeEmptyQualification)),
        schoolOrCollege: cleanText(input.schoolOrCollege),
        boardOrUniversity: cleanText(input.boardOrUniversity),
        streamOrDegree: cleanText(input.streamOrDegree),
        resultPending: pending,
        tenthPercentage: cleanText(input.tenthPercentage),
        twelfthPercentage: isTwelfthTrack ? twelfthMarks : ugTwelfthMarks,
        marksPercentage: isTwelfthTrack ? twelfthMarks : degreeMarks,
        cutoffScore: isTwelfthTrack ? cutoff : entrance,
        passingYear: cleanText(input.passingYear),
        admissionEntryType: isDiplomaTrack ? toAdmissionEntryType(input.admissionEntryType) : '',
        majorGroupId:
            input.majorGroupId === null || input.majorGroupId === undefined || input.majorGroupId === ''
                ? null
                : input.majorGroupId,
    };
};
