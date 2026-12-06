import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {
    addDoc,
    collection,
    doc,
    getDoc,
    getDocs,
    getFirestore,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    setDoc
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import {
    getBlob,
    getStorage,
    ref,
    uploadBytes
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-storage.js";
import { firebaseConfig, ownerUid } from "./firebase-config.js";

const memberPageStatus = document.getElementById("memberPageStatus");
const memberProfileForm = document.getElementById("memberProfileForm");
const profileEmail = document.getElementById("profileEmail");
const memberDashboard = document.getElementById("memberDashboard");
const memberWelcome = document.getElementById("memberWelcome");
const memberProfile = document.getElementById("memberProfile");
const ownerMembers = document.getElementById("ownerMembers");
const memberReportSummary = document.getElementById("memberReportSummary");
const memberRecords = document.getElementById("memberRecords");
const ownerBookings = document.getElementById("ownerBookings");
const bookingList = document.getElementById("bookingList");
const memberSignOut = document.getElementById("memberSignOut");
const postForm = document.getElementById("postForm");
const postStatus = document.getElementById("postStatus");
const firebaseConfigured = Object.values(firebaseConfig).every((value) =>
    value && !value.startsWith("YOUR_")
);
const ownerUidConfigured = ownerUid && !ownerUid.startsWith("REPLACE_");
const memberPhotoUrls = new Set();
let activeUser = null;
let hasMemberProfile = false;
let profileRequestId = 0;
let memberReportUnsubscribe = null;

function showMemberMessage(message) {
    memberPageStatus.textContent = message;
}

function showListMessage(container, message) {
    container.replaceChildren();
    const paragraph = document.createElement("p");
    paragraph.className = "posts-message";
    paragraph.textContent = message;
    container.append(paragraph);
}

function formatRegistrationDate(value) {
    if (!value || typeof value.toDate !== "function") {
        return "Unavailable";
    }

    return new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(value.toDate());
}

function addMemberRecord(container, member, storage, requestId) {
    const article = document.createElement("article");
    article.className = "member-record";

    const heading = document.createElement("h4");
    heading.textContent = member.name;
    article.append(heading);

    [
        ["Registered", formatRegistrationDate(member.createdAt)],
        ["Date of birth", member.dateOfBirth],
        ["Gender", member.gender],
        ["Email", member.email],
        ["Contact", member.contact],
        ["NIN", member.nin],
        ["Experience", member.experience]
    ].forEach(([label, value]) => {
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
            if (requestId !== profileRequestId) {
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

function stopMemberReport() {
    if (memberReportUnsubscribe) {
        memberReportUnsubscribe();
        memberReportUnsubscribe = null;
    }
}

function loadMemberRecords(db, storage, requestId) {
    stopMemberReport();
    memberReportSummary.textContent = "Loading completed member registrations…";
    const membersQuery = query(collection(db, "members"), orderBy("createdAt", "desc"));
    memberReportUnsubscribe = onSnapshot(membersQuery, (snapshot) => {
        if (requestId !== profileRequestId) {
            return;
        }
        memberRecords.replaceChildren();

        if (snapshot.empty) {
            memberReportSummary.textContent = "No completed member registrations yet.";
            showListMessage(memberRecords, "There are no member profiles yet.");
            return;
        }

        const registrationLabel = snapshot.size === 1 ? "registration" : "registrations";
        memberReportSummary.textContent = `${snapshot.size} completed ${registrationLabel}. New registrations appear here automatically.`;
        snapshot.forEach((memberDocument) => {
            addMemberRecord(memberRecords, memberDocument.data(), storage, requestId);
        });
    }, (error) => {
        if (requestId !== profileRequestId) {
            return;
        }
        console.error("Could not load member records.", error);
        memberReportSummary.textContent = "The registration report could not be loaded.";
        showListMessage(memberRecords, "Member records could not be loaded. Check the Firestore rules.");
    });
}

async function loadBookingEnquiries(db, requestId) {
    try {
        const bookingsQuery = query(collection(db, "bookings"), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(bookingsQuery);
        if (requestId !== profileRequestId) {
            return;
        }
        bookingList.replaceChildren();

        if (snapshot.empty) {
            showListMessage(bookingList, "No booking enquiries have been received yet.");
            return;
        }

        snapshot.forEach((bookingDocument) => {
            const booking = bookingDocument.data();
            const article = document.createElement("article");
            article.className = "booking-card";

            const name = document.createElement("h4");
            name.textContent = booking.name;

            [
                ["Email", booking.email],
                ["Stay", `${booking.arrival} to ${booking.departure}`],
                ["Guests", booking.guests],
                ["Message", booking.message || "None"]
            ].forEach(([label, value]) => {
                const paragraph = document.createElement("p");
                const strong = document.createElement("strong");
                strong.textContent = `${label}: `;
                paragraph.append(strong, document.createTextNode(value));
                article.append(paragraph);
            });

            article.prepend(name);
            bookingList.append(article);
        });
    } catch (error) {
        if (requestId !== profileRequestId) {
            return;
        }
        console.error("Could not load booking enquiries.", error);
        showListMessage(bookingList, "Booking enquiries could not be loaded. Check the Firestore rules.");
    }
}

async function loadMemberPage(user, db, storage) {
    const requestId = ++profileRequestId;
    stopMemberReport();
    activeUser = user;
    hasMemberProfile = false;
    memberDashboard.hidden = true;
    memberProfileForm.hidden = true;
    memberRecords.replaceChildren();
    bookingList.replaceChildren();
    memberProfile.replaceChildren();
    ownerMembers.hidden = true;
    ownerBookings.hidden = true;
    memberSignOut.hidden = false;

    memberPhotoUrls.forEach((url) => URL.revokeObjectURL(url));
    memberPhotoUrls.clear();

    try {
        const memberSnapshot = await getDoc(doc(db, "members", user.uid));
        if (requestId !== profileRequestId) {
            return;
        }

        if (!memberSnapshot.exists()) {
            profileEmail.value = user.email || "";
            memberProfileForm.hidden = false;
            showMemberMessage("Add your required details to complete your member profile and unlock posting.");
            return;
        }

        const member = memberSnapshot.data();
        hasMemberProfile = true;
        memberDashboard.hidden = false;
        memberWelcome.textContent = `Signed in as ${member.email}.`;
        addMemberRecord(memberProfile, member, storage, requestId);

        const isOwner = Boolean(ownerUidConfigured && user.uid === ownerUid);
        ownerMembers.hidden = !isOwner;
        ownerBookings.hidden = !isOwner;
        showMemberMessage("Your details are saved. You can publish an update below.");

        if (isOwner) {
            loadMemberRecords(db, storage, requestId);
            loadBookingEnquiries(db, requestId);
        }
    } catch (error) {
        if (requestId !== profileRequestId) {
            return;
        }
        console.error("Could not load the member profile.", error);
        showMemberMessage("Your member details could not be loaded. Check the Firebase rules and try again.");
    }
}

if (!firebaseConfigured) {
    showMemberMessage("Complete the Firebase setup before using the member page.");
} else {
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db = getFirestore(app);
    const storage = getStorage(app);

    onAuthStateChanged(auth, (user) => {
        if (!user) {
            activeUser = null;
            hasMemberProfile = false;
            profileRequestId += 1;
            stopMemberReport();
            window.location.replace("index.html");
            return;
        }
        loadMemberPage(user, db, storage);
    }, (error) => {
        console.error("Could not verify the member sign-in state.", error);
        showMemberMessage("Sign-in status could not be checked. Return to the website and sign in again.");
    });

    memberProfileForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!activeUser) {
            showMemberMessage("Sign in to save your member details.");
            return;
        }

        const formData = new FormData(memberProfileForm);
        const passport = formData.get("passport");
        const member = {
            name: String(formData.get("name") || "").trim(),
            dateOfBirth: String(formData.get("dateOfBirth") || ""),
            gender: String(formData.get("gender") || ""),
            experience: String(formData.get("experience") || "").trim(),
            nin: String(formData.get("nin") || "").trim(),
            contact: String(formData.get("contact") || "").trim()
        };

        if (Object.values(member).some((value) => !value) || formData.get("consent") !== "on") {
            showMemberMessage("Complete every field and agree to the data notice before continuing.");
            return;
        }

        if (!(passport instanceof File) || passport.size === 0) {
            showMemberMessage("Choose a passport photo to continue.");
            return;
        }

        const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];
        if (!allowedImageTypes.includes(passport.type) || passport.size > 5 * 1024 * 1024) {
            showMemberMessage("Use a JPG, PNG or WebP passport photo no larger than 5 MB.");
            return;
        }

        const submitButton = memberProfileForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        memberSignOut.disabled = true;
        showMemberMessage("Saving your details and passport photo…");

        try {
            const memberReference = doc(db, "members", activeUser.uid);
            const existingProfile = await getDoc(memberReference);
            if (existingProfile.exists()) {
                await loadMemberPage(activeUser, db, storage);
                return;
            }

            const passportReference = ref(storage, `passportPhotos/${activeUser.uid}/passport`);
            await uploadBytes(passportReference, passport, { contentType: passport.type });
            await setDoc(memberReference, {
                ...member,
                email: activeUser.email,
                passportPath: passportReference.fullPath,
                consent: true,
                consentAt: serverTimestamp(),
                createdAt: serverTimestamp()
            });
            memberProfileForm.reset();
            await loadMemberPage(activeUser, db, storage);
        } catch (error) {
            console.error("Could not save member details.", error);
            showMemberMessage("Your details could not be saved. Check Firebase Firestore and Storage rules, then try again.");
        } finally {
            submitButton.disabled = false;
            memberSignOut.disabled = false;
        }
    });

    postForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!activeUser || !hasMemberProfile) {
            showMemberMessage("Complete your member details before publishing.");
            return;
        }

        const formData = new FormData(postForm);
        const title = String(formData.get("title") || "").trim();
        const body = String(formData.get("body") || "").trim();
        if (!title || !body) {
            postStatus.textContent = "Enter a title and post before publishing.";
            return;
        }

        const submitButton = postForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        postStatus.textContent = "Publishing update…";

        try {
            await addDoc(collection(db, "posts"), {
                title,
                body,
                published: true,
                authorId: activeUser.uid,
                createdAt: serverTimestamp()
            });
            postForm.reset();
            postStatus.textContent = "Your update is published. View it on the website.";
        } catch (error) {
            console.error("Could not publish the member update.", error);
            postStatus.textContent = "The update could not be published. Check the Firestore rules and try again.";
        } finally {
            submitButton.disabled = false;
        }
    });

    memberSignOut.addEventListener("click", async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Member sign-out failed.", error);
            showMemberMessage("Sign-out failed. Please try again.");
        }
    });
}

window.addEventListener("pagehide", () => {
    stopMemberReport();
    memberPhotoUrls.forEach((url) => URL.revokeObjectURL(url));
    memberPhotoUrls.clear();
});
