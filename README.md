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

## Member accounts and updates

The Updates section displays published posts. The Member sign in link opens a Firebase Authentication form where visitors can create an account or sign in. Creating an account requires a name, date of birth, gender, passport photo, education/work/computer-skills experience, NIN, email, contact number and consent to store these details. Any member with a completed profile can publish updates; published posts are visible to all visitors. Members can view their own profile, while the configured motel owner can view all member records and booking enquiries.

To enable it:

1. Create a Firebase project and register a Web app in the Firebase console.
2. In **Authentication → Sign-in method**, enable **Email/Password**. Create the motel owner's account in **Authentication → Users** and note its UID. Other members can create accounts from the website.
3. Copy the Web app's Firebase config, including the Storage bucket name, into `firebase-config.js`, then replace `REPLACE_WITH_OWNER_UID` there with the motel owner's UID.
4. Create a Cloud Firestore database. In **Firestore Database → Rules**, paste the contents of `firestore.rules`, replace `REPLACE_WITH_OWNER_UID` with the same UID, and publish the rules.
5. In **Storage → Get started**, create a Firebase Storage bucket. In **Storage → Rules**, paste `storage.rules`, replace `REPLACE_WITH_OWNER_UID` with the same UID, and publish the rules.
6. In **Authentication → Settings → Authorized domains**, add the site's domain (for example, `ssekaviany-tech.github.io`) and `localhost` if testing locally.
7. Deploy the site. Sign in as the configured owner and complete the required member profile to view member records and booking enquiries. Other users can create accounts from the Member sign in link.

The Firebase Web config is intended to be public. Firestore and Storage rules let each member read only their own profile and passport photo; only the configured owner can read all member records and booking enquiries. Member profiles and passport photos are retained in Firebase without automatic expiry. Published posts are publicly readable, but publishing requires a completed, signed-in member profile. Never put a Firebase service-account key or other private credentials in this website. Do not rely on client-side checks alone: publish both rules files with the correct owner's UID.

The member dashboard loads passport photos through Firebase Storage. If photo previews fail in the browser, configure the Storage bucket's CORS settings to allow GET requests from the deployed site origin and the local development origin.

## Booking enquiries

The booking form stores the guest's name, email, check-in/check-out dates, guest count and optional message in the Firestore `bookings` collection. The configured owner can view submissions by signing in through the Member sign in link. Configure Firebase and publish `firestore.rules` before accepting enquiries. Treat booking records as private guest information and restrict access to the owner account.
