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
            if (body?.role) params.push(`role=${encodeURIComponent(body.role)}`);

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

    dashboard: (body?: Record<string, any>) => {
        let promise = new Promise((resolve, reject) => {
            let url = `dashboard`;
            const params: string[] = [];

            if (body?.team == false) params.push(`team=${encodeURIComponent(body.team)}`)
            if (body?.academic_year) params.push(`academic_year=${encodeURIComponent(body.academic_year)}`);
            if (body?.academic_year_id) params.push(`academic_year_id=${encodeURIComponent(body.academic_year_id)}`);
            if (body?.country) params.push(`country=${encodeURIComponent(body.country)}`);
            if (body?.state) params.push(`state=${encodeURIComponent(body.state)}`);
            if (body?.state_id) params.push(`state_id=${encodeURIComponent(body.state_id)}`);
            if (body?.district) params.push(`district=${encodeURIComponent(body.district)}`);
            if (body?.district_id) params.push(`district_id=${encodeURIComponent(body.district_id)}`);
            if (body?.city) params.push(`city=${encodeURIComponent(body.city)}`);
            if (body?.city_id) params.push(`city_id=${encodeURIComponent(body.city_id)}`);
            if (body?.institution) params.push(`institution=${encodeURIComponent(body.institution)}`);
            if (body?.institution_id) params.push(`institution_id=${encodeURIComponent(body.institution_id)}`);
            if (body?.course) params.push(`course=${encodeURIComponent(body.course)}`);
            if (body?.course_id) params.push(`course_id=${encodeURIComponent(body.course_id)}`);
            if (body?.stage) params.push(`stage=${encodeURIComponent(body.stage)}`);
            if (body?.stage_id) params.push(`stage_id=${encodeURIComponent(body.stage_id)}`);
            if (body?.source) params.push(`source=${encodeURIComponent(body.source)}`);
            if (body?.source_id) params.push(`source_id=${encodeURIComponent(body.source_id)}`);
            if (body?.role) params.push(`role=${encodeURIComponent(body.role)}`);
            if (body?.staff_id) params.push(`staff_id=${encodeURIComponent(body.staff_id)}`);
            if (body?.user_id) params.push(`user_id=${encodeURIComponent(body.user_id)}`);
            if (body?.date_preset) params.push(`date_preset=${encodeURIComponent(body.date_preset)}`);
            if (body?.date_from) params.push(`date_from=${encodeURIComponent(body.date_from)}`);
            if (body?.date_to) params.push(`date_to=${encodeURIComponent(body.date_to)}`);
            if (body?.month) params.push(`month=${encodeURIComponent(body.month)}`);
            if (body?.week) params.push(`week=${encodeURIComponent(body.week)}`);
            if (body?.year) params.push(`year=${encodeURIComponent(body.year)}`);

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

export default report;
