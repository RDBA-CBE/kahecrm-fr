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
    // CITIES
    // =========================================================================
    city_list: (page?: any, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (body?.pagination === false) params.append('pagination', 'false');
            if (body?.search && String(body.search).trim()) params.append('search', String(body.search).trim());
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
};

export default masters;
