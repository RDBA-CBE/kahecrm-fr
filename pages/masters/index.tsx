import React, { useMemo } from 'react';
import ReactDOM from 'react-dom';
import Head from 'next/head';
import {
    Building2,
    GraduationCap,
    GitBranch,
    Layers,
    Calendar,
    MapPin,
    Share2,
    ListOrdered,
    PhoneCall,
    SlidersHorizontal,
    MessageSquare,
    Mail,
    Plus,
    Search,
    Eye,
    Pencil,
    MoreHorizontal,
    Power,
    Trash2,
    CheckCircle2,
} from 'lucide-react';
import { DataTable } from 'mantine-datatable';
import TextInput from '@/components/TextInput';
import CustomSelect from '@/components/Select';
import CheckboxInput from '@/components/Checkbox';
import Pagination from '@/common_component/pagination';
import Modal from '@/common_component/modal';
import { confirmAction, Failure, Success, useSetState } from '@/utils/functions.utils';
import useDebounce from '@/common_component/useDebounce';

// =============================================================================
// TYPES & MASTER CATEGORIES CONFIG
// =============================================================================

type MasterCategoryKey =
    | 'institutions'
    | 'courses'
    | 'specializations'
    | 'qualifications'
    | 'academic_years'
    | 'cities'
    | 'lead_sources'
    | 'admission_stages'
    | 'call_outcomes'
    | 'staff_settings'
    | 'whatsapp_templates'
    | 'email_templates';

interface MasterRecord {
    id: string;
    code: string;
    name: string;
    col3: string;
    col4?: string;
    degreePrefix?: string;
    duration?: string;
    startDate?: string;
    endDate?: string;
    isCurrentCycle?: boolean;
    requiresReferrer?: boolean;
    requiresAdminVerification?: boolean;
    countsAsSuccessfulContact?: boolean;
    requiresFollowUp?: boolean;
    defaultTitle?: string;
    subject?: string;
    body?: string;
    isApproved?: boolean;
    status: 'Active' | 'Inactive';
}

interface CategoryConfig {
    key: MasterCategoryKey;
    label: string;
    title: string;
    description: string;
    searchPlaceholder: string;
    codeLabel: string;
    nameLabel: string;
    col3Label: string;
    col4Label?: string;
    icon: React.ComponentType<{ className?: string }>;
}

const CATEGORIES: CategoryConfig[] = [
    {
        key: 'institutions',
        label: 'Institutions / Colleges',
        title: 'Institutions / Colleges',
        description: 'Karpagam constituent colleges and campuses available across enquiries.',
        searchPlaceholder: 'Search institutions / colleges...',
        codeLabel: 'Code',
        nameLabel: 'Institution / College Name',
        col3Label: 'Campus City',
        icon: Building2,
    },
    {
        key: 'courses',
        label: 'Degrees and Courses',
        title: 'Degrees and Courses',
        description: 'Programs linked directly to each Karpagam Institution.',
        searchPlaceholder: 'Search degrees and courses...',
        codeLabel: 'Code',
        nameLabel: 'Course Name',
        col3Label: 'Linked Institution',
        col4Label: 'Degree',
        icon: GraduationCap,
    },
    {
        key: 'specializations',
        label: 'Specializations',
        title: 'Specializations',
        description: 'Elective tracks linked to a specific Institution and Degree/Course.',
        searchPlaceholder: 'Search specializations...',
        codeLabel: 'Code',
        nameLabel: 'Specialization',
        col3Label: 'Linked Course',
        col4Label: 'Institution',
        icon: GitBranch,
    },
    {
        key: 'qualifications',
        label: 'Qualifications',
        title: 'Qualifications',
        description: 'Prior academic eligibility levels (HSC, Diploma, UG degrees).',
        searchPlaceholder: 'Search qualifications...',
        codeLabel: 'Code',
        nameLabel: 'Qualification',
        col3Label: 'Admission Level',
        icon: Layers,
    },
    {
        key: 'academic_years',
        label: 'Academic Years',
        title: 'Academic Years',
        description: 'Admission intake cycles with preserved historical year records.',
        searchPlaceholder: 'Search academic years...',
        codeLabel: 'Code',
        nameLabel: 'Academic Year',
        col3Label: 'Cycle Note',
        icon: Calendar,
    },
    {
        key: 'cities',
        label: 'Cities / Districts',
        title: 'Cities / Districts',
        description: 'Regional catchment cities and districts for student outreach.',
        searchPlaceholder: 'Search cities / districts...',
        codeLabel: 'Code',
        nameLabel: 'City / District',
        col3Label: 'State',
        icon: MapPin,
    },
    {
        key: 'lead_sources',
        label: 'Lead Sources / Reference Types',
        title: 'Lead Sources / Reference Types',
        description:
            'Lead source categories (Digital Marketing, School Campaign, Education Fair, Website, Other) and reference types.',
        searchPlaceholder: 'Search lead sources / reference types...',
        codeLabel: 'Code',
        nameLabel: 'Source / Reference Name',
        col3Label: 'Category Type',
        icon: Share2,
    },
    {
        key: 'admission_stages',
        label: 'Admission Stages',
        title: 'Admission Stages',
        description: 'Clearly separated progression stages ending with Admin-verified Admitted.',
        searchPlaceholder: 'Search admission stages...',
        codeLabel: 'Order',
        nameLabel: 'Admission Stage',
        col3Label: 'Rule / Description',
        icon: ListOrdered,
    },
    {
        key: 'call_outcomes',
        label: 'Call Outcomes',
        title: 'Call Outcomes',
        description: 'Telecaller call dispositions distinguishing dial attempts from successful contacts.',
        searchPlaceholder: 'Search call outcomes...',
        codeLabel: 'Code',
        nameLabel: 'Call Outcome',
        col3Label: 'Counts as Successful Contact',
        icon: PhoneCall,
    },
    {
        key: 'staff_settings',
        label: 'Staff / Assignment Settings',
        title: 'Staff / Assignment Settings',
        description: 'Operational rules for telecaller assignment, deduplication, and routing.',
        searchPlaceholder: 'Search staff / assignment settings...',
        codeLabel: 'Key',
        nameLabel: 'Setting Name',
        col3Label: 'Configured Rule',
        col4Label: 'Category',
        icon: SlidersHorizontal,
    },
    {
        key: 'whatsapp_templates',
        label: 'WhatsApp Message Templates',
        title: 'WhatsApp Message Templates',
        description: 'Approved WhatsApp broadcast & chat templates with permitted placeholders.',
        searchPlaceholder: 'Search whatsapp message templates...',
        codeLabel: 'Code',
        nameLabel: 'Template Name',
        col3Label: 'Purpose',
        icon: MessageSquare,
    },
    {
        key: 'email_templates',
        label: 'Email Templates',
        title: 'Email Templates',
        description: 'Standard student admission email templates used in Email Communication.',
        searchPlaceholder: 'Search email templates...',
        codeLabel: 'Code',
        nameLabel: 'Template Name',
        col3Label: 'Category',
        icon: Mail,
    },
];

const INITIAL_DATA: Record<MasterCategoryKey, MasterRecord[]> = {
    institutions: [
        { id: 'inst-1', code: 'KAHE', name: 'Karpagam Academy of Higher Education', col3: 'Coimbatore', status: 'Active' },
        { id: 'inst-2', code: 'KCE', name: 'Karpagam College of Engineering', col3: 'Coimbatore', status: 'Active' },
        { id: 'inst-3', code: 'KIT', name: 'Karpagam Institute of Technology', col3: 'Coimbatore', status: 'Active' },
        { id: 'inst-4', code: 'KCP', name: 'Karpagam College of Pharmacy', col3: 'Coimbatore', status: 'Active' },
        { id: 'inst-5', code: 'KSA', name: 'Karpagam School of Architecture', col3: 'Coimbatore', status: 'Active' },
    ],
    courses: [
        { id: 'crs-1', code: 'BE-CSE', name: 'B.E. Computer Science & Engineering', degreePrefix: 'B.E.', col3: 'KAHE', col4: 'UG', duration: '4 Years', status: 'Active' },
        { id: 'crs-2', code: 'BTECH-AIDS', name: 'B.Tech. Artificial Intelligence & Data Science', degreePrefix: 'B.Tech.', col3: 'KAHE', col4: 'UG', duration: '4 Years', status: 'Active' },
        { id: 'crs-3', code: 'BSC-CS', name: 'B.Sc. Computer Science', degreePrefix: 'B.Sc.', col3: 'KAHE', col4: 'UG', duration: '3 Years', status: 'Active' },
        { id: 'crs-4', code: 'BCOM-PA', name: 'B.Com. Professional Accounting', degreePrefix: 'B.Com.', col3: 'KAHE', col4: 'UG', duration: '3 Years', status: 'Active' },
        { id: 'crs-5', code: 'BE-ECE', name: 'B.E. Electronics & Communication Engineering', degreePrefix: 'B.E.', col3: 'KCE', col4: 'UG', duration: '4 Years', status: 'Active' },
        { id: 'crs-6', code: 'BE-MECH', name: 'B.E. Mechanical Engineering', degreePrefix: 'B.E.', col3: 'KIT', col4: 'UG', duration: '4 Years', status: 'Active' },
        { id: 'crs-7', code: 'BTECH-IT', name: 'B.Tech. Information Technology', degreePrefix: 'B.Tech.', col3: 'KCE', col4: 'UG', duration: '4 Years', status: 'Active' },
        { id: 'crs-8', code: 'BTECH-BT', name: 'B.Tech. Biotechnology', degreePrefix: 'B.Tech.', col3: 'KAHE', col4: 'UG', duration: '4 Years', status: 'Active' },
        { id: 'crs-9', code: 'BARCH', name: 'B.Arch. Bachelor of Architecture', degreePrefix: 'B.Arch.', col3: 'KSA', col4: 'UG', duration: '5 Years', status: 'Active' },
        { id: 'crs-10', code: 'BPHARM', name: 'B.Pharm. Bachelor of Pharmacy', degreePrefix: 'B.Pharm.', col3: 'KCP', col4: 'UG', duration: '4 Years', status: 'Active' },
        { id: 'crs-11', code: 'PHARMD', name: 'Pharm.D Doctor of Pharmacy', degreePrefix: 'Pharm.D', col3: 'KCP', col4: 'PG', duration: '6 Years', status: 'Active' },
        { id: 'crs-12', code: 'BSC-NURS', name: 'B.Sc. Nursing', degreePrefix: 'B.Sc.', col3: 'KAHE', col4: 'UG', duration: '4 Years', status: 'Active' },
        { id: 'crs-13', code: 'BCOM-AF', name: 'B.Com. Accounting & Finance', degreePrefix: 'B.Com.', col3: 'KAHE', col4: 'UG', duration: '3 Years', status: 'Active' },
        { id: 'crs-14', code: 'BBA', name: 'BBA Business Administration', degreePrefix: 'BBA', col3: 'KAHE', col4: 'UG', duration: '3 Years', status: 'Active' },
        { id: 'crs-15', code: 'BCA', name: 'BCA Computer Applications', degreePrefix: 'BCA', col3: 'KAHE', col4: 'UG', duration: '3 Years', status: 'Active' },
        { id: 'crs-16', code: 'MBA-FA', name: 'MBA Finance & Analytics', degreePrefix: 'MBA', col3: 'KAHE', col4: 'PG', duration: '2 Years', status: 'Active' },
        { id: 'crs-17', code: 'MCA', name: 'MCA Master of Computer Applications', degreePrefix: 'MCA', col3: 'KAHE', col4: 'PG', duration: '2 Years', status: 'Active' },
        { id: 'crs-18', code: 'MSC-BT', name: 'M.Sc. Biotechnology', degreePrefix: 'M.Sc.', col3: 'KAHE', col4: 'PG', duration: '2 Years', status: 'Active' },
        { id: 'crs-19', code: 'ME-CSE', name: 'M.E. Computer Science & Engineering', degreePrefix: 'M.E.', col3: 'KCE', col4: 'PG', duration: '2 Years', status: 'Active' },
        { id: 'crs-20', code: 'MPHARM', name: 'M.Pharm. Pharmaceutics', degreePrefix: 'M.Pharm.', col3: 'KCP', col4: 'PG', duration: '2 Years', status: 'Inactive' },
    ],
    specializations: [
        { id: 'spc-1', code: 'CLOUD', name: 'Cloud & DevOps', col3: 'B.E. Computer Science & Engineering', col4: 'KCE', status: 'Active' },
        { id: 'spc-2', code: 'CYBER', name: 'Cyber Security', col3: 'B.E. Computer Science & Engineering', col4: 'KCE', status: 'Active' },
        { id: 'spc-3', code: 'VLSI', name: 'VLSI & Embedded Systems', col3: 'B.E. Electronics & Communication Engg.', col4: 'KCE', status: 'Active' },
        { id: 'spc-4', code: 'GENAI', name: 'Generative AI & Data Engineering', col3: 'B.Tech. Artificial Intelligence & Data Science', col4: 'KAHE', status: 'Active' },
        { id: 'spc-5', code: 'FINTECH', name: 'Financial Analytics & FinTech', col3: 'MBA Finance & Analytics', col4: 'KAHE', status: 'Active' },
        { id: 'spc-6', code: 'HRM', name: 'Human Resource Management', col3: 'MBA Business Administration', col4: 'KAHE', status: 'Active' },
        { id: 'spc-7', code: 'CLN-PH', name: 'Clinical Pharmacy', col3: 'Pharm.D Doctor of Pharmacy', col4: 'KCP', status: 'Active' },
        { id: 'spc-8', code: 'SUST-AR', name: 'Sustainable Urban Design', col3: 'B.Arch. Bachelor of Architecture', col4: 'KSA', status: 'Active' },
    ],
    qualifications: [
        { id: 'qlf-1', code: 'HSC-12', name: '12th / HSC', col3: 'Eligible for UG Admissions', col4: 'UG', status: 'Active' },
        { id: 'qlf-2', code: 'DIPL', name: 'Diploma in Engineering', col3: 'Eligible for Diploma Admissions', col4: 'Diploma', status: 'Active' },
        { id: 'qlf-3', code: 'BSC-CS', name: 'B.Sc. Computer Science', col3: 'Eligible for PG Admissions', col4: 'PG', status: 'Active' },
        { id: 'qlf-4', code: 'BSC-BT', name: 'B.Sc. Biotechnology', col3: 'Eligible for PG Admissions', col4: 'PG', status: 'Active' },
        { id: 'qlf-5', code: 'BCOM', name: 'B.Com.', col3: 'Eligible for PG Admissions', col4: 'PG', status: 'Active' },
        { id: 'qlf-6', code: 'SSLC-10', name: '10th / SSLC', col3: 'Eligible for Diploma Admissions', col4: 'Diploma', status: 'Active' },
    ],
    academic_years: [
        { id: 'ay-1', code: 'AY2526', name: 'AY 2025–26', startDate: '2025-04-01', endDate: '2026-03-31', col3: 'Historical Records Preserved', isCurrentCycle: false, status: 'Inactive' },
        { id: 'ay-2', code: 'AY2627', name: 'AY 2026–27', startDate: '2026-04-01', endDate: '2027-03-31', col3: 'Default Active Intake', isCurrentCycle: true, status: 'Active' },
        { id: 'ay-3', code: 'AY2728', name: 'AY 2027–28', startDate: '2027-04-01', endDate: '2028-03-31', col3: 'Upcoming Cycle', isCurrentCycle: false, status: 'Active' },
    ],
    cities: [
        { id: 'cty-1', code: 'CBE', name: 'Coimbatore', col3: 'Tamil Nadu', status: 'Active' },
        { id: 'cty-2', code: 'POL', name: 'Pollachi', col3: 'Tamil Nadu', status: 'Active' },
        { id: 'cty-3', code: 'TPR', name: 'Tiruppur', col3: 'Tamil Nadu', status: 'Active' },
        { id: 'cty-4', code: 'ERD', name: 'Erode', col3: 'Tamil Nadu', status: 'Active' },
        { id: 'cty-5', code: 'SLM', name: 'Salem', col3: 'Tamil Nadu', status: 'Active' },
        { id: 'cty-6', code: 'NMK', name: 'Namakkal', col3: 'Tamil Nadu', status: 'Active' },
        { id: 'cty-7', code: 'KRR', name: 'Karur', col3: 'Tamil Nadu', status: 'Active' },
        { id: 'cty-8', code: 'MDU', name: 'Madurai', col3: 'Tamil Nadu', status: 'Active' },
        { id: 'cty-9', code: 'DGL', name: 'Dindigul', col3: 'Tamil Nadu', status: 'Active' },
        { id: 'cty-10', code: 'CHN', name: 'Chennai', col3: 'Tamil Nadu', status: 'Active' },
        { id: 'cty-11', code: 'PKD', name: 'Palakkad', col3: 'Kerala', status: 'Active' },
        { id: 'cty-12', code: 'UDM', name: 'Udumalpet', col3: 'Tamil Nadu', status: 'Active' },
    ],
    lead_sources: [
        { id: 'src-1', code: 'DIG', name: 'Digital Marketing', col3: 'Enquiry Source', requiresReferrer: false, status: 'Active' },
        { id: 'src-2', code: 'SCH', name: 'School Campaign', col3: 'Enquiry Source', requiresReferrer: true, status: 'Active' },
        { id: 'src-3', code: 'EDU', name: 'Education Fair', col3: 'Enquiry Source', requiresReferrer: false, status: 'Active' },
        { id: 'src-4', code: 'WEB', name: 'Website', col3: 'Enquiry Source', requiresReferrer: false, status: 'Active' },
        { id: 'src-5', code: 'META', name: 'Meta / Instagram Lead Ads', col3: 'Enquiry Source', requiresReferrer: false, status: 'Active' },
        { id: 'src-6', code: 'GADS', name: 'Google Search Ads', col3: 'Enquiry Source', requiresReferrer: false, status: 'Active' },
        { id: 'src-7', code: 'WA-IN', name: 'WhatsApp Inbound', col3: 'Enquiry Source', requiresReferrer: false, status: 'Active' },
        { id: 'src-8', code: 'WALKIN', name: 'Campus Walk-in Desk', col3: 'Enquiry Source', requiresReferrer: false, status: 'Active' },
        { id: 'src-9', code: 'ALUMNI', name: 'Alumni Referral', col3: 'Reference Type', requiresReferrer: true, status: 'Active' },
        { id: 'src-10', code: 'SIBLING', name: 'Sibling / Student Referral', col3: 'Reference Type', requiresReferrer: true, status: 'Active' },
        { id: 'src-11', code: 'FACULTY', name: 'Faculty / Staff Referral', col3: 'Reference Type', requiresReferrer: true, status: 'Active' },
        { id: 'src-12', code: 'SHIKSHA', name: 'Shiksha Portal', col3: 'Enquiry Source', requiresReferrer: false, status: 'Active' },
        { id: 'src-13', code: 'COL-DUN', name: 'Collegedunia', col3: 'Enquiry Source', requiresReferrer: false, status: 'Active' },
        { id: 'src-14', code: 'CAR360', name: 'Careers360', col3: 'Enquiry Source', requiresReferrer: false, status: 'Active' },
        { id: 'src-15', code: 'NEWS', name: 'Print / Newspaper Ad', col3: 'Enquiry Source', requiresReferrer: false, status: 'Active' },
        { id: 'src-16', code: 'RADIO', name: 'FM Radio Campaign', col3: 'Enquiry Source', requiresReferrer: false, status: 'Active' },
        { id: 'src-17', code: 'HOARD', name: 'Highway Hoarding / Billboard', col3: 'Enquiry Source', requiresReferrer: false, status: 'Active' },
        { id: 'src-18', code: 'PARTNER', name: 'School Career Counsellor Partner', col3: 'Reference Type', requiresReferrer: true, status: 'Active' },
        { id: 'src-19', code: 'CALL-IN', name: 'Direct Helpline Call', col3: 'Enquiry Source', requiresReferrer: false, status: 'Active' },
    ],
    admission_stages: [
        { id: 'stg-1', code: '1', name: 'New', col3: 'Initial student enquiry captured or imported.', requiresAdminVerification: false, status: 'Active' },
        { id: 'stg-2', code: '2', name: 'Contacted', col3: 'Telecaller outreach attempted or connected.', requiresAdminVerification: false, status: 'Active' },
        { id: 'stg-3', code: '3', name: 'Interested', col3: 'Student/parent confirmed interest in a Karpagam program.', requiresAdminVerification: false, status: 'Active' },
        { id: 'stg-4', code: '4', name: 'Counselling', col3: 'Referred to Counsellor for academic & fee guidance.', requiresAdminVerification: false, status: 'Active' },
        { id: 'stg-5', code: '5', name: 'Applied', col3: 'Application submitted; pending Central Admissions verification.', requiresAdminVerification: false, status: 'Active' },
        { id: 'stg-6', code: '6', name: 'Admitted', col3: 'Fee receipt verified & approved by Central Admissions Admin.', requiresAdminVerification: true, status: 'Active' },
    ],
    call_outcomes: [
        { id: 'out-1', code: 'INT', name: 'Interested', col3: 'Yes (Successful Contact)', countsAsSuccessfulContact: true, requiresFollowUp: true, status: 'Active' },
        { id: 'out-2', code: 'CBK', name: 'Callback', col3: 'Yes (Successful Contact)', countsAsSuccessfulContact: true, requiresFollowUp: true, status: 'Active' },
        { id: 'out-3', code: 'CNS', name: 'Counselling Needed', col3: 'Yes (Successful Contact)', countsAsSuccessfulContact: true, requiresFollowUp: false, status: 'Active' },
        { id: 'out-4', code: 'NOANS', name: 'No Answer', col3: 'No (Call Attempt only)', countsAsSuccessfulContact: false, requiresFollowUp: true, status: 'Active' },
        { id: 'out-5', code: 'BUSY', name: 'Busy', col3: 'No (Call Attempt only)', countsAsSuccessfulContact: false, requiresFollowUp: true, status: 'Active' },
        { id: 'out-6', code: 'NOTINT', name: 'Not Interested', col3: 'Yes (Successful Contact)', countsAsSuccessfulContact: true, requiresFollowUp: false, status: 'Active' },
        { id: 'out-7', code: 'WRONG', name: 'Wrong Number', col3: 'No (Call Attempt only)', countsAsSuccessfulContact: false, requiresFollowUp: false, status: 'Active' },
    ],
    staff_settings: [
        { id: 'set-1', code: 'CAP-DAY', name: 'Daily New Assignment Cap per Telecaller', col4: 'Capacity', col3: '35 enquiries / day', status: 'Active' },
        { id: 'set-2', code: 'ESC-OVD', name: 'Overdue Follow-up Escalation Rule', col4: 'Follow-up Rule', col3: 'Auto-flag when scheduled date < today', status: 'Active' },
        { id: 'set-3', code: 'DEDUP-SIB', name: 'Sibling Parent Mobile Handling', col4: 'Deduplication', col3: 'Flag for Admin verification during Bulk Import', status: 'Active' },
        { id: 'set-4', code: 'RTE-DEF', name: 'Engineering & Pharmacy Desk Default Routing', col4: 'Routing', col3: 'Round-robin across active Telecallers', status: 'Active' },
    ],
    whatsapp_templates: [
        {
            id: 'wa-1',
            code: 'WA-ADM-ANN',
            name: 'College Admission Announcement',
            col4: 'Announcement',
            col3: 'Announce admission intake opening and key program tracks across Karpagam Institutions.',
            defaultTitle: 'Admissions Open for {{academic_year}} — Karpagam Institutions',
            body: 'Vanakkam {{student_name}}! {{message_title}} Applications are now open across Engineering, Arts & Science, Pharmacy, Management, and Architecture for {{academic_year}}. {{venue}} · {{event_date}}. {{cta_info}}',
            isApproved: true,
            status: 'Active',
        },
        {
            id: 'wa-2',
            code: 'WA-VIS-INV',
            name: 'Campus Visit Invitation',
            col4: 'Campus Visit',
            col3: 'Invite prospective students & parents for a guided lab, hostel, and department tour.',
            defaultTitle: 'You are Invited to Visit Karpagam Campus',
            body: 'Dear {{student_name}}, we invite you and your parents for a guided lab, hostel, and department tour at {{venue}} on {{event_date}}. {{cta_info}}',
            isApproved: true,
            status: 'Active',
        },
        {
            id: 'wa-3',
            code: 'WA-CNS',
            name: 'Counselling Slot Confirmation',
            col4: 'Appointments',
            col3: 'Confirm date, time, and campus venue for 1-on-1 admission counselling.',
            defaultTitle: 'Counselling Session Confirmed',
            body: 'Hello {{student_name}}, your admission counselling slot is confirmed for {{event_date}} at {{venue}}. {{cta_info}}',
            isApproved: true,
            status: 'Active',
        },
        {
            id: 'wa-4',
            code: 'WA-DOC',
            name: 'Document Verification Checklist',
            col4: 'Admissions',
            col3: 'Share original mark sheets and certificate checklist before admission verification.',
            defaultTitle: 'Document Verification Checklist',
            body: 'Hi {{student_name}}, please carry your mark sheets, TC, and ID proof to {{venue}} on {{event_date}}. {{cta_info}}',
            isApproved: true,
            status: 'Active',
        },
        {
            id: 'wa-5',
            code: 'WA-SCH',
            name: 'Scholarship & Fee Concession Info',
            col4: 'Scholarships',
            col3: 'Share merit scholarship slabs and fee waiver details with eligible applicants.',
            defaultTitle: 'Scholarship Eligibility Details — {{academic_year}}',
            body: 'Dear {{student_name}}, merit scholarships are open for {{academic_year}}. Reach our Admissions Desk for eligibility details. {{cta_info}}',
            isApproved: true,
            status: 'Active',
        },
        {
            id: 'wa-6',
            code: 'WA-REM',
            name: 'Application Follow-up Reminder',
            col4: 'Follow-up',
            col3: 'Follow up on incomplete enquiry or application submission for the active intake.',
            defaultTitle: 'Complete Your Karpagam Admission Application',
            body: 'Dear {{student_name}}, your application for {{academic_year}} is awaiting completion. Reply here or call us: {{cta_info}}',
            isApproved: true,
            status: 'Active',
        },
        {
            id: 'wa-7',
            code: 'WA-ADM',
            name: 'Admission Confirmation Welcome',
            col4: 'Onboarding',
            col3: 'Welcome admitted students with orientation schedule and campus reporting instructions.',
            defaultTitle: 'Welcome to Karpagam Institutions!',
            body: 'Congratulations {{student_name}}! Your admission for {{academic_year}} is confirmed at {{venue}}. Orientation begins {{event_date}}. {{cta_info}}',
            isApproved: true,
            status: 'Active',
        },
    ],
    email_templates: [
        {
            id: 'em-1',
            code: 'EM-FLW',
            name: 'Admission Enquiry Follow-up',
            col3: 'Outreach',
            subject: 'Following up on your Admission Enquiry ({{enquiry_id}}) — Karpagam Institutions',
            body: 'Dear {{student_name}},\n\nThank you for connecting with Karpagam Institutions regarding admissions for {{academic_year}}.\n\nWe would be pleased to assist you with eligibility details, scholarship slabs, and hostel/transport information for {{course}} at {{institution}}.\n\nPlease reply to this email or call our Admissions Desk if you would like to schedule a 1-on-1 discussion.\n\nWarm regards,\nAdmissions Team\nKarpagam Institutions',
            status: 'Active',
        },
        {
            id: 'em-2',
            code: 'EM-CRS',
            name: 'Course Information',
            col3: 'Program Details',
            subject: '{{course}} Program Overview & Fee Highlights — {{academic_year}}',
            body: 'Dear {{student_name}},\n\nThank you for your interest in {{course}} at {{institution}}.\n\nKey highlights for {{academic_year}} include industry-aligned laboratories, placement mentoring, and merit scholarships.\n\nWarm regards,\nAdmissions Office\nKarpagam Institutions',
            status: 'Active',
        },
        {
            id: 'em-3',
            code: 'EM-CNS',
            name: 'Counselling Appointment Confirmation',
            col3: 'Counselling',
            subject: 'Counselling Appointment Confirmation — Karpagam Institutions',
            body: 'Dear {{student_name}},\n\nYour 1-on-1 academic counselling session with our Admissions Counsellor is confirmed.\n\nPlease bring copies of your mark sheets and identity proof for eligibility verification.\n\nRegards,\nCounselling Desk\nKarpagam Institutions',
            status: 'Active',
        },
        {
            id: 'em-4',
            code: 'EM-VIS',
            name: 'Campus Visit Information',
            col3: 'Campus Visit',
            subject: 'Welcome to Karpagam Campus — Visit Directions & Schedule',
            body: 'Dear {{student_name}},\n\nWe look forward to welcoming you and your family for a guided tour of {{institution}}, Coimbatore.\n\nVisiting Hours: Monday to Saturday, 9:00 AM to 5:00 PM\nCheck-in Point: Block A Admissions Lounge, Pollachi Main Road, Eachanari, Coimbatore - 641021\n\nOur campus team will arrange a tour of academic blocks, labs, and hostel facilities during your visit.\n\nRegards,\nCampus Relations & Admissions\nKarpagam Institutions',
            status: 'Active',
        },
    ],
};

const STATUS_FILTER_OPTIONS = [
    { value: 'All Statuses', label: 'All Statuses' },
    { value: 'Active', label: 'Active' },
    { value: 'Inactive', label: 'Inactive' },
];

const COURSE_LEVEL_OPTIONS = [
    { value: 'UG', label: 'UG' },
    { value: 'PG', label: 'PG' },
    { value: 'Diploma', label: 'Diploma' },
];

const LEAD_SOURCE_TYPE_OPTIONS = [
    { value: 'Enquiry Source', label: 'Lead / Enquiry Source' },
    { value: 'Reference Type', label: 'Reference Type' },
];

const SETTING_CATEGORY_OPTIONS = [
    { value: 'Capacity', label: 'Capacity' },
    { value: 'Follow-up Rule', label: 'Follow-up Rule' },
    { value: 'Deduplication', label: 'Deduplication' },
    { value: 'Routing', label: 'Routing' },
    { value: 'SLA', label: 'SLA' },
];

const MODAL_LABEL_CLASS = 'mb-1.5 block text-[14px] font-medium text-primary dark:text-gray-200';

// =============================================================================
// PAGE COMPONENT
// =============================================================================

const MastersPage = () => {
    const [state, setState] = useSetState({
        activeCategory: 'institutions' as MasterCategoryKey,
        recordsByCategory: INITIAL_DATA as Record<MasterCategoryKey, MasterRecord[]>,
        search: '',
        institutionFilter: 'All Institutions',
        statusFilter: 'All Statuses',
        currentPage: 1,
        recordsPerPage: 20,

        // Row action menu portal
        openMenuId: null as string | null,
        menuPos: null as { top: number; left: number; openUp: boolean } | null,

        // Modals
        viewingRecord: null as MasterRecord | null,
        isOpenFormModal: false,
        editingRecord: null as MasterRecord | null,
        formCode: '',
        formName: '',
        formCol3: '',
        formCol4: 'UG',
        formDegreePrefix: '',
        formDuration: '',
        formStartDate: '',
        formEndDate: '',
        formIsCurrentCycle: false,
        formRequiresReferrer: false,
        formRequiresAdminVerification: false,
        formCountsAsSuccessfulContact: true,
        formRequiresFollowUp: true,
        formDefaultTitle: '',
        formSubject: '',
        formBody: '',
        formIsApproved: true,
        formStatus: 'Active' as 'Active' | 'Inactive',
    });

    const debouncedSearch = useDebounce(state.search, 250);

    const activeConfig = useMemo(
        () => CATEGORIES.find((c) => c.key === state.activeCategory) || CATEGORIES[0],
        [state.activeCategory]
    );

    const institutionRecords = state.recordsByCategory.institutions || [];

    const institutionFilterOptions = useMemo(
        () => [
            { value: 'All Institutions', label: 'All Institutions' },
            ...institutionRecords.map((inst) => ({
                value: inst.code,
                label: `${inst.code} — ${inst.name}`,
            })),
        ],
        [institutionRecords]
    );

    const institutionSelectOptions = useMemo(
        () =>
            institutionRecords.map((inst) => ({
                value: inst.code,
                label: `${inst.code} — ${inst.name}`,
            })),
        [institutionRecords]
    );

    const courseRecords = state.recordsByCategory.courses || [];

    const getSpecializationCourseOptions = (instCode: string) => {
        const matched = courseRecords.filter((c) => c.col3 === instCode);
        const list = matched.length > 0 ? matched : courseRecords;
        return list.map((c) => ({ value: c.name, label: c.name }));
    };

    const getInstitutionDisplay = (code: string) => {
        const inst = institutionRecords.find((i) => i.code === code);
        return inst ? `${inst.code} — ${inst.name}` : code;
    };

    const categoryRows = state.recordsByCategory[state.activeCategory] || [];

    const filteredRows = useMemo(() => {
        const q = debouncedSearch.trim().toLowerCase();
        return categoryRows.filter((row) => {
            if (state.statusFilter !== 'All Statuses' && row.status !== state.statusFilter) return false;
            if (state.institutionFilter !== 'All Institutions') {
                if (state.activeCategory === 'courses' && row.col3 !== state.institutionFilter) {
                    return false;
                }
                if (state.activeCategory === 'specializations' && row.col4 !== state.institutionFilter) {
                    return false;
                }
            }
            if (!q) return true;
            return (
                row.code.toLowerCase().includes(q) ||
                row.name.toLowerCase().includes(q) ||
                row.col3.toLowerCase().includes(q) ||
                (row.col4 || '').toLowerCase().includes(q) ||
                (row.degreePrefix || '').toLowerCase().includes(q) ||
                (row.duration || '').toLowerCase().includes(q) ||
                (row.startDate || '').toLowerCase().includes(q) ||
                (row.endDate || '').toLowerCase().includes(q) ||
                (row.subject || '').toLowerCase().includes(q) ||
                (row.body || '').toLowerCase().includes(q)
            );
        });
    }, [categoryRows, debouncedSearch, state.statusFilter, state.activeCategory, state.institutionFilter]);

    const paginatedRows = useMemo(() => {
        const start = (state.currentPage - 1) * state.recordsPerPage;
        return filteredRows.slice(start, start + state.recordsPerPage);
    }, [filteredRows, state.currentPage, state.recordsPerPage]);

    const handleSelectCategory = (key: MasterCategoryKey) => {
        setState({
            activeCategory: key,
            search: '',
            institutionFilter: 'All Institutions',
            statusFilter: 'All Statuses',
            currentPage: 1,
            openMenuId: null,
            menuPos: null,
        });
    };

    const openAddModal = () => {
        const defaultInst = institutionRecords[0]?.code || 'KAHE';
        const defaultCourses = getSpecializationCourseOptions(defaultInst);
        setState({
            isOpenFormModal: true,
            editingRecord: null,
            formCode:
                state.activeCategory === 'admission_stages' ? String(categoryRows.length + 1) : '',
            formName: '',
            formCol3:
                state.activeCategory === 'courses'
                    ? defaultInst
                    : state.activeCategory === 'specializations'
                    ? defaultCourses[0]?.value || ''
                    : state.activeCategory === 'cities'
                    ? 'Tamil Nadu'
                    : state.activeCategory === 'lead_sources'
                    ? 'Enquiry Source'
                    : '',
            formCol4:
                state.activeCategory === 'courses' || state.activeCategory === 'qualifications'
                    ? 'UG'
                    : state.activeCategory === 'specializations'
                    ? defaultInst
                    : state.activeCategory === 'staff_settings'
                    ? 'Capacity'
                    : state.activeCategory === 'whatsapp_templates'
                    ? 'Admissions'
                    : state.activeCategory === 'email_templates'
                    ? 'Follow-up'
                    : '',
            formDegreePrefix: '',
            formDuration: state.activeCategory === 'courses' ? '4 Years' : '',
            formStartDate: state.activeCategory === 'academic_years' ? '2028-04-01' : '',
            formEndDate: state.activeCategory === 'academic_years' ? '2029-03-31' : '',
            formIsCurrentCycle: false,
            formRequiresReferrer: false,
            formRequiresAdminVerification: false,
            formCountsAsSuccessfulContact: true,
            formRequiresFollowUp: true,
            formDefaultTitle: '',
            formSubject: '',
            formBody: '',
            formIsApproved: true,
            formStatus: 'Active',
            openMenuId: null,
            menuPos: null,
        });
    };

    const openEditModal = (row: MasterRecord) => {
        setState({
            isOpenFormModal: true,
            editingRecord: row,
            formCode: row.code,
            formName: row.name,
            formCol3: row.col3,
            formCol4: row.col4 || 'UG',
            formDegreePrefix: row.degreePrefix || '',
            formDuration: row.duration || '',
            formStartDate: row.startDate || '2025-04-01',
            formEndDate: row.endDate || '2026-03-31',
            formIsCurrentCycle: Boolean(row.isCurrentCycle),
            formRequiresReferrer: Boolean(row.requiresReferrer),
            formRequiresAdminVerification: Boolean(row.requiresAdminVerification),
            formCountsAsSuccessfulContact: Boolean(row.countsAsSuccessfulContact),
            formRequiresFollowUp: Boolean(row.requiresFollowUp),
            formDefaultTitle: row.defaultTitle || '',
            formSubject: row.subject || '',
            formBody: row.body || '',
            formIsApproved: row.isApproved !== false,
            formStatus: row.status,
            viewingRecord: null,
            openMenuId: null,
            menuPos: null,
        });
    };

    const handleSaveForm = (e: React.FormEvent) => {
        e.preventDefault();
        if (state.activeCategory === 'courses') {
            if (!state.formName.trim() || !state.formCol3.trim()) {
                Failure('Linked Institution and Course Name are required');
                return;
            }
        } else if (state.activeCategory === 'specializations') {
            if (!state.formName.trim() || !state.formCol3.trim() || !state.formCol4.trim()) {
                Failure('Linked Institution, Linked Course, and Specialization Name are required');
                return;
            }
        } else if (state.activeCategory === 'qualifications') {
            if (!state.formName.trim()) {
                Failure('Qualification Name is required');
                return;
            }
        } else if (state.activeCategory === 'academic_years') {
            if (!state.formName.trim()) {
                Failure('Academic Year Label is required');
                return;
            }
        } else if (state.activeCategory === 'cities') {
            if (!state.formName.trim()) {
                Failure('City / District Name is required');
                return;
            }
        } else if (state.activeCategory === 'lead_sources') {
            if (!state.formName.trim()) {
                Failure('Source / Reference Label is required');
                return;
            }
        } else if (state.activeCategory === 'admission_stages') {
            if (!state.formName.trim()) {
                Failure('Stage Name is required');
                return;
            }
        } else if (state.activeCategory === 'call_outcomes') {
            if (!state.formName.trim()) {
                Failure('Call Outcome Label is required');
                return;
            }
        } else if (state.activeCategory === 'staff_settings') {
            if (!state.formName.trim() || !state.formCol3.trim()) {
                Failure('Setting Name and Configured Value are required');
                return;
            }
        } else if (state.activeCategory === 'whatsapp_templates') {
            if (!state.formName.trim() || !state.formBody.trim()) {
                Failure('Template Name and Template Message Body are required');
                return;
            }
        } else if (state.activeCategory === 'email_templates') {
            if (!state.formName.trim() || !state.formSubject.trim() || !state.formBody.trim()) {
                Failure('Template Name, Email Subject, and Email Body are required');
                return;
            }
        } else if (!state.formCode.trim() || !state.formName.trim()) {
            Failure(`${activeConfig.codeLabel} and ${activeConfig.nameLabel} are required`);
            return;
        }

        const autoCode =
            state.formCode.trim() ||
            state.formName
                .trim()
                .toUpperCase()
                .replace(/[^A-Z0-9]+/g, '-')
                .slice(0, 12);

        let computedCol3 = state.formCol3.trim() || '—';
        if (state.activeCategory === 'qualifications') {
            computedCol3 = `Eligible for ${state.formCol4 || 'UG'} Admissions`;
        } else if (state.activeCategory === 'academic_years') {
            computedCol3 = state.formIsCurrentCycle
                ? 'Default Active Intake'
                : state.formStatus === 'Inactive'
                ? 'Historical Records Preserved'
                : state.editingRecord?.col3 && !state.editingRecord.isCurrentCycle
                ? state.editingRecord.col3
                : 'Upcoming Cycle';
        } else if (state.activeCategory === 'call_outcomes') {
            computedCol3 = state.formCountsAsSuccessfulContact
                ? 'Yes (Successful Contact)'
                : 'No (Call Attempt only)';
        }

        const newRec: MasterRecord = {
            id: state.editingRecord?.id || `${state.activeCategory}-${Date.now()}`,
            code: autoCode,
            name: state.formName.trim(),
            col3: computedCol3,
            col4:
                state.activeCategory === 'courses' ||
                state.activeCategory === 'qualifications' ||
                state.activeCategory === 'specializations' ||
                state.activeCategory === 'staff_settings' ||
                state.activeCategory === 'whatsapp_templates'
                    ? state.formCol4.trim() || 'Admissions'
                    : undefined,
            degreePrefix:
                state.activeCategory === 'courses'
                    ? state.formDegreePrefix.trim() || state.formName.trim().split(' ')[0]
                    : undefined,
            duration: state.activeCategory === 'courses' ? state.formDuration.trim() || '—' : undefined,
            startDate: state.activeCategory === 'academic_years' ? state.formStartDate : undefined,
            endDate: state.activeCategory === 'academic_years' ? state.formEndDate : undefined,
            isCurrentCycle:
                state.activeCategory === 'academic_years' ? state.formIsCurrentCycle : undefined,
            requiresReferrer:
                state.activeCategory === 'lead_sources' ? state.formRequiresReferrer : undefined,
            requiresAdminVerification:
                state.activeCategory === 'admission_stages'
                    ? state.formRequiresAdminVerification
                    : undefined,
            countsAsSuccessfulContact:
                state.activeCategory === 'call_outcomes'
                    ? state.formCountsAsSuccessfulContact
                    : undefined,
            requiresFollowUp:
                state.activeCategory === 'call_outcomes' ? state.formRequiresFollowUp : undefined,
            defaultTitle:
                state.activeCategory === 'whatsapp_templates'
                    ? state.formDefaultTitle.trim()
                    : undefined,
            subject:
                state.activeCategory === 'email_templates' ? state.formSubject.trim() : undefined,
            body:
                state.activeCategory === 'whatsapp_templates' ||
                state.activeCategory === 'email_templates'
                    ? state.formBody.trim()
                    : undefined,
            isApproved:
                state.activeCategory === 'whatsapp_templates' ? state.formIsApproved : undefined,
            status: state.formStatus,
        };
        const updatedList = state.editingRecord
            ? categoryRows.map((r) => (r.id === newRec.id ? newRec : r))
            : [newRec, ...categoryRows];

        setState({
            recordsByCategory: {
                ...state.recordsByCategory,
                [state.activeCategory]: updatedList,
            },
            isOpenFormModal: false,
            editingRecord: null,
        });
        Success(state.editingRecord ? 'Master record updated' : 'Master record added');
    };

    const handleToggleStatus = (row: MasterRecord) => {
        const nextStatus = row.status === 'Active' ? 'Inactive' : 'Active';
        const actionWord = nextStatus === 'Active' ? 'Activate' : 'Deactivate';
        setState({ openMenuId: null, menuPos: null });
        confirmAction({
            title: `${actionWord} "${row.name}"?`,
            text: `Are you sure you want to ${actionWord.toLowerCase()} this record?`,
            confirmButtonText: `Yes, ${actionWord}`,
            onConfirm: () => {
                setState({
                    recordsByCategory: {
                        ...state.recordsByCategory,
                        [state.activeCategory]: categoryRows.map((r) =>
                            r.id === row.id ? { ...r, status: nextStatus } : r
                        ),
                    },
                });
                Success(`${row.name} marked ${nextStatus}`);
            },
        });
    };

    const handleDeleteRecord = (row: MasterRecord) => {
        setState({ openMenuId: null, menuPos: null });
        confirmAction({
            title: `Delete "${row.name}"?`,
            text: 'This action cannot be undone.',
            confirmButtonText: 'Yes, Delete',
            onConfirm: () => {
                setState({
                    recordsByCategory: {
                        ...state.recordsByCategory,
                        [state.activeCategory]: categoryRows.filter((r) => r.id !== row.id),
                    },
                });
                Success(`${row.name} removed`);
            },
        });
    };

    const statusBadge = (status: 'Active' | 'Inactive') => (
        <span
            className={`inline-flex items-center rounded border px-2 py-0.5 text-[12px] font-medium ${
                status === 'Active'
                    ? 'border-[#cce5d5] bg-[#eaf5ed] text-dgreen'
                    : 'border-[#e2e8f0] bg-[#f8fafc] text-secondary dark:border-gray-700 dark:bg-gray-800'
            }`}
        >
            {status}
        </span>
    );

    const actionsColumn = {
        accessor: 'actions',
        title: 'Actions',
        titleClassName: '!text-right',
        textAlignment: 'right' as const,
        width: 196,
        render: (row: MasterRecord) => {
            const menuOpen = state.openMenuId === row.id;
            return (
                <div
                    className="relative flex items-center justify-end gap-1.5 whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                >
                    <button
                        type="button"
                        className="btn-sm-outline"
                        onClick={() =>
                            setState({ viewingRecord: row, openMenuId: null, menuPos: null })
                        }
                    >
                        <Eye />
                        <span>View</span>
                    </button>
                    <button
                        type="button"
                        className="btn-sm-outline"
                        onClick={() => openEditModal(row)}
                    >
                        <Pencil />
                        <span>Edit</span>
                    </button>
                    <button
                        type="button"
                        className="btn-icon shrink-0"
                        aria-label="More actions"
                        onClick={(e) => {
                            if (menuOpen) {
                                setState({ openMenuId: null, menuPos: null });
                                return;
                            }
                            const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                            const menuHeight = 100;
                            const openUp = rect.bottom + menuHeight > window.innerHeight - 12;
                            setState({
                                openMenuId: row.id,
                                menuPos: {
                                    top: openUp ? rect.top - 6 : rect.bottom + 6,
                                    left: Math.max(8, rect.right - 176),
                                    openUp,
                                },
                            });
                        }}
                    >
                        <MoreHorizontal />
                    </button>
                </div>
            );
        },
    };

    const columns =
        state.activeCategory === 'courses'
            ? [
                  {
                      accessor: 'name',
                      title: 'Course Name',
                      render: (row: MasterRecord) => (
                          <button
                              type="button"
                              onClick={() => setState({ viewingRecord: row, openMenuId: null, menuPos: null })}
                              className="text-left text-[13px] font-medium leading-snug text-primary hover:text-dgreen dark:text-white"
                          >
                              {row.name}
                          </button>
                      ),
                  },
                  {
                      accessor: 'degreePrefix',
                      title: 'Degree',
                      width: 120,
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] text-secondary">
                              {row.degreePrefix ? `${row.degreePrefix} · ${row.col4 || 'UG'}` : row.col4 || '—'}
                          </span>
                      ),
                  },
                  {
                      accessor: 'col3',
                      title: 'Linked Institution',
                      width: 145,
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] text-secondary">{row.col3}</span>
                      ),
                  },
                  {
                      accessor: 'duration',
                      title: 'Duration',
                      width: 100,
                      render: (row: MasterRecord) => (
                          <span className="font-mono text-[13px] text-secondary">{row.duration || '—'}</span>
                      ),
                  },
                  {
                      accessor: 'status',
                      title: 'Status',
                      width: 96,
                      render: (row: MasterRecord) => statusBadge(row.status),
                  },
                  actionsColumn,
              ]
            : state.activeCategory === 'specializations'
            ? [
                  {
                      accessor: 'name',
                      title: 'Specialization',
                      render: (row: MasterRecord) => (
                          <button
                              type="button"
                              onClick={() => setState({ viewingRecord: row, openMenuId: null, menuPos: null })}
                              className="text-left text-[13px] font-medium leading-snug text-primary hover:text-dgreen dark:text-white"
                          >
                              {row.name}
                          </button>
                      ),
                  },
                  {
                      accessor: 'col3',
                      title: 'Linked Course',
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] leading-snug text-secondary">{row.col3}</span>
                      ),
                  },
                  {
                      accessor: 'col4',
                      title: 'Institution',
                      width: 110,
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] text-secondary">{row.col4 || '—'}</span>
                      ),
                  },
                  {
                      accessor: 'status',
                      title: 'Status',
                      width: 96,
                      render: (row: MasterRecord) => statusBadge(row.status),
                  },
                  actionsColumn,
              ]
            : state.activeCategory === 'qualifications'
            ? [
                  {
                      accessor: 'name',
                      title: 'Qualification',
                      render: (row: MasterRecord) => (
                          <button
                              type="button"
                              onClick={() => setState({ viewingRecord: row, openMenuId: null, menuPos: null })}
                              className="text-left text-[13px] font-medium text-primary hover:text-dgreen dark:text-white"
                          >
                              {row.name}
                          </button>
                      ),
                  },
                  {
                      accessor: 'col3',
                      title: 'Admission Level',
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] text-secondary">{row.col3}</span>
                      ),
                  },
                  {
                      accessor: 'status',
                      title: 'Status',
                      width: 100,
                      render: (row: MasterRecord) => statusBadge(row.status),
                  },
                  actionsColumn,
              ]
            : state.activeCategory === 'academic_years'
            ? [
                  {
                      accessor: 'name',
                      title: 'Academic Year',
                      width: 120,
                      render: (row: MasterRecord) => (
                          <button
                              type="button"
                              onClick={() => setState({ viewingRecord: row, openMenuId: null, menuPos: null })}
                              className="whitespace-nowrap text-left text-[13px] font-semibold text-primary hover:text-dgreen dark:text-white"
                          >
                              {row.name}
                          </button>
                      ),
                  },
                  {
                      accessor: 'startDate',
                      title: 'Cycle Dates',
                      render: (row: MasterRecord) => (
                          <span className="whitespace-nowrap font-mono text-[13px] text-secondary">
                              {row.startDate && row.endDate ? `${row.startDate} to ${row.endDate}` : '—'}
                          </span>
                      ),
                  },
                  {
                      accessor: 'col3',
                      title: 'Cycle Note',
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] leading-snug text-secondary">{row.col3}</span>
                      ),
                  },
                  {
                      accessor: 'status',
                      title: 'Status',
                      width: 92,
                      render: (row: MasterRecord) => statusBadge(row.status),
                  },
                  actionsColumn,
              ]
            : state.activeCategory === 'cities'
            ? [
                  {
                      accessor: 'name',
                      title: 'City / District',
                      render: (row: MasterRecord) => (
                          <button
                              type="button"
                              onClick={() => setState({ viewingRecord: row, openMenuId: null, menuPos: null })}
                              className="text-left text-[13px] font-medium text-primary hover:text-dgreen dark:text-white"
                          >
                              {row.name}
                          </button>
                      ),
                  },
                  {
                      accessor: 'col3',
                      title: 'State',
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] text-secondary">{row.col3}</span>
                      ),
                  },
                  {
                      accessor: 'status',
                      title: 'Status',
                      width: 100,
                      render: (row: MasterRecord) => statusBadge(row.status),
                  },
                  actionsColumn,
              ]
            : state.activeCategory === 'lead_sources'
            ? [
                  {
                      accessor: 'name',
                      title: 'Source / Reference Name',
                      render: (row: MasterRecord) => (
                          <button
                              type="button"
                              onClick={() => setState({ viewingRecord: row, openMenuId: null, menuPos: null })}
                              className="text-left text-[13px] font-medium text-primary hover:text-dgreen dark:text-white"
                          >
                              {row.name}
                          </button>
                      ),
                  },
                  {
                      accessor: 'col3',
                      title: 'Category Type',
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] text-secondary">{row.col3}</span>
                      ),
                  },
                  {
                      accessor: 'requiresReferrer',
                      title: 'Captures Referrer Details',
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] text-secondary">
                              {row.requiresReferrer ? 'Yes (Referrer info)' : 'No'}
                          </span>
                      ),
                  },
                  {
                      accessor: 'status',
                      title: 'Status',
                      width: 100,
                      render: (row: MasterRecord) => statusBadge(row.status),
                  },
                  actionsColumn,
              ]
            : state.activeCategory === 'admission_stages'
            ? [
                  {
                      accessor: 'code',
                      title: 'Order',
                      width: 68,
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] text-secondary">{row.code}</span>
                      ),
                  },
                  {
                      accessor: 'name',
                      title: 'Admission Stage',
                      width: 150,
                      render: (row: MasterRecord) => (
                          <button
                              type="button"
                              onClick={() => setState({ viewingRecord: row, openMenuId: null, menuPos: null })}
                              className="text-left text-[13px] font-semibold text-primary hover:text-dgreen dark:text-white"
                          >
                              {row.name}
                          </button>
                      ),
                  },
                  {
                      accessor: 'col3',
                      title: 'Rule / Description',
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] leading-snug text-secondary">{row.col3}</span>
                      ),
                  },
                  {
                      accessor: 'status',
                      title: 'Status',
                      width: 100,
                      render: (row: MasterRecord) => statusBadge(row.status),
                  },
                  actionsColumn,
              ]
            : state.activeCategory === 'call_outcomes'
            ? [
                  {
                      accessor: 'name',
                      title: 'Call Outcome',
                      render: (row: MasterRecord) => (
                          <button
                              type="button"
                              onClick={() => setState({ viewingRecord: row, openMenuId: null, menuPos: null })}
                              className="text-left text-[13px] font-medium text-primary hover:text-dgreen dark:text-white"
                          >
                              {row.name}
                          </button>
                      ),
                  },
                  {
                      accessor: 'col3',
                      title: 'Counts as Successful Contact',
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] text-secondary">{row.col3}</span>
                      ),
                  },
                  {
                      accessor: 'requiresFollowUp',
                      title: 'Requires Follow-up',
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] leading-snug text-secondary">
                              {row.requiresFollowUp ? 'Follow-up suggested' : 'No follow-up needed'}
                          </span>
                      ),
                  },
                  {
                      accessor: 'status',
                      title: 'Status',
                      width: 100,
                      render: (row: MasterRecord) => statusBadge(row.status),
                  },
                  actionsColumn,
              ]
            : state.activeCategory === 'staff_settings'
            ? [
                  {
                      accessor: 'name',
                      title: 'Setting Name',
                      render: (row: MasterRecord) => (
                          <button
                              type="button"
                              onClick={() => setState({ viewingRecord: row, openMenuId: null, menuPos: null })}
                              className="text-left text-[13px] font-medium leading-snug text-primary hover:text-dgreen dark:text-white"
                          >
                              {row.name}
                          </button>
                      ),
                  },
                  {
                      accessor: 'col4',
                      title: 'Category',
                      width: 130,
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] text-secondary">{row.col4 || '—'}</span>
                      ),
                  },
                  {
                      accessor: 'col3',
                      title: 'Configured Rule',
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] leading-snug text-secondary">{row.col3}</span>
                      ),
                  },
                  {
                      accessor: 'status',
                      title: 'Status',
                      width: 100,
                      render: (row: MasterRecord) => statusBadge(row.status),
                  },
                  actionsColumn,
              ]
            : state.activeCategory === 'whatsapp_templates'
            ? [
                  {
                      accessor: 'name',
                      title: 'Template Name',
                      render: (row: MasterRecord) => (
                          <div className="max-w-[260px]">
                              <button
                                  type="button"
                                  onClick={() => setState({ viewingRecord: row, openMenuId: null, menuPos: null })}
                                  className="text-left text-[13px] font-semibold text-primary hover:text-dgreen dark:text-white"
                              >
                                  {row.name}
                              </button>
                              {row.body && (
                                  <div className="mt-0.5 truncate text-[12px] text-secondary">
                                      {row.body}
                                  </div>
                              )}
                          </div>
                      ),
                  },
                  {
                      accessor: 'col3',
                      title: 'Purpose',
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] leading-snug text-secondary">{row.col3}</span>
                      ),
                  },
                  {
                      accessor: 'isApproved',
                      title: 'Approval',
                      width: 90,
                      render: (row: MasterRecord) => (
                          <span
                              className={`text-[13px] font-medium ${
                                  row.isApproved !== false ? 'text-dgreen' : 'text-amber-600'
                              }`}
                          >
                              {row.isApproved !== false ? 'Approved' : 'Pending'}
                          </span>
                      ),
                  },
                  {
                      accessor: 'status',
                      title: 'Status',
                      width: 90,
                      render: (row: MasterRecord) => statusBadge(row.status),
                  },
                  actionsColumn,
              ]
            : state.activeCategory === 'email_templates'
            ? [
                  {
                      accessor: 'name',
                      title: 'Template Name',
                      width: 185,
                      render: (row: MasterRecord) => (
                          <button
                              type="button"
                              onClick={() => setState({ viewingRecord: row, openMenuId: null, menuPos: null })}
                              className="text-left text-[13px] font-medium leading-snug text-primary hover:text-dgreen dark:text-white"
                          >
                              {row.name}
                          </button>
                      ),
                  },
                  {
                      accessor: 'col3',
                      title: 'Category',
                      width: 120,
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] text-secondary">{row.col3}</span>
                      ),
                  },
                  {
                      accessor: 'subject',
                      title: 'Subject Line',
                      render: (row: MasterRecord) => (
                          <div className="max-w-[260px] truncate text-[13px] text-primary dark:text-gray-200">
                              {row.subject || '—'}
                          </div>
                      ),
                  },
                  {
                      accessor: 'status',
                      title: 'Status',
                      width: 90,
                      render: (row: MasterRecord) => statusBadge(row.status),
                  },
                  actionsColumn,
              ]
            : [
                  {
                      accessor: 'code',
                      title: activeConfig.codeLabel,
                      width: 92,
                      render: (row: MasterRecord) => (
                          <span className="font-mono text-[13px] font-semibold text-dgreen">{row.code}</span>
                      ),
                  },
                  {
                      accessor: 'name',
                      title: activeConfig.nameLabel,
                      render: (row: MasterRecord) => (
                          <button
                              type="button"
                              onClick={() => setState({ viewingRecord: row, openMenuId: null, menuPos: null })}
                              className="text-left text-[13px] font-medium text-primary hover:text-dgreen dark:text-white"
                          >
                              {row.name}
                          </button>
                      ),
                  },
                  {
                      accessor: 'col3',
                      title: activeConfig.col3Label,
                      render: (row: MasterRecord) => (
                          <span className="text-[13px] text-secondary">{row.col3}</span>
                      ),
                  },
                  {
                      accessor: 'status',
                      title: 'Status',
                      width: 100,
                      render: (row: MasterRecord) => statusBadge(row.status),
                  },
                  actionsColumn,
              ];

    const menuRow = state.openMenuId
        ? categoryRows.find((r) => r.id === state.openMenuId) || null
        : null;

    const rowMenuPortal =
        typeof window !== 'undefined' && menuRow && state.menuPos
            ? ReactDOM.createPortal(
                  <>
                      <button
                          type="button"
                          className="fixed inset-0 z-[90] cursor-default"
                          aria-label="Close menu"
                          onClick={() => setState({ openMenuId: null, menuPos: null })}
                      />
                      <div
                          className="fixed z-[100] w-44 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-[#0e1726]"
                          style={{
                              top: state.menuPos.openUp ? undefined : state.menuPos.top,
                              bottom: state.menuPos.openUp
                                  ? window.innerHeight - state.menuPos.top
                                  : undefined,
                              left: state.menuPos.left,
                          }}
                      >
                          <button
                              type="button"
                              className="btn-menu-item"
                              onClick={() => handleToggleStatus(menuRow)}
                          >
                              <Power />
                              <span>{menuRow.status === 'Active' ? 'Deactivate' : 'Activate'}</span>
                          </button>
                          <button
                              type="button"
                              className="btn-menu-item !text-red-600"
                              onClick={() => handleDeleteRecord(menuRow)}
                          >
                              <Trash2 />
                              <span>Delete</span>
                          </button>
                      </div>
                  </>,
                  document.body
              )
            : null;

    return (
        <div className="main-page">
            <Head>
                <title>Masters - KAHE CRM</title>
            </Head>
            {rowMenuPortal}

            {/* Page Header */}
            <div>
                <h1 className="page-title">Masters</h1>
                <p className="page-subtitle">
                    Institutions, linked courses, specializations, academic years, and operational rules
                </p>
            </div>

            {/* Two-Column Masters Workspace */}
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[276px_minmax(0,1fr)]">
                {/* Left Sidebar: Master Categories */}
                <div className="overview-panel !p-3">
                    <div className="px-3 pb-2.5 pt-1 text-[12px] font-semibold uppercase tracking-wider text-secondary">
                        Master Categories
                    </div>
                    <div className="space-y-1">
                        {CATEGORIES.map((cat) => {
                            const Icon = cat.icon;
                            const isActive = state.activeCategory === cat.key;
                            const count = (state.recordsByCategory[cat.key] || []).length;
                            return (
                                <button
                                    key={cat.key}
                                    type="button"
                                    onClick={() => handleSelectCategory(cat.key)}
                                    className={`flex w-full items-center justify-between gap-2.5 rounded-md px-3 py-2.5 text-left text-[14.5px] transition ${
                                        isActive
                                            ? 'bg-[#eaf5ed] font-semibold text-dgreen dark:bg-[#14281c] dark:text-emerald-300'
                                            : 'font-medium text-primary hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800/40'
                                    }`}
                                >
                                    <span className="flex min-w-0 items-center gap-3">
                                        <Icon
                                            className={`h-5 w-5 shrink-0 ${
                                                isActive ? 'text-dgreen' : 'text-secondary'
                                            }`}
                                        />
                                        <span className="truncate">{cat.label}</span>
                                    </span>
                                    <span
                                        className={`shrink-0 text-[13.5px] ${
                                            isActive ? 'font-semibold text-dgreen' : 'font-medium text-secondary'
                                        }`}
                                    >
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Right Content Panel */}
                <div
                    className={`overview-panel contacts-data-table-wrap !p-0 ${
                        state.openMenuId ? 'is-menu-open' : ''
                    }`}
                >
                    {/* Active Category Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4 pb-3.5">
                        <div>
                            <h2 className="section-title !text-[16px]">{activeConfig.title}</h2>
                            <p className="page-subtitle !mt-0.5 !text-[12.5px]">{activeConfig.description}</p>
                        </div>
                        <button
                            type="button"
                            className="btn-action-solid masters-add-btn shrink-0"
                            onClick={openAddModal}
                        >
                            <Plus />
                            <span>Add New</span>
                        </button>
                    </div>

                    {/* Search, Filters & Showing Count */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 pb-3.5 dark:border-gray-800">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="masters-filter-control w-full sm:w-60">
                                <TextInput
                                    value={state.search}
                                    onChange={(v: string) => setState({ search: v, currentPage: 1 })}
                                    placeholder={activeConfig.searchPlaceholder}
                                    bgColor="#f7f9f7"
                                    icon={<Search />}
                                />
                            </div>
                            {(state.activeCategory === 'courses' ||
                                state.activeCategory === 'specializations') && (
                                <div className="masters-filter-control w-full sm:w-64">
                                    <CustomSelect
                                        options={institutionFilterOptions}
                                        value={
                                            institutionFilterOptions.find(
                                                (o) => o.value === state.institutionFilter
                                            ) || institutionFilterOptions[0]
                                        }
                                        onChange={(opt) =>
                                            setState({
                                                institutionFilter: opt ? String(opt.value) : 'All Institutions',
                                                currentPage: 1,
                                            })
                                        }
                                        isClearable={false}
                                        isSearchable={false}
                                        bgColor="#f7f9f7"
                                    />
                                </div>
                            )}
                            <div className="masters-filter-control w-full sm:w-36">
                                <CustomSelect
                                    options={STATUS_FILTER_OPTIONS}
                                    value={
                                        STATUS_FILTER_OPTIONS.find((o) => o.value === state.statusFilter) ||
                                        STATUS_FILTER_OPTIONS[0]
                                    }
                                    onChange={(opt) =>
                                        setState({
                                            statusFilter: opt ? String(opt.value) : 'All Statuses',
                                            currentPage: 1,
                                        })
                                    }
                                    isClearable={false}
                                    isSearchable={false}
                                    bgColor="#f7f9f7"
                                />
                            </div>
                        </div>
                        <span className="text-[12.5px] font-medium text-secondary">
                            Showing {filteredRows.length} of {categoryRows.length}
                        </span>
                    </div>

                    {/* Table */}
                    <DataTable
                        className="contacts-data-table masters-data-table table-responsive no-rounded"
                        records={paginatedRows}
                        columns={columns as any}
                        minHeight={220}
                        withBorder={false}
                        highlightOnHover
                        noRecordsText={`No ${activeConfig.title.toLowerCase()} match your filters.`}
                        onRowClick={(row: any) =>
                            setState({
                                viewingRecord: (row?.record || row) as MasterRecord,
                                openMenuId: null,
                                menuPos: null,
                            })
                        }
                    />

                    {filteredRows.length > 0 && (
                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={filteredRows.length}
                                pageSize={state.recordsPerPage}
                                currentPages={state.currentPage}
                                activeNumber={(page: number) => setState({ currentPage: page })}
                                infoLabel="records"
                                showInfo
                                leftExtra={
                                    <div className="pagination__rows">
                                        <span className="pagination__rows-label">Rows:</span>
                                        <div className="pagination__rows-select">
                                            <CustomSelect
                                                options={[10, 20, 50].map((n) => ({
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
                    )}
                </div>
            </div>

            {/* View Master Record Modal */}
            <Modal
                open={Boolean(state.viewingRecord)}
                close={() => setState({ viewingRecord: null })}
                maxWidth="max-w-md"
                addHeader={
                    <div className="py-1 pr-6 text-[16px] font-semibold text-[#111827] dark:text-white">
                        {state.viewingRecord?.name || `${activeConfig.title} Details`}
                    </div>
                }
                renderComponent={() => {
                    const rec = state.viewingRecord;
                    if (!rec) return null;
                    const viewFields =
                        state.activeCategory === 'institutions'
                            ? [
                                  { label: 'Short Code', value: rec.code },
                                  { label: 'Institution Name', value: rec.name },
                                  { label: 'Campus City', value: rec.col3 },
                              ]
                            : state.activeCategory === 'courses'
                            ? [
                                  { label: 'Course Name', value: rec.name },
                                  {
                                      label: 'Degree',
                                      value: rec.degreePrefix
                                          ? `${rec.degreePrefix} (${rec.col4 || 'UG'})`
                                          : rec.col4 || '—',
                                  },
                                  { label: 'Institution', value: getInstitutionDisplay(rec.col3) },
                                  { label: 'Duration', value: rec.duration || '—' },
                              ]
                            : state.activeCategory === 'specializations'
                            ? [
                                  { label: 'Specialization', value: rec.name },
                                  { label: 'Course', value: rec.col3 },
                                  { label: 'Institution', value: getInstitutionDisplay(rec.col4 || 'KAHE') },
                              ]
                            : state.activeCategory === 'qualifications'
                            ? [
                                  { label: 'Qualification', value: rec.name },
                                  { label: 'Admission Level', value: rec.col4 || 'UG' },
                              ]
                            : state.activeCategory === 'academic_years'
                            ? [
                                  { label: 'Academic Year', value: rec.name },
                                  {
                                      label: 'Cycle Dates',
                                      value:
                                          rec.startDate && rec.endDate
                                              ? `${rec.startDate} to ${rec.endDate}`
                                              : '—',
                                  },
                                  { label: 'Current Cycle', value: rec.isCurrentCycle ? 'Yes' : 'No' },
                              ]
                            : state.activeCategory === 'cities'
                            ? [
                                  { label: 'City / District', value: rec.name },
                                  { label: 'State', value: rec.col3 },
                              ]
                            : state.activeCategory === 'lead_sources'
                            ? [
                                  { label: 'Source / Reference', value: rec.name },
                                  { label: 'Category Type', value: rec.col3 },
                                  {
                                      label: 'Referrer Details Required',
                                      value: rec.requiresReferrer ? 'Yes' : 'No',
                                  },
                              ]
                            : state.activeCategory === 'admission_stages'
                            ? [
                                  { label: 'Order', value: rec.code },
                                  { label: 'Stage Name', value: rec.name },
                                  { label: 'Description', value: rec.col3 },
                                  {
                                      label: 'Admin Verification',
                                      value: rec.requiresAdminVerification ? 'Required' : 'Not Required',
                                  },
                              ]
                            : state.activeCategory === 'call_outcomes'
                            ? [
                                  { label: 'Call Outcome', value: rec.name },
                                  {
                                      label: 'Counts as Successful Contact',
                                      value: rec.countsAsSuccessfulContact ? 'Yes' : 'No',
                                  },
                                  {
                                      label: 'Requires Follow-up',
                                      value: rec.requiresFollowUp ? 'Yes' : 'No',
                                  },
                              ]
                            : state.activeCategory === 'staff_settings'
                            ? [
                                  { label: 'Setting Name', value: rec.name },
                                  { label: 'Category', value: rec.col4 || 'Capacity' },
                                  { label: 'Configured Value', value: rec.col3 },
                              ]
                            : state.activeCategory === 'whatsapp_templates'
                            ? [
                                  { label: 'Template Name', value: rec.name },
                                  { label: 'Category / Purpose', value: rec.col3 },
                                  { label: 'Message Body', value: rec.body || '—', preLine: true },
                              ]
                            : state.activeCategory === 'email_templates'
                            ? [
                                  { label: 'Template Name', value: rec.name },
                                  { label: 'Category', value: rec.col3 },
                                  { label: 'Subject', value: rec.subject || '—' },
                                  { label: 'Body', value: rec.body || '—', preLine: true },
                              ]
                            : [
                                  { label: activeConfig.codeLabel, value: rec.code },
                                  { label: activeConfig.nameLabel, value: rec.name },
                                  { label: activeConfig.col3Label, value: rec.col3 },
                              ];

                    return (
                        <div className="space-y-4">
                            <div className="max-h-[65vh] space-y-3.5 overflow-y-auto pr-1">
                                {viewFields.map((item: { label: string; value: string; preLine?: boolean }) => (
                                    <div key={item.label}>
                                        <div className="text-[12px] font-medium text-secondary">
                                            {item.label}
                                        </div>
                                        <div
                                            className={`mt-0.5 text-[13.5px] font-normal text-primary dark:text-white ${
                                                item.preLine ? 'whitespace-pre-line leading-relaxed' : ''
                                            }`}
                                        >
                                            {item.value}
                                        </div>
                                    </div>
                                ))}
                                <div>
                                    <div className="text-[12px] font-medium text-secondary">Status</div>
                                    <div className="mt-1">{statusBadge(rec.status)}</div>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                                <button
                                    type="button"
                                    className="btn-modal-outline !h-9 !px-3.5 !text-[13px]"
                                    onClick={() => openEditModal(rec)}
                                >
                                    <Pencil className="h-3.5 w-3.5" />
                                    <span>Edit</span>
                                </button>
                                <button
                                    type="button"
                                    className="btn-modal-outline !h-9 !px-3.5 !text-[13px]"
                                    onClick={() => setState({ viewingRecord: null })}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    );
                }}
            />

            {/* Add / Edit Master Record Modal */}
            <Modal
                open={state.isOpenFormModal}
                close={() => setState({ isOpenFormModal: false, editingRecord: null })}
                maxWidth="max-w-md"
                addHeader={
                    <div className="py-1 pr-6 text-[16px] font-semibold text-[#111827] dark:text-white">
                        {state.editingRecord ? `Edit ${activeConfig.title}` : `Add ${activeConfig.title}`}
                    </div>
                }
                renderComponent={() => {
                    const specializationCourses = getSpecializationCourseOptions(state.formCol4 || 'KAHE');
                    return (
                    <form onSubmit={handleSaveForm} className="space-y-4" noValidate>
                        {state.activeCategory === 'courses' ? (
                            <>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>
                                        Linked Institution *
                                    </label>
                                    <CustomSelect
                                        options={institutionSelectOptions}
                                        value={
                                            institutionSelectOptions.find((o) => o.value === state.formCol3) ||
                                            institutionSelectOptions[0]
                                        }
                                        onChange={(opt) =>
                                            setState({ formCol3: opt ? String(opt.value) : '' })
                                        }
                                        isClearable={false}
                                        isSearchable={false}
                                        bgColor="#ffffff"
                                    />
                                </div>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            Level
                                        </label>
                                        <CustomSelect
                                            options={COURSE_LEVEL_OPTIONS}
                                            value={
                                                COURSE_LEVEL_OPTIONS.find((o) => o.value === state.formCol4) ||
                                                COURSE_LEVEL_OPTIONS[0]
                                            }
                                            onChange={(opt) =>
                                                setState({ formCol4: opt ? String(opt.value) : 'UG' })
                                            }
                                            isClearable={false}
                                            isSearchable={false}
                                            bgColor="#ffffff"
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            Degree Prefix
                                        </label>
                                        <TextInput
                                            value={state.formDegreePrefix}
                                            onChange={(v: string) => setState({ formDegreePrefix: v })}
                                            placeholder="e.g. B.E."
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>
                                        Course Name *
                                    </label>
                                    <TextInput
                                        required
                                        value={state.formName}
                                        onChange={(v: string) => setState({ formName: v })}
                                        placeholder="e.g. B.E. Computer Science & Engineering"
                                    />
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>
                                        Duration
                                    </label>
                                    <TextInput
                                        value={state.formDuration}
                                        onChange={(v: string) => setState({ formDuration: v })}
                                        placeholder="e.g. 4 Years"
                                    />
                                </div>
                            </>
                        ) : state.activeCategory === 'specializations' ? (
                            <>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>
                                        Linked Institution *
                                    </label>
                                    <CustomSelect
                                        options={institutionSelectOptions}
                                        value={
                                            institutionSelectOptions.find((o) => o.value === state.formCol4) ||
                                            institutionSelectOptions[0]
                                        }
                                        onChange={(opt) => {
                                            const nextInst = opt ? String(opt.value) : 'KAHE';
                                            const nextCourses = getSpecializationCourseOptions(nextInst);
                                            const keepCourse = nextCourses.some((c) => c.value === state.formCol3);
                                            setState({
                                                formCol4: nextInst,
                                                formCol3: keepCourse
                                                    ? state.formCol3
                                                    : nextCourses[0]?.value || '',
                                            });
                                        }}
                                        isClearable={false}
                                        isSearchable={false}
                                        bgColor="#ffffff"
                                    />
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>
                                        Linked Course *
                                    </label>
                                    <CustomSelect
                                        options={specializationCourses}
                                        value={
                                            specializationCourses.find((o) => o.value === state.formCol3) ||
                                            specializationCourses[0]
                                        }
                                        onChange={(opt) =>
                                            setState({ formCol3: opt ? String(opt.value) : '' })
                                        }
                                        isClearable={false}
                                        isSearchable={false}
                                        bgColor="#ffffff"
                                    />
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>
                                        Specialization Name *
                                    </label>
                                    <TextInput
                                        required
                                        value={state.formName}
                                        onChange={(v: string) => setState({ formName: v })}
                                        placeholder="e.g. Cloud & DevOps"
                                    />
                                </div>
                            </>
                        ) : state.activeCategory === 'qualifications' ? (
                            <>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>
                                        Qualification Name *
                                    </label>
                                    <TextInput
                                        required
                                        value={state.formName}
                                        onChange={(v: string) => setState({ formName: v })}
                                        placeholder="e.g. 12th / HSC or B.Sc."
                                    />
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>
                                        Target Admission Level
                                    </label>
                                    <CustomSelect
                                        options={COURSE_LEVEL_OPTIONS}
                                        value={
                                            COURSE_LEVEL_OPTIONS.find((o) => o.value === state.formCol4) ||
                                            COURSE_LEVEL_OPTIONS[0]
                                        }
                                        onChange={(opt) =>
                                            setState({ formCol4: opt ? String(opt.value) : 'UG' })
                                        }
                                        isClearable={false}
                                        isSearchable={false}
                                        bgColor="#ffffff"
                                    />
                                </div>
                            </>
                        ) : state.activeCategory === 'academic_years' ? (
                            <>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>
                                        Academic Year Label *
                                    </label>
                                    <TextInput
                                        required
                                        value={state.formName}
                                        onChange={(v: string) => setState({ formName: v })}
                                        placeholder="e.g. AY 2028–29"
                                    />
                                </div>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            Cycle Start Date
                                        </label>
                                        <input
                                            type="date"
                                            value={state.formStartDate}
                                            onChange={(e) => setState({ formStartDate: e.target.value })}
                                            className="w-full rounded-md border border-gray-200 bg-white p-2.5 text-[13px] font-medium text-gray-800 focus:border-[#246B45] focus:outline-none focus:ring-1 focus:ring-[#246B45] dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>
                                            Cycle End Date
                                        </label>
                                        <input
                                            type="date"
                                            value={state.formEndDate}
                                            onChange={(e) => setState({ formEndDate: e.target.value })}
                                            className="w-full rounded-md border border-gray-200 bg-white p-2.5 text-[13px] font-medium text-gray-800 focus:border-[#246B45] focus:outline-none focus:ring-1 focus:ring-[#246B45] dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                                        />
                                    </div>
                                </div>
                                <CheckboxInput
                                    checked={state.formIsCurrentCycle}
                                    onChange={(checked) => setState({ formIsCurrentCycle: checked })}
                                    label="Mark as Current Admission Cycle"
                                />
                            </>
                        ) : state.activeCategory === 'cities' ? (
                            <>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>
                                        City / District Name *
                                    </label>
                                    <TextInput
                                        required
                                        value={state.formName}
                                        onChange={(v: string) => setState({ formName: v })}
                                        placeholder="e.g. Hosur"
                                    />
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>State</label>
                                    <TextInput
                                        value={state.formCol3}
                                        onChange={(v: string) => setState({ formCol3: v })}
                                        placeholder="Tamil Nadu"
                                    />
                                </div>
                            </>
                        ) : state.activeCategory === 'lead_sources' ? (
                            <>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>
                                        Source / Reference Label *
                                    </label>
                                    <TextInput
                                        required
                                        value={state.formName}
                                        onChange={(v: string) => setState({ formName: v })}
                                        placeholder="e.g. WhatsApp Inquiry or Alumni"
                                    />
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>Master Type</label>
                                    <CustomSelect
                                        options={LEAD_SOURCE_TYPE_OPTIONS}
                                        value={
                                            LEAD_SOURCE_TYPE_OPTIONS.find((o) => o.value === state.formCol3) ||
                                            LEAD_SOURCE_TYPE_OPTIONS[0]
                                        }
                                        onChange={(opt) =>
                                            setState({ formCol3: opt ? String(opt.value) : 'Enquiry Source' })
                                        }
                                        isClearable={false}
                                        isSearchable={false}
                                        bgColor="#ffffff"
                                    />
                                </div>
                                <CheckboxInput
                                    checked={state.formRequiresReferrer}
                                    onChange={(checked) => setState({ formRequiresReferrer: checked })}
                                    label="Capture referrer name / institution / register number"
                                />
                            </>
                        ) : state.activeCategory === 'admission_stages' ? (
                            <>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_110px]">
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Stage Name *</label>
                                        <TextInput
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setState({ formName: v })}
                                            placeholder="e.g. Counselling"
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Order</label>
                                        <TextInput
                                            value={state.formCode}
                                            onChange={(v: string) => setState({ formCode: v })}
                                            placeholder="1"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>Stage Definition</label>
                                    <TextInput
                                        value={state.formCol3}
                                        onChange={(v: string) => setState({ formCol3: v })}
                                        placeholder="Describe stage progression rule..."
                                    />
                                </div>
                                <CheckboxInput
                                    checked={state.formRequiresAdminVerification}
                                    onChange={(checked) =>
                                        setState({ formRequiresAdminVerification: checked })
                                    }
                                    label="Requires authorized Admin verification"
                                />
                            </>
                        ) : state.activeCategory === 'call_outcomes' ? (
                            <>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>
                                        Call Outcome Label *
                                    </label>
                                    <TextInput
                                        required
                                        value={state.formName}
                                        onChange={(v: string) => setState({ formName: v })}
                                        placeholder="e.g. Campus Visit Requested"
                                    />
                                </div>
                                <CheckboxInput
                                    checked={state.formCountsAsSuccessfulContact}
                                    onChange={(checked) =>
                                        setState({ formCountsAsSuccessfulContact: checked })
                                    }
                                    label="Counts as Successful Contact (connected conversation)"
                                />
                                <CheckboxInput
                                    checked={state.formRequiresFollowUp}
                                    onChange={(checked) => setState({ formRequiresFollowUp: checked })}
                                    label="Suggests scheduling a follow-up call"
                                />
                            </>
                        ) : state.activeCategory === 'staff_settings' ? (
                            <>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>Setting Name *</label>
                                    <TextInput
                                        required
                                        value={state.formName}
                                        onChange={(v: string) => setState({ formName: v })}
                                        placeholder="e.g. Daily New Assignment Cap per Telecaller"
                                    />
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>Setting Category</label>
                                    <CustomSelect
                                        options={SETTING_CATEGORY_OPTIONS}
                                        value={
                                            SETTING_CATEGORY_OPTIONS.find((o) => o.value === state.formCol4) ||
                                            SETTING_CATEGORY_OPTIONS[0]
                                        }
                                        onChange={(opt) =>
                                            setState({ formCol4: opt ? String(opt.value) : 'Capacity' })
                                        }
                                        isClearable={false}
                                        isSearchable={false}
                                        bgColor="#ffffff"
                                    />
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>Configured Value *</label>
                                    <TextInput
                                        required
                                        value={state.formCol3}
                                        onChange={(v: string) => setState({ formCol3: v })}
                                        placeholder="e.g. 35 enquiries / day"
                                    />
                                </div>
                            </>
                        ) : state.activeCategory === 'whatsapp_templates' ? (
                            <>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Template Name *</label>
                                        <TextInput
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setState({ formName: v })}
                                            placeholder="e.g. Open Day Invitation"
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Category</label>
                                        <TextInput
                                            value={state.formCol4}
                                            onChange={(v: string) => setState({ formCol4: v })}
                                            placeholder="Admissions"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>Purpose</label>
                                    <TextInput
                                        value={state.formCol3}
                                        onChange={(v: string) => setState({ formCol3: v })}
                                        placeholder="Short description of campaign use case"
                                    />
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>Default Message Title</label>
                                    <TextInput
                                        value={state.formDefaultTitle}
                                        onChange={(v: string) => setState({ formDefaultTitle: v })}
                                        placeholder="Default announcement or header title"
                                    />
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>Template Message Body *</label>
                                    <textarea
                                        rows={4}
                                        value={state.formBody}
                                        onChange={(e) => setState({ formBody: e.target.value })}
                                        placeholder="Supports {{student_name}}, {{message_title}}, {{event_date}}, {{venue}}, {{cta_info}}"
                                        className="w-full rounded-md border border-gray-200 bg-white p-2.5 text-[13px] font-medium text-gray-800 placeholder:font-normal placeholder:text-gray-400 focus:border-[#246B45] focus:outline-none focus:ring-1 focus:ring-[#246B45] dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
                                    />
                                </div>
                                <CheckboxInput
                                    checked={state.formIsApproved}
                                    onChange={(checked) => setState({ formIsApproved: checked })}
                                    label="Approved WhatsApp Business API template format"
                                />
                            </>
                        ) : state.activeCategory === 'email_templates' ? (
                            <>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Template Name *</label>
                                        <TextInput
                                            required
                                            value={state.formName}
                                            onChange={(v: string) => setState({ formName: v })}
                                            placeholder="e.g. Admission Enquiry Follow-up"
                                        />
                                    </div>
                                    <div>
                                        <label className={MODAL_LABEL_CLASS}>Category</label>
                                        <TextInput
                                            value={state.formCol3}
                                            onChange={(v: string) => setState({ formCol3: v })}
                                            placeholder="Follow-up"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>Email Subject *</label>
                                    <TextInput
                                        required
                                        value={state.formSubject}
                                        onChange={(v: string) => setState({ formSubject: v })}
                                        placeholder="Email subject with placeholders"
                                    />
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>Email Body *</label>
                                    <textarea
                                        rows={5}
                                        value={state.formBody}
                                        onChange={(e) => setState({ formBody: e.target.value })}
                                        placeholder="Supports {{student_name}}, {{record_number}}, {{course}}, {{institution}}, {{academic_year}}"
                                        className="w-full rounded-md border border-gray-200 bg-white p-2.5 text-[13px] font-medium text-gray-800 placeholder:font-normal placeholder:text-gray-400 focus:border-[#246B45] focus:outline-none focus:ring-1 focus:ring-[#246B45] dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
                                    />
                                </div>
                            </>
                        ) : (
                            <>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>
                                        {state.activeCategory === 'institutions'
                                            ? 'Short Code *'
                                            : `${activeConfig.codeLabel} *`}
                                    </label>
                                    <TextInput
                                        required
                                        value={state.formCode}
                                        onChange={(v: string) => setState({ formCode: v })}
                                        placeholder={
                                            state.activeCategory === 'institutions' ? 'e.g. KAHE' : 'Enter code...'
                                        }
                                    />
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>
                                        {state.activeCategory === 'institutions'
                                            ? 'Institution Name *'
                                            : `${activeConfig.nameLabel} *`}
                                    </label>
                                    <TextInput
                                        required
                                        value={state.formName}
                                        onChange={(v: string) => setState({ formName: v })}
                                        placeholder={
                                            state.activeCategory === 'institutions'
                                                ? 'Full institution name'
                                                : `Enter ${activeConfig.nameLabel.toLowerCase()}...`
                                        }
                                    />
                                </div>
                                <div>
                                    <label className={MODAL_LABEL_CLASS}>
                                        {activeConfig.col3Label}
                                    </label>
                                    <TextInput
                                        value={state.formCol3}
                                        onChange={(v: string) => setState({ formCol3: v })}
                                        placeholder={
                                            state.activeCategory === 'institutions'
                                                ? 'Coimbatore'
                                                : `Enter ${activeConfig.col3Label.toLowerCase()}...`
                                        }
                                    />
                                </div>
                            </>
                        )}

                        <CheckboxInput
                            checked={state.formStatus === 'Active'}
                            onChange={(checked) =>
                                setState({ formStatus: checked ? 'Active' : 'Inactive' })
                            }
                            label="Active in CRM dropdowns"
                        />

                        <div className="flex justify-end gap-2.5 border-t border-gray-100 pt-4 dark:border-gray-800">
                            <button
                                type="button"
                                className="btn-modal-outline !h-9 !px-4 !text-[13px]"
                                onClick={() => setState({ isOpenFormModal: false, editingRecord: null })}
                            >
                                Cancel
                            </button>
                            <button type="submit" className="btn-modal-solid !h-9 !px-4 !text-[13px]">
                                <CheckCircle2 className="h-4 w-4" />
                                <span>{state.editingRecord ? 'Save Changes' : 'Add Record'}</span>
                            </button>
                        </div>
                    </form>
                    );
                }}
            />
        </div>
    );
};

export default MastersPage;
