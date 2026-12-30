import instance from '@/utils/axios.utils';

const user = {
    userList: (page: number, body: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `users?page=${page}&status=${body?.status ?? 'Active'}`;
            if (body?.role) {
                url += `&role=${encodeURIComponent(body.role)}`;
            }

            if (body?.search) {
                url += `&search=${encodeURIComponent(body.search)}`;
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

    includeAdminuserList: (page: number, body: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `users/?page=${page}`;
            if (body?.role) {
                url += `&role=${encodeURIComponent(body.role)}`;
            }

            if (body?.search) {
                url += `&search=${encodeURIComponent(body.search)}`;
            }

            if (body?.exclude_admin == 'Yes') {
                url += `&exclude_admin=${encodeURIComponent(true)}`;
            }

             if (body?.show_admins_only == 'Yes') {
                url += `&show_admins_only=${encodeURIComponent(true)}`;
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

    updateUser: (data: any, id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `users/${id}`;
            instance()
                .patch(url, data)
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

    addUser: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = 'users';
            instance()
                .post(url, data)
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

    toggleActiveUser: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `users/${id}/toggle-active`;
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

    getUserId: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `users/${id}`;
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

    deleteUser: (id: any) => {
        let promise = new Promise((resolve, reject) => {
            let url = `users/${id}`;
            instance()
                .delete(url)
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

    uploadFile: (file: any) => {
        let promise = new Promise((resolve, reject) => {
            const formData = new FormData();
            formData.append('file', file);
            let url = '/hdd/upload_file';
            const config = {
                headers: {
                    'Content-Type': 'multipart/form-data; charset=utf-8;',
                },
            };
            instance()
                .post(url, formData, config)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    if (error.response) {
                        reject(error.response.data.message);
                    } else {
                        reject(error);
                    }
                });
        });
        return promise;
    },
};

export default user;
