import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
    createUserWithEmailAndPassword,
    getAuth,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {
    addDoc,
    collection,
    doc,
    getDocs,
    getFirestore,
    orderBy,
    query,
    serverTimestamp,
    setDoc,
    where
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import {
    getStorage,
    ref,
    uploadBytes
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-storage.js";
import { firebaseConfig } from "./firebase-config.js";

const postsList = document.getElementById("postsList");
const memberDialog = document.getElementById("memberDialog");
const memberLoginTrigger = document.getElementById("memberLoginTrigger");
const memberDialogClose = document.getElementById("memberDialogClose");
const memberStatus = document.getElementById("memberStatus");
const memberLoginForm = document.getElementById("memberLoginForm");
const memberSignupForm = document.getElementById("memberSignupForm");
const memberSignedIn = document.getElementById("memberSignedIn");
const memberSignedInEmail = document.getElementById("memberSignedInEmail");
const memberSignOut = document.getElementById("memberSignOut");
const showSignupTrigger = document.getElementById("showSignupTrigger");
const showLoginTrigger = document.getElementById("showLoginTrigger");
const memberSignupSubmit = document.getElementById("memberSignupSubmit");
const bookingForm = document.getElementById("bookingForm");
const bookingStatus = document.getElementById("bookingStatus");

const firebaseConfigured = Object.values(firebaseConfig).every((value) =>
    value && !value.startsWith("YOUR_")
);
let authFormMode = "login";

function showMemberStatus(message) {
    memberStatus.textContent = message;
}

function showPostMessage(message) {
    postsList.replaceChildren();
    const paragraph = document.createElement("p");
    paragraph.className = "posts-message";
    paragraph.textContent = message;
    postsList.append(paragraph);
}

async function loadPosts(db) {
    try {
        const postsQuery = query(
            collection(db, "posts"),
            where("published", "==", true),
            orderBy("createdAt", "desc")
        );
        const snapshot = await getDocs(postsQuery);
        postsList.replaceChildren();

        if (snapshot.empty) {
            showPostMessage("There are no updates to share just yet. Please check back soon.");
            return;
        }

        snapshot.forEach((postDocument) => {
            const post = postDocument.data();
            const article = document.createElement("article");
            article.className = "post-card";

            const date = document.createElement("time");
            if (post.createdAt && typeof post.createdAt.toDate === "function") {
                const publishedDate = post.createdAt.toDate();
                date.dateTime = publishedDate.toISOString();
                date.textContent = new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(publishedDate);
            } else {
                date.textContent = "Just published";
            }

            const title = document.createElement("h3");
            title.textContent = post.title;

            const body = document.createElement("p");
            body.textContent = post.body;

            article.append(date, title, body);
            postsList.append(article);
        });
    } catch (error) {
        console.error("Could not load motel updates.", error);
        showPostMessage("Updates could not be loaded. Please check the Firebase setup and Firestore rules.");
    }
}

if (memberLoginTrigger && memberDialog) {
    memberLoginTrigger.addEventListener("click", () => memberDialog.showModal());
}

if (memberDialogClose && memberDialog) {
    memberDialogClose.addEventListener("click", () => memberDialog.close());
}

showSignupTrigger.addEventListener("click", () => {
    authFormMode = "signup";
    memberLoginForm.hidden = true;
    memberSignupForm.hidden = false;
    showMemberStatus("Create a member account with an email and password.");
});

showLoginTrigger.addEventListener("click", () => {
    authFormMode = "login";
    memberSignupForm.hidden = true;
    memberLoginForm.hidden = false;
    showMemberStatus("Sign in to your member account.");
});

if (!firebaseConfigured) {
    showPostMessage("Updates will appear here after the Firebase setup is complete.");
    showMemberStatus("Complete the Firebase setup before creating an account or signing in.");

    [memberLoginForm, memberSignupForm].forEach((form) => {
        form.addEventListener("submit", (event) => {
            event.preventDefault();
            showMemberStatus("Member accounts are unavailable until Firebase is configured.");
        });
    });

    bookingForm.addEventListener("submit", (event) => {
        event.preventDefault();
        bookingStatus.textContent = "Booking enquiries are not available yet. Complete the Firebase setup before submitting.";
    });
} else {
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db = getFirestore(app);
    const storage = getStorage(app);

    loadPosts(db);

    onAuthStateChanged(auth, (user) => {
        memberLoginForm.hidden = Boolean(user) || authFormMode !== "login";
        memberSignupForm.hidden = Boolean(user) || authFormMode !== "signup";
        memberSignedIn.hidden = !user;
        memberSignOut.hidden = !user;

        if (user) {
            memberSignedInEmail.textContent = `Signed in as ${user.email || "member"}.`;
            showMemberStatus("Continue to your member page to add your details and publish updates.");
        } else {
            showMemberStatus("Sign in or create a member account to publish updates.");
        }
    }, (error) => {
        console.error("Could not verify the member sign-in state.", error);
        showMemberStatus("Sign-in status could not be checked. Please verify the Firebase setup.");
    });

    memberLoginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const formData = new FormData(memberLoginForm);

        try {
            await signInWithEmailAndPassword(auth, formData.get("email"), formData.get("password"));
            window.location.assign("member.html");
        } catch (error) {
            console.error("Member sign-in failed.", error);
            showMemberStatus("Sign-in failed. Check the email and password.");
        }
    });

    memberSignupForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const formData = new FormData(memberSignupForm);
        const email = String(formData.get("email") || "").trim();
        const password = String(formData.get("password") || "");
        const passwordConfirm = String(formData.get("passwordConfirm") || "");
        const member = {
            name: String(formData.get("name") || "").trim(),
            dateOfBirth: String(formData.get("dateOfBirth") || ""),
            gender: String(formData.get("gender") || ""),
            experience: String(formData.get("experience") || "").trim(),
            nin: String(formData.get("nin") || "").trim(),
            contact: String(formData.get("contact") || "").trim()
        };
        const passport = formData.get("passport");

        if (!email) {
            showMemberStatus("Enter a valid email address.");
            memberSignupForm.elements.email.focus();
            return;
        }

        if (Object.values(member).some((value) => !value) || formData.get("consent") !== "on") {
            showMemberStatus("Complete every member detail and agree to the data notice.");
            return;
        }

        if (!(passport instanceof File) || passport.size === 0) {
            showMemberStatus("Choose a passport photo to continue.");
            return;
        }

        const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];
        if (!allowedImageTypes.includes(passport.type) || passport.size > 5 * 1024 * 1024) {
            showMemberStatus("Use a JPG, PNG or WebP passport photo no larger than 5 MB.");
            return;
        }

        if (password !== passwordConfirm) {
            memberSignupForm.elements.passwordConfirm.setCustomValidity("Passwords do not match.");
            memberSignupForm.elements.passwordConfirm.reportValidity();
            memberSignupForm.elements.passwordConfirm.addEventListener("input", (inputEvent) => {
                inputEvent.currentTarget.setCustomValidity("");
            }, { once: true });
            return;
        }

        memberSignupSubmit.disabled = true;
        memberSignupSubmit.textContent = "Creating account…";
        showMemberStatus("Creating your member account…");
        let accountCreated = false;

        try {
            const credential = await createUserWithEmailAndPassword(auth, email, password);
            accountCreated = true;
            const passportReference = ref(storage, `passportPhotos/${credential.user.uid}/passport`);
            await uploadBytes(passportReference, passport, { contentType: passport.type });
            await setDoc(doc(db, "members", credential.user.uid), {
                ...member,
                email,
                passportPath: passportReference.fullPath,
                consent: true,
                consentAt: serverTimestamp(),
                createdAt: serverTimestamp()
            });
            window.location.assign("member.html");
        } catch (error) {
            console.error("Member account creation failed.", error);
            if (accountCreated) {
                showMemberStatus("Your account was created, but the profile could not be saved. Sign in and complete your member details.");
            } else if (error.code === "auth/email-already-in-use") {
                showMemberStatus("That email already has an account. Sign in instead.");
            } else if (error.code === "auth/weak-password") {
                showMemberStatus("Choose a password with at least six characters.");
            } else if (error.code === "auth/invalid-email") {
                showMemberStatus("Enter a valid email address.");
            } else if (error.code === "auth/operation-not-allowed") {
                showMemberStatus("Email/password accounts are not enabled. Complete the Firebase Authentication setup.");
            } else if (error.code === "auth/network-request-failed") {
                showMemberStatus("Account creation could not reach Firebase. Check your connection and try again.");
            } else {
                showMemberStatus("Account creation failed. Check the email, password and Firebase Authentication setup.");
            }
        } finally {
            memberSignupSubmit.disabled = false;
            memberSignupSubmit.innerHTML = 'Create account <span aria-hidden="true">→</span>';
        }
    });

    memberSignOut.addEventListener("click", async () => {
        try {
            authFormMode = "login";
            await signOut(auth);
        } catch (error) {
            console.error("Member sign-out failed.", error);
            showMemberStatus("Sign-out failed. Please try again.");
        }
    });

    bookingForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const formData = new FormData(bookingForm);
        const values = {
            name: String(formData.get("name") || "").trim(),
            email: String(formData.get("email") || "").trim(),
            arrival: String(formData.get("arrival") || ""),
            departure: String(formData.get("departure") || ""),
            guests: String(formData.get("guests") || ""),
            message: String(formData.get("message") || "").trim()
        };

        if (!values.name) {
            bookingStatus.textContent = "Please enter your name.";
            return;
        }

        const submitButton = bookingForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        bookingStatus.textContent = "Sending your enquiry…";

        try {
            await addDoc(collection(db, "bookings"), {
                ...values,
                createdAt: serverTimestamp()
            });
            bookingForm.reset();
            bookingStatus.textContent = "Your enquiry has been received. We’ll be in touch soon.";
        } catch (error) {
            console.error("Could not save the booking enquiry.", error);
            bookingStatus.textContent = "Your enquiry could not be saved. Please try again later or contact the motel directly.";
        } finally {
            submitButton.disabled = false;
        }
    });
}
