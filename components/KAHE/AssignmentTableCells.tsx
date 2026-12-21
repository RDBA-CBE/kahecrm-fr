import React, { useEffect, useState } from 'react';
import { capitalizeFLetter } from '@/utils/functions.utils';
import Models from '@/imports/models.import';

const userRoleById = new Map<string, string>();
const userRoleByName = new Map<string, string>();
const userRoleListeners = new Set<() => void>();
let userRolesPromise: Promise<void> | null = null;

const rememberUserRole = (user: any) => {
    const role = roleFromValue(
        firstValue(
            get(user, 'role_name'),
            get(user, 'roleName'),
            typeof get(user, 'role') === 'object' ? get(get(user, 'role'), 'name') : get(user, 'role'),
            get(user, 'staff_role')
        )
    );
    if (!role) return;
    const id = getId(user);
    if (id != null && id !== '') userRoleById.set(String(id), role);
    const name = rawNameFromValue(user).toLowerCase();
    if (name) userRoleByName.set(name, role);
};

const loadUserRoles = () => {
    if (userRolesPromise) return userRolesPromise;
    userRolesPromise = (async () => {
        let page = 1;
        let hasNext = true;
        while (hasNext && page <= 30) {
            const res: any = await Models.user.userList(page, { status: 'Active', role: 'all' });
            const list =
                (Array.isArray(res?.data) && res.data) ||
                (Array.isArray(res?.results) && res.results) ||
                (Array.isArray(res?.data?.results) && res.data.results) ||
                (Array.isArray(res) && res) ||
                [];
            list.forEach(rememberUserRole);
            hasNext = Boolean(res?.meta?.next ?? res?.next);
            page += 1;
        }
        userRoleListeners.forEach((listener) => listener());
    })().catch(() => {
        userRolesPromise = null;
    });
    return userRolesPromise;
};

const useUserRoles = () => {
    const [, setVersion] = useState(0);
    useEffect(() => {
        const listener = () => setVersion((version) => version + 1);
        userRoleListeners.add(listener);
        loadUserRoles();
        return () => {
            userRoleListeners.delete(listener);
        };
    }, []);
};

type AssignmentRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is AssignmentRecord =>
    Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const get = (value: unknown, key: string): unknown => (isRecord(value) ? value[key] : undefined);

const firstValue = (...values: unknown[]): unknown =>
    values.find((value) => value !== undefined && value !== null && value !== '');

const getId = (value: unknown): unknown => firstValue(get(value, 'id'), get(value, 'user_id'));

const getLoggedInUserId = (): string | number | null => {
    try {
        if (typeof window === 'undefined') return null;
        const storedUser = window.localStorage.getItem('crmUser');
        const user = storedUser ? JSON.parse(storedUser) : null;
        const id = user?.id;
        return typeof id === 'string' || typeof id === 'number' ? id : null;
    } catch {
        return null;
    }
};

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

    let role = getRole(
        get(data, 'assigned_role'),
        get(data, 'assigned_to_role'),
        get(data, 'assignedToRole'),
        get(data, 'assignedToRoleName'),
        get(raw, 'assignedToRole'),
        get(raw, 'assignedToRoleName'),
        get(raw, 'assigned_role'),
        get(raw, 'assigned_to_role'),
        get(assignedToObj, 'role'),
        get(assignedToObj, 'role_name'),
        get(assignedToObj, 'staff_role')
    );

    const createdById = firstValue(
        get(data, 'created_by_id'),
        get(data, 'createdById'),
        get(raw, 'createdById'),
        get(raw, 'created_by_id'),
        getId(get(raw, 'created_by'))
    );

    // The creator's role belongs to the assignee only when the contact is assigned to its creator.
    if (
        !role &&
        assignedToId != null &&
        createdById != null &&
        String(assignedToId) === String(createdById)
    ) {
        role = getRole(
            get(data, 'createdByRole'),
            get(data, 'created_by_role'),
            get(raw, 'createdByRole'),
            get(raw, 'created_by_role')
        );
    }

    if (!role && assignedToId != null) {
        role = userRoleById.get(String(assignedToId)) || '';
    }
    if (!role && name) {
        role = userRoleByName.get(name.toLowerCase()) || '';
    }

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
    useUserRoles();
    const resolved = resolveAssigneeDisplay((row || null) as Record<string, any> | null, value);
    const name = resolved.name || displayName(value);
    const assignedRole =
        resolved.role ||
        roleFromValue(role) ||
        (resolved.assignedToId != null ? userRoleById.get(String(resolved.assignedToId)) || '' : '') ||
        (name ? userRoleByName.get(name.toLowerCase()) || '' : '');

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
    const ownUserId = getLoggedInUserId();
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
    const assignedById = firstValue(
        get(data, 'assigned_by_id'),
        get(data, 'assignedById'),
        get(raw, 'assignedById'),
        get(raw, 'assigned_by_id'),
        getId(get(raw, 'assigned_by')),
        getId(get(data, 'assigned_by'))
    );
    const isOwn =
        assignedById != null &&
        ownUserId != null &&
        String(assignedById) !== '' &&
        String(ownUserId) !== '' &&
        String(assignedById) === String(ownUserId);

    const assignee = resolveAssigneeDisplay(data as Record<string, any>);
    const assignmentStatus = String(
        firstValue(
            get(data, 'assignment_status'),
            get(data, 'assignmentStatus'),
            get(raw, 'assignmentStatus'),
            get(raw, 'assignment_status')
        ) || ''
    )
        .trim()
        .toLowerCase();
    const isUnassigned =
        assignmentStatus === 'unassigned' ||
        (assignmentStatus !== 'assigned' &&
            assignmentStatus !== 'reassigned' &&
            !assignee.name &&
            assignee.assignedToId == null &&
            assignedToId == null);

    if (isUnassigned) {
        return (
            <div className="flex flex-col">
                <span className="body-text font-semibold detail-field-value--warning">Unassigned</span>
            </div>
        );
    }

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
