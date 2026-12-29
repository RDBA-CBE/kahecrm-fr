import React, { useEffect, useMemo } from 'react';
import { PrivateRouter } from '@/utils/imports.utils';
import Head from 'next/head';
import {
    Bell,
    Check,
    CheckCircle2,
    ChevronDown,
    Edit,
    Eye,
    EyeOff,
    MoreHorizontal,
    Plus,
    Power,
    Search,
    ShieldCheck,
    Trash2,
    Users,
    X,
} from 'lucide-react';
import { DataTable, type DataTableColumn, type DataTableSortStatus } from 'mantine-datatable';
import Modal from '@/common_component/modal';
import Pagination from '@/common_component/pagination';
import CustomSelect from '@/components/Select';
import TextInput from '@/components/TextInput';
import Models from '@/imports/models.import';
import { capitalizeFLetter, confirmAction, Failure, Success, useSetState } from '@/utils/functions.utils';
import * as Validation from '@/utils/validation.utils';
import TableRowActionsMenu, {
    getTableRowMenuPosition,
    type RowMenuPosition,
} from '@/components/KAHE/TableRowActionsMenu';

export interface StaffMember {
    id: string;
    apiId?: number | string;
    employeeId: string;
    name: string;
    isCurrentUser?: boolean;
    designation: string;
    department?: string;
    role: string;
    mobile: string;
    email: string;
    permissions: string[];
    status: 'Active' | 'Inactive';
    lastLoginAt?: string;
    createdAt?: string;
    updatedAt?: string;
}

interface WorkflowRule {
    id: string;
    title: string;
    audience: string;
    description: string;
    enabled: boolean;
}

const ALL_PERMISSIONS = [
    { key: 'createContacts', label: 'Create Contacts' },
    { key: 'editContacts', label: 'Edit Student Details' },
    { key: 'bulkImport', label: 'Bulk Import' },
    { key: 'assignContacts', label: 'Assign Contacts' },
    { key: 'verifyAdmission', label: 'Verify Admissions' },
    { key: 'manageMasters', label: 'Manage Masters' },
    { key: 'manageUsers', label: 'Manage Users' },
    { key: 'sendBroadcasts', label: 'WhatsApp Broadcasts' },
    { key: 'viewReports', label: 'View Reports' },
] as const;

const TOTAL_PERMISSIONS = ALL_PERMISSIONS.length;

const ROLE_DEFAULT_PERMISSIONS: Record<string, string[]> = {
    ADMIN: ALL_PERMISSIONS.map((p) => p.key),
    TELECALLER: ['createContacts', 'editContacts', 'viewReports'],
    COUNSELLOR: ['createContacts', 'editContacts', 'viewReports'],
};

const mapPermissionsToKeys = (rawPermissions: any, roleUpper: string): string[] => {
    if (Array.isArray(rawPermissions)) {
        return rawPermissions.filter(Boolean);
    }
    if (rawPermissions && typeof rawPermissions === 'object') {
        return Object.entries(rawPermissions)
            .filter(([, enabled]) => Boolean(enabled))
            .map(([key]) => key);
    }
    return [...(ROLE_DEFAULT_PERMISSIONS[roleUpper] || ROLE_DEFAULT_PERMISSIONS.TELECALLER)];
};

const permissionsKeysToObject = (keys: string[]): Record<string, boolean> => {
    return ALL_PERMISSIONS.reduce((acc, perm) => {
        acc[perm.key] = keys.includes(perm.key);
        return acc;
    }, {} as Record<string, boolean>);
};

const formatLastLogin = (iso?: string) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const ROLE_OPTIONS = [
    { value: 'ADMIN', label: 'Admin' },
    { value: 'TELECALLER', label: 'Telecaller' },
    { value: 'COUNSELLOR', label: 'Counsellor' },
];

const STAFF_ROLE_OPTIONS = [
    { value: 'TELECALLER', label: 'Telecaller' },
    { value: 'COUNSELLOR', label: 'Counsellor' },
];

const STATUS_OPTIONS = [
    { value: 'Active', label: 'Active' },
    { value: 'Inactive', label: 'Inactive' },
];

const DEFAULT_WORKFLOW_RULES: WorkflowRule[] = [
    {
        id: 'WF-01',
        title: 'Notify Telecaller on Contact Assignment',
        audience: 'Telecaller',
        description:
            'Show actionable alerts in the header notification bell when Admin assigns or reassigns student contacts to a Telecaller.',
        enabled: true,
    },
    {
        id: 'WF-02',
        title: 'Follow-up Due & Overdue Reminders',
        audience: 'Telecaller & Admin',
        description:
            'Surface due-today and overdue callback alerts so scheduled student follow-ups are completed on time.',
        enabled: true,
    },
    {
        id: 'WF-03',
        title: 'Notify Counsellor on Referral',
        audience: 'Counsellor',
        description:
            'Alert Counsellors immediately when a student enquiry is referred to Counselling for academic guidance.',
        enabled: true,
    },
    {
        id: 'WF-04',
        title: 'Counselling Appointment Reminders',
        audience: 'Counsellor & Admin',
        description:
            'Display reminders for today and upcoming on-campus, video, or phone counselling appointments.',
        enabled: true,
    },
];

const designationForRole = (role: string) => {
    const normalized = role.toUpperCase();
    if (normalized === 'ADMIN') return 'Director of Admissions';
    if (normalized === 'COUNSELLOR') return 'Admission Counsellor';
    return 'Admission Telecaller';
};

const CRMUsersPage = () => {
    const [state, setState] = useSetState({
        activeView: 'staff' as 'staff' | 'workflow',
        staffList: [] as StaffMember[],
        totalApiRecords: 0,
        workflowRules: DEFAULT_WORKFLOW_RULES,
        isLoading: true,
        isOpenAddStaff: false,
        isEditMode: false,
        editingId: null as string | number | null,
        editingEmployeeId: '',
        isSubmitting: false,
        errors: {} as Record<string, string>,
        viewingStaff: null as StaffMember | null,
        openMenuId: null as string | null,
        rowMenuPos: null as RowMenuPosition | null,

        // Search & Filters
        searchQuery: '',
        roleFilter: 'All Roles',
        statusFilter: 'Active' as 'Active' | 'Inactive',

        // Pagination & Sorting
        currentPage: 1,
        recordsPerPage: 10,
        sortStatus: { columnAccessor: 'employeeId', direction: 'asc' } as DataTableSortStatus,

        // Modal Form Fields
        fullName: '',
        designation: '',
        department: '',
        assignedRole: 'TELECALLER',
        mobileNumber: '',
        institutionalEmail: '',
        password: '',
        showPassword: false,
        editPermissions: [] as string[],
        editAccountActive: true,
    });

    useEffect(() => {
        const timer = setTimeout(
            () => {
                getStaffList(state.currentPage);
            },
            state.searchQuery ? 300 : 0
        );
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.currentPage, state.roleFilter, state.searchQuery, state.statusFilter]);

    const getStaffList = async (page = 1) => {
        try {
            setState({ isLoading: true });
            const body: any = {
                search: state.searchQuery.trim() || undefined,
                role: state.roleFilter !== 'All Roles' ? state.roleFilter.toLowerCase() : undefined,
                status: state.statusFilter,
            };

            const res: any = await Models.user.userList(page, body);
            const rawList = Array.isArray(res?.data)
                ? res.data
                : Array.isArray(res?.results)
                    ? res.results
                    : [];

            const formattedUsers: StaffMember[] = rawList.map((u: any) => {
                const roleUpper = (u.role || u.groups?.[0]?.name || 'TELECALLER').toUpperCase();
                const isActive =
                    typeof u.active === 'boolean'
                        ? u.active
                        : typeof u.is_active === 'boolean'
                            ? u.is_active
                            : true;

                return {
                    id: String(u.id ?? u.employeeId ?? ''),
                    apiId: u.id,
                    employeeId: u.employeeId || u.employee_id || String(u.id ?? '—'),
                    name:
                        u.name ||
                        [u.first_name, u.last_name].filter(Boolean).join(' ').trim() ||
                        u.username ||
                        'Staff User',
                    designation: u.designation || designationForRole(roleUpper),
                    department: u.department || '',
                    role: roleUpper,
                    mobile: u.phone || u.mobile || u.phone_number || '—',
                    email: u.email || '—',
                    permissions: mapPermissionsToKeys(u.permissions, roleUpper),
                    status: isActive ? ('Active' as const) : ('Inactive' as const),
                    lastLoginAt: u.lastLoginAt || '',
                    createdAt: u.createdAt || '',
                    updatedAt: u.updatedAt || '',
                };
            });

            const totalFromMeta = Number(res?.meta?.total ?? res?.count ?? formattedUsers.length);
            setState({
                staffList: formattedUsers,
                totalApiRecords: totalFromMeta,
                isLoading: false,
            });
        } catch (error) {
            console.log('getStaffList error:', error);
            setState({ staffList: [], totalApiRecords: 0, isLoading: false });
        }
    };

    const handleRoleInlineChange = async (staff: StaffMember, nextRole: string) => {
        const normalized = nextRole.toUpperCase();
        const targetId = staff.apiId ?? staff.id;
        try {
            await Models.user.updateUser({ role: normalized.toLowerCase() }, targetId);
            const updated = (state.staffList as StaffMember[]).map((s) =>
                s.id === staff.id
                    ? {
                        ...s,
                        role: normalized,
                        permissions: [
                            ...(ROLE_DEFAULT_PERMISSIONS[normalized] || ROLE_DEFAULT_PERMISSIONS.TELECALLER),
                        ],
                    }
                    : s
            );
            setState({ staffList: updated });
            Success(`Role updated to ${capitalizeFLetter(normalized.toLowerCase())}.`);
        } catch (error: any) {
            console.log('handleRoleInlineChange error:', error);
            Failure(typeof error === 'string' ? error : error?.message || 'Failed to update role.');
        }
    };

    const handleToggleStatus = (staff: StaffMember) => {
        const currentStatus = staff.status;
        const nextStatus: 'Active' | 'Inactive' = currentStatus === 'Active' ? 'Inactive' : 'Active';
        const actionWord = nextStatus === 'Active' ? 'Activate' : 'Deactivate';
        const targetId = staff.apiId ?? staff.id;
        setState({ openMenuId: null, rowMenuPos: null });
        confirmAction({
            title: `${actionWord} this user?`,
            text: `Are you sure you want to ${actionWord.toLowerCase()} this staff account?`,
            confirmButtonText: `Yes, ${actionWord}`,
            onConfirm: async () => {
                try {
                    const res: any = await Models.user.toggleActiveUser(targetId);
                    const updatedActive =
                        typeof res?.data?.active === 'boolean'
                            ? res.data.active
                            : nextStatus === 'Active';
                    const resolvedStatus: 'Active' | 'Inactive' = updatedActive ? 'Active' : 'Inactive';
                    await getStaffList(state.currentPage);
                    Success(`User status updated to ${resolvedStatus}.`);
                } catch (error: any) {
                    console.log('handleToggleStatus error:', error);
                    Failure(typeof error === 'string' ? error : error?.message || 'Failed to update status.');
                }
            },
        });
    };

    const handleDeleteStaff = (staff: StaffMember) => {
        const targetId = staff.apiId ?? staff.id;
        setState({ openMenuId: null, rowMenuPos: null });
        confirmAction({
            title: 'Delete this user?',
            text: `Are you sure you want to delete ${staff.name}? This action cannot be undone.`,
            confirmButtonText: 'Yes, Delete',
            onConfirm: async () => {
                try {
                    await Models.user.deleteUser(targetId);
                    const nextPage =
                        state.staffList.length <= 1 && state.currentPage > 1
                            ? state.currentPage - 1
                            : state.currentPage;
                    if (nextPage !== state.currentPage) {
                        setState({ currentPage: nextPage });
                    } else {
                        await getStaffList(nextPage);
                    }
                    Success('User deleted.');
                } catch (error: any) {
                    console.log('handleDeleteStaff error:', error);
                    Failure(typeof error === 'string' ? error : error?.message || 'Failed to delete user.');
                }
            },
        });
    };

    const handleOpenAddModal = () => {
        setState({
            isOpenAddStaff: true,
            isEditMode: false,
            editingId: null,
            editingEmployeeId: '',
            fullName: '',
            designation: '',
            department: '',
            assignedRole: 'TELECALLER',
            mobileNumber: '',
            institutionalEmail: '',
            password: '',
            showPassword: false,
            editPermissions: [...ROLE_DEFAULT_PERMISSIONS.TELECALLER],
            editAccountActive: true,
            errors: {},
        });
    };

    const handleEditStaff = (staff: StaffMember) => {
        const roleNormalized = staff.role.toUpperCase();
        setState({
            isEditMode: true,
            editingId: staff.apiId ?? staff.id,
            editingEmployeeId: staff.employeeId,
            fullName: staff.name,
            designation: staff.designation,
            department: staff.department || '',
            assignedRole: roleNormalized,
            mobileNumber: staff.mobile === '—' ? '' : staff.mobile.replace(/^\+91\s*/, ''),
            institutionalEmail: staff.email === '—' ? '' : staff.email,
            password: '',
            showPassword: false,
            editPermissions: [...staff.permissions],
            editAccountActive: staff.status === 'Active',
            errors: {},
            openMenuId: null,
            rowMenuPos: null,
            isOpenAddStaff: true,
        });
    };

    const handleToggleEditPermission = (permissionKey: string) => {
        const exists = state.editPermissions.includes(permissionKey);
        setState({
            editPermissions: exists
                ? state.editPermissions.filter((permission) => permission !== permissionKey)
                : [...state.editPermissions, permissionKey],
        });
    };

    const handleAddStaffSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setState({ isSubmitting: true, errors: {} });

            await Validation.crmUserValidation.validate(
                {
                    fullName: state.fullName,
                    mobileNumber: state.mobileNumber,
                    institutionalEmail: state.institutionalEmail,
                },
                { abortEarly: false }
            );

            const cleanPhone = state.mobileNumber.trim().replace(/^\+91\s*/, '');
            const roleUpper = (state.assignedRole || 'TELECALLER').toUpperCase();

            if (state.isEditMode && state.editingId !== null) {
                const updatedPayload: Record<string, any> = {
                    name: state.fullName.trim(),
                    email: state.institutionalEmail.trim().toLowerCase(),
                    // permissions: permissionsKeysToObject(state.editPermissions),
                    active: state.editAccountActive,
                };
                if (state.assignedRole) updatedPayload.role = roleUpper.toLowerCase();
                if (state.designation.trim()) updatedPayload.designation = state.designation.trim();
                if (cleanPhone) updatedPayload.phone = cleanPhone;
                if (state.department.trim()) updatedPayload.department = state.department.trim();
                if (state.password.trim()) updatedPayload.password = state.password.trim();

                await Models.user.updateUser(updatedPayload, state.editingId);

                const updatedList = (state.staffList as StaffMember[]).map((s) =>
                    s.id === String(state.editingId) || s.apiId === state.editingId
                        ? {
                            ...s,
                            name: updatedPayload.name,
                            designation: updatedPayload.designation ?? s.designation,
                            department: updatedPayload.department ?? s.department,
                            role: roleUpper,
                            mobile: cleanPhone || s.mobile,
                            email: updatedPayload.email,
                            permissions: [...state.editPermissions],
                            status: updatedPayload.active ? ('Active' as const) : ('Inactive' as const),
                        }
                        : s
                );

                setState({
                    staffList: updatedList,
                    isOpenAddStaff: false,
                    isSubmitting: false,
                    isEditMode: false,
                    editingId: null,
                    editingEmployeeId: '',
                    password: '',
                    errors: {},
                });
                await getStaffList(state.currentPage);
                Success('User details updated.');
            } else {
                const createPayload: Record<string, any> = {
                    name: state.fullName.trim(),
                    email: state.institutionalEmail.trim().toLowerCase(),
                };
                if (state.assignedRole) createPayload.role = roleUpper.toLowerCase();
                if (state.designation.trim()) createPayload.designation = state.designation.trim();
                if (cleanPhone) createPayload.phone = cleanPhone;
                if (state.department.trim()) createPayload.department = state.department.trim();
                if (state.password.trim()) createPayload.password = state.password.trim();

                await Models.user.addUser(createPayload);

                setState({
                    isOpenAddStaff: false,
                    isSubmitting: false,
                    currentPage: 1,
                    password: '',
                    errors: {},
                });
                await getStaffList(1);
                Success('New staff user added.');
            }
        } catch (error: any) {
            if (error?.inner) {
                const validationErrors: Record<string, string> = {};
                error.inner.forEach((err: any) => {
                    if (err.path && !validationErrors[err.path]) {
                        validationErrors[err.path] = err.message;
                    }
                });
                setState({ errors: validationErrors, isSubmitting: false });
                return;
            }
            console.log('handleAddStaffSubmit error:', error);
            setState({ isSubmitting: false });
            Failure(typeof error === 'string' ? error : error?.message || 'An error occurred while saving.');
        }
    };

    const handleResetFilters = () => {
        setState({
            searchQuery: '',
            roleFilter: 'All Roles',
            statusFilter: 'Active',
            currentPage: 1,
        });
    };

    const handleToggleWorkflowRule = (ruleId: string) => {
        const updated = (state.workflowRules as WorkflowRule[]).map((r) =>
            r.id === ruleId ? { ...r, enabled: !r.enabled } : r
        );
        const target = updated.find((r) => r.id === ruleId);
        setState({ workflowRules: updated });
        if (target) {
            Success(`Rule "${target.title}" ${target.enabled ? 'enabled' : 'paused'}.`);
        }
    };

    const staffList: StaffMember[] = state.staffList;

    const filteredRecords = useMemo(() => {
        return staffList.filter((item) => {
            if (state.searchQuery) {
                const q = state.searchQuery.toLowerCase().trim();
                const matches =
                    item.name.toLowerCase().includes(q) ||
                    item.employeeId.toLowerCase().includes(q) ||
                    item.email.toLowerCase().includes(q) ||
                    item.mobile.toLowerCase().includes(q) ||
                    item.designation.toLowerCase().includes(q) ||
                    (item.department || '').toLowerCase().includes(q);
                if (!matches) return false;
            }

            if (state.roleFilter !== 'All Roles') {
                if (item.role.toUpperCase() !== state.roleFilter.toUpperCase()) return false;
            }

            if (item.status !== state.statusFilter) return false;

            return true;
        });
    }, [staffList, state.searchQuery, state.roleFilter, state.statusFilter]);

    const sortedRecords = useMemo(() => {
        const records = [...filteredRecords];
        const { columnAccessor, direction } = state.sortStatus;
        if (!columnAccessor) return records;

        return records.sort((a: any, b: any) => {
            const aVal = a[columnAccessor] ?? '';
            const bVal = b[columnAccessor] ?? '';
            if (typeof aVal === 'number' && typeof bVal === 'number') {
                return direction === 'asc' ? aVal - bVal : bVal - aVal;
            }
            const comp = String(aVal).localeCompare(String(bVal));
            return direction === 'asc' ? comp : -comp;
        });
    }, [filteredRecords, state.sortStatus]);

    const isServerPaginated = state.totalApiRecords > staffList.length;
    const totalRecords = isServerPaginated ? state.totalApiRecords : sortedRecords.length;
    const startIndex = (state.currentPage - 1) * state.recordsPerPage;
    const paginatedRecords = useMemo(() => {
        if (isServerPaginated) return sortedRecords;
        return sortedRecords.slice(startIndex, startIndex + state.recordsPerPage);
    }, [isServerPaginated, sortedRecords, startIndex, state.recordsPerPage]);

    const hasActiveFilters =
        state.searchQuery !== '' ||
        state.roleFilter !== 'All Roles' ||
        state.statusFilter !== 'Active';

    const columns: DataTableColumn<StaffMember>[] = [
        {
            accessor: 'employeeId',
            title: 'Employee ID',
            render: (row) => <span className="font-bold body-text text-primary">{row.employeeId}</span>,
        },
        {
            accessor: 'name',
            title: 'Employee Name',
            render: (row) => (
                <div>
                    <div className="font-bold body-text text-primary">
                        {row.name}
                        {row.isCurrentUser && (
                            <span className="ml-1.5 font-normal body-sub-text text-secondary">(You)</span>
                        )}
                    </div>
                    <div className="body-sub-text text-secondary mt-0.5">{row.designation}</div>
                </div>
            ),
        },
        {
            accessor: 'department',
            title: 'Department',
            render: (row) => (
                <span className="body-text text-secondary">{row.department || '—'}</span>
            ),
        },
        {
            accessor: 'role',
            title: 'Role',
            render: (row) => (
                <div className="role-select-pill" onClick={(e) => e.stopPropagation()}>
                    <select
                        value={row.role.toUpperCase()}
                        onChange={(e) => handleRoleInlineChange(row, e.target.value)}
                        aria-label={`Role for ${row.name}`}
                        className="role-select-pill__select"
                    >
                        {ROLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                    <ChevronDown className="role-select-pill__icon" />
                </div>
            ),
        },
        {
            accessor: 'email',
            title: 'Contact Information',
            render: (row) => (
                <div>
                    <div className="body-text text-primary">{row.email}</div>
                    <div className="body-sub-text text-secondary mt-0.5">{row.mobile}</div>
                </div>
            ),
        },
        /* {
            accessor: 'permissions',
            title: 'Permissions',
            render: (row) => (
                <button
                    type="button"
                    onClick={() => setState({ viewingStaff: row })}
                    className="border-0 bg-transparent p-0 text-left cursor-pointer body-sub-text text-secondary hover:underline"
                >
                    <span className="font-bold text-primary">{row.permissions.length}</span> /{' '}
                    {TOTAL_PERMISSIONS} enabled
                </button>
            ),
        }, */
        {
            accessor: 'status',
            title: 'Status',
            render: (row) => (
                <span
                    className={
                        row.status === 'Active' ? 'badge-soft-green' : 'status-pill status-pill--danger'
                    }
                >
                    {row.status}
                </span>
            ),
        },
        {
            accessor: 'lastLoginAt',
            title: 'Last Login',
            render: (row) => (
                <span className="body-sub-text text-secondary">{formatLastLogin(row.lastLoginAt)}</span>
            ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-center',
            textAlignment: 'center',
            render: (row) => {
                const isMenuOpen = state.openMenuId === row.id;
                return (
                    <div
                        className="relative flex items-center justify-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={() => setState({ viewingStaff: row })}
                            className="btn-sm-outline"
                        >
                            <Eye />
                            <span>View</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => handleEditStaff(row)}
                            className="btn-sm-outline"
                        >
                            <Edit />
                            <span>Edit</span>
                        </button>

                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                if (isMenuOpen) {
                                    setState({ openMenuId: null, rowMenuPos: null });
                                    return;
                                }
                                setState({
                                    openMenuId: row.id,
                                    rowMenuPos: getTableRowMenuPosition(
                                        e.currentTarget as HTMLElement,
                                        192,
                                        120
                                    ),
                                });
                            }}
                            className="btn-icon"
                            aria-label={`More actions for ${row.name}`}
                        >
                            <MoreHorizontal className="w-4 h-4" />
                        </button>
                    </div>
                );
            },
        },
    ];

    const menuRow = state.openMenuId
        ? paginatedRecords.find((row) => row.id === state.openMenuId) ||
          staffList.find((row) => row.id === state.openMenuId) ||
          null
        : null;

    const closeRowMenu = () => setState({ openMenuId: null, rowMenuPos: null });

    const rowActionsMenu = (
        <TableRowActionsMenu
            open={Boolean(menuRow && state.rowMenuPos)}
            position={state.rowMenuPos}
            onClose={closeRowMenu}
            width={192}
        >
            {menuRow && (
                <>
                    <button
                        type="button"
                        onClick={() => handleToggleStatus(menuRow)}
                        className={`btn-menu-item ${
                            menuRow.status === 'Active' ? '!text-[#dc2626]' : '!text-dgreen'
                        }`}
                    >
                        <Power
                            className={
                                menuRow.status === 'Active' ? '!text-[#dc2626]' : '!text-dgreen'
                            }
                        />
                        <span>{menuRow.status === 'Active' ? 'Deactivate' : 'Activate'}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleDeleteStaff(menuRow)}
                        className="btn-menu-item !text-[#dc2626]"
                    >
                        <Trash2 className="!text-[#dc2626]" />
                        <span>Delete</span>
                    </button>
                </>
            )}
        </TableRowActionsMenu>
    );

    const workflowRules: WorkflowRule[] = state.workflowRules;

    return (
        <div className="main-page space-y-5">
            <Head>
                <title>Users &amp; Workflow Automation - KAHE Admissions</title>
            </Head>
            {rowActionsMenu}

            {/* ── PAGE HEADER ───────────────────────────────────────────────── */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="page-title m-0">Users </h1>
                    <p className="page-subtitle m-0">
                        Staff accounts · AY 2027–28
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    {/* <div className="contacts-view-toggle" role="tablist" aria-label="Users workspace tabs">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={state.activeView === 'staff'}
                            onClick={() => setState({ activeView: 'staff' })}
                            className={`contacts-view-toggle__btn ${state.activeView === 'staff' ? 'is-active' : ''
                                }`}
                        >
                            <Users />
                            <span>Staff &amp; Permissions</span>
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={state.activeView === 'workflow'}
                            onClick={() => setState({ activeView: 'workflow' })}
                            className={`contacts-view-toggle__btn ${state.activeView === 'workflow' ? 'is-active' : ''
                                }`}
                        >
                            <Bell />
                            <span>Workflow Automation</span>
                        </button>
                    </div> */}

                    {state.activeView === 'staff' && (
                        <button
                            type="button"
                            onClick={handleOpenAddModal}
                            className="btn-action-solid rounded-md"
                        >
                            <Plus />
                            <span>Add User</span>
                        </button>
                    )}
                </div>
            </div>

            {state.activeView === 'staff' ? (
                <>
                    {/* ── FILTER BAR (Reusing contacts-filters) ─────────────── */}
                    <div className="contacts-filters">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex flex-wrap items-center gap-2.5 flex-1">
                                <div className="w-full sm:w-64">
                                    <TextInput
                                        value={state.searchQuery}
                                        onChange={(val: string) =>
                                            setState({ searchQuery: val, currentPage: 1 })
                                        }
                                        placeholder="Search name, Employee ID, email..."
                                        bgColor="#ffffff"
                                        icon={<Search />}
                                    />
                                </div>

                                <div className="w-36">
                                    <CustomSelect
                                        options={[{ value: 'All Roles', label: 'All Roles' }, ...ROLE_OPTIONS]}
                                        value={
                                            state.roleFilter === 'All Roles'
                                                ? { value: 'All Roles', label: 'All Roles' }
                                                : ROLE_OPTIONS.find((r) => r.value === state.roleFilter) || null
                                        }
                                        onChange={(opt) =>
                                            setState({
                                                roleFilter: opt?.value ? String(opt.value) : 'All Roles',
                                                currentPage: 1,
                                            })
                                        }
                                        isSearchable={false}
                                        isClearable={false}
                                    />
                                </div>

                                <div
                                    className="contacts-category-tabs"
                                    role="tablist"
                                    aria-label="User status"
                                >
                                    {STATUS_OPTIONS.map((status) => (
                                        <button
                                            key={status.value}
                                            type="button"
                                            role="tab"
                                            aria-selected={state.statusFilter === status.value}
                                            className={`contacts-category-tab ${
                                                state.statusFilter === status.value ? 'is-active' : ''
                                            }`}
                                            onClick={() => {
                                                if (state.statusFilter === status.value) return;
                                                setState({
                                                    statusFilter: status.value as 'Active' | 'Inactive',
                                                    currentPage: 1,
                                                });
                                            }}
                                        >
                                            <span>{status.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="body-sub-text text-secondary whitespace-nowrap">
                                {totalRecords} of {state.totalApiRecords || staffList.length} users
                            </div>
                        </div>

                        {hasActiveFilters && (
                            <div className="contacts-filters__active">
                                <span className="contacts-filters__active-label">Active filters:</span>
                                {state.searchQuery && (
                                    <span className="filter-chip">
                                        Search: &ldquo;{state.searchQuery}&rdquo;
                                        <button
                                            type="button"
                                            onClick={() => setState({ searchQuery: '', currentPage: 1 })}
                                            aria-label="Clear search"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </span>
                                )}
                                {state.roleFilter !== 'All Roles' && (
                                    <span className="filter-chip">
                                        Role: {capitalizeFLetter(state.roleFilter.toLowerCase())}
                                        <button
                                            type="button"
                                            onClick={() => setState({ roleFilter: 'All Roles', currentPage: 1 })}
                                            aria-label="Clear role filter"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </span>
                                )}
                                {state.statusFilter !== 'Active' && (
                                    <span className="filter-chip">
                                        Status: {state.statusFilter}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setState({ statusFilter: 'Active', currentPage: 1 })
                                            }
                                            aria-label="Show active users"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </span>
                                )}
                                <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    className="contacts-filters__clear ml-auto"
                                >
                                    Clear all
                                </button>
                            </div>
                        )}
                    </div>

                    {/* ── STAFF TABLE (Reusing contacts-data-table) ─────────── */}
                    <div
                        className={`overview-panel contacts-data-table-wrap ${state.openMenuId ? 'is-menu-open' : ''
                            }`}
                    >
                        <DataTable
                            className="contacts-data-table table-responsive"
                            minHeight={240}
                            records={paginatedRecords}
                            columns={columns}
                            fetching={state.isLoading}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No data found"
                            sortStatus={state.sortStatus}
                            onSortStatusChange={(s) => setState({ sortStatus: s })}
                        />

                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={totalRecords}
                                pageSize={state.recordsPerPage}
                                currentPages={state.currentPage}
                                activeNumber={(page: number) => setState({ currentPage: page })}
                                infoLabel="users"
                                showInfo
                                leftExtra={
                                    <div className="pagination__rows">
                                        <span className="pagination__rows-label">Rows:</span>
                                        <div className="pagination__rows-select">
                                            <CustomSelect
                                                options={[5, 10, 20, 50].map((n) => ({
                                                    value: String(n),
                                                    label: String(n),
                                                }))}
                                                value={{
                                                    value: String(state.recordsPerPage),
                                                    label: String(state.recordsPerPage),
                                                }}
                                                onChange={(opt) =>
                                                    setState({
                                                        recordsPerPage: Number(opt?.value || 10),
                                                        currentPage: 1,
                                                    })
                                                }
                                                isClearable={false}
                                                isSearchable={false}
                                                bgColor="#ffffff"
                                                compact
                                            />
                                        </div>
                                    </div>
                                }
                            />
                        </div>
                    </div>
                </>
            ) : (
                /* ── WORKFLOW AUTOMATION TAB ───────────────────────────────── */
                <section className="overflow-hidden rounded-md border border-[#dfe5e1] bg-white dark:border-[#374151] dark:bg-[#0e1726]">
                    <header className="border-b border-[#dfe5e1] px-5 py-4 dark:border-[#374151]">
                        <h2 className="m-0 text-base font-semibold leading-6 text-[#111827] dark:text-white">
                            Admission Notification &amp; Reminder Rules
                        </h2>
                        <p className="m-0 mt-1 text-[13px] leading-5 text-[#475569] dark:text-[#cbd5e1]">
                            Admin-controlled operational alerts displayed in the CRM notification bell for each role.
                        </p>
                    </header>

                    <div>
                        {workflowRules.map((rule, index) => (
                            <div
                                key={rule.id}
                                className={`flex items-start justify-between gap-5 px-5 py-4 sm:items-center ${index < workflowRules.length - 1
                                    ? 'border-b border-[#dfe5e1] dark:border-[#374151]'
                                    : ''
                                    }`}
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                        <h3 className="m-0 text-[14px] font-semibold leading-5 text-[#111827] dark:text-white">
                                            {rule.title}
                                        </h3>
                                        <span className="inline-flex rounded bg-[#edf4f0] px-2.5 py-1 text-[11px] font-semibold leading-4 text-[#246b45] dark:bg-[#14532d]/30 dark:text-[#86efac]">
                                            {rule.audience}
                                        </span>
                                    </div>
                                    <p className="m-0 mt-1 max-w-[720px] text-[13px] leading-5 text-[#475569] dark:text-[#cbd5e1]">
                                        {rule.description}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={rule.enabled}
                                    aria-label={`${rule.enabled ? 'Disable' : 'Enable'} ${rule.title}`}
                                    onClick={() => handleToggleWorkflowRule(rule.id)}
                                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#246b45] focus-visible:ring-offset-2 ${rule.enabled ? 'bg-[#246b45]' : 'bg-[#cbd5e1]'
                                        }`}
                                >
                                    <span
                                        className={`inline-block h-[18px] w-[18px] rounded-full bg-white shadow transition-transform ${rule.enabled ? 'translate-x-[22px]' : 'translate-x-[3px]'
                                            }`}
                                    />
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* ── ADD / EDIT STAFF MODAL (Common Modal) ─────────────────────── */}
            <Modal
                open={state.isOpenAddStaff}
                close={() => setState({ isOpenAddStaff: false, errors: {} })}
                title={state.isEditMode ? 'Edit User Account' : 'Add New Staff User'}
                subTitle={state.isEditMode ? undefined : 'Academic Year 2027–28 · Karpagam Admissions CRM'}
                maxWidth="max-w-lg"
                zClass="z-[80]"
            >
                <form onSubmit={handleAddStaffSubmit} className="space-y-4" noValidate>
                    {state.isEditMode && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <TextInput
                                title="Employee ID"
                                value={state.editingEmployeeId || ''}
                                readOnly
                                className="bg-gray-50"
                            />
                            <CustomSelect
                                title="Role"
                                options={state.assignedRole === 'ADMIN' ? ROLE_OPTIONS : STAFF_ROLE_OPTIONS}
                                value={
                                    (state.assignedRole === 'ADMIN' ? ROLE_OPTIONS : STAFF_ROLE_OPTIONS).find(
                                        (r) => r.value === state.assignedRole
                                    ) || null
                                }
                                onChange={(opt) => {
                                    const updated = { ...state.errors };
                                    delete updated.assignedRole;
                                    if (!opt?.value) {
                                        setState({ assignedRole: '', errors: updated });
                                        return;
                                    }
                                    const nextRole = String(opt.value);
                                    setState({
                                        assignedRole: nextRole,
                                        designation: state.designation || designationForRole(nextRole),
                                        errors: updated,
                                    });
                                }}
                                placeholder="Select Role"
                                isSearchable={false}
                                isClearable={state.assignedRole !== 'ADMIN'}
                                error={state.errors?.assignedRole}
                            />
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <TextInput
                            title={state.isEditMode ? 'Employee Name' : 'Full Name'}
                            required
                            type="text"
                            value={state.fullName}
                            onChange={(val: string) => {
                                const updated = { ...state.errors };
                                delete updated.fullName;
                                setState({ fullName: val, errors: updated });
                            }}
                            placeholder="e.g. Priya Dharshini"
                            error={state.errors?.fullName}
                        />

                        {!state.isEditMode ? (
                            <CustomSelect
                                title="Role"
                                options={STAFF_ROLE_OPTIONS}
                                value={STAFF_ROLE_OPTIONS.find((r) => r.value === state.assignedRole) || null}
                                onChange={(opt) => {
                                    const updated = { ...state.errors };
                                    delete updated.assignedRole;
                                    setState({
                                        assignedRole: opt?.value ? String(opt.value) : '',
                                        errors: updated,
                                    });
                                }}
                                placeholder="Select Role"
                                isSearchable={false}
                                isClearable
                                error={state.errors?.assignedRole}
                            />
                        ) : (
                            <TextInput
                                title="Email Address"
                                required
                                type="email"
                                value={state.institutionalEmail}
                                onChange={(val: string) => {
                                    const updated = { ...state.errors };
                                    delete updated.institutionalEmail;
                                    setState({ institutionalEmail: val, errors: updated });
                                }}
                                placeholder="name@karpagam.edu.in"
                                error={state.errors?.institutionalEmail}
                            />
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <TextInput
                            title="Designation"
                            type="text"
                            value={state.designation}
                            onChange={(val: string) => setState({ designation: val })}
                            placeholder="e.g. Senior Telecaller"
                        />

                        <TextInput
                            title="Department"
                            type="text"
                            value={state.department}
                            onChange={(val: string) => setState({ department: val })}
                            placeholder="e.g. Admissions Desk"
                        />
                    </div>

                    {state.isEditMode ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <TextInput
                                title="Phone Number"
                                required
                                type="tel"
                                inputMode="numeric"
                                maxLength={10}
                                value={state.mobileNumber}
                                onChange={(val: string) => {
                                    const digitsOnly = val.replace(/\D/g, '').slice(0, 10);
                                    const updated = { ...state.errors };
                                    delete updated.mobileNumber;
                                    setState({ mobileNumber: digitsOnly, errors: updated });
                                }}
                                placeholder="9842200002"
                                error={state.errors?.mobileNumber}
                            />

                            <TextInput
                                title="New Password (Optional)"
                                type={state.showPassword ? 'text' : 'password'}
                                value={state.password}
                                onChange={(val: string) => setState({ password: val })}
                                placeholder="Leave blank to keep existing"
                                iconRight={
                                    <button
                                        type="button"
                                        onClick={() => setState({ showPassword: !state.showPassword })}
                                        className="border-0 bg-transparent p-0 text-gray-400 hover:text-gray-600"
                                        aria-label={state.showPassword ? 'Hide password' : 'Show password'}
                                    >
                                        {state.showPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </button>
                                }
                            />
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <TextInput
                                    title="Email Address"
                                    required
                                    type="email"
                                    value={state.institutionalEmail}
                                    onChange={(val: string) => {
                                        const updated = { ...state.errors };
                                        delete updated.institutionalEmail;
                                        setState({ institutionalEmail: val, errors: updated });
                                    }}
                                    placeholder="priya@karpagam.edu.in"
                                    error={state.errors?.institutionalEmail}
                                />

                                <TextInput
                                    title="Phone Number"
                                    required
                                    type="tel"
                                    inputMode="numeric"
                                    maxLength={10}
                                    value={state.mobileNumber}
                                    onChange={(val: string) => {
                                        const digitsOnly = val.replace(/\D/g, '').slice(0, 10);
                                        const updated = { ...state.errors };
                                        delete updated.mobileNumber;
                                        setState({ mobileNumber: digitsOnly, errors: updated });
                                    }}
                                    placeholder="9842200002"
                                    error={state.errors?.mobileNumber}
                                />
                            </div>

                            <TextInput
                                title="Password"
                                type={state.showPassword ? 'text' : 'password'}
                                value={state.password}
                                onChange={(val: string) => setState({ password: val })}
                                placeholder="e.g. Staff@123"
                                iconRight={
                                    <button
                                        type="button"
                                        onClick={() => setState({ showPassword: !state.showPassword })}
                                        className="border-0 bg-transparent p-0 text-gray-400 hover:text-gray-600"
                                        aria-label={state.showPassword ? 'Hide password' : 'Show password'}
                                    >
                                        {state.showPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </button>
                                }
                            />
                        </>
                    )}

                    {state.isEditMode && (
                        <>
                            {/* <div className="border-t border-[#e5e7eb] pt-3">
                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                    <span className="field-label m-0">Access Permissions</span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setState({
                                                editPermissions: [
                                                    ...(ROLE_DEFAULT_PERMISSIONS[state.assignedRole.toUpperCase()] ||
                                                        ROLE_DEFAULT_PERMISSIONS.TELECALLER),
                                                ],
                                            })
                                        }
                                        className="border-0 bg-transparent p-0 text-sm font-medium text-dgreen hover:underline"
                                    >
                                        Reset to{' '}
                                        {ROLE_OPTIONS.find((role) => role.value === state.assignedRole)?.label ||
                                            'role'}{' '}
                                        defaults
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 gap-x-4 gap-y-2 rounded-md border border-[#e5e7eb] bg-[#f8faf9] p-3 sm:grid-cols-2">
                                    {ALL_PERMISSIONS.map((permission) => (
                                        <label
                                            key={permission.key}
                                            className="flex cursor-pointer items-center gap-2 text-sm text-primary"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={state.editPermissions.includes(permission.key)}
                                                onChange={() => handleToggleEditPermission(permission.key)}
                                                className="h-4 w-4 accent-[#246b45]"
                                            />
                                            <span>{permission.label}</span>
                                        </label>
                                    ))}
                                </div>
                            </div> */}

                            <label className="flex cursor-pointer items-center gap-2 text-sm text-primary">
                                <input
                                    type="checkbox"
                                    checked={state.editAccountActive}
                                    onChange={(event) => setState({ editAccountActive: event.target.checked })}
                                    className="h-4 w-4 accent-[#246b45]"
                                />
                                <span>Account Active</span>
                            </label>
                        </>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#f3f4f6] dark:border-[#1f2937]">
                        <button
                            type="button"
                            onClick={() => setState({ isOpenAddStaff: false, errors: {} })}
                            className="btn-modal-outline"
                        >
                            Cancel
                        </button>
                        <button type="submit" disabled={state.isSubmitting} className="btn-modal-solid">
                            {state.isEditMode && !state.isSubmitting && <CheckCircle2 />}
                            <span>
                                {state.isSubmitting
                                    ? 'Saving...'
                                    : state.isEditMode
                                        ? 'Save User'
                                        : 'Add User'}
                            </span>
                        </button>
                    </div>
                </form>
            </Modal>

            {/* ── VIEW USER & PERMISSIONS MODAL (Common Modal) ──────────────── */}
            <Modal
                open={Boolean(state.viewingStaff)}
                close={() => setState({ viewingStaff: null })}
                title="Staff Profile & Access Permissions"
                maxWidth="max-w-lg"
                zClass="z-[80]"
            >
                {state.viewingStaff && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                            <div>
                                <div className="detail-field-label">Employee ID</div>
                                <div className="detail-field-value">{state.viewingStaff.employeeId}</div>
                            </div>
                            <div>
                                <div className="detail-field-label">Employee Name</div>
                                <div className="detail-field-value">{state.viewingStaff.name}</div>
                            </div>
                            <div>
                                <div className="detail-field-label">Designation</div>
                                <div className="detail-field-value">{state.viewingStaff.designation}</div>
                            </div>
                            <div>
                                <div className="detail-field-label">Department</div>
                                <div className="detail-field-value">{state.viewingStaff.department || '—'}</div>
                            </div>
                            <div>
                                <div className="detail-field-label">Role</div>
                                <div className="detail-field-value font-semibold text-dgreen">
                                    {capitalizeFLetter(state.viewingStaff.role.toLowerCase())}
                                </div>
                            </div>
                            <div>
                                <div className="detail-field-label">Status</div>
                                <div className="detail-field-value">{state.viewingStaff.status}</div>
                            </div>
                            <div>
                                <div className="detail-field-label">Email</div>
                                <div className="detail-field-value break-all">{state.viewingStaff.email}</div>
                            </div>
                            <div>
                                <div className="detail-field-label">Mobile</div>
                                <div className="detail-field-value">{state.viewingStaff.mobile}</div>
                            </div>
                            <div>
                                <div className="detail-field-label">Last Login</div>
                                <div className="detail-field-value">
                                    {formatLastLogin(state.viewingStaff.lastLoginAt)}
                                </div>
                            </div>
                        </div>

                        {/* <div className="border-t border-[#e5e7eb] pt-3">
                            <div className="mb-2 flex items-center gap-2">
                                <ShieldCheck className="h-4 w-4 text-dgreen" />
                                <span className="detail-section-title">Access Permissions</span>
                            </div>
                            {state.viewingStaff.permissions.length ? (
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    {ALL_PERMISSIONS.filter((permission) =>
                                        state.viewingStaff!.permissions.includes(permission.key)
                                    ).map((permission) => (
                                        <div
                                            key={permission.key}
                                            className="flex items-center gap-2 rounded border border-[#c6e0d1] bg-[#eff6f2] px-3 py-2 text-sm text-primary"
                                        >
                                            <Check className="h-4 w-4 shrink-0 text-dgreen" />
                                            <span>{permission.label}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="m-0 body-sub-text text-secondary">No access permissions enabled.</p>
                            )}
                        </div> */}

                        <div className="flex items-center justify-end gap-2 border-t border-[#f3f4f6] pt-3 dark:border-[#1f2937]">
                            <button
                                type="button"
                                onClick={() => {
                                    const target = state.viewingStaff!;
                                    setState({ viewingStaff: null });
                                    handleEditStaff(target);
                                }}
                                className="btn-modal-solid"
                            >
                                <Edit />
                                <span>Edit User</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setState({ viewingStaff: null })}
                                className="btn-modal-outline"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default PrivateRouter(CRMUsersPage);
