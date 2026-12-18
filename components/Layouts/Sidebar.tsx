import PerfectScrollbar from 'react-perfect-scrollbar';
import { useDispatch, useSelector } from 'react-redux';
import Link from 'next/link';
import { toggleSidebar } from '../../store/themeConfigSlice';
import AnimateHeight from 'react-animate-height';
import { IRootState } from '../../store';
import { useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/router';
import IconCaretsDown from '@/components/Icon/IconCaretsDown';
import IconCaretDown from '@/components/Icon/IconCaretDown';
import IconMenuUsers from '@/components/Icon/Menu/IconMenuUsers';
import IconLayoutGrid from '@/components/Icon/IconLayoutGrid';
import IconClock from '@/components/Icon/IconClock';
import IconUsers from '@/components/Icon/IconUsers';
import Models from '@/imports/models.import';
import { ROLE, TASK_TYPE } from '@/utils/constant.utils';
import SideMenu from '@/common_component/sideMenu';
import { Validation } from '@/utils/imports.utils';
import moment from 'moment';
import * as Yup from 'yup';
import CustomSelect from '../Select';
import TextArea from '../TextArea';
import CustomeDatePicker from '@/common_component/datePicker';
import { capitalizeFLetter, Dropdown, Success, useSetState } from '@/utils/functions.utils';
import { useTranslation } from 'react-i18next';
import IconMenuDashboard from '../Icon/Menu/IconMenuDashboard';
import IconNotes from '@/components/Icon/IconNotes';
import IconUser from '@/components/Icon/IconUser';
import IconUserPlus from '@/components/Icon/IconUserPlus';
import IconFile from '@/components/Icon/IconFile';
import IconMail from '@/components/Icon/IconMail';
import IconMessage from '@/components/Icon/IconMessage';
import IconOpenBook from '@/components/Icon/IconOpenBook';
import IconClipboardText from '@/components/Icon/IconClipboardText';
import IconSettings from '@/components/Icon/IconSettings';
import IconBell from '@/components/Icon/IconBell';
const Sidebar = () => {
    const router = useRouter();
    const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
        admission: true,
        communication: true,
        management: true,
        my_work: true,
    });
    const [role, setRole] = useState('');
    const [currentRole, setCurrentRole] = useState<string>('admin');
    const [isMounted, setIsMounted] = useState(false);
    const themeConfig = useSelector((state: IRootState) => state.themeConfig);
    const semidark = useSelector((state: IRootState) => state.themeConfig.semidark);

    const effectiveRole = isMounted ? (currentRole || role || 'admin').toLowerCase() : 'admin';

    // Counsellor menu:
    // If logged-in role is 'counsellor', or if an admin is inspecting counsellor routes
    const isCounsellor =
        effectiveRole === 'counsellor' ||
        (effectiveRole === 'admin' && router.pathname.startsWith('/counsellor'));

    // Telecaller menu:
    // If not counsellor, and logged-in role is 'telecaller', or if an admin is inspecting telecaller routes
    const isTelecaller =
        !isCounsellor &&
        (effectiveRole === 'telecaller' ||
            (effectiveRole === 'admin' && router.pathname.startsWith('/telecaller')));

    const [state, setState] = useSetState({
        currentLeadPage: 1,
        assignList: [],
        assignRole: null,
    });
    const dispatch = useDispatch();
    const { t } = useTranslation();

    const toggleMenu = (value: string) => {
        setOpenMenus((prev) => ({ ...prev, [value]: !prev[value] }));
    };

    const isMenuOpen = (id: string) => !!openMenus[id];

    useEffect(() => {
        const selector = document.querySelector('.sidebar ul a[href="' + window.location.pathname + '"]');
        if (selector) {
            selector.classList.add('active');
            const ul: any = selector.closest('ul.sub-menu');
            if (ul) {
                let ele: any = ul.closest('li.menu').querySelectorAll('.nav-link') || [];
                if (ele.length) {
                    ele = ele[0];
                    setTimeout(() => {
                        ele.click();
                    });
                }
            }
        }
    }, []);

    useEffect(() => {
        setIsMounted(true);
        setActiveRoute();
        if (window.innerWidth < 1024 && themeConfig.sidebar) {
            dispatch(toggleSidebar());
        }
        if (router.pathname.startsWith('/masters') || router.pathname.startsWith('/crm_users') || router.pathname === '/reports' || router.pathname === '/activity_log' || router.pathname === '/notifications') {
            setOpenMenus((prev) => ({ ...prev, management: true }));
        } else if (
            router.pathname.startsWith('/contacts') ||
            router.pathname.startsWith('/admin/telecaller') ||
            router.pathname.startsWith('/admin/counsellor')
        ) {
            setOpenMenus((prev) => ({ ...prev, admission: true }));
        } else if (router.pathname.startsWith('/telecaller') || router.pathname.startsWith('/counsellor')) {
            setOpenMenus((prev) => ({ ...prev, my_work: true }));
        }
        getUserDetails();
    }, [router.pathname]);

    const isActive = (href: string) => router.pathname === href || router.pathname.startsWith(href + '/');

    const navItemClass = (active: boolean) =>
        `group flex items-center justify-between rounded-lg px-3 py-2.5 font-inter text-sm font-medium transition ${active
            ? 'active bg-green !text-white'
            : '!text-[#26332c] hover:bg-gray-50 hover:!text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800'
        }`;

    const navIconClass = (active: boolean) =>
        `inline-flex h-5 w-5 shrink-0 items-center justify-center [&>svg]:h-5 [&>svg]:w-5 ${active ? '!text-white [&>svg]:!text-white [&>svg]:!stroke-white' : 'text-[#6B7280] group-hover:text-[#39854a]'
        }`;

    const SectionHeader = ({ id, label }: { id: string; label: string }) => (
        <button
            type="button"
            className="flex w-full items-center justify-between px-3 pb-1.5 pt-3 font-inter text-xs font-bold uppercase tracking-wider !text-[#4B5563] dark:text-gray-400"
            onClick={() => toggleMenu(id)}
        >
            <span className="font-bold">{label}</span>
            <IconCaretDown
                className={`h-4 w-4 shrink-0 stroke-[2] text-[#4B5563] transition ${!isMenuOpen(id) ? '-rotate-90 rtl:rotate-90' : ''}`}
            />
        </button>
    );

    const closeSidebar = () => {
        if (typeof window === 'undefined') return;
        const isDesktop = window.innerWidth >= 1024;
        if (isDesktop && !themeConfig.sidebar) {
            dispatch(toggleSidebar());
        } else if (!isDesktop && themeConfig.sidebar) {
            dispatch(toggleSidebar());
        }
    };

    const NavItem = ({
        href,
        label,
        icon,
        badge,
        match,
        onClick,
    }: {
        href: string;
        label: string;
        icon: ReactNode;
        badge?: number | string;
        match?: string;
        onClick?: () => void;
    }) => {
        const active = match ? isActive(match) : isActive(href);
        return (
            <li className="nav-item">
                <Link href={href} className={navItemClass(active)} onClick={onClick}>
                    <div className="flex items-center gap-3">
                        <span className={navIconClass(active)}>{icon}</span>
                        <span className={`font-medium ${active ? '!text-white' : ''}`}>{label}</span>
                    </div>
                    {/* {badge !== undefined &&
                        badge !== null &&
                        badge !== '' &&
                        Number(badge) > 0 && (
                            <span
                                className={`nav-count-badge rounded-md px-1.5 py-0.5 font-inter text-xs font-medium ${
                                    active
                                        ? '!bg-white !text-[#39854a]'
                                        : 'bg-plain-green !text-white group-hover:!text-white dark:bg-gray-700 dark:text-gray-300'
                                }`}
                            >
                                {badge}
                            </span>
                        )} */}
                </Link>
            </li>
        );
    };

    const leadList = async (page = 1) => {
        try {
            setState({ LeadMoreloading: true });
            const userString = localStorage.getItem('crmUser');
            const user = userString ? JSON.parse(userString) : null;
            if (!user?.id) {
                setState({ LeadMoreloading: false });
                return;
            }

            const body = {
                userId: user?.id,
            };
            const res: any = await Models.lead.list(body, page, null);
            const dropdown = res?.results?.map((item) => ({
                value: item.college_contact?.id,
                label: `${capitalizeFLetter(item.college_contact?.student_name)} (${item.college_contact?.phone_number})`,
            }));

            setState({ LeadMoreloading: false, leadList: dropdown, count: res?.count, leadnext: res?.next, previous: res?.previous, currentPage: page });
        } catch (error) {
            setState({ LeadMoreloading: false });
            console.log('error: ', error);
        }
    };

    const leadListLoadMore = async () => {
        try {
            setState({ LeadMoreloading: true });
            const userString = localStorage.getItem('crmUser');
            const user = userString ? JSON.parse(userString) : null;
            if (!user?.id) {
                setState({ LeadMoreloading: false });
                return;
            }

            const body = {
                userId: user?.id,
            };
            const res: any = await Models.lead.list(body, state.currentPage + 1, null);
            const dropdown = res?.results?.map((item) => ({
                value: item.college_contact?.id,
                label: `${capitalizeFLetter(item.college_contact?.student_name)} (${item.college_contact?.phone_number})`,
            }));
            setState({ LeadMoreloading: false, leadList: [...state.leadList, ...dropdown], count: res?.count, leadnext: res?.next, previous: res?.previous, currentPage: state.currentPage + 1 });
        } catch (error) {
            setState({ loading: false });
            console.log('error: ', error);
        }
    };

    const usersList = async (e) => {
        try {
            setState({ assignRole: e, assigned_to: null });
            setState({ leadStatusloadMore: true });
            let body: any = {};
            if (e?.label == ROLE.ADMIN) {
                body.show_admins_only = 'Yes';
            } else {
                body.exclude_admin = 'Yes';
            }

            const res: any = await Models.user.includeAdminuserList(1, body);
            const dropdownList = res?.results?.map((item) => ({
                label: `${capitalizeFLetter(item?.first_name)} ${capitalizeFLetter(item?.last_name)}`,
                value: item?.id,
            }));

            setState({ usersList: dropdownList, leadStatusloadMore: false, userPage: 1, userHasNext: res?.next });
        } catch (error) {
            setState({ leadStatusloadMore: false });
            console.log('error: ', error);
        }
    };

    const usersListLoadMore = async () => {
        try {
            setState({ leadStatusloadMore: true });
            let body: any = {};
            if (state.assignRole?.label == ROLE.ADMIN) {
                body.show_admins_only = 'Yes';
            } else {
                body.exclude_admin = 'Yes';
            }

            const res: any = await Models.user.includeAdminuserList(1, body);

            const dropdownList = res?.results?.map((item) => ({
                label: `${capitalizeFLetter(item?.first_name)} ${capitalizeFLetter(item?.last_name)}`,
                value: item?.id,
            }));

            setState({
                usersList: [...state.usersList, ...dropdownList],
                leadStatusloadMore: false,
                userPage: state.userPage + 1,
                userHasNext: res.next,
            });
        } catch (error) {
            setState({ leadStatusloadMore: false });
            console.log('error: ', error);
        }
    };

    const getUserDetails = async () => {
        try {
            const userString = localStorage.getItem('crmUser');
            const token = localStorage.getItem('kaheToken') || localStorage.getItem('crmToken');
            const user = userString ? JSON.parse(userString) : null;
            const storedRole = (
                localStorage.getItem('role') ||
                localStorage.getItem('crmRole') ||
                user?.role ||
                user?.group ||
                'admin'
            ).toLowerCase();
            setCurrentRole(storedRole);
            setRole(storedRole);
            if (user) {
                setState({ userData: user, token, userId: user?.id, role: user?.designation });
            }
        } catch (error) {
            console.log('error: ', error);
        }
    };

    const clearTaskData = () => {
        setState({
            isOpenTask: false,
            errors: '',
            lead: '',
            contact: '',
            task_date_time: '',
            remark: '',
            task_type: '',
            assigned_to: '',
            assignRole: null,
        });
    };

    const setActiveRoute = () => {
        let allLinks = document.querySelectorAll('.sidebar ul a.active');
        for (let i = 0; i < allLinks.length; i++) {
            const element = allLinks[i];
            element?.classList.remove('active');
        }
        const selector = document.querySelector('.sidebar ul a[href="' + window.location.pathname + '"]');
        selector?.classList.add('active');
    };

    const taskList = async () => {
        const res: any = await Models.task.list({}, 1);
        try {
        } catch (error) {
            console.log('error: ', error);
        }
    };

    const createAndUpdateTask = async () => {
        try {
            setState({ taskLoading: true });

            const validateField = {
                lead: state.lead?.value,
                task_type: state.task_type?.value,
                assigned_to: state.assigned_to,
                task_date_time: state.task_date_time,
                remark: state?.remark,
                // assignRole: state.assignRole?.value,
            };
            await Validation.createTask.validate(validateField, {
                abortEarly: false,
            });

            const body: any = {
                contact: state.lead?.value,
                task_type: state.task_type?.value,
                assigned_to: state.assigned_to?.map((item) => item.value),
                remark: state.remark,
            };
            if (state.task_date_time) {
                body.task_date_time = moment(state.task_date_time).format('YYYY-MM-DD HH:mm:ss');
            }

            const res: any = await Models.task.create(body);
            clearTaskData();
            setState({ taskLoading: false });
            Success('Task created successfully');
            taskList();
        } catch (error) {
            if (error instanceof Yup.ValidationError) {
                const validationErrors = {};
                error.inner.forEach((err) => {
                    validationErrors[err.path] = err?.message; // Set the error message for each field
                });
                setState({ errors: validationErrors, taskLoading: false });
            } else {
                setState({ taskLoading: false });
            }
        }
    };

    const getContactList = async (val) => {
        try {
            setState({ contactLoading: true });
            const res: any = await Models.contact.listByLeadId(val.value);
            const dropdown = Dropdown(res.results, 'name');
            setState({
                contactList: dropdown,
                contactCount: res?.count,
                contactNext: res.next,
                contactLoading: false,
            });
        } catch (error) {
            setState({ contactLoading: false });

            console.log('error: ', error);
        }
    };

    const assignList = async () => {
        try {
            const res: any = await Models.task.assigned_to();
            const dropdownList = Dropdown(res?.results, 'full_name');
            setState({ assignList: dropdownList, loading: false });
        } catch (error) {
            setState({ loading: false });

            console.log('error: ', error);
        }
    };

    return (
        <div className={semidark ? 'dark' : ''}>
            <nav
                className={`sidebar fixed bottom-0 top-0 z-50 h-full min-h-screen w-[260px]    transition-all duration-300 ${semidark ? 'text-white-dark' : ''}`}
            >
                <div className="h-full bg-gray  font-inter dark:bg-black ">
                    <div className="flex items-center justify-between gap-2 px-4 py-3 pt-6">
                        <Link href="/" className="main-logo flex min-w-0 shrink items-center gap-2.5">
                            <img className="h-10 w-10 flex-none object-contain" src="/assets/images/kahe-logo.webp" alt="Karpagam" />
                            <div className="min-w-0 leading-tight">
                                <div className="truncate font-inter text-sm font-semibold text-primary dark:text-white">Karpagam Institutions</div>
                                <div className="truncate font-inter text-xs font-medium !text-[#6B7280]">Admission CRM</div>
                            </div>
                        </Link>

                        <button
                            type="button"
                            className="collapse-icon flex h-8 w-8 shrink-0 items-center rounded-full !text-[#6B7280] transition duration-300 hover:bg-gray-500/10 hover:!text-[#26332c] dark:text-white-light dark:hover:bg-dark-light/10 rtl:rotate-180"
                            onClick={() => dispatch(toggleSidebar())}
                        >
                            <IconCaretsDown className="m-auto h-5 w-5 rotate-90" />
                        </button>
                    </div>
                    <PerfectScrollbar className=" relative h-[calc(100vh-80px)]">
                        <ul className="mt-2 relative space-y-0.5 p-3 py-1 font-inter text-sm font-medium !text-[#26332c]" suppressHydrationWarning>
                            {isCounsellor ? (
                                // =========================================================================
                                // COUNSELLOR — screenshot 4
                                // =========================================================================
                                <>
                                    <NavItem href="/counsellor/dashboard" label={t('Dashboard')} icon={<IconLayoutGrid />} />

                                    <li className="menu nav-item !mt-5">
                                        <SectionHeader id="my_work" label={t('My Work')} />
                                        <AnimateHeight duration={300} height={isMenuOpen('my_work') ? 'auto' : 0}>
                                            <ul className="mt-1 space-y-0.5">
                                                <NavItem href="/counsellor/contact" label={t('Contacts')} icon={<IconUser />} />
                                                <NavItem href="/counsellor/follow_ups" label={t('Scheduled Follow-ups')} icon={<IconClock />} badge={2} />
                                                <NavItem href="/counsellor/queue" label={t('Counselling')} icon={<IconNotes />} badge={5} />
                                            </ul>
                                        </AnimateHeight>
                                    </li>

                                    <li className="menu nav-item !mt-5">
                                        <SectionHeader id="communication" label={t('Communication')} />
                                        <AnimateHeight duration={300} height={isMenuOpen('communication') ? 'auto' : 0}>
                                            <ul className="mt-1 space-y-0.5">
                                                <NavItem href="/counsellor/chat" label={t('WhatsApp')} icon={<IconMessage />} onClick={closeSidebar} />
                                                <NavItem href="/counsellor/email" label={t('Email')} icon={<IconMail />} />
                                            </ul>
                                        </AnimateHeight>
                                    </li>

                                    <NavItem href="/counsellor/reports" label={t('My Reports')} icon={<IconOpenBook />} />
                                    <NavItem href="/counsellor/notifications" label={t('Notifications')} icon={<IconBell />} />

                                    {effectiveRole === 'admin' && (
                                        <li className="nav-item mt-4 border-t border-gray-200 pt-4 dark:border-gray-700">
                                            <Link href="/own_dashboard" className="group flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-500 hover:text-[#39854a]">
                                                <IconMenuDashboard className="h-4 w-4 shrink-0" />
                                                <span>{t('← Switch to Admin Console')}</span>
                                            </Link>
                                        </li>
                                    )}
                                </>
                            ) : isTelecaller ? (
                                // =========================================================================
                                // TELECALLER — screenshot 3
                                // =========================================================================
                                <>
                                    <NavItem href="/telecaller/dashboard" label={t('Dashboard')} icon={<IconLayoutGrid />} />

                                    <li className="menu nav-item !mt-5">
                                        <SectionHeader id="my_work" label={t('My Work')} />
                                        <AnimateHeight duration={300} height={isMenuOpen('my_work') ? 'auto' : 0}>
                                            <ul className="mt-1 space-y-0.5">
                                                <NavItem href="/telecaller/contacts" label={t('My Contacts')} icon={<IconUsers />} />
                                                <NavItem href="/telecaller/follow_ups" label={t('Scheduled Follow-ups')} icon={<IconClock />} badge={4} />
                                            </ul>
                                        </AnimateHeight>
                                    </li>

                                    <li className="menu nav-item !mt-5">
                                        <SectionHeader id="communication" label={t('Communication')} />
                                        <AnimateHeight duration={300} height={isMenuOpen('communication') ? 'auto' : 0}>
                                            <ul className="mt-1 space-y-0.5">
                                                <NavItem href="/telecaller/chat" label={t('WhatsApp')} icon={<IconMessage />} onClick={closeSidebar} />
                                                <NavItem href="/telecaller/email" label={t('Email')} icon={<IconMail />} />
                                            </ul>
                                        </AnimateHeight>
                                    </li>

                                    <NavItem href="/telecaller/reports" label={t('My Reports')} icon={<IconOpenBook />} />
                                    <NavItem href="/telecaller/notifications" label={t('Notifications')} icon={<IconBell />} />

                                    {effectiveRole === 'admin' && (
                                        <li className="nav-item mt-4 border-t border-gray-200 pt-4 dark:border-gray-700">
                                            <Link href="/own_dashboard" className="group flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-500 hover:text-[#39854a]">
                                                <IconMenuDashboard className="h-4 w-4 shrink-0" />
                                                <span>{t('← Switch to Admin Console')}</span>
                                            </Link>
                                        </li>
                                    )}
                                </>
                            ) : (
                                // =========================================================================
                                // ADMIN — screenshots 1 & 2
                                // =========================================================================
                                <>
                                    <NavItem href="/own_dashboard" label={t('Dashboard')} icon={<IconLayoutGrid />} />

                                    <li className="menu nav-item !mt-5">
                                        <SectionHeader id="admission" label={t('Admission Management')} />
                                        <AnimateHeight duration={300} height={isMenuOpen('admission') ? 'auto' : 0}>
                                            <ul className="mt-1 space-y-0.5">
                                                <NavItem href="/contacts/all_contacts" label={t('Student Contacts')} icon={<IconUser />} />
                                                <NavItem href="/contacts/bulk_import" label={t('Import Contacts')} icon={<IconFile />} />
                                                <NavItem href="/contacts/assign_contact" label={t('Contact Assignments')} icon={<IconUserPlus />} badge={5} />
                                                <NavItem href="/admin/telecaller/follow_ups" label={t('Scheduled Follow-ups')} icon={<IconClock />} badge={8} />
                                                <NavItem href="/admin/counsellor/queue" label={t('Counselling')} icon={<IconNotes />} badge={5} />
                                            </ul>
                                        </AnimateHeight>
                                    </li>

                                    <li className="menu nav-item !mt-5">
                                        <SectionHeader id="communication" label={t('Communication')} />
                                        <AnimateHeight duration={300} height={isMenuOpen('communication') ? 'auto' : 0}>
                                            <ul className="mt-1 space-y-0.5">
                                                <NavItem href="/apps/chat" label={t('WhatsApp')} icon={<IconMessage />} onClick={closeSidebar} />
                                                <NavItem href="/email" label={t('Email')} icon={<IconMail />} />
                                            </ul>
                                        </AnimateHeight>
                                    </li>

                                    <li className="menu nav-item !mt-5">
                                        <SectionHeader id="management" label={t('Management')} />
                                        <AnimateHeight duration={300} height={isMenuOpen('management') ? 'auto' : 0}>
                                            <ul className="mt-1 space-y-0.5">
                                                <NavItem href="/reports" label={t('Reports & Analytics')} icon={<IconOpenBook />} />
                                                <NavItem href="/masters" label={t('Masters')} icon={<IconSettings />} match="/masters" />
                                                <NavItem href="/crm_users" label={t('Users')} icon={<IconMenuUsers />} />
                                                <NavItem href="/activity_log" label={t('Activity & Audit Log')} icon={<IconClipboardText />} />
                                                <NavItem href="/notifications" label={t('Notifications')} icon={<IconBell />} />
                                            </ul>
                                        </AnimateHeight>
                                    </li>
                                </>
                            )}
                        </ul>
                    </PerfectScrollbar>
                </div>
            </nav>

            <SideMenu
                title="Create Task"
                open={state.isOpenTask}
                close={() => clearTaskData()}
                cancelOnClick={() => clearTaskData()}
                submitOnClick={() => createAndUpdateTask()}
                submitLoading={state.loading}
                canceTitle="Reset"
                renderComponent={() => (
                    <div className="flex flex-col gap-5">
                        <div className="flex flex-col gap-5 ">
                            <CustomSelect
                                title="Lead "
                                value={state.lead}
                                onChange={(e) => {
                                    setState({ lead: e, contact: '' });
                                }}
                                placeholder={'Lead '}
                                options={state.leadList}
                                error={state.errors?.lead}
                                required
                                loading={state.LeadMoreloading}
                                loadMore={() => state.leadnext && leadListLoadMore()}
                            />
                            {/* {state.contactLoading?
                            
                        
                        } */}
                            {/* <CustomSelect
                                title="Contact"
                                value={state.contact}
                                onChange={(e) => setState({ contact: e })}
                                placeholder={'Contact '}
                                options={state.contactList}
                                error={state.errors?.contact}
                                required
                                loading={state.contactLoading}
                            /> */}
                        </div>

                        <CustomeDatePicker
                            value={state.task_date_time}
                            placeholder="Task Date"
                            title="Task Date"
                            onChange={(e) => setState({ task_date_time: e })}
                            error={state.errors?.task_date_time}
                            required
                        />
                        <CustomSelect
                            title="Task Type"
                            value={state.task_type}
                            onChange={(e) => setState({ task_type: e })}
                            placeholder={'Task Type'}
                            options={TASK_TYPE}
                            error={state.errors?.task_type}
                            required
                        />

                        <CustomSelect
                            value={state.assignRole}
                            onChange={(e) => {
                                usersList(e);
                            }}
                            placeholder={'Choose Role'}
                            title={'Choose Role'}
                            options={[
                                { value: 'admin', label: 'Admin' },
                                { value: 'staff', label: 'Staff' },
                            ]}
                            error={state.errors?.assignRole}
                        />
                        <CustomSelect
                            title="Assign To"
                            value={state.assigned_to}
                            onChange={(e) => setState({ assigned_to: e })}
                            placeholder={'Assign To'}
                            options={state.usersList}
                            error={state.errors?.assigned_to}
                            isMulti={true}
                            loadMore={() => state.userHasNext && usersListLoadMore()}
                            loading={state.loading || state.leadStatusloadMore}
                        />

                        <TextArea height="150px" value={state.remark} onChange={(e) => setState({ remark: e })} placeholder={'Remark'} title={'Remark'} error={state.errors?.remark} required />
                    </div>
                )}
            />
        </div>
    );
};

export default Sidebar;
