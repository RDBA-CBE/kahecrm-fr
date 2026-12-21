import type { NextRouter } from 'next/router';
import { Failure } from '@/utils/functions.utils';

const cleanText = (value: unknown): string => {
    if (value === null || value === undefined) return '';
    if (typeof value === 'object') {
        const obj = value as Record<string, any>;
        return cleanText(obj.city_name || obj.name || obj.status || obj.label || '');
    }
    const text = String(value).trim();
    if (!text || text === '-' || text === '—' || text === '–') return '';
    return text;
};

const firstText = (...values: unknown[]) => {
    for (const value of values) {
        const text = cleanText(value);
        if (text) return text;
    }
    return '';
};

const contactIdOf = (contact: any) =>
    firstText(
        contact?.contact_id,
        contact?.contactId,
        contact?.allData?.contactId,
        contact?.allData?.contact_id,
        contact?.id,
        contact?.allData?.id,
        contact?.enquiry_id
    );

/** Open the in-app WhatsApp chat for a contact, using the same query as the contacts pages. */
export const navigateToContactChat = (
    router: NextRouter,
    pathname: string,
    contact: any,
    phoneNum?: string
) => {
    const cleanPhone = String(
        phoneNum ||
            contact?.phone_number ||
            contact?.contact_number ||
            contact?.mobile ||
            contact?.allData?.mobile ||
            ''
    ).replace(/[^0-9]/g, '');

    if (!cleanPhone) {
        Failure('No valid phone number found for WhatsApp');
        return;
    }

    const assignedTo = contact?.assigned_to;
    const owner =
        typeof assignedTo === 'object' && assignedTo
            ? `${assignedTo?.first_name || ''} ${assignedTo?.last_name || ''}`.trim()
            : firstText(
                  assignedTo,
                  contact?.assigned_to_name,
                  contact?.assigned_telecaller,
                  contact?.assigned_counsellor,
                  contact?.owner
              );

    router.push({
        pathname,
        query: {
            contactId: contactIdOf(contact),
            phone: cleanPhone,
            contactName: firstText(contact?.student_name, contact?.studentName, contact?.name),
            recordNumber: firstText(
                contact?.record_number,
                contact?.record_no,
                contact?.enquiry_id,
                contact?.allData?.enquiryId
            ),
            email: firstText(contact?.email, contact?.student_email, contact?.email_id),
            city: firstText(contact?.city),
            institution: firstText(contact?.institution, contact?.interestedInstitution),
            course: firstText(contact?.target_course, contact?.target_programme, contact?.course),
            stage:
                typeof contact?.status === 'object'
                    ? firstText(contact.status?.status)
                    : firstText(contact?.stage, contact?.current_stage, contact?.status, contact?.admission_stage),
            owner: owner === 'Unassigned' ? '' : owner,
        },
    });
};

/** Open the in-app email compose page for a contact, using the same query as the contacts pages. */
export const navigateToContactEmail = (router: NextRouter, pathname: string, email: string) => {
    router.push({
        pathname,
        query: { tab: 'compose', to: email },
    });
};
