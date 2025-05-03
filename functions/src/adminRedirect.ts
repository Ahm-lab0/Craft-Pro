import * as functions from "firebase-functions";

export const adminRedirect = functions.https.onRequest((request, response) => {
  console.log("adminRedirect function executed"); 
  response.redirect("/login");
});