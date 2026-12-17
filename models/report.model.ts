import instance from '@/utils/axios.utils';

const report = {
    reports: (body) => {
        let promise = new Promise((resolve, reject) => {
            let url = `reports/dashboard`;
            let hasParams = false;

            if (body?.user_id) {
                url += `?user_id=${encodeURIComponent(body?.user_id)}`;
                hasParams = true;
            }

            if (body?.team == "Yes") {
                url += `${hasParams ? '&' : '?'}team=${encodeURIComponent(true)}`;
                hasParams = true;
            }
            instance()
                .get(url)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    if (error.response) {
                        reject(error.response.message);
                    } else {
                        reject(error);
                    }
                });
        });
        return promise;
    },


};

export default report;
