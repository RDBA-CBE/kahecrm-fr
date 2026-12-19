type QualificationOption = { value?: string | number | null; label?: string | null } | null | undefined;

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

export const findTwelfthQualification = <T extends { label?: string | null }>(options: T[]): T | null => {
    const exact = options.find((option) => cleanText(option.label).toLowerCase() === '12th');
    if (exact) return exact;
    return options.find((option) => isTwelfthQualificationOption(option)) || null;
};

export const qualificationOptionsForTrack = <T extends { label?: string | null }>(track: string, options: T[]) => {
    if (track === 'UG Completed / PG Admission') {
        return options.filter((option) => !isTwelfthQualificationOption(option));
    }
    return options;
};

/** Keep a saved qualification. On the 12th track, preselect 12th when nothing is chosen. */
export const resolveQualificationSelection = <T extends { label?: string | null }>(
    track: string,
    current: T | null,
    options: T[]
): T | null => {
    if (track === 'UG Completed / PG Admission' && isTwelfthQualificationOption(current)) {
        return null;
    }
    if (track === '12th Completed / UG Admission' && !current) {
        return findTwelfthQualification(options);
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

export const qualificationPayload = (option?: QualificationOption) => {
    if (option?.value === null || option?.value === undefined || option?.value === '') {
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
        ...qualificationPayload(input.qualification),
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
