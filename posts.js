import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {
    addDoc,
    collection,
    doc,
    getDoc,
    getDocs,
    getFirestore,
    orderBy,
    query,
    setDoc,
    serverTimestamp,
    where
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import {
    getBlob,
    getStorage,
    ref,
    uploadBytes
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-storage.js";
import { firebaseConfig, ownerUid } from "./firebase-config.js";

const postsList = document.getElementById("postsList");
const memberDialog = document.getElementById("memberDialog");
const memberLoginTrigger = document.getElementById("memberLoginTrigger");
const memberDialogClose = document.getElementById("memberDialogClose");
const memberStatus = document.getElementById("memberStatus");
const memberLoginForm = document.getElementById("memberLoginForm");
const memberSignupForm = document.getElementById("memberSignupForm");
const showSignupTrigger = document.getElementById("showSignupTrigger");
const showLoginTrigger = document.getElementById("showLoginTrigger");
const signupEmail = document.getElementById("signupEmail");
const signupPassword = document.getElementById("signupPassword");
const signupPasswordRow = document.getElementById("memberSignupPasswordRow");
const memberSignupSubmit = document.getElementById("memberSignupSubmit");
const memberTools = document.getElementById("memberTools");
const memberAccount = document.getElementById("memberAccount");
const memberSignOut = document.getElementById("memberSignOut");
const memberProfile = document.getElementById("memberProfile");
const memberRecords = document.getElementById("memberRecords");
const ownerMembers = document.getElementById("ownerMembers");
const ownerBookings = document.getElementById("ownerBookings");
const postForm = document.getElementById("postForm");
const bookingForm = document.getElementById("bookingForm");
const bookingStatus = document.getElementById("bookingStatus");
const bookingList = document.getElementById("bookingList");

const firebaseConfigured = Object.values(firebaseConfig).every((value) =>
    value && !value.startsWith("YOUR_")
);
const ownerUidConfigured = ownerUid && !ownerUid.startsWith("REPLACE_");
let memberPanelRequest = 0;
const memberPhotoUrls = new Set();

function showPostMessage(message) {
    postsList.replaceChildren();
    const paragraph = document.createElement("p");
    paragraph.className = "posts-message";
    paragraph.textContent = message;
    postsList.append(paragraph);
}

function showMemberStatus(message) {
    memberStatus.textContent = message;
}

function addMemberRecord(container, member, storage, requestId = memberPanelRequest) {
    const article = document.createElement("article");
    article.className = "member-record";

    const heading = document.createElement("h4");
    heading.textContent = member.name;
    article.append(heading);

    const fields = [
        ["Date of birth", member.dateOfBirth],
        ["Gender", member.gender],
        ["Email", member.email],
        ["Contact", member.contact],
        ["NIN", member.nin],
        ["Experience", member.experience]
    ];

    fields.forEach(([label, value]) => {
        const paragraph = document.createElement("p");
        const strong = document.createElement("strong");
        strong.textContent = `${label}: `;
        paragraph.append(strong, document.createTextNode(value));
        article.append(paragraph);
    });

    const photoButton = document.createElement("button");
    photoButton.className = "member-photo-button";
    photoButton.type = "button";
    photoButton.textContent = "View passport photo";

    const photo = document.createElement("img");
    photo.className = "member-passport-preview";
    photo.alt = `Passport photo for ${member.name}`;
    photo.hidden = true;

    const photoStatus = document.createElement("p");
    photoStatus.className = "member-photo-status";
    let photoUrl;

    photoButton.addEventListener("click", async () => {
        photoButton.disabled = true;
        photoStatus.textContent = "Loading passport photo…";

        try {
            const image = await getBlob(ref(storage, member.passportPath));
            if (requestId !== memberPanelRequest) {
                return;
            }
            if (photoUrl) {
                URL.revokeObjectURL(photoUrl);
                memberPhotoUrls.delete(photoUrl);
            }
            photoUrl = URL.createObjectURL(image);
            memberPhotoUrls.add(photoUrl);
            photo.src = photoUrl;
            photo.hidden = false;
            photoStatus.textContent = "";
        } catch (error) {
            console.error("Could not load a member passport photo.", error);
            photoStatus.textContent = "Passport photo could not be loaded. Check Firebase Storage rules and CORS settings.";
        } finally {
            photoButton.disabled = false;
        }
    });

    article.append(photoButton, photo, photoStatus);
    container.append(article);
}

function addPostCard(post) {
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

        snapshot.forEach((postDocument) => addPostCard(postDocument.data()));
    } catch (error) {
        console.error("Could not load motel updates.", error);
        showPostMessage("Updates could not be loaded. Please check the Firebase setup and Firestore rules.");
    }
}

function showMemberRecordsMessage(message) {
    memberRecords.replaceChildren();
    const paragraph = document.createElement("p");
    paragraph.className = "posts-message";
    paragraph.textContent = message;
    memberRecords.append(paragraph);
}

async function loadMembers(db, storage, requestId) {
    try {
        const membersQuery = query(collection(db, "members"), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(membersQuery);
        if (requestId !== memberPanelRequest) {
            return;
        }
        memberRecords.replaceChildren();

        if (snapshot.empty) {
            showMemberRecordsMessage("There are no member profiles yet.");
            return;
        }

        snapshot.forEach((memberDocument) => addMemberRecord(memberRecords, memberDocument.data(), storage));
    } catch (error) {
        if (requestId !== memberPanelRequest) {
            return;
        }
        console.error("Could not load member records.", error);
        showMemberRecordsMessage("Member records could not be loaded. Check the Firestore rules.");
    }
}

function showOwnProfile(profile, storage, requestId) {
    memberProfile.replaceChildren();
    addMemberRecord(memberProfile, profile, storage, requestId);
}

async function refreshMemberPanel(user, db, storage) {
    const requestId = ++memberPanelRequest;
    memberProfile.replaceChildren();
    memberRecords.replaceChildren();
    bookingList.replaceChildren();
    ownerMembers.hidden = true;
    ownerBookings.hidden = true;

    memberPhotoUrls.forEach((url) => URL.revokeObjectURL(url));
    memberPhotoUrls.clear();

    if (!user) {
        memberLoginForm.hidden = false;
        memberSignupForm.hidden = true;
        memberSignupForm.reset();
        memberTools.hidden = true;
        memberSignOut.hidden = true;
        signupEmail.readOnly = false;
        signupPasswordRow.hidden = false;
        signupPassword.disabled = false;
        signupPassword.required = true;
        memberSignupSubmit.textContent = "Create account";
        showLoginTrigger.hidden = false;
        showMemberStatus("Sign in or create a member account.");
        return;
    }

    memberLoginForm.hidden = true;
    memberSignupForm.hidden = true;
    memberTools.hidden = true;
    memberSignOut.hidden = false;
    showMemberStatus("Loading your member profile…");

    try {
        const profileSnapshot = await getDoc(doc(db, "members", user.uid));
        if (requestId !== memberPanelRequest) {
            return;
        }

        if (!profileSnapshot.exists()) {
            memberSignupForm.hidden = false;
            signupEmail.value = user.email || "";
            signupEmail.readOnly = true;
            signupPasswordRow.hidden = true;
            signupPassword.disabled = true;
            signupPassword.required = false;
            memberSignupSubmit.textContent = "Save profile";
            showLoginTrigger.hidden = true;
            showMemberStatus("Complete your member profile to finish setting up your account.");
            return;
        }

        const profile = profileSnapshot.data();
        memberTools.hidden = false;
        memberAccount.textContent = `Signed in as ${profile.email}.`;
        showOwnProfile(profile, storage, requestId);

        const isOwner = Boolean(ownerUidConfigured && user.uid === ownerUid);
        ownerMembers.hidden = !isOwner;
        ownerBookings.hidden = !isOwner;
        showMemberStatus("Your member profile is saved. You can publish an update for all website visitors.");

        if (isOwner) {
            loadMembers(db, storage, requestId);
            loadBookings(db, requestId);
        }
    } catch (error) {
        if (requestId !== memberPanelRequest) {
            return;
        }
        console.error("Could not load the member profile.", error);
        showMemberStatus("Your member profile could not be loaded. Check the Firestore rules and try again.");
    }
}

function showBookingMessage(message) {
    bookingList.replaceChildren();
    const paragraph = document.createElement("p");
    paragraph.className = "posts-message";
    paragraph.textContent = message;
    bookingList.append(paragraph);
}

function addBookingCard(booking) {
    const article = document.createElement("article");
    article.className = "booking-card";

    const name = document.createElement("h3");
    name.textContent = booking.name;

    const email = document.createElement("p");
    email.textContent = `Email: ${booking.email}`;

    const stay = document.createElement("p");
    stay.textContent = `Stay: ${booking.arrival} to ${booking.departure}`;

    const guests = document.createElement("p");
    guests.textContent = `Guests: ${booking.guests}`;

    const message = document.createElement("p");
    message.textContent = `Message: ${booking.message || "None"}`;

    article.append(name, email, stay, guests, message);
    bookingList.append(article);
}

async function loadBookings(db, requestId) {
    try {
        const bookingsQuery = query(collection(db, "bookings"), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(bookingsQuery);
        if (requestId !== memberPanelRequest) {
            return;
        }
        bookingList.replaceChildren();

        if (snapshot.empty) {
            showBookingMessage("No booking enquiries have been received yet.");
            return;
        }

        snapshot.forEach((bookingDocument) => addBookingCard(bookingDocument.data()));
    } catch (error) {
        if (requestId !== memberPanelRequest) {
            return;
        }
        console.error("Could not load booking enquiries.", error);
        showBookingMessage("Booking enquiries could not be loaded. Check the Firestore rules.");
    }
}

if (memberLoginTrigger && memberDialog) {
    memberLoginTrigger.addEventListener("click", () => memberDialog.showModal());
}

if (memberDialogClose && memberDialog) {
    memberDialogClose.addEventListener("click", () => memberDialog.close());
}

showSignupTrigger.addEventListener("click", () => {
    memberLoginForm.hidden = true;
    memberSignupForm.hidden = false;
});

showLoginTrigger.addEventListener("click", () => {
    memberSignupForm.hidden = true;
    memberLoginForm.hidden = false;
});

if (!firebaseConfigured) {
    showPostMessage("Updates will appear here after the Firebase setup is complete.");
    showMemberStatus("Complete the Firebase setup in README.md before creating an account or signing in.");
    memberLoginForm.addEventListener("submit", (event) => {
        event.preventDefault();
        showMemberStatus("Member accounts are unavailable until Firebase is configured.");
    });
    memberSignupForm.addEventListener("submit", (event) => {
        event.preventDefault();
        showMemberStatus("Member accounts are unavailable until Firebase and Storage are configured.");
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
        refreshMemberPanel(user, db, storage);
    }, (error) => {
        console.error("Could not verify the member sign-in state.", error);
        showMemberStatus("Sign-in status could not be checked. Please verify the Firebase setup.");
    });

    memberLoginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const formData = new FormData(memberLoginForm);

        try {
            await signInWithEmailAndPassword(auth, formData.get("email"), formData.get("password"));
            memberLoginForm.reset();
        } catch (error) {
            console.error("Member sign-in failed.", error);
            showMemberStatus("Sign-in failed. Check the email and password.");
        }
    });

    memberSignupForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const formData = new FormData(memberSignupForm);
        const passport = formData.get("passport");
        const profile = {
            name: String(formData.get("name") || "").trim(),
            dateOfBirth: String(formData.get("dateOfBirth") || ""),
            gender: String(formData.get("gender") || "").trim(),
            experience: String(formData.get("experience") || "").trim(),
            nin: String(formData.get("nin") || "").trim(),
            email: String(formData.get("email") || "").trim(),
            contact: String(formData.get("contact") || "").trim()
        };
        const requiredValues = Object.values(profile);

        if (requiredValues.some((value) => !value) || formData.get("consent") !== "on") {
            showMemberStatus("Complete every field and agree to the data notice before continuing.");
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

        const submitButton = memberSignupForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        showMemberStatus("Saving your member profile…");

        try {
            let user = auth.currentUser;
            if (!user) {
                const credential = await createUserWithEmailAndPassword(
                    auth,
                    profile.email,
                    formData.get("password")
                );
                user = credential.user;
            }

            const memberReference = doc(db, "members", user.uid);
            const existingProfile = await getDoc(memberReference);
            if (existingProfile.exists()) {
                memberSignupForm.reset();
                await refreshMemberPanel(user, db, storage);
                return;
            }

            const passportReference = ref(storage, `passportPhotos/${user.uid}/passport`);
            await uploadBytes(passportReference, passport, { contentType: passport.type });
            await setDoc(memberReference, {
                ...profile,
                email: user.email,
                passportPath: passportReference.fullPath,
                consent: true,
                consentAt: serverTimestamp(),
                createdAt: serverTimestamp()
            });
            memberSignupForm.reset();
            await refreshMemberPanel(user, db, storage);
        } catch (error) {
            console.error("Could not create or complete the member profile.", error);
            if (auth.currentUser) {
                signupEmail.value = auth.currentUser.email || "";
                signupEmail.readOnly = true;
                signupPasswordRow.hidden = true;
                signupPassword.disabled = true;
                signupPassword.required = false;
                memberSignupSubmit.textContent = "Save profile";
                showLoginTrigger.hidden = true;
                showMemberStatus("Your account exists, but profile saving failed. Check Firebase Firestore and Storage rules, then submit your profile again.");
            } else if (error.code === "auth/email-already-in-use") {
                showMemberStatus("That email already has an account. Sign in instead.");
            } else if (error.code === "auth/weak-password") {
                showMemberStatus("Choose a password with at least six characters.");
            } else {
                showMemberStatus("Account creation failed. Check your details and Firebase Authentication setup.");
            }
        } finally {
            submitButton.disabled = false;
        }
    });

    memberSignOut.addEventListener("click", async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Member sign-out failed.", error);
            showMemberStatus("Sign-out failed. Please try again.");
        }
    });

    postForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const user = auth.currentUser;

        if (!user) {
            showMemberStatus("Sign in or create a member account before publishing.");
            return;
        }

        const formData = new FormData(postForm);
        const title = String(formData.get("title") || "").trim();
        const body = String(formData.get("body") || "").trim();
        if (!title || !body) {
            showMemberStatus("Enter a title and post before publishing.");
            return;
        }
        const publishButton = postForm.querySelector('button[type="submit"]');
        publishButton.disabled = true;
        showMemberStatus("Publishing update…");

        try {
            await addDoc(collection(db, "posts"), {
                title,
                body,
                published: true,
                authorId: user.uid,
                createdAt: serverTimestamp()
            });
            postForm.reset();
            showMemberStatus("Update published.");
            await loadPosts(db);
        } catch (error) {
            console.error("Could not publish the motel update.", error);
            showMemberStatus("The update could not be published. Check the Firestore rules and try again.");
        } finally {
            publishButton.disabled = false;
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
