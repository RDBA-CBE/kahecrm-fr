import { useEffect } from 'react';
import { useRouter } from 'next/router';
import BlankLayout from '@/components/Layouts/BlankLayout';

const DeleteAccountRedirect = () => {
    const router = useRouter();

    useEffect(() => {
        router.replace('/account-delete');
    }, [router]);

    return null;
};

DeleteAccountRedirect.getLayout = (page: React.ReactElement) => {
    return <BlankLayout>{page}</BlankLayout>;
};

export default DeleteAccountRedirect;
