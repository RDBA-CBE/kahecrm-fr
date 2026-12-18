import React from 'react';
import { capitalizeFLetter } from '@/utils/functions.utils';

type AssignmentRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is AssignmentRecord =>
    Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const get = (value: unknown, key: string): unknown => (isRecord(value) ? value[key] : undefined);

const firstValue = (...values: unknown[]): unknown =>
    values.find((value) => value !== undefined && value !== null && value !== '');

const getId = (value: unknown): unknown => firstValue(get(value, 'id'), get(value, 'user_id'));

const rawNameFromValue = (value: unknown): string => {
    if (typeof value === 'string' || typeof value === 'number') return String(value).trim();
    if (!isRecord(value)) return '';

    return (
        String(value.name || value.full_name || value.fullName || '').trim() ||
        [value.first_name || value.firstName, value.last_name || value.lastName]
            .filter(Boolean)
            .join(' ')
            .trim() ||
        String(value.username || value.email || '').trim()
    );
};

const isBlankName = (value: string) => {
    const normalized = value.trim().toLowerCase();
    return !normalized || ['unassigned', '—', '-', 'null', 'undefined', 'own'].includes(normalized);
};

const displayName = (value: unknown): string => {
    const trimmed = rawNameFromValue(value);
    if (!trimmed || isBlankName(trimmed)) return '';
    return capitalizeFLetter(trimmed);
};

const roleFromValue = (value: unknown): string => {
    if (typeof value === 'number') return '';
    const role = rawNameFromValue(value);
    if (!role || isBlankName(role)) return '';
    return capitalizeFLetter(role);
};

const getRole = (...values: unknown[]): string => {
    for (const value of values) {
        const role = roleFromValue(value);
        if (role) return role;
    }
    return '';
};

const AssignmentDetails = ({ name, role }: { name: string; role: string }) => (
    <div className="flex flex-col">
        <span className="body-text font-semibold text-primary">{name || '—'}</span>
        {role && role.toLowerCase() !== String(name || '').toLowerCase() && (
            <span className="body-sub-text mt-0.5 text-secondary">{role}</span>
        )}
    </div>
);

/**
 * Assigned To = contact assignee only (assignedToId / assignedToName).
 * Do NOT use counsellorName — that is the counselling appointment counsellor.
 */
export const resolveAssigneeDisplay = (
    item?: Record<string, any> | null,
    explicitValue?: unknown
): { name: string; role: string; assignedToId: string | number | null } => {
    if (!item && (explicitValue === undefined || explicitValue === null || explicitValue === '')) {
        return { name: '', role: '', assignedToId: null };
    }

    const data = (item || {}) as AssignmentRecord;
    const raw = (firstValue(get(data, 'allData'), get(data, 'rawData'), data) || {}) as AssignmentRecord;

    const assignedToObj =
        [get(raw, 'assignedTo'), get(raw, 'assigned_to'), get(data, 'assignedTo')]
            .find((c) => isRecord(c)) || null;

    const assignedToId =
        (firstValue(
            get(data, 'assignedToId'),
            get(data, 'assigned_to_id'),
            get(raw, 'assignedToId'),
            get(raw, 'assigned_to_id'),
            getId(assignedToObj)
        ) as string | number | null) ?? null;

    // 1) Prefer API assignedToName
    // 2) Then assignedTo user object
    // 3) Then explicit/mapped value — never counsellorName
    const name =
        displayName(get(raw, 'assignedToName')) ||
        displayName(get(raw, 'assigned_to_name')) ||
        displayName(get(data, 'assignedToName')) ||
        displayName(get(data, 'assigned_to_name')) ||
        displayName(assignedToObj) ||
        displayName(explicitValue) ||
        // Mapped assigned_to only if it isn't a forced placeholder
        (get(data, 'assigned_to') && !isBlankName(String(get(data, 'assigned_to')))
            ? displayName(get(data, 'assigned_to'))
            : '') ||
        '';

    const role = getRole(
        get(data, 'assigned_role'),
        get(data, 'assigned_to_role'),
        get(data, 'assignedToRole'),
        get(raw, 'assignedToRole'),
        get(raw, 'assigned_role'),
        get(raw, 'assigned_to_role'),
        get(assignedToObj, 'role'),
        get(assignedToObj, 'role_name'),
        get(assignedToObj, 'staff_role')
    );

    return { name, role, assignedToId };
};

export const AssignedToCell = ({
    value,
    role,
    row,
}: {
    value?: unknown;
    role?: unknown;
    row?: object;
}) => {
    const resolved = resolveAssigneeDisplay((row || null) as Record<string, any> | null, value);
    const name = resolved.name || displayName(value);
    const assignedRole = resolved.role || roleFromValue(role);

    if (!name && resolved.assignedToId == null) {
        return (
            <div className="flex flex-col">
                <span className="body-text font-semibold detail-field-value--warning">Unassigned</span>
            </div>
        );
    }

    if (!name) {
        return (
            <div className="flex flex-col">
                <span className="body-text font-semibold text-primary">
                    {assignedRole || 'Assigned'}
                </span>
            </div>
        );
    }

    return <AssignmentDetails name={name} role={assignedRole} />;
};

export const AssignedByCell = ({ row }: { row: object }) => {
    const data = row as AssignmentRecord;
    const raw = firstValue(get(data, 'allData'), get(data, 'rawData'), data) as AssignmentRecord;
    const rawLead = get(raw, 'lead');
    const assignmentDetails = get(raw, 'assignment_details');
    const firstAssignment = Array.isArray(assignmentDetails) ? assignmentDetails[0] : undefined;
    const assignedTo = firstValue(
        get(data, 'assigned_to'),
        get(data, 'assignedTo'),
        get(data, 'assign_to'),
        get(get(data, 'lead'), 'assigned_to'),
        get(raw, 'assigned_to'),
        get(raw, 'assign_to'),
        get(rawLead, 'assigned_to'),
        get(firstAssignment, 'assigned_to')
    );
    const createdBy = firstValue(get(data, 'created_by'), get(data, 'createdBy'), get(raw, 'created_by'));
    const assignedUsers = [
        ...(Array.isArray(get(raw, 'assigned_to')) ? (get(raw, 'assigned_to') as unknown[]) : []),
        ...(Array.isArray(get(raw, 'assign_to')) ? (get(raw, 'assign_to') as unknown[]) : []),
    ];
    const assignedToIds = [
        ...assignedUsers.map(getId),
        ...(Array.isArray(assignmentDetails)
            ? assignmentDetails.map((detail) => getId(get(detail, 'assigned_to')))
            : []),
    ].filter((id): id is string | number => typeof id === 'string' || typeof id === 'number');
    const assignedToId = firstValue(
        get(data, 'assigned_to_id'),
        get(data, 'assignedToId'),
        getId(assignedTo),
        assignedToIds[0],
        get(raw, 'assignedToId'),
        get(get(rawLead, 'assigned_to'), 'id'),
        get(get(firstAssignment, 'assigned_to'), 'id')
    );
    const createdById = firstValue(
        get(data, 'created_by_id'),
        get(data, 'createdById'),
        getId(createdBy),
        get(raw, 'createdById'),
        get(get(raw, 'created_by'), 'id')
    );
    const isOwn =
        assignedToId != null &&
        createdById != null &&
        (String(assignedToId) === String(createdById) ||
            assignedToIds.some((id: unknown) => String(id) === String(createdById)));

    if (isOwn) {
        return (
            <div className="flex flex-col">
                <span className="body-text font-semibold text-primary">own</span>
            </div>
        );
    }

    const assigner = firstValue(
        get(data, 'assigned_by'),
        get(data, 'assignedBy'),
        get(data, 'assignedByName'),
        get(raw, 'assignedByName'),
        get(raw, 'assigned_by'),
        createdBy
    );
    const name = displayName(assigner);
    const role = getRole(
        get(data, 'assigned_by_role'),
        get(data, 'assignedByRole'),
        get(data, 'assignerRole'),
        get(data, 'created_by_role'),
        get(data, 'createdByRole'),
        get(raw, 'assignedByRole'),
        get(raw, 'assignerRole'),
        get(raw, 'created_by_role'),
        get(get(raw, 'created_by'), 'role'),
        get(get(raw, 'created_by'), 'staff_role'),
        get(assigner, 'role'),
        get(assigner, 'staff_role')
    );

    return <AssignmentDetails name={name} role={role} />;
};
