import instance from '@/utils/axios.utils';

const whatsapp = {
    // =========================================================================
    // INSTITUTIONS
    // =========================================================================
    whatsapp_contact_list: (
        page?: any,
        mode?: 'permitted' | 'unread' | string,
        date_preset?: 'all' | 'today' | 'this_week' | 'this_month' | 'this_year' | string,
        search?: string,
        staff_id?: string | number | null,
        team?: boolean | null,
        staff_role?: string | null
    ) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (mode) params.append('mode', String(mode));
            params.append('pagination', 'false');
            if (date_preset) params.append('date_preset', String(date_preset));
            if (search && String(search).trim()) params.append('search', String(search).trim());
            if (staff_id != null && String(staff_id).trim() !== '') {
                params.append('staff_id', String(staff_id));
            }
            if (team !== undefined && team !== null) {
                params.append('team', String(team));
            }
            if (staff_role && String(staff_role).trim() !== '') {
                params.append('staff_role', String(staff_role).trim());
            }
            const query = params.toString();
            let url = query ? `whatsapp/chats?${query}` : `whatsapp/chats`;
            instance()
                .get(url)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    if (error.response) {
                        reject(error.response.data?.error || error.response.data?.message || error.response.data);
                    } else {
                        reject(error);
                    }
                });
        });
        return promise;
    },

    message_list: (
        contact_id: any,
        options?: { page?: number; pageSize?: number; pagination?: boolean }
    ) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (contact_id != null && contact_id !== '') {
                params.append('contact_id', String(contact_id));
            }
            if (options?.page != null || options?.pagination === true) {
                params.append('pagination', 'true');
                if (options?.page) params.append('page', String(options.page));
                if (options?.pageSize) params.append('pageSize', String(options.pageSize));
            } else {
                params.append('pagination', 'false');
            }
            let url = `whatsapp/messages?${params.toString()}`;
            instance()
                .get(url)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    if (error.response) {
                        reject(error.response.data?.error || error.response.data?.message || error.response.data);
                    } else {
                        reject(error);
                    }
                });
        });
        return promise;
    },

    sent_message_list: (options?: {
        direction?: 'outgoing' | 'incoming' | string;
        delivery_status?: 'failed' | 'sent' | 'delivered' | 'read' | 'replied' | string;
        date_preset?: string | null;
        date_from?: string | null;
        date_to?: string | null;
        search?: string;
        pagination?: boolean;
        page?: number;
        pageSize?: number;
        staff_id?: string | number | null;
        team?: boolean | null;
        staff_role?: string | null;
    }) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (options?.direction) params.append('direction', String(options.direction));
            if (options?.delivery_status) params.append('delivery_status', String(options.delivery_status));
            if (options?.date_preset) params.append('date_preset', String(options.date_preset));
            if (options?.date_from) params.append('date_from', String(options.date_from));
            if (options?.date_to) params.append('date_to', String(options.date_to));
            if (options?.search && String(options.search).trim()) {
                params.append('search', String(options.search).trim());
            }
            if (options?.pagination !== undefined) {
                params.append('pagination', String(options.pagination));
            }
            if (options?.page != null) params.append('page', String(options.page));
            if (options?.pageSize != null) params.append('pageSize', String(options.pageSize));
            if (options?.staff_id != null && String(options.staff_id).trim() !== '') {
                params.append('staff_id', String(options.staff_id));
            }
            if (options?.team !== undefined && options?.team !== null) {
                params.append('team', String(options.team));
            }
            if (options?.staff_role && String(options.staff_role).trim() !== '') {
                params.append('staff_role', String(options.staff_role).trim());
            }
            const url = `whatsapp/messages?${params.toString()}`;
            instance()
                .get(url)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    if (error.response) {
                        reject(error.response.data?.error || error.response.data?.message || error.response.data);
                    } else {
                        reject(error);
                    }
                });
        });
        return promise;
    },

    template_list: (page?: any, search?: string, attachmentType?: string) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            params.append('pagination', 'false');
            params.append('sync', 'true');
            if (page) params.append('page', String(page));
            if (search && String(search).trim()) params.append('search', String(search).trim());
            if (attachmentType && String(attachmentType).trim()) {
                params.append('attachment_type', String(attachmentType).trim());
            }
            let url = `whatsapp-templates?${params.toString()}`;
            instance()
                .get(url)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    if (error.response) {
                        reject(error.response.data?.error || error.response.data?.message || error.response.data);
                    } else {
                        reject(error);
                    }
                });
        });
        return promise;
    },

    send_msg: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `whatsapp/messages/send`;
            let payload = data;
            if (typeof FormData !== 'undefined' && data instanceof FormData) {
                if (!data.has('isBot')) data.append('isBot', 'false');
                if (!data.has('assigneeEmail')) data.append('assigneeEmail', 'subbu@karpagam.com');
            } else if (data && typeof data === 'object') {
                payload = {
                    isBot: false,
                    assigneeEmail: 'subbu@karpagam.com',
                    ...data,
                };
            }
            instance()
                .post(url, payload)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    if (error.response) {
                        reject(error.response.data?.error || error.response.data?.message || error.response.data);
                    } else {
                        reject(error);
                    }
                });
        });
        return promise;
    },

    read_msg: (contact_id: any) => {
        console.log(contact_id);
        let promise = new Promise((resolve, reject) => {
            let url = `whatsapp/messages/chats/${contact_id}/read`;
            instance()
                .patch(url)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    if (error.response) {
                        reject(error.response.data?.error || error.response.data?.message || error.response.data);
                    } else {
                        reject(error);
                    }
                });
        });
        return promise;
    },

    
};

export default whatsapp;
