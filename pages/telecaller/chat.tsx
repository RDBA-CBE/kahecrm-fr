import React, { useEffect } from 'react';
import Head from 'next/head';
import { useDispatch } from 'react-redux';
import { setPageTitle } from '@/store/themeConfigSlice';
import WhatsAppWorkspace from '@/components/KAHE/WhatsAppWorkspace';
import { PrivateRouter } from '@/utils/imports.utils';

const Chat = () => {
    const dispatch = useDispatch();

    useEffect(() => {
        dispatch(setPageTitle('WhatsApp'));
    }, [dispatch]);

    return (
        <>
            <Head>
                <title>WhatsApp | Karpagam Admissions CRM</title>
            </Head>
            <WhatsAppWorkspace />
        </>
    );
};

export default PrivateRouter(Chat);
