import React, { useEffect, useState } from 'react';
import { Loader2, Mail } from 'lucide-react';
import Modal from '@/common_component/modal';
import TextInput from '@/components/TextInput';
import SiblingConflictModal from '@/components/KAHE/SiblingConflictModal';
import Models from '@/imports/models.import';
import { Failure, Success } from '@/utils/functions.utils';
import {
    parseSiblingConflict,
    type SiblingConflictInfo,
} from '@/utils/siblingConflict.utils';

export type SendEmailRequest = {
    contact: any;
    /** Continue with the page's existing Send Email action using the available or updated email. */
    send: (email: string) => void;
    /** Optional refresh after the email is saved on the contact. */
    onUpdated?: (email: string) => void | Promise<void>;
};

type OpenHandler = (request: SendEmailRequest) => void;

let openHandler: OpenHandler | null = null;

const EMPTY_EMAIL_VALUES = new Set(['', '-', '—', '–', 'n/a', 'na', 'null', 'undefined', 'not recorded']);

const normalizeEmail = (value: unknown) => {
    if (value === null || value === undefined) return '';
    const text = String(value).trim();
    if (EMPTY_EMAIL_VALUES.has(text.toLowerCase())) return '';
    return text;
};

export const getContactEmail = (contact: any) => {
    if (!contact) return '';
    const candidates = [
        contact.email,
        contact.student_email,
        contact.email_id,
        contact.allData?.email,
        contact.allData?.student_email,
        contact.allData?.email_id,
        contact.contact?.email,
    ];
    for (const candidate of candidates) {
        const email = normalizeEmail(candidate);
        if (email) return email;
    }
    return '';
};

const getContactId = (contact: any) => {
    const candidates = [
        contact?.contact_id,
        contact?.contactId,
        contact?.allData?.contactId,
        contact?.allData?.contact_id,
        contact?.id,
        contact?.allData?.id,
        contact?.enquiry_id,
    ];
    const found = candidates.find((value) => value !== null && value !== undefined && String(value).trim() !== '');
    return found ?? null;
};

const getContactName = (contact: any) => {
    const name =
        contact?.student_name ||
        contact?.studentName ||
        contact?.name ||
        contact?.allData?.studentName ||
        '';
    const text = String(name).trim();
    if (!text || text === '-' || text === '—') return '';
    return text;
};

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const applyEmailToContact = (contact: any, email: string) => {
    if (!contact || typeof contact !== 'object') return;
    contact.email = email;
    if ('student_email' in contact) contact.student_email = email;
    if ('email_id' in contact) contact.email_id = email;
    if (contact.allData && typeof contact.allData === 'object') {
        contact.allData.email = email;
    }
};

/**
 * Start Send Email from an action column.
 * If the contact already has an email, continue immediately.
 * Otherwise open the shared popup to update the email, then continue sending.
 */
export const requestSendEmail = (request: SendEmailRequest) => {
    const email = getContactEmail(request.contact);
    if (email) {
        request.send(email);
        return;
    }
    if (openHandler) {
        openHandler(request);
        return;
    }
    Failure('This contact has no email. Please update the email to send email.');
};

const MissingEmailPopup: React.FC = () => {
    const [request, setRequest] = useState<SendEmailRequest | null>(null);
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [siblingConflict, setSiblingConflict] = useState<SiblingConflictInfo | null>(null);
    const [siblingApproving, setSiblingApproving] = useState(false);

    useEffect(() => {
        openHandler = (next) => {
            setRequest(next);
            setEmail('');
            setError('');
            setSaving(false);
            setSiblingConflict(null);
            setSiblingApproving(false);
        };
        return () => {
            openHandler = null;
        };
    }, []);

    const close = () => {
        if (saving || siblingApproving) return;
        setRequest(null);
        setEmail('');
        setError('');
        setSiblingConflict(null);
    };

    const finishUpdate = async (savedEmail: string, current: SendEmailRequest) => {
        applyEmailToContact(current.contact, savedEmail);
        setRequest(null);
        setEmail('');
        setError('');
        setSiblingConflict(null);
        Success('Email updated successfully. Continuing to send email.');
        try {
            await Promise.resolve(current.onUpdated?.(savedEmail));
        } catch (refreshError) {
            console.log('refresh after email update error:', refreshError);
        }
        current.send(savedEmail);
    };

    const saveEmail = async (approveSibling = false) => {
        if (!request) return;
        const nextEmail = email.trim();
        if (!nextEmail) {
            setError('Please enter an email address');
            return;
        }
        if (!isValidEmail(nextEmail)) {
            setError('Enter a valid email address');
            return;
        }

        const contactId = getContactId(request.contact);
        if (contactId == null) {
            Failure('Contact id not found.');
            return;
        }

        try {
            if (approveSibling) setSiblingApproving(true);
            else setSaving(true);
            setError('');
            await Models.contacts.update(
                {
                    email: nextEmail,
                    ...(approveSibling ? { approveSibling: true } : {}),
                },
                contactId
            );
            await finishUpdate(nextEmail, request);
        } catch (updateError: any) {
            const sibling = parseSiblingConflict(updateError);
            if (sibling && !approveSibling) {
                setSiblingConflict(sibling);
                return;
            }
            const message =
                typeof updateError === 'string'
                    ? updateError
                    : updateError?.message || updateError?.error || 'Failed to update email';
            setError(message);
            Failure(message);
        } finally {
            setSaving(false);
            setSiblingApproving(false);
        }
    };

    const contactName = getContactName(request?.contact);

    return (
        <>
            <Modal
                open={Boolean(request) && !siblingConflict}
                close={close}
                maxWidth="max-w-md"
                zClass="z-[80]"
                addHeader={
                    <div className="py-1 pr-6">
                        <div className="section-title !text-[16px] sm:!text-[17px]">Update Email</div>
                    </div>
                }
                renderComponent={() => (
                    <form
                        className="space-y-4"
                        onSubmit={(event) => {
                            event.preventDefault();
                            saveEmail(false);
                        }}
                    >
                        <div className="flex items-start gap-3 rounded-md border border-[#f3dfb0] bg-[#fff8e8] px-3.5 py-3 dark:border-yellow-900/40 dark:bg-yellow-950/20">
                            <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#b7791f]" />
                            <p className="text-[13px] leading-5 text-gray-700 dark:text-gray-200">
                                {contactName
                                    ? `${contactName} has no email. Please update the email to send email.`
                                    : 'This contact has no email. Please update the email to send email.'}
                            </p>
                        </div>

                        <TextInput
                            title="Email"
                            name="contact-email"
                            type="email"
                            required
                            value={email}
                            placeholder="Enter email address"
                            error={error}
                            autoFocus
                            disabled={saving}
                            onChange={(value: string) => {
                                setEmail(value);
                                if (error) setError('');
                            }}
                        />

                        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                className="btn-modal-outline"
                                onClick={close}
                                disabled={saving}
                            >
                                Cancel
                            </button>
                            <button type="submit" className="btn-modal-solid" disabled={saving}>
                                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                                {saving ? 'Updating...' : 'Update Email'}
                            </button>
                        </div>
                    </form>
                )}
            />

            <SiblingConflictModal
                open={Boolean(siblingConflict)}
                conflict={siblingConflict}
                approving={siblingApproving}
                onCancel={() => {
                    if (siblingApproving) return;
                    setSiblingConflict(null);
                }}
                onApproveSibling={() => saveEmail(true)}
            />
        </>
    );
};

export default MissingEmailPopup;
