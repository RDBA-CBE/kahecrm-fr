import instance from '@/utils/axios.utils';

const bulkimport = {
    

    /** POST /imports/batches/validate — parse & validate uploaded spreadsheet */
    validateBatch: (data: FormData | Record<string, any>) => {
        let promise = new Promise((resolve, reject) => {
            let url = `imports/batches/validate`;
            const isForm = typeof FormData !== 'undefined' && data instanceof FormData;
            instance()
                .post(url, data, isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    reject(error);
                });
        });
        return promise;
    },


    /** POST /imports/rows/{rowId}/review — approve sibling / skip duplicate */
    reviewRow: (rowId: string | number, data: { reviewStatus: string }) => {
        let promise = new Promise((resolve, reject) => {
            let url = `imports/rows/${rowId}/review`;
            instance()
                .patch(url, data)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    reject(error);
                });
        });
        return promise;
    },

    /** POST /imports/rows/review-bulk — bulk approve siblings / skip duplicates */
    reviewBulk: (data: { rowIds: Array<string | number>; reviewStatus: string }) => {
        let promise = new Promise((resolve, reject) => {
            let url = `imports/rows/review-bulk`;
            instance()
                .post(url, data)
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    reject(error);
                });
        });
        return promise;
    },

    /** POST /imports/batches/{batchId}/commit — finalize import (+ optional assignment) */
    commitBatch: (batchId: string | number, data?: Record<string, any> | null) => {
        let promise = new Promise((resolve, reject) => {
            let url = `imports/batches/${batchId}/commit`;
            const req =
                data == null
                    ? instance().post(url)
                    : instance().post(url, data);
            req
                .then((res) => {
                    resolve(res.data);
                })
                .catch((error) => {
                    reject(error);
                });
        });
        return promise;
    },
};

export default bulkimport;
