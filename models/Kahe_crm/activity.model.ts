import instance from '@/utils/axios.utils';

const activity = {
    activity_list: (page?: number, pageSize?: number, search?: string) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (pageSize) params.append('pageSize', String(pageSize));
            if (search && String(search).trim()) params.append('search', String(search).trim());
            const query = params.toString();
            const url = query ? `audit-logs?${query}` : `audit-logs`;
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
};

export default activity;
