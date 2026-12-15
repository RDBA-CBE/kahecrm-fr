import instance from '@/utils/axios.utils';
import axios from 'axios';

const auth = {
    userDetails: () => {
        const user = typeof window !== 'undefined' ? window.localStorage.getItem('crmUser') : null;
        if (!user) {
            throw new Error('Current user details are unavailable');
        }
        return JSON.parse(user);
    },

    login: (data: any) => {
        let promise = new Promise((resolve, reject) => {
            const url = `auth/login`;
            instance()
                .post(url, data)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    console.log('Login error: ', error);
                    if (error.response) {
                        reject(error.response.data?.error || error.response.data?.detail || error.response.data?.message || error.response.data || error);
                    } else {
                        reject(error);
                    }
                });
        });
        return promise;
    },
    


    logOut: (data) => {
        let promise = new Promise((resolve, reject) => {
            let url = `logout/`;
            instance()
                .post(url, data)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    console.log('errorsss: ', error);
                    if (error.response) {
                        reject(error.response.data?.error || error.response.data?.detail || error.response.data || error);
                    } else {
                        reject(error);
                    }
                });
        });
        return promise;
    },
};

export default auth;
