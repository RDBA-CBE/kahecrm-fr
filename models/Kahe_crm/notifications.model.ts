import instance from '@/utils/axios.utils';

const notifications = {
    list: (page?: number, pageSize?: number, body?: Record<string, any>) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (pageSize) params.append('pageSize', String(pageSize));
            if (body?.search && String(body.search).trim()) {
                params.append('search', String(body.search).trim());
            }
            if (body?.category && String(body.category).trim()) {
                params.append('category', String(body.category).trim());
            }
            if (body?.type && String(body.type).trim()) {
                params.append('type', String(body.type).trim());
            }
            if (typeof body?.isRead === 'boolean') {
                params.append('isRead', String(body.isRead));
            }
            const query = params.toString();
            const url = query ? `notifications?${query}` : `notifications`;
            instance()
                .get(url)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    if (error.response) {
                        reject(
                            error.response.data?.error ||
                                error.response.data?.message ||
                                error.response.data
                        );
                    } else {
                        reject(error);
                    }
                });
        });
        return promise;
    },

    markAsRead: (id: number | string) => {
        let promise = new Promise((resolve, reject) => {
            const url = `notifications/${id}/read`;
            instance()
                .patch(url)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    if (error.response) {
                        reject(
                            error.response.data?.error ||
                                error.response.data?.message ||
                                error.response.data
                        );
                    } else {
                        reject(error);
                    }
                });
        });
        return promise;
    },
};

export default notifications;
