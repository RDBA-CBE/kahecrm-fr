import React from 'react';
import { PrivateRouter } from '@/utils/imports.utils';
import NotificationsWorkspace from '@/components/KAHE/NotificationsWorkspace';

const CounsellorNotificationsPage = () => {
    return <NotificationsWorkspace mode="counsellor" />;
};

export default PrivateRouter(CounsellorNotificationsPage);
