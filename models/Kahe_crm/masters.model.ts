import instance from '@/utils/axios.utils';

const masters = {
    // =========================================================================
    // INSTITUTIONS
    // =========================================================================
    institute_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/institutions?${query}` : `masters/institutions`;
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

    institute_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/institutions`;
            instance()
                .post(url, data)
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

    institute_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/institutions/${id}`;
            instance()
                .patch(url, data)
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

    institute_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/institutions/${id}`;
            instance()
                .delete(url)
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

    institute_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/institutions/${id}/toggle-active`;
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

    // =========================================================================
    // COURSES
    // =========================================================================
    course_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            const institutionId = body?.institutionId ?? body?.institution_id;
            if (institutionId !== undefined && institutionId !== null && institutionId !== '') {
                params.append('institution_id', String(institutionId));
            }
            const streamId = body?.streamId ?? body?.stream_id;
            if (streamId !== undefined && streamId !== null && streamId !== '') {
                params.append('stream_id', String(streamId));
            }
            const degreeLevelId = body?.degreeLevelId ?? body?.degree_level_id;
            if (degreeLevelId !== undefined && degreeLevelId !== null && degreeLevelId !== '') {
                params.append('degree_level_id', String(degreeLevelId));
            }
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/courses?${query}` : `masters/courses`;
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

    course_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/courses`;
            instance()
                .post(url, data)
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

    course_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/courses/${id}`;
            instance()
                .patch(url, data)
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

    course_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/courses/${id}`;
            instance()
                .delete(url)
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

    course_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/courses/${id}`;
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

    course_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/courses/${id}/toggle-active`;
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

    // =========================================================================
    // STREAMS
    // =========================================================================
    stream_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            const institutionId = body?.institutionId ?? body?.institution_id;
            if (institutionId !== undefined && institutionId !== null && institutionId !== '') {
                params.append('institution_id', String(institutionId));
            }
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/streams?${query}` : `masters/streams`;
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

    stream_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/streams`;
            instance()
                .post(url, data)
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

    stream_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/streams/${id}`;
            instance()
                .patch(url, data)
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

    stream_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/streams/${id}`;
            instance()
                .delete(url)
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

    stream_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/streams/${id}`;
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

    stream_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/streams/${id}/toggle-active`;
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

    // =========================================================================
    // DEGREE LEVELS
    // =========================================================================
    degree_level_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            const streamId = body?.streamId ?? body?.stream_id;
            if (streamId !== undefined && streamId !== null && streamId !== '') {
                params.append('stream_id', String(streamId));
            }
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/degree-levels?${query}` : `masters/degree-levels`;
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

    degree_level_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/degree-levels`;
            instance()
                .post(url, data)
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

    degree_level_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/degree-levels/${id}`;
            instance()
                .patch(url, data)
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

    degree_level_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/degree-levels/${id}`;
            instance()
                .delete(url)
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

    degree_level_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/degree-levels/${id}`;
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

    degree_level_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/degree-levels/${id}/toggle-active`;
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

    // =========================================================================
    // SPECIALIZATIONS
    // =========================================================================
    specialization_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            const institutionId = body?.institutionId ?? body?.institution_id;
            if (institutionId !== undefined && institutionId !== null && institutionId !== '') {
                params.append('institution_id', String(institutionId));
            }
            const streamId = body?.streamId ?? body?.stream_id;
            if (streamId !== undefined && streamId !== null && streamId !== '') {
                params.append('stream_id', String(streamId));
            }
            const degreeLevelId = body?.degreeLevelId ?? body?.degree_level_id;
            if (degreeLevelId !== undefined && degreeLevelId !== null && degreeLevelId !== '') {
                params.append('degree_level_id', String(degreeLevelId));
            }
            const courseId = body?.courseId ?? body?.course_id;
            if (courseId !== undefined && courseId !== null && courseId !== '') {
                params.append('course_id', String(courseId));
            }
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/specializations?${query}` : `masters/specializations`;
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

    specialization_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/specializations`;
            instance()
                .post(url, data)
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

    specialization_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/specializations/${id}`;
            instance()
                .patch(url, data)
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

    specialization_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/specializations/${id}`;
            instance()
                .delete(url)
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

    specialization_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/specializations/${id}`;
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

    specialization_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/specializations/${id}/toggle-active`;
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

    // =========================================================================
    // QUALIFICATIONS
    // =========================================================================
    qualification_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            if (body?.level) params.append('level', String(body.level));
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/qualifications?${query}` : `masters/qualifications`;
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

    qualification_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/qualifications`;
            instance()
                .post(url, data)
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

    qualification_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/qualifications/${id}`;
            instance()
                .patch(url, data)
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

    qualification_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/qualifications/${id}`;
            instance()
                .delete(url)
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

    qualification_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/qualifications/${id}`;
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

    qualification_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/qualifications/${id}/toggle-active`;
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

    // =========================================================================
    // ACADEMIC YEARS
    // =========================================================================
    academic_year_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            if (body?.isCurrent !== undefined && body?.isCurrent !== null && body?.isCurrent !== '') {
                params.append('isCurrent', String(body.isCurrent));
            }
            if (body?.is_current){
                params.append('is_current', String(body.true));

            }
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/academic-years?${query}` : `masters/academic-years`;
    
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

    academic_year_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/academic-years`;
            instance()
                .post(url, data)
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

    academic_year_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/academic-years/${id}`;
            instance()
                .patch(url, data)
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

    academic_year_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/academic-years/${id}`;
            instance()
                .delete(url)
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

    academic_year_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/academic-years/${id}`;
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

    academic_year_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/academic-years/${id}/toggle-active`;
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

    // =========================================================================
    // COUNTRIES
    // =========================================================================
    country_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/countries?${query}` : `masters/countries`;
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

    country_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/countries`;
            instance()
                .post(url, data)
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

    country_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/countries/${id}`;
            instance()
                .patch(url, data)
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

    country_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/countries/${id}`;
            instance()
                .delete(url)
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

    country_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/countries/${id}`;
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

    country_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/countries/${id}/toggle-active`;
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

    // =========================================================================
    // STATES
    // =========================================================================
    state_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            const countryId = body?.countryId ?? body?.country_id;
            if (countryId !== undefined && countryId !== null && countryId !== '') {
                params.append('country_id', String(countryId));
            }
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/states?${query}` : `masters/states`;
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

    state_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/states`;
            instance()
                .post(url, data)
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

    state_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/states/${id}`;
            instance()
                .patch(url, data)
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

    state_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/states/${id}`;
            instance()
                .delete(url)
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

    state_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/states/${id}`;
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

    state_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/states/${id}/toggle-active`;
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

    // =========================================================================
    // DISTRICTS
    // =========================================================================
    district_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            const countryId = body?.countryId ?? body?.country_id;
            if (countryId !== undefined && countryId !== null && countryId !== '') {
                params.append('country_id', String(countryId));
            }
            const stateId = body?.stateId ?? body?.state_id;
            if (stateId !== undefined && stateId !== null && stateId !== '') {
                params.append('state_id', String(stateId));
            }
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/districts?${query}` : `masters/districts`;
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

    district_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/districts`;
            instance()
                .post(url, data)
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

    district_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/districts/${id}`;
            instance()
                .patch(url, data)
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

    district_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/districts/${id}`;
            instance()
                .delete(url)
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

    district_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/districts/${id}`;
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

    district_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/districts/${id}/toggle-active`;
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

    // =========================================================================
    // CITIES
    // =========================================================================
    city_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            const countryId = body?.countryId ?? body?.country_id;
            if (countryId !== undefined && countryId !== null && countryId !== '') {
                params.append('country_id', String(countryId));
            }
            const stateId = body?.stateId ?? body?.state_id;
            if (stateId !== undefined && stateId !== null && stateId !== '') {
                params.append('state_id', String(stateId));
            }
            const districtId = body?.districtId ?? body?.district_id;
            if (districtId !== undefined && districtId !== null && districtId !== '') {
                params.append('district_id', String(districtId));
            }
            if (body?.state) params.append('state', String(body.state));
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/cities?${query}` : `masters/cities`;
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

    city_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/cities`;
            instance()
                .post(url, data)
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

    city_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/cities/${id}`;
            instance()
                .patch(url, data)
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

    city_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/cities/${id}`;
            instance()
                .delete(url)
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

    city_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/cities/${id}`;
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

    city_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/cities/${id}/toggle-active`;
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

    // =========================================================================
    // SOURCES
    // =========================================================================
    source_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            if (body?.entryType) params.append('entryType', String(body.entryType));
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/sources?${query}` : `masters/sources`;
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

    source_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/sources`;
            instance()
                .post(url, data)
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

    source_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/sources/${id}`;
            instance()
                .patch(url, data)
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

    source_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/sources/${id}`;
            instance()
                .delete(url)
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

    source_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/sources/${id}`;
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

    source_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/sources/${id}/toggle-active`;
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

    // =========================================================================
    // STAGES
    // =========================================================================
    stage_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/stages?${query}` : `masters/stages`;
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

    stage_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/stages`;
            instance()
                .post(url, data)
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

    stage_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/stages/${id}`;
            instance()
                .patch(url, data)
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

    stage_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/stages/${id}`;
            instance()
                .delete(url)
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

    stage_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/stages/${id}`;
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

    stage_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/stages/${id}/toggle-active`;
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

    // =========================================================================
    // CALL OUTCOMES
    // =========================================================================
    call_outcome_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/call-outcomes?${query}` : `masters/call-outcomes`;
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

    call_outcome_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/call-outcomes`;
            instance()
                .post(url, data)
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

    call_outcome_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/call-outcomes/${id}`;
            instance()
                .patch(url, data)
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

    call_outcome_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/call-outcomes/${id}`;
            instance()
                .delete(url)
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

    call_outcome_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/call-outcomes/${id}`;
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

    call_outcome_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/call-outcomes/${id}/toggle-active`;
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

    // =========================================================================
    // STAGE STATUSES (Call Status mapped by Admission Stage)
    // =========================================================================
    stage_status_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            const stageId = body?.stageId ?? body?.stage_id;
            if (stageId !== undefined && stageId !== null && stageId !== '') {
                params.append('stage_id', String(stageId));
            }
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/stage-statuses?${query}` : `masters/stage-statuses`;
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

    stage_status_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/stage-statuses`;
            instance()
                .post(url, data)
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

    stage_status_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/stage-statuses/${id}`;
            instance()
                .patch(url, data)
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

    stage_status_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/stage-statuses/${id}`;
            instance()
                .delete(url)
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

    stage_status_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/stage-statuses/${id}`;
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

    stage_status_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/stage-statuses/${id}/toggle-active`;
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

    // =========================================================================
    // ASSIGNMENT SETTINGS
    // =========================================================================
    assignment_setting_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            if (body?.settingType) params.append('settingType', String(body.settingType));
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/assignment-settings?${query}` : `masters/assignment-settings`;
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

    assignment_setting_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/assignment-settings`;
            instance()
                .post(url, data)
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

    assignment_setting_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/assignment-settings/${id}`;
            instance()
                .patch(url, data)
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

    assignment_setting_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/assignment-settings/${id}`;
            instance()
                .delete(url)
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

    assignment_setting_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/assignment-settings/${id}`;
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

    assignment_setting_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/assignment-settings/${id}/toggle-active`;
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

    // =========================================================================
    // WHATSAPP TEMPLATES
    // =========================================================================
    whatsapp_template_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            if (body?.category) params.append('category', String(body.category));
            if (body?.language) params.append('language', String(body.language));
            if (body?.wati_status) params.append('wati_status', String(body.wati_status));
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `whatsapp-templates?${query}` : `whatsapp-templates`;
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

    whatsapp_template_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `whatsapp-templates`;
            instance()
                .post(url, data)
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



    whatsapp_template_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `whatsapp-templates/${id}`;
            instance()
                .patch(url, data)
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

    whatsapp_template_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `whatsapp-templates/${id}`;
            instance()
                .delete(url)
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

    whatsapp_template_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `whatsapp-templates/${id}`;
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

    whatsapp_template_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `whatsapp-templates/${id}/toggle-active`;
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

    whatsapp_template_sync_wati: (data?: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `whatsapp-templates/sync-wati`;
            instance()
                .post(url, data)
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

    // =========================================================================
    // EMAIL TEMPLATES
    // =========================================================================
    email_template_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            if (body?.category) params.append('category', String(body.category));
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `email-templates?${query}` : `email-templates`;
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

    email_template_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `email-templates`;
            instance()
                .post(url, data)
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

    email_template_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `email-templates/${id}`;
            instance()
                .patch(url, data)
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

    email_template_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `email-templates/${id}`;
            instance()
                .delete(url)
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

    email_template_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `email-templates/${id}`;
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

    email_template_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `email-templates/${id}/toggle-active`;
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

    // parent group

    parent_group_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/major-groups?${query}` : `masters/major-groups`;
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

    parent_group_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/major-groups`;
            instance()
                .post(url, data)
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

    parent_group_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/major-groups/${id}`;
            instance()
                .patch(url, data)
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

    parent_group_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/major-groups/${id}`;
            instance()
                .delete(url)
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

    parent_group_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/major-groups/${id}`;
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

    parent_group_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/major-groups/${id}/toggle-active`;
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

    // School Type

    school_type_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
            if (body?.active !== undefined && body?.active !== null && body?.active !== '') {
                params.append('active', String(body.active));
            }
            const query = params.toString();
            let url = query ? `masters/school-types?${query}` : `masters/school-types`;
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

    school_type_create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/school-types`;
            instance()
                .post(url, data)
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

    school_type_update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/school-types/${id}`;
            instance()
                .patch(url, data)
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

    school_type_delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/school-types/${id}`;
            instance()
                .delete(url)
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

    school_type_details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/school-types/${id}`;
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

    school_type_toggle_active: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `masters/school-types/${id}/toggle-active`;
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

export default masters;
