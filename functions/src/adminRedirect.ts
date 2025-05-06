import * as functions from 'firebase-functions/v2';

export const adminRedirect = functions.https.onRequest(
    async (req, res) => {
        res.redirect(301, 'https://app.2050materials.com');
    }
);