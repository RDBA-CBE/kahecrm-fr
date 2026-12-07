import React, { useEffect, useMemo, useState } from 'react';
import { UserPlus } from 'lucide-react';
import Modal from '@/common_component/modal';
import CustomSelect from '@/components/Select';
import TextArea from '@/components/TextArea';

export type AssignableContact = {
    id: string;
    student_name: string;
    phone_number: string;
    assignment_status?: 'Assigned' | 'Unassigned' | string;
    assigned_to?: string;
};

export type AssignStaffOption = {
    id: string;
    name: string;
    total: number;
    today: number;
};

export interface AssignContactsModalProps {
    open: boolean;
    onClose: () => void;
    contacts: AssignableContact[];
    staff: AssignStaffOption[];
    initialSelectedIds?: string[];
    initialStaffName?: string;
    onAssign: (payload: { staffName: string; contactIds: string[]; note: string }) => void;
}

const formatPhone = (phone: string) => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length === 10) return `${digits.slice(0, 5)} ${digits.slice(5)}`;
    return phone || '—';
};

const AssignContactsModal: React.FC<AssignContactsModalProps> = ({
    open,
    onClose,
    contacts,
    staff,
    initialSelectedIds = [],
    initialStaffName,
    onAssign,
}) => {
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [staffName, setStaffName] = useState('');
    const [note, setNote] = useState('');
    const [error, setError] = useState('');

    const staffOptions = useMemo(
        () =>
            staff.map((s) => ({
                value: s.name,
                label: `${s.name} (${s.total} active · ${s.today} today)`,
            })),
        [staff]
    );

    useEffect(() => {
        if (!open) return;
        const fallbackStaff = initialStaffName || staff[0]?.name || '';
        setSelectedIds(initialSelectedIds.filter((id) => contacts.some((c) => c.id === id)));
        setStaffName(fallbackStaff);
        setNote('');
        setError('');
    }, [open, initialSelectedIds, initialStaffName, contacts, staff]);

    const unassigned = useMemo(
        () =>
            contacts.filter(
                (c) =>
                    c.assignment_status === 'Unassigned' ||
                    !c.assigned_to ||
                    c.assigned_to === '—'
            ),
        [contacts]
    );

    const selectedStaffOption =
        staffOptions.find((o) => o.value === staffName) || staffOptions[0] || null;

    const toggleContact = (id: string) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
        setError('');
    };

    const selectAllUnassigned = () => {
        setSelectedIds(unassigned.map((c) => c.id));
        setError('');
    };

    const clearSelection = () => {
        setSelectedIds([]);
        setError('');
    };

    const handleAssign = (e: React.FormEvent) => {
        e.preventDefault();
        if (!staffName) {
            setError('Please select a telecaller');
            return;
        }
        if (selectedIds.length === 0) {
            setError('Select at least one contact');
            return;
        }
        onAssign({ staffName, contactIds: selectedIds, note: note.trim() });
        onClose();
    };

    const count = selectedIds.length;

    return (
        <Modal
            open={open}
            close={onClose}
            maxWidth="max-w-xl"
            addHeader={
                <div className="flex items-center gap-2.5 py-1">
                    <UserPlus className="h-5 w-5 text-[#246B45]" />
                    <span className="section-title !text-[16px] sm:!text-[17px]">Assign Contacts</span>
                </div>
            }
            renderComponent={() => (
                <form onSubmit={handleAssign} className="space-y-4" noValidate>
                    <div>
                        <label className="field-label">
                            Assign To Telecaller <span className="text-red-500">*</span>
                        </label>
                        <CustomSelect
                            options={staffOptions}
                            value={selectedStaffOption}
                            onChange={(opt) => {
                                setStaffName(opt ? String(opt.value) : '');
                                setError('');
                            }}
                            placeholder="Select telecaller"
                            isClearable={false}
                            isSearchable
                            bgColor="#ffffff"
                        />
                    </div>

                    <div>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <p className="m-0 text-[13px] font-semibold text-gray-800">
                                Select Contacts ({count} selected)
                            </p>
                            <div className="flex items-center gap-3 text-[13px]">
                                <button
                                    type="button"
                                    onClick={selectAllUnassigned}
                                    className="font-semibold text-[#246B45] transition hover:text-[#1a5234]"
                                >
                                    All Unassigned ({unassigned.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={clearSelection}
                                    className="font-medium text-gray-500 transition hover:text-gray-800"
                                >
                                    Clear
                                </button>
                            </div>
                        </div>

                        <div className="max-h-[220px] overflow-y-auto rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                            {contacts.length === 0 ? (
                                <p className="px-3 py-6 text-center text-[13px] text-gray-500">
                                    No contacts available
                                </p>
                            ) : (
                                contacts.map((contact) => {
                                    const checked = selectedIds.includes(contact.id);
                                    const assignedLabel =
                                        contact.assignment_status === 'Unassigned' ||
                                        !contact.assigned_to ||
                                        contact.assigned_to === '—'
                                            ? 'Unassigned'
                                            : `Assigned: ${contact.assigned_to}`;
                                    return (
                                        <label
                                            key={contact.id}
                                            className="flex cursor-pointer items-center gap-3 border-b border-gray-100 px-3 py-2.5 last:border-b-0 hover:bg-[#f7f9f7] dark:border-gray-800 dark:hover:bg-gray-800/50"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => toggleContact(contact.id)}
                                                className="h-3.5 w-3.5 shrink-0 rounded border-gray-300 text-[#246B45] focus:ring-[#246B45]"
                                            />
                                            <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                                <span className="text-[13px] font-semibold text-gray-900 dark:text-white">
                                                    {contact.student_name}
                                                </span>
                                                <span className="text-[12px] font-medium text-gray-400">
                                                    {formatPhone(contact.phone_number)}
                                                </span>
                                            </div>
                                            <span className="shrink-0 text-[12px] font-medium text-gray-500">
                                                {assignedLabel}
                                            </span>
                                        </label>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    <div>
                        <TextArea
                            title="Assignment Note (Optional)"
                            value={note}
                            onChange={(v: string) => setNote(v)}
                            placeholder="e.g. Priority outreach for today"
                            rows={3}
                        />
                    </div>

                    {error ? <p className="m-0 text-[12px] font-medium text-red-600">{error}</p> : null}

                    <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 pt-4 dark:border-gray-800">
                        <button type="button" onClick={onClose} className="btn-action-outline !py-2 !text-[13px]">
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn-action-solid !py-2 !text-[13px]"
                            disabled={count === 0 || !staffName}
                        >
                            Assign {count} Contact{count === 1 ? '' : 's'}
                        </button>
                    </div>
                </form>
            )}
        />
    );
};

export default AssignContactsModal;
