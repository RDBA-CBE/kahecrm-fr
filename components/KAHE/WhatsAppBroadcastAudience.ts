import type { AudienceStudentOption } from '@/components/KAHE/WhatsAppBroadcastPanel';

const FILTERED_AUDIENCE_STORAGE_KEY = 'kahecrm.whatsapp.filteredAudience';

const isAudienceStudentOption = (value: unknown): value is AudienceStudentOption => {
    if (typeof value !== 'object' || value === null) return false;

    const contact = value as Record<string, unknown>;
    const stringFields = [
        'id',
        'recordNumber',
        'studentName',
        'mobile',
        'city',
        'institution',
        'course',
        'qualification',
        'stage',
        'source',
        'academicYear',
    ];

    return (
        stringFields.every((field) => typeof contact[field] === 'string') &&
        (contact.consent === 'Opted In' || contact.consent === 'Opted Out')
    );
};

export const storeFilteredWhatsAppAudience = (contacts: AudienceStudentOption[]) => {
    window.sessionStorage.setItem(FILTERED_AUDIENCE_STORAGE_KEY, JSON.stringify(contacts));
};

export const takeFilteredWhatsAppAudience = (): AudienceStudentOption[] | null => {
    const serialized = window.sessionStorage.getItem(FILTERED_AUDIENCE_STORAGE_KEY);
    if (serialized === null) return null;

    window.sessionStorage.removeItem(FILTERED_AUDIENCE_STORAGE_KEY);
    const parsed: unknown = JSON.parse(serialized);
    if (!Array.isArray(parsed) || !parsed.every(isAudienceStudentOption)) {
        throw new Error('Stored WhatsApp audience has an invalid format');
    }

    return parsed;
};
