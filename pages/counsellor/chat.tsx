import React, { useEffect } from 'react';
import Head from 'next/head';
import { useDispatch } from 'react-redux';
import { setPageTitle } from '@/store/themeConfigSlice';
import WhatsAppWorkspace from '@/components/KAHE/WhatsAppWorkspace';
import { PrivateRouter } from '@/utils/imports.utils';

const CounsellorChat = () => {
    const dispatch = useDispatch();

    useEffect(() => {
        dispatch(setPageTitle('WhatsApp'));
    }, [dispatch]);

    return (
        <>
            <Head>
                <title>WhatsApp | Counsellor CRM</title>
            </Head>
            <WhatsAppWorkspace
                title="WhatsApp"
                subtitle="Counsellor · Academic Year AY 2026–27"
                scopeLabel="My Scope"
                currentSenderName="Dr. Kavitha Rajan"
            />
        </>
    );
};

export default PrivateRouter(CounsellorChat);
