export type SiblingMatchedContact = {
    id: string | number;
    enquiryId?: string;
    studentName?: string;
    mobile?: string;
    parentName?: string;
    parentMobile?: string;
    admissionStage?: string;
    interestedInstitution?: string;
    interestedCourse?: string;
    email?: string;
    city?: string;
};

export const normalizeMatchedContacts = (raw: unknown): SiblingMatchedContact[] => {
    if (!Array.isArray(raw)) return [];
    return raw
        .filter((item) => item && (item.id != null || item.enquiryId || item.enquiry_id))
        .map((item: any) => ({
            id: item.id,
            enquiryId: item.enquiryId || item.enquiry_id,
            studentName: item.studentName || item.student_name,
            mobile: item.mobile,
            parentName: item.parentName || item.parent_name,
            parentMobile: item.parentMobile || item.parent_mobile,
            admissionStage: item.admissionStage || item.admission_stage,
            interestedInstitution: item.interestedInstitution || item.interested_institution,
            interestedCourse: item.interestedCourse || item.interested_course,
            email: item.email,
            city:
                typeof item.city === 'object'
                    ? item.city?.city_name || item.city?.name
                    : item.city,
        }));
};

export type SiblingConflictInfo = {
    message: string;
    matchedContact: SiblingMatchedContact | null;
    matchedContacts: SiblingMatchedContact[];
};

const asObject = (value: unknown): Record<string, any> | null =>
    value && typeof value === 'object' ? (value as Record<string, any>) : null;

/** Detect API "possible sibling" / approveSibling confirmation errors. */
export const parseSiblingConflict = (error: unknown): SiblingConflictInfo | null => {
    const axiosData = asObject((error as any)?.response?.data);
    const payload = axiosData || asObject(error);
    if (!payload && typeof error !== 'string') return null;

    const nested = asObject(payload?.data) || payload;
    const message = String(
        payload?.message ||
            payload?.error ||
            nested?.message ||
            nested?.error ||
            (typeof error === 'string' ? error : '') ||
            ''
    );
    const classification = String(
        nested?.classification || payload?.classification || ''
    ).toLowerCase();
    const requires = Boolean(
        nested?.requiresSiblingApproval ?? payload?.requiresSiblingApproval
    );
    const isSibling =
        classification === 'possible_sibling' ||
        requires ||
        /possible sibling|approveSibling\s*=\s*true/i.test(message);

    if (!isSibling) return null;

    let matchedContacts = normalizeMatchedContacts(
        nested?.matchedContacts ?? payload?.matchedContacts
    );
    const rawMatchedContact =
        nested?.matchedContact || payload?.matchedContact || matchedContacts[0] || null;
    const matchedContact = rawMatchedContact
        ? normalizeMatchedContacts([rawMatchedContact])[0] || null
        : null;
    if (!matchedContacts.length && matchedContact) {
        matchedContacts = [matchedContact];
    }

    return {
        message:
            message ||
            'Parent number is found in an existing contact. Please confirm to continue as sibling.',
        matchedContact,
        matchedContacts,
    };
};

export const isSiblingConflictError = (error: unknown) => Boolean(parseSiblingConflict(error));
