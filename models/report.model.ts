import instance from '@/utils/axios.utils';

const report = {
    reports: (body?: Record<string, any>) => {
        let promise = new Promise((resolve, reject) => {
            let url = `reports/dashboard`;
            const params: string[] = [];

            if (body?.user_id) params.push(`user_id=${encodeURIComponent(body.user_id)}`);
            if (body?.team == "Yes") params.push(`team=${encodeURIComponent(true)}`);
            if (body?.date_preset) params.push(`date_preset=${encodeURIComponent(body.date_preset)}`);
            if (body?.date_from) params.push(`date_from=${encodeURIComponent(body.date_from)}`);
            if (body?.date_to) params.push(`date_to=${encodeURIComponent(body.date_to)}`);
            if (body?.academic_year_id) params.push(`academic_year_id=${encodeURIComponent(body.academic_year_id)}`);
            if (body?.academic_year) params.push(`academic_year=${encodeURIComponent(body.academic_year)}`);
            if (body?.institution_id) params.push(`institution_id=${encodeURIComponent(body.institution_id)}`);
            if (body?.institution) params.push(`institution=${encodeURIComponent(body.institution)}`);
            if (body?.city_id) params.push(`city_id=${encodeURIComponent(body.city_id)}`);
            if (body?.city) params.push(`city=${encodeURIComponent(body.city)}`);
            if (body?.course_id) params.push(`course_id=${encodeURIComponent(body.course_id)}`);
            if (body?.stage_id) params.push(`stage_id=${encodeURIComponent(body.stage_id)}`);
            if (body?.source_id) params.push(`source_id=${encodeURIComponent(body.source_id)}`);
            if (body?.staff_id) params.push(`staff_id=${encodeURIComponent(body.staff_id)}`);

            if (params.length > 0) {
                url += `?${params.join('&')}`;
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
