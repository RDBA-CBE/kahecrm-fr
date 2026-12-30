import React from 'react';
import { PrivateRouter } from '@/utils/imports.utils';
import NotificationsWorkspace from '@/components/KAHE/NotificationsWorkspace';

const NotificationsPage = () => {
    return <NotificationsWorkspace mode="admin" />;
};

export default PrivateRouter(NotificationsPage);
