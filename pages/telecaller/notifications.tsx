import React from 'react';
import { PrivateRouter } from '@/utils/imports.utils';
import NotificationsWorkspace from '@/components/KAHE/NotificationsWorkspace';

const TelecallerNotificationsPage = () => {
    return <NotificationsWorkspace mode="telecaller" />;
};

export default PrivateRouter(TelecallerNotificationsPage);
