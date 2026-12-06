# Code Motel

The official website for Code Motel, a welcoming place to stay in Uganda.

**Live website:** [ssekaviany-tech.github.io/code-motel](https://ssekaviany-tech.github.io/code-motel/)

## About

Code Motel offers comfortable accommodation for travellers, families, and local visitors. The website introduces the motel, its room options, amenities, and booking enquiry form.

## Room options

- Comfort Room
- Spacious Room
- Relaxation Room

Contact the motel directly for current rates and availability.

## Run locally

This is a static website built with HTML, CSS, and JavaScript. No build tools or package installation are required. To test locally, serve the repository over HTTP (ES modules do not work when opening `index.html` directly as a `file://` URL), or use the GitHub Pages deployment.

## GitHub Pages

The site is published from the `main` branch at the repository root. Commits to `main` are deployed automatically by GitHub Pages.

## Owner login and updates

The Updates section displays published posts. The Owner login link in the footer opens a Firebase Authentication sign-in form; the owner can publish updates and view booking enquiries from the dashboard. Posts and booking enquiries are stored in Cloud Firestore.

To enable it:

1. Create a Firebase project and register a Web app in the Firebase console.
2. In **Authentication → Sign-in method**, enable **Email/Password**. In **Authentication → Users**, add the owner's account and note its UID.
3. Copy the Web app's Firebase config into `firebase-config.js`, then replace `REPLACE_WITH_OWNER_UID` there with the owner's UID.
4. Create a Cloud Firestore database. In **Firestore Database → Rules**, paste the contents of `firestore.rules`, replace `REPLACE_WITH_OWNER_UID` with the same UID, and publish the rules.
5. In **Authentication → Settings → Authorized domains**, add the site's domain (for example, `ssekaviany-tech.github.io`) and `localhost` if testing locally.
6. Deploy the site and open the Owner login link to sign in and publish.

The Firebase Web config is intended to be public; the Firestore rules enforce owner-only reading and deletion of booking enquiries, plus owner-only post publishing and deletion. Visitors can submit booking enquiries, but only the configured owner can read them. Never put a Firebase service-account key or other private credentials in this website. Do not rely on the client-side UID check alone: keep the Firestore rules published with the correct owner's UID.

## Booking enquiries

The booking form stores the guest's name, email, check-in/check-out dates, guest count and optional message in the Firestore `bookings` collection. The owner can view submissions by signing in through the Owner login link. Configure Firebase and publish `firestore.rules` before accepting enquiries. Treat booking records as private guest information and restrict access to the owner account.
