import React, { useEffect, useMemo, useRef } from 'react';
import { Loader2, Search, UserPlus, X } from 'lucide-react';
import Modal from '@/common_component/modal';
import CustomSelect from '@/components/Select';
import TextArea from '@/components/TextArea';
import TextInput from '@/components/TextInput';
import useDebounce from '@/common_component/useDebounce';
import Models from '@/imports/models.import';
import {
    capitalizeFLetter,
    confirmAction,
    Failure,
    Success,
    useSetState,
} from '@/utils/functions.utils';

// =============================================================================
// TYPES
// =============================================================================

type Option = { value: string | number; label: string };

export type AssignableContact = {
    id: string | number;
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
    /** Prefill selection when opened from table checkboxes */
    initialSelectedIds?: Array<string | number>;
    /** Prefill staff by id or display name */
    initialAssigneeId?: string | number | null;
    initialStaffName?: string;
    initialRole?: string | null;
    /** Called after successful assign-bulk (parent refreshes list) */
    onSuccess?: (payload: {
        contactIds: Array<string | number>;
        assigneeId: string | number;
        note: string;
    }) => void | Promise<void>;
}

// =============================================================================
// HELPERS
// =============================================================================

const ROLE_OPTIONS: Option[] = [
    { value: 'telecaller', label: 'Telecaller' },
    { value: 'counsellor', label: 'Counsellor' },
];

const SELECT_USER_VALUE = 'Select User';
const SELECT_USER_OPTION: Option = { value: SELECT_USER_VALUE, label: 'Select User' };

const isSelectUserValue = (value: unknown) => String(value) === SELECT_USER_VALUE;

const formatPhone = (phone: string) => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length === 10) return `${digits.slice(0, 5)} ${digits.slice(5)}`;
    return phone || '—';
};

const isUnassignedContact = (c: AssignableContact) =>
    c.assignment_status === 'Unassigned' || !c.assigned_to || c.assigned_to === '—';

const toNumericId = (id: string | number) => {
    const n = Number(id);
    return Number.isFinite(n) && String(n) === String(id) ? n : id;
};

const formatStaffLabel = (item: any) =>
    capitalizeFLetter(
        item?.name ||
        `${item?.first_name || ''} ${item?.last_name || ''}`.trim() ||
        item?.username ||
        (item?.id != null ? `Staff #${item.id}` : '')
    );

const mapUnassignedRows = (res: any): AssignableContact[] => {
    const rawList = res?.data || res?.results || (Array.isArray(res) ? res : []);
    return rawList
        .map((item: any) => {
            const assignedName = item?.assignedToName || item?.assigned_to || '';
            const assignedToId = item?.assignedToId ?? item?.assigned_to_id ?? null;
            const unassigned =
                item?.assignmentStatus === 'Unassigned' ||
                (!assignedToId && (!assignedName || assignedName === 'Unassigned' || assignedName === '—'));
            return {
                id: item?.id,
                student_name: capitalizeFLetter(item?.studentName || item?.student_name) || '',
                phone_number: item?.mobile || item?.phone_number || '',
                assignment_status: (unassigned ? 'Unassigned' : 'Assigned') as
                    | 'Assigned'
                    | 'Unassigned',
                assigned_to: unassigned ? '—' : String(assignedName || '—'),
            };
        })
        .filter(isUnassignedContact);
};

const resolveRoleOption = (role?: string | null): Option =>
    ROLE_OPTIONS.find((o) => String(o.value) === String(role || '')) || ROLE_OPTIONS[0];

// =============================================================================
// COMPONENT
// =============================================================================

const AssignContactsModal: React.FC<AssignContactsModalProps> = ({
    open,
    onClose,
    initialSelectedIds = [],
    initialAssigneeId = null,
    initialStaffName,
    initialRole = 'telecaller',
    onSuccess,
}) => {
    // ── Unified State ────────────────────────────────────────────────────────
    const [state, setState] = useSetState({
        contacts: [] as AssignableContact[],
        contactsLoading: false,
        contactSearch: '',
        selectedIds: [] as string[],
        assignmentRole: ROLE_OPTIONS[0] as Option,
        assignee: SELECT_USER_OPTION as Option | null,
        note: '',
        error: '',
        isSubmitting: false,

        telecallerOptions: [SELECT_USER_OPTION] as Option[],
        telecallerPage: 1,
        telecallerHasNext: null as any,
        telecallerLoading: false,
    });

    const debouncedContactSearch = useDebounce(state.contactSearch, 300);
    const contactsReqRef = useRef(0);
    const lastFetchedSearchRef = useRef('');

    // ── Open / reset ─────────────────────────────────────────────────────────
    useEffect(() => {
        if (!open) return;
        const nextRole = resolveRoleOption(initialRole);
        lastFetchedSearchRef.current = '';
        resetForm(nextRole);
        loadTelecallerList(String(nextRole.value), true);
        loadUnassignedContacts('', true);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    useEffect(() => {
        if (!open) return;
        if (debouncedContactSearch !== state.contactSearch) return;
        const trimmed = debouncedContactSearch.trim();
        if (trimmed === lastFetchedSearchRef.current) return;
        lastFetchedSearchRef.current = trimmed;
        loadUnassignedContacts(trimmed, false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, debouncedContactSearch, state.contactSearch]);

    const resetForm = (role: Option = ROLE_OPTIONS[0]) => {
        setState({
            contacts: [],
            contactsLoading: false,
            contactSearch: '',
            selectedIds: [],
            assignmentRole: role,
            assignee: SELECT_USER_OPTION,
            note: '',
            error: '',
            isSubmitting: false,
            telecallerOptions: [SELECT_USER_OPTION],
            telecallerPage: 1,
            telecallerHasNext: null,
            telecallerLoading: false,
        });
    };

    // =========================================================================
    // API FUNCTIONS
    // =========================================================================

    const loadTelecallerList = async (role?: string | null, prefill = false) => {
        const roleValue = role ?? state.assignmentRole?.value ?? ROLE_OPTIONS[0].value;
        try {
            setState({ telecallerLoading: true });
            const res: any = await Models.user.userList(1, { role: roleValue });
            const list = res?.data ?? res?.results ?? [];
            const userOpts: Option[] = (list || []).map((item: any) => ({
                value: item?.id,
                label: formatStaffLabel(item),
            }));
            const opts: Option[] = [SELECT_USER_OPTION, ...userOpts];
            const hasNext = res?.meta?.next ? res?.meta?.next : null;

            const matched = prefill
                ? userOpts.find((o) => String(o.value) === String(initialAssigneeId)) ||
                  userOpts.find(
                      (o) =>
                          initialStaffName &&
                          String(o.label).toLowerCase() === String(initialStaffName).toLowerCase()
                  ) ||
                  SELECT_USER_OPTION
                : SELECT_USER_OPTION;

            setState({
                telecallerOptions: opts,
                telecallerPage: 1,
                telecallerHasNext: hasNext,
                telecallerLoading: false,
                assignee: matched,
            });
        } catch (error) {
            setState({
                telecallerLoading: false,
                telecallerOptions: [SELECT_USER_OPTION],
                assignee: SELECT_USER_OPTION,
            });
            console.log('loadTelecallerList error:', error);
        }
    };

    const loadMoreTelecallerList = async () => {
        if (!state.telecallerHasNext || state.telecallerLoading) return;
        const roleValue = state.assignmentRole?.value;
        if (!roleValue) return;
        try {
            setState({ telecallerLoading: true });
            const nextPage = (state.telecallerPage || 1) + 1;
            const res: any = await Models.user.userList(nextPage, { role: roleValue });
            const list = res?.data ?? res?.results ?? [];
            const opts: Option[] = (list || []).map((item: any) => ({
                value: item?.id,
                label: formatStaffLabel(item),
            }));
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                telecallerOptions: [...state.telecallerOptions, ...opts],
                telecallerPage: nextPage,
                telecallerHasNext: hasNext,
                telecallerLoading: false,
            });
        } catch (error) {
            setState({ telecallerLoading: false });
            console.log('loadMoreTelecallerList error:', error);
        }
    };

    const loadUnassignedContacts = async (search = '', applyInitialSelection = false) => {
        const reqId = ++contactsReqRef.current;
        try {
            setState({ contactsLoading: true });
            const params: Record<string, any> = {
                assignment_bucket: 'unassigned',
                page_size: 100,
                pagination: true,
            };
            const trimmedSearch = search.trim();
            if (trimmedSearch) {
                params.search = trimmedSearch;
            }
            const res: any = await Models.contacts.list(1, params);
            if (reqId !== contactsReqRef.current) return;
            const contacts = mapUnassignedRows(res);
            if (applyInitialSelection) {
                const allowed = new Set(contacts.map((c) => String(c.id)));
                const selectedIds = (initialSelectedIds || [])
                    .map(String)
                    .filter((id) => allowed.has(id));
                setState({
                    contacts,
                    selectedIds,
                    contactsLoading: false,
                });
            } else {
                setState({
                    contacts,
                    contactsLoading: false,
                });
            }
        } catch (error) {
            if (reqId !== contactsReqRef.current) return;
            setState({
                contactsLoading: false,
                contacts: [],
                ...(applyInitialSelection ? { selectedIds: [] } : {}),
            });
            console.log('loadUnassignedContacts error:', error);
            Failure('Failed to load unassigned contacts');
        }
    };

    const filteredContacts = useMemo(() => {
        const q = state.contactSearch.trim().toLowerCase();
        if (!q) return state.contacts;
        const digits = q.replace(/\D/g, '');
        return state.contacts.filter((contact) => {
            const name = String(contact.student_name || '').toLowerCase();
            const phone = String(contact.phone_number || '').toLowerCase();
            const phoneDigits = phone.replace(/\D/g, '');
            return (
                name.includes(q) ||
                phone.includes(q) ||
                (digits.length > 0 && phoneDigits.includes(digits))
            );
        });
    }, [state.contacts, state.contactSearch]);

    // =========================================================================
    // HANDLERS
    // =========================================================================

    const toggleContact = (id: string) => {
        setState({
            selectedIds: state.selectedIds.includes(id)
                ? state.selectedIds.filter((x) => x !== id)
                : [...state.selectedIds, id],
            error: '',
        });
    };

    const selectAllUnassigned = () => {
        const merged = new Set([
            ...state.selectedIds,
            ...filteredContacts.map((c) => String(c.id)),
        ]);
        setState({
            selectedIds: Array.from(merged),
            error: '',
        });
    };

    const clearSelection = () => {
        setState({ selectedIds: [], error: '' });
    };

    const bodyData = () => {
        const contactIds = state.selectedIds.map(toNumericId);
        const assigneeId =
            state.assignee?.value != null && !isSelectUserValue(state.assignee.value)
                ? toNumericId(state.assignee.value)
                : null;
        return {
            contactIds,
            assigneeId,
            note: state.note.trim(),
        };
    };

    const submitAssign = async () => {
        const payload = bodyData();
        if (payload.assigneeId == null || payload.assigneeId === '') {
            setState({ error: 'Please select a user' });
            return;
        }

        try {
            setState({ isSubmitting: true, error: '' });
            await Models.contacts.assignBulk({
                contactIds: payload.contactIds,
                assigneeId: payload.assigneeId,
                note: payload.note,
            });
            Success(
                `Assigned ${payload.contactIds.length} contact${payload.contactIds.length === 1 ? '' : 's'
                } to ${state.assignee?.label || 'staff'}`
            );
            await Promise.resolve(
                onSuccess?.({
                    contactIds: payload.contactIds,
                    assigneeId: payload.assigneeId,
                    note: payload.note,
                })
            );
            setState({ isSubmitting: false });
            onClose();
        } catch (error: any) {
            setState({ isSubmitting: false });
            Failure(error?.message || error?.error || 'Failed to assign contacts');
        }
    };

    const handleAssign = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!state.assignee?.value || isSelectUserValue(state.assignee.value)) {
            setState({ error: 'Please select a user' });
            return;
        }
        if (state.selectedIds.length === 0) {
            setState({ error: 'Select at least one contact' });
            return;
        }

        const payload = bodyData();
        if (payload.assigneeId == null || payload.assigneeId === '') {
            setState({ error: 'Please select a user' });
            return;
        }

        const count = payload.contactIds.length;
        confirmAction({
            title: 'Confirm assignment?',
            text: `Are you sure to assign ${count} contact${count === 1 ? '' : 's'} to ${
                state.assignee?.label || 'the selected user'
            }?`,
            confirmButtonText: 'Yes, assign',
            cancelButtonText: 'Cancel',
            onConfirm: () => {
                void submitAssign();
            },
        });
    };

    const selectedCount = state.selectedIds.length;
    const hasSelectedUser = Boolean(state.assignee?.value) && !isSelectUserValue(state.assignee?.value);

    // =========================================================================
    // RENDER
    // =========================================================================

    return (
        <Modal
            open={open}
            close={onClose}
            maxWidth="max-w-xl"
            addHeader={
                <div className="flex items-center gap-2.5 py-1">
                    <UserPlus className="h-5 w-5 text-green" />
                    <span className="section-title !text-[16px] sm:!text-[17px]">Assign Contacts</span>
                </div>
            }
            renderComponent={() => (
                <form onSubmit={handleAssign} className="space-y-4" noValidate>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="field-label">
                                User Role <span className="text-red-500">*</span>
                            </label>
                            <CustomSelect
                                options={ROLE_OPTIONS}
                                value={state.assignmentRole}
                                onChange={(opt) => {
                                    const nextRole = opt
                                        ? { value: String(opt.value), label: String(opt.label || '') }
                                        : ROLE_OPTIONS[0];
                                    setState({
                                        assignmentRole: nextRole,
                                        assignee: SELECT_USER_OPTION,
                                        error: '',
                                    });
                                    loadTelecallerList(String(nextRole.value));
                                }}
                                placeholder="Choose Role"
                                isClearable={false}
                                isSearchable={false}
                                bgColor="#ffffff"
                            />
                        </div>
                        <div>
                            <label className="field-label">
                                Assign To <span className="text-red-500">*</span>
                            </label>
                            <CustomSelect
                                options={state.telecallerOptions}
                                value={state.assignee || SELECT_USER_OPTION}
                                onChange={(opt) =>
                                    setState({
                                        assignee: opt || SELECT_USER_OPTION,
                                        error: '',
                                    })
                                }
                                placeholder="Select User"
                                isClearable={false}
                                isSearchable
                                bgColor="#ffffff"
                                loading={state.telecallerLoading}
                                loadMore={loadMoreTelecallerList}
                            />
                        </div>
                    </div>

                    <div>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <p className="m-0 body-text font-semibold text-primary">
                                Unassigned Contacts ({selectedCount} selected)
                            </p>
                            <div className="flex items-center gap-3 body-sub-text">
                                <button
                                    type="button"
                                    onClick={selectAllUnassigned}
                                    className="font-semibold text-green transition hover:text-[#1a5234]"
                                    disabled={filteredContacts.length === 0 || state.contactsLoading}
                                >
                                    {state.contactSearch.trim()
                                        ? `Select Visible (${filteredContacts.length})`
                                        : `All Unassigned (${state.contacts.length})`}
                                </button>
                                <button
                                    type="button"
                                    onClick={clearSelection}
                                    className="font-medium text-secondary transition hover:text-primary"
                                >
                                    Clear
                                </button>
                            </div>
                        </div>

                        <div className="mb-2">
                            <TextInput
                                value={state.contactSearch}
                                onChange={(val: string) => setState({ contactSearch: val })}
                                placeholder="Search contact by name or mobile"
                                bgColor="#ffffff"
                                icon={<Search />}
                                iconRight={
                                    state.contactSearch ? (
                                        <button
                                            type="button"
                                            onClick={() => setState({ contactSearch: '' })}
                                            className="text-gray-400 transition hover:text-gray-600"
                                            aria-label="Clear search"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    ) : undefined
                                }
                            />
                        </div>

                        <div className="max-h-[220px] overflow-y-auto rounded-md border border-[#e5e7eb] bg-white dark:border-[#26332c] dark:bg-[#0e1726]">
                            {state.contactsLoading ? (
                                <p className="flex items-center justify-center gap-2 px-3 py-6 body-sub-text text-secondary">
                                    <Loader2 className="h-4 w-4 animate-spin text-green" />
                                    Loading unassigned contacts…
                                </p>
                            ) : filteredContacts.length === 0 ? (
                                <p className="px-3 py-6 text-center body-sub-text text-secondary">
                                    {state.contactSearch.trim()
                                        ? 'No contacts match your search'
                                        : 'No unassigned contacts available'}
                                </p>
                            ) : (
                                filteredContacts.map((contact) => {
                                    const id = String(contact.id);
                                    const checked = state.selectedIds.includes(id);
                                    return (
                                        <label
                                            key={id}
                                            className="flex cursor-pointer items-center gap-3 border-b border-[#f3f4f6] px-3 py-2.5 last:border-b-0 hover:bg-[#f7f9f7] dark:border-[#1f2937] dark:hover:bg-[#14281c]/50"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => toggleContact(id)}
                                                className="h-3.5 w-3.5 shrink-0 rounded border-[#e5e7eb] text-green focus:ring-[#246B45]"
                                            />
                                            <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                                <span className="body-text font-semibold text-primary">
                                                    {contact.student_name}
                                                </span>
                                                <span className="body-sub-text font-medium text-secondary">
                                                    {formatPhone(contact.phone_number)}
                                                </span>
                                            </div>
                                            <span className="shrink-0 body-sub-text font-medium text-secondary">
                                                Unassigned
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
                            value={state.note}
                            onChange={(v: string) => setState({ note: v })}
                            placeholder="e.g. Priority outreach for today"
                            rows={3}
                        />
                    </div>

                    {state.error ? (
                        <p className="m-0 body-sub-text font-medium text-red-600">{state.error}</p>
                    ) : null}

                    <div className="flex items-center justify-end gap-2.5 border-t border-[#f3f4f6] pt-4 dark:border-[#1f2937]">
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn-action-outline !py-2"
                            disabled={state.isSubmitting}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn-action-solid !py-2"
                            disabled={
                                selectedCount === 0 ||
                                !hasSelectedUser ||
                                state.isSubmitting ||
                                state.contactsLoading
                            }
                        >
                            {state.isSubmitting ? (
                                <span className="inline-flex items-center gap-1.5">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Assigning…
                                </span>
                            ) : (
                                `Assign ${selectedCount} Contact${selectedCount === 1 ? '' : 's'}`
                            )}
                        </button>
                    </div>
                </form>
            )}
        />
    );
};

export default AssignContactsModal;
