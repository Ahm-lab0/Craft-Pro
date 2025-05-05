
    // functions/src/auth.ts

    export const setUserRole = functions.auth.user().onCreate(async (user) => {
        try {
            // Set initial role in custom claims
            await adminAuth().setCustomUserClaims(user.uid, {
                role: 'free'
            });
            console.log(`Initialized default role 'free' for new user: ${user.uid}`);

            // Set email verified status (only if email is already verified on creation)
            if (user.emailVerified) {
                await adminAuth().setCustomUserClaims(user.uid, { emailVerified: true });
                console.log(`Set initial emailVerified claim for user ${user.uid}`);
            }

             const mailRef = db.collection('mail').doc();
             db.set(mailRef, {
              to: [user.email], // Ensure 'to' is an array for Trigger Email
                 template: {
                    name: "verifyEmail",
                     data: {
                      appName: "Craft Pro",
                       userName: user.displayName
                     }
                  }
                });

        } catch (error: any) {
            console.error("Error setting custom user claims:", error);
        }
    });

    export const onUserSignUp = functions.auth.user().onDelete(async (user) => {
         try {
              console.log(`Deleting all references and information regarding to the user ${user.displayName} ...`)
              await adminAuth().deleteUser(user.uid);
         } catch (error) {
               console.error(`Error deleting user  ${user.displayName}:`, error);
         }
    });
