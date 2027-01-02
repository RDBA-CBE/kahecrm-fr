import instance from '@/utils/axios.utils';

const contacts = {
    list: (page: any = 1, body?: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `contacts?page=${page}`;

            if (body?.page_size) {
                url += `&page_size=${encodeURIComponent(body.page_size)}`;
            }
            if (body?.pagination !== undefined) {
                url += `&pagination=${encodeURIComponent(body.pagination)}`;
            }
            if (body?.academic_year) {
                url += `&academic_year=${encodeURIComponent(body.academic_year)}`;
            }
            if (body?.search) {
                url += `&search=${encodeURIComponent(body.search)}`;
            }
            if (body?.quick_tab) {
                url += `&quick_tab=${encodeURIComponent(body.quick_tab)}`;
            }
            if (body?.outreach_filter) {
                url += `&outreach_filter=${encodeURIComponent(body.outreach_filter)}`;
            }
            if (body?.assignment_bucket) {
                url += `&assignment_bucket=${encodeURIComponent(body.assignment_bucket)}`;
            }
            if (body?.followup_tab) {
                url += `&followup_tab=${encodeURIComponent(body.followup_tab)}`;
            }
          
            if (body?.state_id) {
                url += `&state_id=${encodeURIComponent(body.state_id)}`;
            }
          
            if (body?.district_id) {
                url += `&district_id=${encodeURIComponent(body.district_id)}`;
            }
          
            if (body?.city_id) {
                url += `&city_id=${encodeURIComponent(body.city_id)}`;
            }
            if (body?.institution) {
                url += `&institution=${encodeURIComponent(body.institution)}`;
            }
            if (body?.course) {
                url += `&course=${encodeURIComponent(body.course)}`;
            }
            if (body?.qualification_level) {
                url += `&qualification_level=${encodeURIComponent(body.qualification_level)}`;
            }
            if (body?.stage) {
                url += `&stage=${encodeURIComponent(body.stage)}`;
            }
            if (body?.stage_id) {
                url += `&stage_id=${encodeURIComponent(body.stage_id)}`;
            }
            if (body?.admission_stage_id) {
                url += `&admission_stage_id=${encodeURIComponent(body.admission_stage_id)}`;
            }
            if (body?.assigned_to_id) {
                url += `&assigned_to_id=${encodeURIComponent(body.assigned_to_id)}`;
            }
            if (body?.own) {
                url += `&own=${encodeURIComponent(body.own)}`;
            }
            if (body?.team) {
                url += `&team=${encodeURIComponent(body.team)}`;
            }
            if (body?.team_filter_mode) {
                url += `&team_filter_mode=${encodeURIComponent(body.team_filter_mode)}`;
            }
            if (body?.staff_id) {
                url += `&staff_id=${encodeURIComponent(body.staff_id)}`;
            }
            if (body?.role) {
                url += `&staff_role=${encodeURIComponent(body.role)}`;
            }
            if (body?.follow_up_status) {
                url += `&follow_up_status=${encodeURIComponent(body.follow_up_status)}`;
            }
            if (body?.counselling_status) {
                url += `&counselling_status=${encodeURIComponent(body.counselling_status)}`;
            }
            if (body?.call_outcome) {
                url += `&call_outcome=${encodeURIComponent(body.call_outcome)}`;
            }
            if (body?.stage_status_id) {
                url += `&stage_status_id=${encodeURIComponent(body.stage_status_id)}`;
            }
            if (body?.source) {
                url += `&source=${encodeURIComponent(body.source)}`;
            }
            if (body?.whatsapp_eligible) {
                url += `&whatsapp_eligible=${encodeURIComponent(body.whatsapp_eligible)}`;
            }
            if (body?.date_field) {
                url += `&date_field=${encodeURIComponent(body.date_field)}`;
            }
            if (body?.date_preset) {
                url += `&date_preset=${encodeURIComponent(body.date_preset)}`;
            }
            if (body?.date_from) {
                url += `&date_from=${encodeURIComponent(body.date_from)}`;
            }
            if (body?.date_to) {
                url += `&date_to=${encodeURIComponent(body.date_to)}`;
            }
            if (body?.from_allocation_date) {
                url += `&from_allocation_date=${encodeURIComponent(body.from_allocation_date)}`;
            }
            if (body?.to_allocation_date) {
                url += `&to_allocation_date=${encodeURIComponent(body.to_allocation_date)}`;
            }
            if (body?.from_appointment_scheduled_date) {
                url += `&from_appointment_scheduled_date=${encodeURIComponent(body.from_appointment_scheduled_date)}`;
            }
            if (body?.to_appointment_scheduled_date) {
                url += `&to_appointment_scheduled_date=${encodeURIComponent(body.to_appointment_scheduled_date)}`;
            }
            if (body?.from_follow_up_scheduled_date) {
                url += `&from_follow_up_scheduled_date=${encodeURIComponent(body.from_follow_up_scheduled_date)}`;
            }
            if (body?.to_follow_up_scheduled_date) {
                url += `&to_follow_up_scheduled_date=${encodeURIComponent(body.to_follow_up_scheduled_date)}`;
            }
            if (body?.sort) {
                url += `&sort=${encodeURIComponent(body.sort)}`;
            }
            if (body?.sort_field) {
                url += `&sort_field=${encodeURIComponent(body.sort_field)}`;
            }
            if (body?.sort_dir) {
                url += `&sort_dir=${encodeURIComponent(body.sort_dir)}`;
            }
            if (body?.counsellor_id){
                url += `&counsellor_id=${encodeURIComponent(body.counsellor_id)}`;
            }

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

    counts: (body?: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `contacts/counts`;
            const params: string[] = [];

            if (body?.academic_year) params.push(`academic_year=${encodeURIComponent(body.academic_year)}`);
            if (body?.search) params.push(`search=${encodeURIComponent(body.search)}`);
            if (body?.quick_tab) params.push(`quick_tab=${encodeURIComponent(body.quick_tab)}`);
            if (body?.outreach_filter) params.push(`outreach_filter=${encodeURIComponent(body.outreach_filter)}`);
            if (body?.assignment_bucket) params.push(`assignment_bucket=${encodeURIComponent(body.assignment_bucket)}`);
            if (body?.followup_tab) params.push(`followup_tab=${encodeURIComponent(body.followup_tab)}`);
            if (body?.state) params.push(`state=${encodeURIComponent(body.state)}`);
            if (body?.state_id) params.push(`state_id=${encodeURIComponent(body.state_id)}`);
            if (body?.district) params.push(`district=${encodeURIComponent(body.district)}`);
            if (body?.district_id) params.push(`district_id=${encodeURIComponent(body.district_id)}`);
            if (body?.city) params.push(`city=${encodeURIComponent(body.city)}`);
            if (body?.city_id) params.push(`city_id=${encodeURIComponent(body.city_id)}`);
            if (body?.institution) params.push(`institution=${encodeURIComponent(body.institution)}`);
            if (body?.course) params.push(`course=${encodeURIComponent(body.course)}`);
            if (body?.qualification_level) params.push(`qualification_level=${encodeURIComponent(body.qualification_level)}`);
            if (body?.stage) params.push(`stage=${encodeURIComponent(body.stage)}`);
            if (body?.stage_id) params.push(`stage_id=${encodeURIComponent(body.stage_id)}`);
            if (body?.admission_stage_id) params.push(`admission_stage_id=${encodeURIComponent(body.admission_stage_id)}`);
            if (body?.counsellor_id) params.push(`counsellor_id=${encodeURIComponent(body.counsellor_id)}`);
            if (body?.assigned_to_id) params.push(`assigned_to_id=${encodeURIComponent(body.assigned_to_id)}`);
            if (body?.own) params.push(`own=${encodeURIComponent(body.own)}`);
            if (body?.team) params.push(`team=${encodeURIComponent(body.team)}`);
            if (body?.team_filter_mode) params.push(`team_filter_mode=${encodeURIComponent(body.team_filter_mode)}`);
            if (body?.staff_id) params.push(`staff_id=${encodeURIComponent(body.staff_id)}`);
            if (body?.role) params.push(`staff_role=${encodeURIComponent(body.role)}`);
            if (body?.follow_up_status) params.push(`follow_up_status=${encodeURIComponent(body.follow_up_status)}`);
            if (body?.counselling_status) params.push(`counselling_status=${encodeURIComponent(body.counselling_status)}`);
            if (body?.call_outcome) params.push(`call_outcome=${encodeURIComponent(body.call_outcome)}`);
            if (body?.stage_status_id) params.push(`stage_status_id=${encodeURIComponent(body.stage_status_id)}`);
            if (body?.source) params.push(`source=${encodeURIComponent(body.source)}`);
            if (body?.whatsapp_eligible) params.push(`whatsapp_eligible=${encodeURIComponent(body.whatsapp_eligible)}`);
            if (body?.date_field) params.push(`date_field=${encodeURIComponent(body.date_field)}`);
            if (body?.date_preset) params.push(`date_preset=${encodeURIComponent(body.date_preset)}`);
            if (body?.date_from) params.push(`date_from=${encodeURIComponent(body.date_from)}`);
            if (body?.date_to) params.push(`date_to=${encodeURIComponent(body.date_to)}`);
            if (body?.from_allocation_date) {
                params.push(`from_allocation_date=${encodeURIComponent(body.from_allocation_date)}`);
            }
            if (body?.to_allocation_date) {
                params.push(`to_allocation_date=${encodeURIComponent(body.to_allocation_date)}`);
            }
            if (body?.from_appointment_scheduled_date) {
                params.push(
                    `from_appointment_scheduled_date=${encodeURIComponent(body.from_appointment_scheduled_date)}`
                );
            }
            if (body?.to_appointment_scheduled_date) {
                params.push(
                    `to_appointment_scheduled_date=${encodeURIComponent(body.to_appointment_scheduled_date)}`
                );
            }
            if (body?.from_follow_up_scheduled_date) {
                params.push(
                    `from_follow_up_scheduled_date=${encodeURIComponent(body.from_follow_up_scheduled_date)}`
                );
            }
            if (body?.to_follow_up_scheduled_date) {
                params.push(
                    `to_follow_up_scheduled_date=${encodeURIComponent(body.to_follow_up_scheduled_date)}`
                );
            }

            if (params.length) url += `?${params.join('&')}`;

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

    create: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `contacts`;
            instance()
                .post(url, data)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    if (error.response?.data) {
                        // Keep full body so sibling / validation payloads remain available.
                        reject(error.response.data);
                    } else {
                        reject(error);
                    }
                });
        });
        return promise;
    },

    update: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `contacts/${id}`;
            instance()
                .patch(url, data)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    if (error.response?.data) {
                        // Keep full body so sibling / validation payloads remain available.
                        reject(error.response.data);
                    } else {
                        reject(error);
                    }
                });
        });
        return promise;
    },

    /** POST /contacts/assign-bulk — assign or unassign multiple contacts */
    assignBulk: (data: {
        contactIds: Array<string | number>;
        assigneeId: string | number | null;
        note?: string;
    }) => {
        let promise = new Promise((resolve, reject) => {
            let url = `contacts/assign-bulk`;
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

    delete: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `contacts/${id}`;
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

    details: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `contacts/${id}`;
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

    upload_document: (data: FormData | Record<string, any>) => {
        let promise = new Promise((resolve, reject) => {
            let url = `student-documents`;
            const isForm = typeof FormData !== 'undefined' && data instanceof FormData;
            instance()
                .post(url, data, isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined)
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

    delete_document: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `student-documents/${id}`;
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

    stage_histories: (contactId: string | number, body?: { pagination?: boolean | string }) => {
        let promise = new Promise((resolve, reject) => {
            let url = `stage-histories?contact_id=${encodeURIComponent(String(contactId))}`;
            if (body?.pagination !== undefined) {
                url += `&pagination=${encodeURIComponent(String(body.pagination))}`;
            } else {
                url += `&pagination=false`;
            }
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

    update_stage: (id: string | number, data: Record<string, any>) => {
        let promise = new Promise((resolve, reject) => {
            let url = `contacts/${id}/stage`;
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

    call_log: (id: string | number, data: Record<string, any>) => {
        let promise = new Promise((resolve, reject) => {
            let url = `contacts/${id}/call-log`;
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

    student_activities: (data: { contactId: string | number; action: string; remarks: string }) => {
        let promise = new Promise((resolve, reject) => {
            let url = `student-activities`;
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

    student_activities_list: (contactId: string | number, body?: { pagination?: boolean | string }) => {
        let promise = new Promise((resolve, reject) => {
            let url = `student-activities?contact_id=${encodeURIComponent(String(contactId))}`;
            if (body?.pagination !== undefined) {
                url += `&pagination=${encodeURIComponent(String(body.pagination))}`;
            } else {
                url += `&pagination=false`;
            }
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

    call_sessions: (contactId: string | number, body?: { pagination?: boolean | string }) => {
        let promise = new Promise((resolve, reject) => {
            let url = `call-sessions?contact_id=${encodeURIComponent(String(contactId))}`;
            if (body?.pagination !== undefined) {
                url += `&pagination=${encodeURIComponent(String(body.pagination))}`;
            } else {
                url += `&pagination=false`;
            }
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

    counselling_histories: (contactId: string | number, body?: { pagination?: boolean | string }) => {
        let promise = new Promise((resolve, reject) => {
            let url = `counselling-histories?contact_id=${encodeURIComponent(String(contactId))}`;
            if (body?.pagination !== undefined) {
                url += `&pagination=${encodeURIComponent(String(body.pagination))}`;
            } else {
                url += `&pagination=false`;
            }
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

    counselling_appointments_list: (
        contactId: string | number,
        body?: {
            pagination?: boolean | string;
            page_size?: number;
            counsellor_id?: string | number;
            team_filter_mode?: string;
            own?: boolean;
            search?: string;
            institution?: string | number;
            from_appointment_scheduled_date?: string;
            to_appointment_scheduled_date?: string;
        },
        page?: any
    ) => {
        let promise = new Promise((resolve, reject) => {
            let url = `counselling-appointments?page=${page}&sort_dir=desc`;

            if (contactId) {
                url += `&contact_id=${encodeURIComponent(String(contactId))}`;
            }

            if (body?.pagination !== undefined) {
                url += `&pagination=${encodeURIComponent(String(body.pagination))}`;
            } 
            if (body?.pagination === undefined) {
                url += `&pagination=false`;
            }
            if (body?.page_size) {
                url += `&page_size=${encodeURIComponent(String(body.page_size))}`;
            }
            if (body?.counsellor_id !== undefined) {
                url += `&counsellor_id=${encodeURIComponent(String(body.counsellor_id))}`;
            }
            if (body?.team_filter_mode) {
                url += `&team_filter_mode=${encodeURIComponent(String(body.team_filter_mode))}`;
            }
            if (body?.own !== undefined) {
                url += `&own=${encodeURIComponent(String(body.own))}`;
            }
            if (body?.search) {
                url += `&search=${encodeURIComponent(String(body.search))}`;
            }
            if (body?.institution !== undefined && body?.institution !== null && body?.institution !== '') {
                url += `&institution=${encodeURIComponent(String(body.institution))}`;
            }
            if (body?.from_appointment_scheduled_date) {
                url += `&from_appointment_scheduled_date=${encodeURIComponent(String(body.from_appointment_scheduled_date))}`;
            }
            if (body?.to_appointment_scheduled_date) {
                url += `&to_appointment_scheduled_date=${encodeURIComponent(String(body.to_appointment_scheduled_date))}`;
            }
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

    counselling_appointments: (data: {
        contactId: string | number;
        date: string;
        time: string;
        mode: string;
        counsellorId: string | number;
        status: string;
        notes?: string;
    }) => {
        let promise = new Promise((resolve, reject) => {
            let url = `counselling-appointments`;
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

    call_entries: (params?: {
        page?: number;
        pageSize?: number;
        search?: string;
        date_preset?: string | null;
        date_from?: string | null;
        date_to?: string | null;
        staff_id?: string | number | null;
        team?: boolean | null;
        staff_role?: string | null;
    }) => {
        let promise = new Promise((resolve, reject) => {
            const query = new URLSearchParams();
            if (params?.page) query.append('page', String(params.page));
            if (params?.pageSize) query.append('pageSize', String(params.pageSize));
            if (params?.search && String(params.search).trim()) {
                query.append('search', String(params.search).trim());
            }
            if (params?.date_preset) query.append('date_preset', String(params.date_preset));
            if (params?.date_from) query.append('date_from', String(params.date_from));
            if (params?.date_to) query.append('date_to', String(params.date_to));
            if (params?.staff_id != null && String(params.staff_id).trim() !== '') {
                query.append('staff_id', String(params.staff_id));
            }
            if (params?.team !== undefined && params?.team !== null) {
                query.append('team', String(params.team));
            }
            if (params?.staff_role && String(params.staff_role).trim() !== '') {
                query.append('staff_role', String(params.staff_role).trim());
            }
            const qs = query.toString();
            const url = qs ? `contact-counts?sort_dir=desc&${qs}` : `contact-counts?sort_dir=desc`;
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

    contact_count_detail: (contactId: string | number) => {
        let promise = new Promise((resolve, reject) => {
            const url = `contact-counts/${encodeURIComponent(String(contactId))}`;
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

export default contacts;