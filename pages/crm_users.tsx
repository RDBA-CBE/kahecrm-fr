import React, { useEffect, useMemo } from 'react';
import Head from 'next/head';
import {
    Bell,
    Check,
    CheckCircle2,
    ChevronDown,
    Edit,
    Eye,
    MoreHorizontal,
    Plus,
    Power,
    PowerOff,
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
import { capitalizeFLetter, Failure, Success, useSetState } from '@/utils/functions.utils';
import * as Validation from '@/utils/validation.utils';

export interface StaffMember {
    id: string;
    name: string;
    isCurrentUser?: boolean;
    designation: string;
    role: string;
    mobile: string;
    email: string;
    permissions: string[];
    status: 'Active' | 'Inactive';
    workload: number;
    workloadUnit: 'contacts' | 'cases';
    calls_today: number;
}

interface WorkflowRule {
    id: string;
    title: string;
    trigger: string;
    channel: string;
    recipients: string;
    enabled: boolean;
}

const ALL_PERMISSIONS = [
    { key: 'contacts_view', label: 'Create Contacts' },
    { key: 'contacts_edit', label: 'Edit Student Details' },
    { key: 'bulk_import', label: 'Bulk Import' },
    { key: 'assign_leads', label: 'Assign Contacts' },
    { key: 'followups', label: 'Verify Admissions' },
    { key: 'counselling', label: 'Manage Masters' },
    { key: 'users_admin', label: 'Manage Users' },
    { key: 'whatsapp', label: 'WhatsApp Broadcasts' },
    { key: 'reports', label: 'View Reports' },
] as const;

const TOTAL_PERMISSIONS = ALL_PERMISSIONS.length;

const ROLE_DEFAULT_PERMISSIONS: Record<string, string[]> = {
    ADMIN: ALL_PERMISSIONS.map((p) => p.key),
    TELECALLER: ['contacts_view', 'contacts_edit', 'followups'],
    COUNSELLOR: ['contacts_view', 'counselling', 'whatsapp'],
};

const ROLE_OPTIONS = [
    { value: 'ADMIN', label: 'Admin' },
    { value: 'TELECALLER', label: 'Telecaller' },
    { value: 'COUNSELLOR', label: 'Counsellor' },
];

const STATUS_OPTIONS = [
    { value: 'Active', label: 'Active' },
    { value: 'Inactive', label: 'Inactive' },
];

const DEFAULT_STAFF_LIST: StaffMember[] = [
    {
        id: 'KRP-ADM-001',
        name: 'Dr. Kavitha Rajan',
        isCurrentUser: true,
        designation: 'Director of Admissions',
        role: 'ADMIN',
        email: 'kavitha.rajan@karpagam.edu.in',
        mobile: '+91 98422 10400',
        permissions: [...ROLE_DEFAULT_PERMISSIONS.ADMIN],
        status: 'Active',
        workload: 0,
        workloadUnit: 'contacts',
        calls_today: 0,
    },
    {
        id: 'KRP-TC-014',
        name: 'Priya Nair',
        designation: 'Senior Admission Telecaller',
        role: 'TELECALLER',
        email: 'priya.nair@karpagam.edu.in',
        mobile: '+91 98422 10411',
        permissions: [...ROLE_DEFAULT_PERMISSIONS.TELECALLER],
        status: 'Active',
        workload: 21,
        workloadUnit: 'contacts',
        calls_today: 8,
    },
    {
        id: 'KRP-TC-019',
        name: 'Arunachalam S.',
        designation: 'Admission Telecaller',
        role: 'TELECALLER',
        email: 'arunachalam.s@karpagam.edu.in',
        mobile: '+91 98422 10412',
        permissions: [...ROLE_DEFAULT_PERMISSIONS.TELECALLER],
        status: 'Active',
        workload: 15,
        workloadUnit: 'contacts',
        calls_today: 6,
    },
    {
        id: 'KRP-TC-023',
        name: 'Deepika M.',
        designation: 'Admission Telecaller',
        role: 'TELECALLER',
        email: 'deepika.m@karpagam.edu.in',
        mobile: '+91 98422 10413',
        permissions: [...ROLE_DEFAULT_PERMISSIONS.TELECALLER],
        status: 'Active',
        workload: 11,
        workloadUnit: 'contacts',
        calls_today: 5,
    },
    {
        id: 'KRP-SC-005',
        name: 'Prof. Rajesh Kumar',
        designation: 'Admission Counsellor',
        role: 'COUNSELLOR',
        email: 'rajesh.kumar@karpagam.edu.in',
        mobile: '+91 98422 10421',
        permissions: [...ROLE_DEFAULT_PERMISSIONS.COUNSELLOR],
        status: 'Active',
        workload: 7,
        workloadUnit: 'cases',
        calls_today: 4,
    },
    {
        id: 'KRP-SC-008',
        name: 'Dr. Meenakshi V.',
        designation: 'Admission Counsellor',
        role: 'COUNSELLOR',
        email: 'meenakshi.v@karpagam.edu.in',
        mobile: '+91 98422 10422',
        permissions: [...ROLE_DEFAULT_PERMISSIONS.COUNSELLOR],
        status: 'Active',
        workload: 4,
        workloadUnit: 'cases',
        calls_today: 3,
    },
];

const DEFAULT_WORKFLOW_RULES: WorkflowRule[] = [
    {
        id: 'WF-01',
        title: 'New Enquiry Assignment Alert',
        trigger: 'When imported or manual student contacts are assigned to a telecaller',
        channel: 'In-App Notification + Email Digest',
        recipients: 'Assigned Telecaller',
        enabled: true,
    },
    {
        id: 'WF-02',
        title: 'Callback Due Today Escalation',
        trigger: 'Follow-up scheduled for today remains untouched past 4:00 PM',
        channel: 'CRM Alert + WhatsApp Summary',
        recipients: 'Follow-up Owner & Admissions Admin',
        enabled: true,
    },
    {
        id: 'WF-03',
        title: 'Counselling Referral Handoff',
        trigger: 'Telecaller marks outcome as Counselling Needed',
        channel: 'Queue Assignment + Instant Notification',
        recipients: 'Department Admission Counsellor',
        enabled: true,
    },
    {
        id: 'WF-04',
        title: 'Duplicate Batch Review Notification',
        trigger: 'Bulk CSV import detects sibling or phone conflict requiring approval',
        channel: 'In-App Notification',
        recipients: 'Director of Admissions',
        enabled: false,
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
        staffList: DEFAULT_STAFF_LIST,
        workflowRules: DEFAULT_WORKFLOW_RULES,
        isLoading: false,
        isOpenAddStaff: false,
        isEditMode: false,
        editingId: null as string | null,
        isSubmitting: false,
        errors: {} as Record<string, string>,
        viewingStaff: null as StaffMember | null,
        openMenuId: null as string | null,

        // Search & Filters
        searchQuery: '',
        roleFilter: 'All Roles',
        statusFilter: 'All Statuses',

        // Pagination & Sorting
        currentPage: 1,
        recordsPerPage: 10,
        sortStatus: { columnAccessor: 'id', direction: 'asc' } as DataTableSortStatus,

        // Modal Form Fields
        fullName: '',
        designation: '',
        assignedRole: 'TELECALLER',
        mobileNumber: '',
        institutionalEmail: '',
        editPermissions: [] as string[],
        editAccountActive: true,
    });

    useEffect(() => {
        const closeMenu = () => setState({ openMenuId: null });
        if (!state.openMenuId) return;
        document.addEventListener('click', closeMenu);
        return () => document.removeEventListener('click', closeMenu);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.openMenuId]);

    useEffect(() => {
        getStaffList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const getStaffList = async () => {
        try {
            setState({ isLoading: true });
            const body: any = {
                search: state.searchQuery || undefined,
                role: state.roleFilter !== 'All Roles' ? state.roleFilter : undefined,
                status: state.statusFilter !== 'All Statuses' ? state.statusFilter : undefined,
            };

            const res: any = await Models.user.userList(1, body).catch(() => null);

            if (res && res.results && Array.isArray(res.results) && res.results.length > 0) {
                const formattedUsers: StaffMember[] = res.results.map((u: any) => {
                    const role =
                        u.groups?.[0]?.name?.toUpperCase() || (u.is_superuser ? 'ADMIN' : 'TELECALLER');
                    return {
                        id: u.employee_id || u.username || `KRP-${u.id}`,
                        name: `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.username,
                        designation: u.designation || designationForRole(role),
                        role,
                        mobile: u.phone_number || u.mobile || '—',
                        email: u.email || '—',
                        permissions:
                            Array.isArray(u.permissions) && u.permissions.length > 0
                                ? u.permissions
                                : [...(ROLE_DEFAULT_PERMISSIONS[role] || ROLE_DEFAULT_PERMISSIONS.TELECALLER)],
                        workload: Number(u.workload || 0),
                        workloadUnit: role === 'COUNSELLOR' ? 'cases' : 'contacts',
                        calls_today: Number(u.calls_today || 0),
                        status: u.is_active === false ? 'Inactive' : 'Active',
                    };
                });
                setState({ staffList: formattedUsers, isLoading: false });
            } else {
                setState({ staffList: DEFAULT_STAFF_LIST, isLoading: false });
            }
        } catch (error) {
            console.error('getStaffList error:', error);
            setState({ staffList: DEFAULT_STAFF_LIST, isLoading: false });
        }
    };

    const handleRoleInlineChange = async (staffId: string, nextRole: string) => {
        const normalized = nextRole.toUpperCase();
        await Models.user.updateUser({ role: normalized }, staffId).catch(() => null);

        const updated = (state.staffList as StaffMember[]).map((s) =>
            s.id === staffId
                ? {
                      ...s,
                      role: normalized,
                      workloadUnit: normalized === 'COUNSELLOR' ? ('cases' as const) : ('contacts' as const),
                      permissions: [
                          ...(ROLE_DEFAULT_PERMISSIONS[normalized] || ROLE_DEFAULT_PERMISSIONS.TELECALLER),
                      ],
                  }
                : s
        );
        setState({ staffList: updated });
        Success(`Role updated to ${capitalizeFLetter(normalized.toLowerCase())}.`);
    };

    const handleToggleStatus = async (id: string, currentStatus: 'Active' | 'Inactive') => {
        const nextStatus: 'Active' | 'Inactive' = currentStatus === 'Active' ? 'Inactive' : 'Active';
        try {
            await Models.user.updateUser({ is_active: nextStatus === 'Active' }, id).catch(() => null);
            const updated = (state.staffList as StaffMember[]).map((s) =>
                s.id === id ? { ...s, status: nextStatus } : s
            );
            setState({ staffList: updated, openMenuId: null });
            Success(`User status updated to ${nextStatus}.`);
        } catch (error) {
            console.error('handleToggleStatus error:', error);
            Failure('Failed to update status.');
        }
    };

    const handleDeleteStaff = async (id: string) => {
        try {
            await Models.user.deleteUser(id).catch(() => null);
            const updated = (state.staffList as StaffMember[]).filter((s) => s.id !== id);
            setState({ staffList: updated, openMenuId: null });
            Success('Staff account removed.');
        } catch (error) {
            console.error('handleDeleteStaff error:', error);
            Failure('Failed to delete staff member.');
        }
    };

    const handleOpenAddModal = () => {
        setState({
            isOpenAddStaff: true,
            isEditMode: false,
            editingId: null,
            fullName: '',
            designation: '',
            assignedRole: 'TELECALLER',
            mobileNumber: '',
            institutionalEmail: '',
            editPermissions: [...ROLE_DEFAULT_PERMISSIONS.TELECALLER],
            editAccountActive: true,
            errors: {},
        });
    };

    const handleEditStaff = (staff: StaffMember) => {
        const roleNormalized = staff.role.toUpperCase();
        setState({
            isEditMode: true,
            editingId: staff.id,
            fullName: staff.name,
            designation: staff.designation,
            assignedRole: roleNormalized,
            mobileNumber: staff.mobile.replace(/^\+91\s*/, ''),
            institutionalEmail: staff.email,
            editPermissions: [...staff.permissions],
            editAccountActive: staff.status === 'Active',
            errors: {},
            openMenuId: null,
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
                    assignedRole: state.assignedRole,
                    mobileNumber: state.mobileNumber,
                    institutionalEmail: state.institutionalEmail,
                },
                { abortEarly: false }
            );

            const formattedMobile = state.mobileNumber.trim().startsWith('+91')
                ? state.mobileNumber.trim()
                : `+91 ${state.mobileNumber.trim()}`;
            const roleUpper = state.assignedRole.toUpperCase();

            if (state.isEditMode && state.editingId) {
                const updatedPayload = {
                    name: state.fullName.trim(),
                    designation: state.designation.trim() || designationForRole(roleUpper),
                    role: roleUpper,
                    mobile: formattedMobile,
                    email: state.institutionalEmail.trim().toLowerCase(),
                    permissions: state.editPermissions,
                    is_active: state.editAccountActive,
                };

                await Models.user.updateUser(updatedPayload, state.editingId);

                const updatedList = (state.staffList as StaffMember[]).map((s) =>
                    s.id === state.editingId
                        ? {
                              ...s,
                              name: updatedPayload.name,
                              designation: updatedPayload.designation,
                              role: updatedPayload.role,
                              mobile: updatedPayload.mobile,
                              email: updatedPayload.email,
                              permissions: [...updatedPayload.permissions],
                              status: updatedPayload.is_active ? 'Active' : 'Inactive',
                              workloadUnit:
                                  roleUpper === 'COUNSELLOR' ? ('cases' as const) : ('contacts' as const),
                          }
                        : s
                );

                setState({
                    staffList: updatedList,
                    isOpenAddStaff: false,
                    isSubmitting: false,
                    isEditMode: false,
                    editingId: null,
                    errors: {},
                });
                Success('User details updated.');
            } else {
                const prefix =
                    roleUpper === 'ADMIN' ? 'KRP-ADM' : roleUpper === 'COUNSELLOR' ? 'KRP-SC' : 'KRP-TC';
                const num = String(Math.floor(10 + Math.random() * 89)).padStart(3, '0');
                const newStaff: StaffMember = {
                    id: `${prefix}-${num}`,
                    name: state.fullName.trim(),
                    designation: state.designation.trim() || designationForRole(roleUpper),
                    role: roleUpper,
                    mobile: formattedMobile,
                    email: state.institutionalEmail.trim().toLowerCase(),
                    permissions: [...(ROLE_DEFAULT_PERMISSIONS[roleUpper] || ROLE_DEFAULT_PERMISSIONS.TELECALLER)],
                    workload: 0,
                    workloadUnit: roleUpper === 'COUNSELLOR' ? 'cases' : 'contacts',
                    calls_today: 0,
                    status: 'Active',
                };

                await Models.user.addUser(newStaff).catch(() => null);

                setState({
                    staffList: [newStaff, ...(state.staffList as StaffMember[])],
                    isOpenAddStaff: false,
                    isSubmitting: false,
                    currentPage: 1,
                    errors: {},
                });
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
            console.error('handleAddStaffSubmit error:', error);
            setState({ isSubmitting: false });
            Failure(error?.message || 'An error occurred while saving.');
        }
    };

    const handleResetFilters = () => {
        setState({
            searchQuery: '',
            roleFilter: 'All Roles',
            statusFilter: 'All Statuses',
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
                    item.id.toLowerCase().includes(q) ||
                    item.email.toLowerCase().includes(q) ||
                    item.mobile.toLowerCase().includes(q) ||
                    item.designation.toLowerCase().includes(q);
                if (!matches) return false;
            }

            if (state.roleFilter !== 'All Roles') {
                if (item.role.toUpperCase() !== state.roleFilter.toUpperCase()) return false;
            }

            if (state.statusFilter !== 'All Statuses') {
                if (item.status.toLowerCase() !== state.statusFilter.toLowerCase()) return false;
            }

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

    const totalRecords = sortedRecords.length;
    const startIndex = (state.currentPage - 1) * state.recordsPerPage;
    const paginatedRecords = useMemo(() => {
        return sortedRecords.slice(startIndex, startIndex + state.recordsPerPage);
    }, [sortedRecords, startIndex, state.recordsPerPage]);

    const hasActiveFilters =
        state.searchQuery !== '' ||
        state.roleFilter !== 'All Roles' ||
        state.statusFilter !== 'All Statuses';

    const columns: DataTableColumn<StaffMember>[] = [
        {
            accessor: 'id',
            title: 'Employee ID',
            width: 140,
            render: (row) => <span className="font-bold body-text text-primary">{row.id}</span>,
        },
        {
            accessor: 'name',
            title: 'Employee Name',
            width: 220,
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
            accessor: 'role',
            title: 'Role',
            width: 150,
            render: (row) => (
                <div className="role-select-pill" onClick={(e) => e.stopPropagation()}>
                    <select
                        value={row.role.toUpperCase()}
                        onChange={(e) => handleRoleInlineChange(row.id, e.target.value)}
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
            width: 240,
            render: (row) => (
                <div>
                    <div className="body-text text-primary">{row.email}</div>
                    <div className="body-sub-text text-secondary mt-0.5">{row.mobile}</div>
                </div>
            ),
        },
        {
            accessor: 'permissions',
            title: 'Permissions',
            width: 130,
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
        },
        {
            accessor: 'status',
            title: 'Status',
            width: 100,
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
            accessor: 'workload',
            title: 'Assigned (AY 2026–27)',
            textAlignment: 'right',
            width: 170,
            render: (row) =>
                row.role.toUpperCase() === 'ADMIN' && row.workload === 0 ? (
                    <span className="body-text text-muted">—</span>
                ) : (
                    <span className="body-text text-primary font-bold">
                        {row.workload} <span className="font-semibold">{row.workloadUnit}</span>
                    </span>
                ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            textAlignment: 'right',
            width: 205,
            render: (row) => {
                const isMenuOpen = state.openMenuId === row.id;
                return (
                    <div
                        className="relative flex items-center justify-end gap-1.5"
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
                                setState({ openMenuId: isMenuOpen ? null : row.id });
                            }}
                            className="btn-icon"
                            aria-label={`More actions for ${row.name}`}
                        >
                            <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {isMenuOpen && (
                            <div className="row-actions-menu">
                                <button
                                    type="button"
                                    onClick={() => handleToggleStatus(row.id, row.status)}
                                    className="btn-menu-item"
                                >
                                    {row.status === 'Active' ? <PowerOff /> : <Power />}
                                    <span>
                                        {row.status === 'Active' ? 'Mark Inactive' : 'Mark Active'}
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setState({ viewingStaff: row, openMenuId: null });
                                    }}
                                    className="btn-menu-item"
                                >
                                    <ShieldCheck />
                                    <span>Manage Permissions</span>
                                </button>
                                {!row.isCurrentUser && (
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteStaff(row.id)}
                                        className="btn-menu-item text-[#dc2626]"
                                    >
                                        <Trash2 />
                                        <span>Delete User</span>
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                );
            },
        },
    ];

    const workflowRules: WorkflowRule[] = state.workflowRules;

    return (
        <div className="crm-page space-y-5">
            <Head>
                <title>Users &amp; Workflow Automation - KAHE Admissions</title>
            </Head>

            {/* ── PAGE HEADER ───────────────────────────────────────────────── */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="page-title m-0">Users &amp; Workflow Automation</h1>
                    <p className="page-subtitle m-0">
                        Staff accounts, access permissions, and admission notification rules · AY 2026–27
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="contacts-view-toggle" role="tablist" aria-label="Users workspace tabs">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={state.activeView === 'staff'}
                            onClick={() => setState({ activeView: 'staff' })}
                            className={`contacts-view-toggle__btn ${
                                state.activeView === 'staff' ? 'is-active' : ''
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
                            className={`contacts-view-toggle__btn ${
                                state.activeView === 'workflow' ? 'is-active' : ''
                            }`}
                        >
                            <Bell />
                            <span>Workflow Automation</span>
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={handleOpenAddModal}
                        className="btn-action-solid rounded-md"
                    >
                        <Plus />
                        <span>Add User</span>
                    </button>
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

                                <div className="w-40">
                                    <CustomSelect
                                        options={[
                                            { value: 'All Statuses', label: 'All Statuses' },
                                            ...STATUS_OPTIONS,
                                        ]}
                                        value={
                                            state.statusFilter === 'All Statuses'
                                                ? { value: 'All Statuses', label: 'All Statuses' }
                                                : STATUS_OPTIONS.find((s) => s.value === state.statusFilter) ||
                                                  null
                                        }
                                        onChange={(opt) =>
                                            setState({
                                                statusFilter: opt?.value ? String(opt.value) : 'All Statuses',
                                                currentPage: 1,
                                            })
                                        }
                                        isSearchable={false}
                                        isClearable={false}
                                    />
                                </div>
                            </div>

                            <div className="body-sub-text text-secondary whitespace-nowrap">
                                {totalRecords} of {staffList.length} users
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
                                {state.statusFilter !== 'All Statuses' && (
                                    <span className="filter-chip">
                                        Status: {state.statusFilter}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setState({ statusFilter: 'All Statuses', currentPage: 1 })
                                            }
                                            aria-label="Clear status filter"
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
                        className={`overview-panel contacts-data-table-wrap ${
                            state.openMenuId ? 'is-menu-open' : ''
                        }`}
                    >
                        <DataTable
                            className="contacts-data-table table-responsive"
                            records={paginatedRecords}
                            columns={columns}
                            fetching={state.isLoading}
                            minHeight={220}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No staff users found matching criteria."
                            sortStatus={state.sortStatus}
                            onSortStatusChange={(s) => setState({ sortStatus: s })}
                            totalRecords={totalRecords}
                            recordsPerPage={state.recordsPerPage}
                            page={state.currentPage}
                            onPageChange={(page) => setState({ currentPage: page })}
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
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Configured Rules</span>
                            <div className="stat-card-value is-compact">{workflowRules.length}</div>
                            <p className="stat-card-subtitle m-0">Admission &amp; follow-up triggers</p>
                        </div>
                        <div className="stat-card is-soft-green">
                            <span className="stat-card-title is-success">Active Automations</span>
                            <div className="stat-card-value is-compact is-success">
                                {workflowRules.filter((r) => r.enabled).length}
                            </div>
                            <p className="stat-card-subtitle m-0">Running for AY 2026–27</p>
                        </div>
                        <div className="stat-card is-soft-amber">
                            <span className="stat-card-title is-warning">Paused Rules</span>
                            <div className="stat-card-value is-compact is-warning">
                                {workflowRules.filter((r) => !r.enabled).length}
                            </div>
                            <p className="stat-card-subtitle m-0">Awaiting activation</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Staff Covered</span>
                            <div className="stat-card-value is-compact">
                                {staffList.filter((s) => s.status === 'Active').length}
                            </div>
                            <p className="stat-card-subtitle m-0">Active CRM user accounts</p>
                        </div>
                    </div>

                    <div className="overview-panel space-y-4">
                        <div>
                            <h2 className="section-title m-0">Admission Notification Rules</h2>
                            <p className="section-sub-title m-0">
                                Automated alerts for enquiries, callbacks, counselling handoffs, and duplicate reviews.
                            </p>
                        </div>

                        <div className="review-list">
                            {workflowRules.map((rule) => (
                                <div key={rule.id} className="review-row">
                                    <div className="review-row__main">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="record-number">{rule.id}</span>
                                            <span className="font-bold body-text text-primary">{rule.title}</span>
                                        </div>
                                        <div className="mt-1 body-sub-text text-secondary">
                                            Trigger: {rule.trigger} · Channel: {rule.channel} · Recipients:{' '}
                                            {rule.recipients}
                                        </div>
                                    </div>

                                    <div className="review-row__actions">
                                        <span
                                            className={`status-pill ${
                                                rule.enabled ? 'status-pill--success' : 'status-pill--warning'
                                            }`}
                                        >
                                            {rule.enabled ? 'Active' : 'Paused'}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => handleToggleWorkflowRule(rule.id)}
                                            className="btn-sm-outline"
                                        >
                                            <span>{rule.enabled ? 'Pause Rule' : 'Enable Rule'}</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* ── ADD / EDIT STAFF MODAL (Common Modal) ─────────────────────── */}
            <Modal
                open={state.isOpenAddStaff}
                close={() => setState({ isOpenAddStaff: false, errors: {} })}
                title={state.isEditMode ? 'Edit User Account' : 'Add New Staff User'}
                subTitle={state.isEditMode ? undefined : 'Academic Year 2026–27 · Karpagam Admissions CRM'}
                maxWidth="max-w-lg"
                zClass="z-[80]"
            >
                <form onSubmit={handleAddStaffSubmit} className="space-y-4" noValidate>
                    {state.isEditMode && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <TextInput
                                title="Employee ID"
                                required
                                value={state.editingId || ''}
                                readOnly
                                className="bg-gray-50"
                            />
                            <CustomSelect
                                title="Role Assignment"
                                required
                                options={ROLE_OPTIONS}
                                value={ROLE_OPTIONS.find((r) => r.value === state.assignedRole) || null}
                                onChange={(opt) => {
                                    const updated = { ...state.errors };
                                    delete updated.assignedRole;
                                    const nextRole = opt?.value ? String(opt.value) : 'TELECALLER';
                                    setState({
                                        assignedRole: nextRole,
                                        designation: designationForRole(nextRole),
                                        errors: updated,
                                    });
                                }}
                                placeholder="Select Role"
                                isSearchable={false}
                                isClearable={false}
                                error={state.errors?.assignedRole}
                            />
                        </div>
                    )}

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
                        placeholder="e.g. Priya Nair"
                        error={state.errors?.fullName}
                    />

                    {!state.isEditMode && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <TextInput
                                title="Designation"
                                type="text"
                                value={state.designation}
                                onChange={(val: string) => setState({ designation: val })}
                                placeholder="e.g. Admission Telecaller"
                            />

                            <CustomSelect
                                title="Role"
                                required
                                options={ROLE_OPTIONS}
                                value={ROLE_OPTIONS.find((r) => r.value === state.assignedRole) || null}
                                onChange={(opt) => {
                                    const updated = { ...state.errors };
                                    delete updated.assignedRole;
                                    setState({
                                        assignedRole: opt?.value ? String(opt.value) : 'TELECALLER',
                                        errors: updated,
                                    });
                                }}
                                placeholder="Select Role"
                                isSearchable={false}
                                isClearable={false}
                                error={state.errors?.assignedRole}
                            />
                        </div>
                    )}

                    {state.isEditMode ? (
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
                                placeholder="name@karpagam.edu.in"
                                error={state.errors?.institutionalEmail}
                            />
                            <TextInput
                                title="Mobile Number"
                                required
                                type="tel"
                                value={state.mobileNumber}
                                onChange={(val: string) => {
                                    const updated = { ...state.errors };
                                    delete updated.mobileNumber;
                                    setState({ mobileNumber: val, errors: updated });
                                }}
                                placeholder="+91 98422 XXXXX"
                                error={state.errors?.mobileNumber}
                            />
                        </div>
                    ) : (
                        <>
                            <TextInput
                                title="Mobile Number"
                                required
                                type="tel"
                                value={state.mobileNumber}
                                onChange={(val: string) => {
                                    const updated = { ...state.errors };
                                    delete updated.mobileNumber;
                                    setState({ mobileNumber: val, errors: updated });
                                }}
                                placeholder="+91 98422 XXXXX"
                                error={state.errors?.mobileNumber}
                            />

                            <TextInput
                                title="Institutional Email"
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
                        </>
                    )}

                    {state.isEditMode && (
                        <>
                            <div className="border-t border-[#e5e7eb] pt-3">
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
                                        className="border-0 bg-transparent p-0 text-sm font-medium text-[#246b45] hover:underline"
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
                            </div>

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
                                <div className="detail-field-value">{state.viewingStaff.id}</div>
                            </div>
                            <div>
                                <div className="detail-field-label">Employee Name</div>
                                <div className="detail-field-value">{state.viewingStaff.name}</div>
                            </div>
                            <div>
                                <div className="detail-field-label">Role</div>
                                <div className="detail-field-value font-semibold text-[#246b45]">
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
                        </div>

                        <div className="border-t border-[#e5e7eb] pt-3">
                            <div className="mb-2 flex items-center gap-2">
                                <ShieldCheck className="h-4 w-4 text-[#246b45]" />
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
                                            <Check className="h-4 w-4 shrink-0 text-[#246b45]" />
                                            <span>{permission.label}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="m-0 body-sub-text text-secondary">No access permissions enabled.</p>
                            )}
                        </div>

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

export default CRMUsersPage;
