import React from 'react';

type AssignmentRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is AssignmentRecord =>
    Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const get = (value: unknown, key: string): unknown => (isRecord(value) ? value[key] : undefined);

const firstValue = (...values: unknown[]): unknown =>
    values.find((value) => value !== undefined && value !== null && value !== '');

const getId = (value: unknown): unknown => firstValue(get(value, 'id'), get(value, 'user_id'));

const getName = (value: unknown): string => {
    if (typeof value === 'string' || typeof value === 'number') return String(value).trim();
    if (!isRecord(value)) return '';

    return (
        String(value.name || '').trim() ||
        [value.first_name, value.last_name].filter(Boolean).join(' ').trim() ||
        String(value.username || value.email || '').trim()
    );
};

const getRole = (...values: unknown[]): string => {
    for (const value of values) {
        if (typeof value === 'number') continue;
        const role = getName(value);
        if (role) return role;
    }
    return '';
};

const AssignmentDetails = ({ name, role }: { name: string; role: string }) => (
    <div className="flex flex-col">
        <span className="body-text font-semibold text-primary">{name || '—'}</span>
        {role && <span className="body-sub-text mt-0.5 text-secondary">{role}</span>}
    </div>
);

export const AssignedToCell = ({
    value,
    role,
}: {
    value: unknown;
    role?: unknown;
}) => {
    const name = getName(value);
    const isUnassigned = !name || ['unassigned', '—', '-'].includes(name.toLowerCase());
    const assignedRole = getRole(role, get(value, 'role'), get(value, 'staff_role'));

    return (
        <div className="flex flex-col">
            <span
                className={`body-text font-semibold ${
                    isUnassigned ? 'detail-field-value--warning' : 'text-primary'
                }`}
            >
                {isUnassigned ? 'Unassigned' : name}
            </span>
            {!isUnassigned && assignedRole && (
                <span className="body-sub-text mt-0.5 text-secondary">{assignedRole}</span>
            )}
        </div>
    );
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
    const name = getName(assigner);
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
