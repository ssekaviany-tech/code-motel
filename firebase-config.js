// Firebase web configuration is public; Firestore security rules protect the data.
export const firebaseConfig = {
    apiKey: "YOUR_FIREBASE_API_KEY",
    authDomain: "YOUR_FIREBASE_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_FIREBASE_PROJECT_ID",
    storageBucket: "YOUR_FIREBASE_STORAGE_BUCKET",
    appId: "YOUR_FIREBASE_APP_ID"
};

// Set this to the motel owner's UID to allow access to member records and booking enquiries.
export const ownerUid = "REPLACE_WITH_OWNER_UID";
