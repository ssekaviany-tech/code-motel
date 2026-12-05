import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {
    addDoc,
    collection,
    getDocs,
    getFirestore,
    orderBy,
    query,
    serverTimestamp,
    where
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { firebaseConfig, ownerUid } from "./firebase-config.js";

const postsList = document.getElementById("postsList");
const ownerDialog = document.getElementById("ownerDialog");
const ownerLoginTrigger = document.getElementById("ownerLoginTrigger");
const ownerDialogClose = document.getElementById("ownerDialogClose");
const ownerStatus = document.getElementById("ownerStatus");
const ownerLoginForm = document.getElementById("ownerLoginForm");
const ownerTools = document.getElementById("ownerTools");
const ownerAccount = document.getElementById("ownerAccount");
const ownerSignOut = document.getElementById("ownerSignOut");
const postForm = document.getElementById("postForm");

const firebaseConfigured = Object.values(firebaseConfig).every((value) =>
    value && !value.startsWith("YOUR_")
) && ownerUid && !ownerUid.startsWith("REPLACE_");

function showPostMessage(message) {
    postsList.replaceChildren();
    const paragraph = document.createElement("p");
    paragraph.className = "posts-message";
    paragraph.textContent = message;
    postsList.append(paragraph);
}

function showOwnerStatus(message) {
    ownerStatus.textContent = message;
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

if (ownerLoginTrigger && ownerDialog) {
    ownerLoginTrigger.addEventListener("click", () => ownerDialog.showModal());
}

if (ownerDialogClose && ownerDialog) {
    ownerDialogClose.addEventListener("click", () => ownerDialog.close());
}

if (!firebaseConfigured) {
    showPostMessage("Updates will appear here after the owner completes the Firebase setup.");
    showOwnerStatus("Complete the Firebase setup in README.md before signing in.");
} else {
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db = getFirestore(app);

    loadPosts(db);

    onAuthStateChanged(auth, (user) => {
        const isOwner = Boolean(user && user.uid === ownerUid);
        ownerLoginForm.hidden = isOwner;
        ownerTools.hidden = !isOwner;
        ownerSignOut.hidden = !user;

        if (isOwner) {
            ownerAccount.textContent = `Signed in as ${user.email || "owner"}.`;
            showOwnerStatus("You can publish an update for all website visitors.");
        } else if (user) {
            showOwnerStatus("This account is not authorized to manage posts. Sign out and use the owner account.");
        } else {
            showOwnerStatus("Sign in to publish motel updates.");
        }
    }, (error) => {
        console.error("Could not verify the owner sign-in state.", error);
        showOwnerStatus("Sign-in status could not be checked. Please verify the Firebase setup.");
    });

    ownerLoginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const formData = new FormData(ownerLoginForm);

        try {
            await signInWithEmailAndPassword(auth, formData.get("email"), formData.get("password"));
            ownerLoginForm.reset();
        } catch (error) {
            console.error("Owner sign-in failed.", error);
            showOwnerStatus("Sign-in failed. Check the email, password and Firebase Authentication setup.");
        }
    });

    ownerSignOut.addEventListener("click", async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Owner sign-out failed.", error);
            showOwnerStatus("Sign-out failed. Please try again.");
        }
    });

    postForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const user = auth.currentUser;

        if (!user || user.uid !== ownerUid) {
            showOwnerStatus("Only the configured owner account can publish updates.");
            return;
        }

        const formData = new FormData(postForm);
        const publishButton = postForm.querySelector('button[type="submit"]');
        publishButton.disabled = true;
        showOwnerStatus("Publishing update…");

        try {
            await addDoc(collection(db, "posts"), {
                title: formData.get("title").trim(),
                body: formData.get("body").trim(),
                published: true,
                createdAt: serverTimestamp()
            });
            postForm.reset();
            showOwnerStatus("Update published.");
            await loadPosts(db);
        } catch (error) {
            console.error("Could not publish the motel update.", error);
            showOwnerStatus("The update could not be published. Check the Firestore rules and try again.");
        } finally {
            publishButton.disabled = false;
        }
    });
}
