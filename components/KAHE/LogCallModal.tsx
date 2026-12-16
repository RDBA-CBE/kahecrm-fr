import React, { useEffect } from 'react';
import ReactDOM from 'react-dom';
import { Phone, X, Send, GraduationCap, Loader2 } from 'lucide-react';
import * as Yup from 'yup';
import Models from '@/imports/models.import';
import CustomSelect from '@/components/Select';
import CustomeDatePicker from '@/common_component/datePicker';
import { Validation } from '@/utils/imports.utils';
import {
    capitalizeFLetter,
    Dropdown,
    Failure,
    Success,
    useSetState,
} from '@/utils/functions.utils';
import { AdmissionContact } from './AdmissionsContactsTable';

type Option = { value: string | number; label: string };

const normalizeOutcomeRows = (list: any[]) =>
    (list || []).map((item) => ({
        ...item,
        name: item?.name || item?.outcome_name || '',
    }));

const toYyyyMmDd = (raw: string | Date | null | undefined) => {
    if (!raw) return '';
    if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
        const y = raw.getFullYear();
        const m = String(raw.getMonth() + 1).padStart(2, '0');
        const d = String(raw.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
    const trimmed = String(raw).trim();
    if (!trimmed) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const slash = trimmed.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
    if (slash) {
        const [, d, m, y] = slash;
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) return toYyyyMmDd(parsed);
    return trimmed;
};

/** Convert "HH:mm" (input[type=time]) ↔ "h:mm AM/PM" for API */
const to12HourTime = (hhmm: string) => {
    const match = String(hhmm || '')
        .trim()
        .match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return String(hhmm || '').trim();
    let hour = Number(match[1]);
    const minute = match[2];
    const suffix = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12 || 12;
    return `${hour}:${minute} ${suffix}`;
};

const to24HourTime = (display: string) => {
    const trimmed = String(display || '').trim();
    if (/^\d{2}:\d{2}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) return '';
    let hour = Number(match[1]);
    const minute = match[2];
    const suffix = match[3].toUpperCase();
    if (suffix === 'PM' && hour < 12) hour += 12;
    if (suffix === 'AM' && hour === 12) hour = 0;
    return `${String(hour).padStart(2, '0')}:${minute}`;
};

export interface LogCallModalProps {
    contact: AdmissionContact | null;
    isOpen: boolean;
    onClose: () => void;
    onSaveCall?: (callData: any) => void;
}

const LogCallModal: React.FC<LogCallModalProps> = ({ contact, isOpen, onClose, onSaveCall }) => {
    const [state, setState] = useSetState({
        outcomeOptions: [] as Option[],
        outcomeRows: [] as any[],
        outcomePage: 1,
        outcomeHasNext: null as string | null,
        outcomeLoading: false,
        selectedOutcome: null as Option | null,
        notes: '',
        scheduleFollowUp: false,
        callbackDate: '',
        callbackTime: '',
        referCounsellor: false,
        counsellorOptions: [] as Option[],
        counsellorPage: 1,
        counsellorHasNext: null as string | null,
        counsellorLoading: false,
        selectedCounsellor: null as Option | null,
        referralReason: '',
        appointmentDate: null as Date | null,
        appointmentTime: '',
        appointmentMode: { value: 'On-Campus', label: 'On-Campus' } as Option | null,
        isSaving: false,
        errors: {} as Record<string, string>,
    });

    const APPOINTMENT_MODE_OPTIONS: Option[] = [
        { value: 'On-Campus', label: 'On-Campus' },
        { value: 'Online', label: 'Online' },
        { value: 'Phone', label: 'Phone' },
    ];

    const loadCallOutcomeList = async () => {
        try {
            setState({ outcomeLoading: true });
            const res: any = await Models.masters.call_outcome_list(1);
            const list = normalizeOutcomeRows(res?.data ?? []);
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                outcomeRows: list,
                outcomeOptions: opts,
                outcomePage: 1,
                outcomeHasNext: hasNext,
                outcomeLoading: false,
                selectedOutcome: opts[0] || null,
            });
        } catch (error) {
            setState({ outcomeLoading: false });
            console.error('loadCallOutcomeList error:', error);
        }
    };

    const loadMoreCallOutcomeList = async () => {
        if (!state.outcomeHasNext || state.outcomeLoading) return;
        try {
            setState({ outcomeLoading: true });
            const nextPage = (state.outcomePage || 1) + 1;
            const res: any = await Models.masters.call_outcome_list(nextPage);
            const list = normalizeOutcomeRows(res?.data ?? []);
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                outcomeRows: [...state.outcomeRows, ...list],
                outcomeOptions: [...state.outcomeOptions, ...opts],
                outcomePage: nextPage,
                outcomeHasNext: hasNext,
                outcomeLoading: false,
            });
        } catch (error) {
            setState({ outcomeLoading: false });
            console.error('loadMoreCallOutcomeList error:', error);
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
                selectedCounsellor: opts[0] || null,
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
        document.body.style.overflow = isOpen ? 'hidden' : '';
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        setState({
            notes: '',
            scheduleFollowUp: false,
            callbackDate: '',
            callbackTime: '',
            referCounsellor: false,
            referralReason: '',
            appointmentDate: null,
            appointmentTime: '',
            appointmentMode: { value: 'On-Campus', label: 'On-Campus' },
            errors: {},
        });
        loadCallOutcomeList();
        loadCounsellorList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, contact?.id]);

    if (!isOpen || !contact) return null;

    const contactId = contact.id;
    const selectedRow = state.outcomeRows.find(
        (r) => String(r.id) === String(state.selectedOutcome?.value)
    );
    const nextActionLabel =
        selectedRow?.suggested_next_action || 'Follow-up as required';

    const handleSave = async () => {
        if (contactId == null || contactId === '') {
            Failure('Contact id not found.');
            return;
        }

        const nextAction = state.scheduleFollowUp
            ? 'schedule'
            : state.referCounsellor
              ? 'refer_counsellor'
              : 'complete';
        try {
            await Validation.callLogValidation(nextAction).validate(
                {
                    outcomeId: state.selectedOutcome?.value,
                    remarks: state.notes,
                    followUpDate: toYyyyMmDd(state.callbackDate),
                    followUpTime: to12HourTime(state.callbackTime),
                    referToCounsellorId: state.selectedCounsellor?.value,
                    referralReason: state.referralReason,
                },
                { abortEarly: false }
            );
        } catch (error) {
            if (!(error instanceof Yup.ValidationError)) throw error;

            const fieldNames: Record<string, string> = {
                outcomeId: 'outcome',
                remarks: 'notes',
                followUpDate: 'callbackDate',
                followUpTime: 'callbackTime',
                referToCounsellorId: 'counsellor',
            };
            const validationErrors: Record<string, string> = {};
            error.inner.forEach((validationError) => {
                const field = validationError.path ? fieldNames[validationError.path] || validationError.path : '';
                if (field && !validationErrors[field]) validationErrors[field] = validationError.message;
            });
            setState({ errors: validationErrors });
            return;
        }
        setState({ errors: {} });

        const outcomeId = state.selectedOutcome!.value;
        let body: Record<string, unknown> = {
            outcomeId,
            remarks: state.notes.trim(),
        };

        if (state.scheduleFollowUp) {
            body = {
                ...body,
                nextActionType: 'Schedule Next Follow-up',
                followUpDate: toYyyyMmDd(state.callbackDate),
                followUpTime: to12HourTime(state.callbackTime),
            };
        } else if (state.referCounsellor) {
            body = {
                ...body,
                nextActionType: 'Refer to Counsellor',
                referToCounsellorId: state.selectedCounsellor!.value,
                referralReason: state.referralReason.trim(),
                appointmentDate: toYyyyMmDd(state.appointmentDate) || null,
                appointmentTime: state.appointmentTime
                    ? to12HourTime(state.appointmentTime)
                    : null,
                appointmentMode: state.appointmentMode?.label || state.appointmentMode?.value || null,
            };
        } else {
            body = {
                ...body,
                nextActionType: 'Complete Follow-up',
            };
        }

        try {
            setState({ isSaving: true });
            await Models.contacts.call_log(contactId, body);
            Success('Call update saved');
            onSaveCall?.({ contactId, ...body });
            onClose();
        } catch (error: any) {
            Failure(
                typeof error === 'string'
                    ? error
                    : error?.message || error?.error || 'Failed to save call update'
            );
        } finally {
            setState({ isSaving: false });
        }
    };

    const modal = (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overflow-y-auto">
            <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl dark:bg-[#0e1726] border border-gray-100 dark:border-gray-800 my-8">
                <div className="flex items-start justify-between p-5 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-[#39854a] dark:bg-green-950/40">
                            <Phone className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-gray-900 dark:text-white">
                                Call Update: {contact.student_name}
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                {contact.phone_number} · {contact.city} · {contact.target_course}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto custom-scroll">
                    <div>
                        <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-2">
                            Call Result <span className="text-red-500">*</span>
                        </label>
                        {state.outcomeLoading && !state.outcomeOptions.length ? (
                            <p className="text-xs text-gray-500">Loading outcomes…</p>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {state.outcomeOptions.map((item) => {
                                    const isSelected =
                                        String(state.selectedOutcome?.value) === String(item.value);
                                    return (
                                        <button
                                            key={String(item.value)}
                                            type="button"
                                            onClick={() => setState({ selectedOutcome: item })}
                                            className={`rounded-xl border py-2 px-3 text-xs font-semibold transition text-center ${
                                                isSelected
                                                    ? 'border-[#39854a] bg-[#39854a] text-white shadow-sm font-bold'
                                                    : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700'
                                            }`}
                                        >
                                            {item.label}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                        {state.errors.outcome && (
                            <p className="mt-1 text-xs text-red-600">{state.errors.outcome}</p>
                        )}
                        {state.outcomeHasNext ? (
                            <button
                                type="button"
                                className="mt-2 text-xs font-semibold text-[#39854a]"
                                onClick={loadMoreCallOutcomeList}
                                disabled={state.outcomeLoading}
                            >
                                Load more outcomes
                            </button>
                        ) : null}
                    </div>

                    <div className="flex items-center justify-between rounded-xl bg-gray-50 px-3.5 py-2.5 dark:bg-gray-800/50 text-xs">
                        <span className="font-semibold text-gray-700 dark:text-gray-300">Next Action:</span>
                        <span className="font-bold text-[#39854a]">{nextActionLabel}</span>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                            Call Notes / Student Feedback <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            rows={3}
                            value={state.notes}
                            onChange={(e) => setState({ notes: e.target.value, errors: { ...state.errors, notes: '' } })}
                            placeholder="e.g. Student enquired about fee concessions and hostel facilities."
                            className="w-full rounded-xl border border-gray-200 p-3 text-xs sm:text-sm text-gray-800 placeholder-gray-400 focus:border-[#39854a] focus:outline-none focus:ring-1 focus:ring-[#39854a] dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                        {state.errors.notes && (
                            <p className="mt-1 text-xs text-red-600">{state.errors.notes}</p>
                        )}
                    </div>

                    <div className="rounded-xl border border-gray-200 p-3.5 dark:border-gray-800 space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-gray-900 dark:text-white">
                                <input
                                    type="checkbox"
                                    checked={state.scheduleFollowUp}
                                    onChange={(e) => setState({ scheduleFollowUp: e.target.checked })}
                                    className="h-4 w-4 rounded border-gray-300 accent-[#39854a] text-[#39854a] focus:ring-[#39854a] cursor-pointer"
                                />
                                <span>Schedule Next Follow-up Callback</span>
                            </label>
                            {state.scheduleFollowUp && (
                                <span className="rounded-md bg-green-50 px-2 py-0.5 text-[10px] font-bold text-[#39854a] dark:bg-green-950/40">
                                    Callback Required
                                </span>
                            )}
                        </div>
                        {state.scheduleFollowUp && (
                            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                                <div>
                                    <label className="field-label">
                                        Follow-up Date <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={state.callbackDate}
                                        onChange={(e) =>
                                            setState({
                                                callbackDate: e.target.value,
                                                errors: { ...state.errors, callbackDate: '' },
                                            })
                                        }
                                        className="w-full rounded-md border border-gray-200 bg-white p-2.5 text-[13px] font-normal text-gray-800 focus:border-[#39854a] focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                                    />
                                    {state.errors.callbackDate && (
                                        <p className="mt-1.5 text-xs text-red-600">
                                            {state.errors.callbackDate}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className="field-label">
                                        Preferred Time <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="time"
                                        required
                                        value={to24HourTime(state.callbackTime) || state.callbackTime}
                                        onChange={(e) =>
                                            setState({
                                                callbackTime: e.target.value,
                                                errors: { ...state.errors, callbackTime: '' },
                                            })
                                        }
                                        className="w-full rounded-md border border-gray-200 bg-white p-2.5 text-[13px] font-normal text-gray-800 focus:border-[#39854a] focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                                    />
                                    {state.errors.callbackTime && (
                                        <p className="mt-1.5 text-xs text-red-600">{state.errors.callbackTime}</p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="rounded-xl border border-gray-200 p-3.5 dark:border-gray-800 space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-gray-900 dark:text-white">
                                <input
                                    type="checkbox"
                                    checked={state.referCounsellor}
                                    onChange={(e) => setState({ referCounsellor: e.target.checked })}
                                    className="h-4 w-4 rounded border-gray-300 accent-[#39854a] text-[#39854a] focus:ring-[#39854a] cursor-pointer"
                                />
                                <span className="flex items-center gap-1.5">
                                    <GraduationCap className="h-4 w-4 text-[#39854a]" />
                                    Refer to Senior Academic Counsellor
                                </span>
                            </label>
                            {state.referCounsellor && (
                                <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/40">
                                    Escalation
                                </span>
                            )}
                        </div>
                        {state.referCounsellor && (
                            <div className="space-y-3 pt-1">
                                <CustomSelect
                                    title="Counsellor"
                                    options={state.counsellorOptions}
                                    value={state.selectedCounsellor}
                                    onChange={(o) =>
                                        setState({
                                            selectedCounsellor: o,
                                            errors: { ...state.errors, counsellor: '' },
                                        })
                                    }
                                    loadMore={loadMoreCounsellorList}
                                    isClearable={false}
                                />
                                {state.errors.counsellor && (
                                    <p className="text-xs text-red-600">{state.errors.counsellor}</p>
                                )}
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <CustomeDatePicker
                                        title="Appointment Date"
                                        value={state.appointmentDate}
                                        onChange={(d: Date | null) => setState({ appointmentDate: d })}
                                        placeholder="dd-mm-yyyy"
                                        showTimeSelect={false}
                                        dateFormat="dd-MM-yyyy"
                                        showCalendarIcon
                                    />
                                    <div>
                                        <label className="field-label">Appointment Time</label>
                                        <input
                                            type="time"
                                            value={
                                                to24HourTime(state.appointmentTime) || state.appointmentTime
                                            }
                                            onChange={(e) => setState({ appointmentTime: e.target.value })}
                                            className="w-full rounded-md border border-gray-200 bg-white p-2.5 text-[13px] font-normal text-gray-800 focus:border-[#39854a] focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                                        />
                                    </div>
                                </div>
                                <CustomSelect
                                    title="Appointment Mode"
                                    options={APPOINTMENT_MODE_OPTIONS}
                                    value={state.appointmentMode}
                                    onChange={(o) =>
                                        setState({ appointmentMode: o || APPOINTMENT_MODE_OPTIONS[0] })
                                    }
                                    isClearable={false}
                                />
                                <div>
                                    <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                                        Specific Reason for Referral
                                    </label>
                                    <input
                                        type="text"
                                        value={state.referralReason}
                                        onChange={(e) =>
                                            setState({
                                                referralReason: e.target.value,
                                                errors: { ...state.errors, referralReason: '' },
                                            })
                                        }
                                        placeholder="e.g. Student enquired about merit scholarship cutoff..."
                                        className="w-full rounded-xl border border-gray-200 py-1.5 px-3 text-xs font-semibold text-gray-800 focus:border-[#39854a] focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                                    />
                                    {state.errors.referralReason && (
                                        <p className="mt-1 text-xs text-red-600">{state.errors.referralReason}</p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex items-center justify-end gap-3 p-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-[#121e32]/50 rounded-b-2xl">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={state.isSaving}
                        className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={state.isSaving}
                        className="btn-action-solid flex items-center gap-1.5 px-4 py-2 text-xs"
                    >
                        {state.isSaving ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                            <Send className="h-3.5 w-3.5" />
                        )}
                        <span>{state.isSaving ? 'Saving…' : 'Save Call & Update CRM'}</span>
                    </button>
                </div>
            </div>
        </div>
    );

    return typeof window !== 'undefined'
        ? ReactDOM.createPortal(modal, document.getElementById('modal-portal')!)
        : null;
};

export default LogCallModal;