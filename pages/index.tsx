import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import { Loader2 } from 'lucide-react';
import { PrivateRouter } from '@/utils/imports.utils';

const getStoredRole = (): string => {
    try {
        const directRole = localStorage.getItem('crmRole') || localStorage.getItem('role');
        if (directRole) return directRole.trim().toLowerCase();

        const rawUser = localStorage.getItem('crmUser');
        if (rawUser) {
            const parsed = JSON.parse(rawUser);
            return String(parsed?.role || '').trim().toLowerCase();
        }
    } catch {
        // Fallback to admin dashboard
    }
    return 'admin';
};

function IndexPage() {
    const router = useRouter();

    useEffect(() => {
        const role = getStoredRole();
        if (role === 'counsellor') {
            router.replace('/counsellor/dashboard');
        } else if (role === 'telecaller') {
            router.replace('/telecaller/dashboard');
        } else {
            router.replace('/own_dashboard');
        }
    }, [router]);

    return (
        <div className="main-page flex min-h-[60vh] items-center justify-center">
            <div className="flex items-center gap-2 text-sm font-medium text-secondary">
                <Loader2 className="h-5 w-5 animate-spin text-[#39854a]" />
                <span>Redirecting to your dashboard...</span>
            </div>
        </div>
    );
}

export default PrivateRouter(IndexPage);
