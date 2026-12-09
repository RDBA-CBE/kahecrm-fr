import React, { useEffect } from 'react';
import Head from 'next/head';
import { useDispatch } from 'react-redux';
import { setPageTitle } from '@/store/themeConfigSlice';
import TeleWhatsAppWorkspace from '@/components/KAHE/TeleWhatsAppWorkspace';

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
            <TeleWhatsAppWorkspace
                title="WhatsApp"
                subtitle="Academic Year AY 2026–27"
                permittedCount={13}
                currentSenderName="Priya Nair"
            />
        </>
    );
};

export default Chat;
