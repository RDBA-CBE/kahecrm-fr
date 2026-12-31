import instance from '@/utils/axios.utils';

export type EmailDatePreset = 'all' | 'today' | 'this_week' | 'this_month' | 'this_year' | 'custom';

const appendDateFilters = (
    params: URLSearchParams,
    datePreset?: EmailDatePreset | string | null,
    dateFrom?: string | null,
    dateTo?: string | null
) => {
    const preset = datePreset ? String(datePreset) : 'all';
    params.append('date_preset', preset);
    if (preset === 'custom') {
        if (dateFrom) params.append('date_from', String(dateFrom));
        if (dateTo) params.append('date_to', String(dateTo));
    }
};

const email = {
    email_list: (
        folder?: 'inbox' | 'sent' | string | null,
        page?: number,
        pageSize?: number,
        search?: string,
        datePreset?: EmailDatePreset | string | null,
        dateFrom?: string | null,
        dateTo?: string | null,
        contactId?: string | number | null,
        staffId?: string | number | null,
        team?: boolean | null,
        staffRole?: string | null
    ) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (folder) params.append('folder', String(folder));
            if (page) params.append('page', String(page));
            if (pageSize) params.append('pageSize', String(pageSize));
            if (search && String(search).trim()) params.append('search', String(search).trim());
            if (contactId != null && contactId !== '') params.append('contact_id', String(contactId));
            if (staffId != null && String(staffId).trim() !== '') params.append('staff_id', String(staffId));
            if (team !== undefined && team !== null) params.append('team', String(team));
            if (staffRole && String(staffRole).trim() !== '') params.append('staff_role', String(staffRole).trim());
            appendDateFilters(params, datePreset, dateFrom, dateTo);
            const query = params.toString();
            const url = query ? `emails?${query}` : `emails`;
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

    email_read: (email_id: any) => {
        let promise = new Promise((resolve, reject) => {
            const url = `emails/${email_id}/read`;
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

    email_drafts: (
        page?: number,
        pageSize?: number,
        search?: string,
        datePreset?: EmailDatePreset | string | null,
        dateFrom?: string | null,
        dateTo?: string | null,
        contactId?: string | number | null
    ) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (pageSize) params.append('pageSize', String(pageSize));
            if (search && String(search).trim()) params.append('search', String(search).trim());
            if (contactId != null && contactId !== '') params.append('contact_id', String(contactId));
            appendDateFilters(params, datePreset, dateFrom, dateTo);
            const query = params.toString();
            const url = query ? `email-drafts?${query}` : `email-drafts`;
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

    add_email_drafts: (data?: any, files?: File[]) => {
        let promise = new Promise((resolve, reject) => {
            const url = `email-drafts`;
            const hasFiles = Array.isArray(files) && files.length > 0;

            const request = hasFiles
                ? (() => {
                      const formData = new FormData();
                      Object.keys(data || {}).forEach((key) => {
                          const value = data[key];
                          if (value === undefined || value === null) return;
                          formData.append(key, typeof value === 'boolean' ? String(value) : String(value));
                      });
                      files!.forEach((file) => {
                          formData.append('files', file);
                      });
                      return instance().post(url, formData, {
                          headers: { 'Content-Type': 'multipart/form-data' },
                      });
                  })()
                : instance().post(url, data);

            request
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

    update_email_drafts: (draft_id: any, data?: any, files?: File[]) => {
        let promise = new Promise((resolve, reject) => {
            const url = `email-drafts/${draft_id}`;
            const hasFiles = Array.isArray(files) && files.length > 0;

            const request = hasFiles
                ? (() => {
                      const formData = new FormData();
                      Object.keys(data || {}).forEach((key) => {
                          const value = data[key];
                          if (value === undefined || value === null) return;
                          formData.append(key, typeof value === 'boolean' ? String(value) : String(value));
                      });
                      files!.forEach((file) => {
                          formData.append('files', file);
                      });
                      return instance().patch(url, formData, {
                          headers: { 'Content-Type': 'multipart/form-data' },
                      });
                  })()
                : instance().patch(url, data);

            request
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

    send_email: (data?: any, files?: File[]) => {
        let promise = new Promise((resolve, reject) => {
            const url = `emails/send`;
            const hasFiles = Array.isArray(files) && files.length > 0;

            const request = hasFiles
                ? (() => {
                      const formData = new FormData();
                      Object.keys(data || {}).forEach((key) => {
                          const value = data[key];
                          if (value === undefined || value === null) return;
                          formData.append(key, typeof value === 'boolean' ? String(value) : String(value));
                      });
                      files!.forEach((file) => {
                          formData.append('files', file);
                      });
                      return instance().post(url, formData, {
                          headers: { 'Content-Type': 'multipart/form-data' },
                      });
                  })()
                : instance().post(url, data);

            request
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

    delete_email_drafts: (email_id: any) => {
        let promise = new Promise((resolve, reject) => {
            const url = `email-drafts/${email_id}`;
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

    email_templates: (page?: number, pageSize?: number, search?: string) => {
        let promise = new Promise((resolve, reject) => {
            const params = new URLSearchParams();
            if (page) params.append('page', String(page));
            if (pageSize) params.append('pageSize', String(pageSize));
            if (search && String(search).trim()) params.append('search', String(search).trim());
            const query = params.toString();
            const url = query ? `email-templates?${query}` : `email-templates`;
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

export default email;
