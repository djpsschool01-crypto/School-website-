# Divya Jyoti Public School (DJPS), Chandauli — Official Website & Multi-Role Portal

A complete, responsive website and role-based management dashboard for **Divya Jyoti Public School** (CBSE Affiliation No. **2132727**, Est. **2010**, `https://djps.in/`). It builds into a pure static bundle (`dist/`) ready for **GitHub Pages** and uses the school's existing **Firebase** projects for live editing, notices, disclosures, and role-based dashboards.

---

## Features Included

### Public Website
- **Home**: Hero image carousel, optional school poster modal trigger, announcement strip, Leadership Award spotlight carousel, Principal / Director's message, campus highlights, live Notice Board preview, and quick-access links.
- **About**: Heritage, vision & mission, academic philosophy, and campus infrastructure overview.
- **Gallery**: Filterable campus photo archive (6 categories + keyword search + keyboard-accessible lightbox).
- **Updates / Notices**: Live notices pulled in real time from the school's `djps-website-3a826` Firestore project.
- **Online Admission**: Student enquiry form with automatic next-class suggestion, Firestore submission log, and direct WhatsApp confirmation link.
- **Mandatory Public Disclosure & Document Viewer**: Lists CBSE mandatory disclosure PDFs and images stored in chunked Base64 format in `djpschool`, with a dedicated viewer supporting Open, Download, and Copy Share Link (`#/` hash routing + `?id=` fallback).
- **Academic Archives**: CBSE Question Papers (Classes X & XII, 2015–16 to 2025–26), CBSE Curriculars (Classes IX–X & XI–XII, 2023–24 to 2026–27), and NCERT E-Books (Classes 5–12).
- **External Portals**: Quick launchers for DigiLocker, Pariksha Sangam, CBSE Official, and the DJPS Jarvis Assistant.
- **Contact**: Campus details, embedded map, and validated contact form saving enquiries to Firestore.
- **Theme Support**: Single fixed Navy, Brass Gold & Warm Cream editorial theme (no day/night toggle), customizable by the Owner inside Site CMS.

### Multi-Role School ERP (`#/admin-login?role=student|teacher|admin` → `#/dashboard`)
- **Year-Batch-Roll ERP IDs**: Auto-generated numeric student IDs (`260101`, `260201`, `260301`, etc.) and staff IDs (`26T001`, `26F001`, `26A001`), bulk paste student import, CSV exports, and printable DJPS Student ID Cards.
- **Subject-Locked Faculty Marks**: Teachers & Faculty can upload/update marks **only for their assigned subject(s)** via a fast bulk class grid that safely merges into each student's report card without overwriting other teachers. **Owners & Admins** have unrestricted access to all subjects, draft/publish approvals, class topper/pass-rate analytics, and CSV exports.
- **Owner & Admin**: Full website CMS (navy/gold/cream theme, hero, awards, director message, About, campus, links, contact, JSON backup), ERP ID & subject permission management, bulk class fee invoices & printable receipts, Leave approvals, Bus/Transport routes, Library OPAC, Academic Calendar, notices, disclosures, gallery, academics, faculty, admissions, messages, attendance, and timetable.
- **Teacher / Faculty**: Fast bulk marks entry (assigned subjects only), daily attendance (Mark All Present + 1-click WhatsApp absent alerts + CSV), study materials with homework due dates, notices, Library book issue/return, Leave requests, timetable, bus routes, and calendar.
- **Student**: Personal attendance %, published printable CBSE report cards, fee ledger & receipts, study materials, timetable, Leave application, Library OPAC & issued books, Bus routes & driver contacts, and school calendar.

---

## How Live Editing & GitHub Code Deploys Work Together

This site supports **two clean workflows**:

1. **Instant Content Updates (Firebase — No Redeploy Needed)**
   - Sign in as **Owner**, **Admin**, **Teacher**, **Faculty**, or **Student** at `#/login`.
   - Changes to text, images, theme colors, notices, disclosures, gallery, faculty, students, attendance, results, and timetables save directly to Firestore and appear immediately on the live site.
2. **Code & Structural Updates (GitHub Pages)**
   - Code, design layout, or default fallback content (`src/data/defaultSiteData.ts`) only updates when you push changes to the `main` branch on GitHub.
   - Inside the Owner Dashboard → **Site CMS** tab, you can also export a **JSON backup** of all live site configuration to archive in your GitHub repository.

---

## Deploy to GitHub Pages

1. Push this repository to GitHub with `main` as your default branch.
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Push any commit to `main` (or trigger **Actions → Deploy to GitHub Pages → Run workflow**).
5. The included `.github/workflows/deploy.yml` runs `npm ci && npm run build` and publishes `./dist` automatically.
6. *(Optional)* Add your custom domain (`djps.in`) under **Settings → Pages → Custom domain**.

> **Note:** The app uses `base: './'` in `vite.config.ts` and hash routing (`#/about`, `#/gallery`, etc.), so every route and asset works cleanly on GitHub Pages without server rewrite rules.

---

## Firebase Configuration

The app reuses both of the school's existing Firebase web projects (public client configs in `src/lib/firebase.ts`):

| Project ID | Role in App | Key Collections |
| :--- | :--- | :--- |
| `djpschool` (default app) | Auth, Disclosures, CMS & School Operations | `SiteConfig`, `Users`, `MandatoryDisclosure` (+ `chunks`), `GalleryItems`, `Faculty`, `Students`, `Admissions`, `ContactMessages`, `Attendance`, `StudyMaterials`, `Results`, `Timetable` |
| `djps-website-3a826` (named app `djps-notices`) | Live Notice Board | `Notices` |

### Optional Environment Overrides
If you ever migrate to a different Firebase project, you can override the public web config values via `.env` (or GitHub Actions secrets/vars) using `VITE_DJPS_*` keys without editing source code:
- `VITE_DJPS_API_KEY`, `VITE_DJPS_AUTH_DOMAIN`, `VITE_DJPS_PROJECT_ID`, `VITE_DJPS_STORAGE_BUCKET`, `VITE_DJPS_MESSAGING_SENDER_ID`, `VITE_DJPS_APP_ID`
- `VITE_DJPS_NOTICES_API_KEY`, `VITE_DJPS_NOTICES_AUTH_DOMAIN`, `VITE_DJPS_NOTICES_PROJECT_ID`, `VITE_DJPS_NOTICES_STORAGE_BUCKET`, `VITE_DJPS_NOTICES_MESSAGING_SENDER_ID`, `VITE_DJPS_NOTICES_APP_ID`

### Adding Staff, Teacher & Student Accounts
1. Open **Firebase Console → Project `djpschool` → Authentication → Users → Add user**.
2. Create an email & password account for the person.
3. Copy their **UID**.
4. In the live website dashboard, sign in as **Owner** → **People & Inbox → User Roles**.
5. Assign their UID and email to the role: `owner`, `admin`, `teacher`, `faculty`, or `student` (and optionally link a student record ID or class).

> Existing Firebase Auth users who do not yet have a document in `Users/{uid}` fall back to `owner` role inside the UI so the school owner is never locked out during initial setup. **Before adding teacher/student accounts, create your own `Users/{ownerUid}` document with `role: "owner"` and publish the Firestore Security Rules below.**

---

## How to Edit Content & Replace Images

- **Via Dashboard (Recommended)**: Sign in as Owner → open **Site CMS** to edit hero slides, award slides, leadership message, about sections, campus blocks, important links, contact addresses/phones/emails/map URL, and theme colors. Upload or paste hosted image URLs (`https://...`) for any banner, photo, or logo.
- **Via Source Code**: Default fallback content lives in `src/data/defaultSiteData.ts`. Edit URLs or copy there and push to `main` on GitHub to update the built-in defaults.
- **Contact Details Note**: The attached source HTML files listed slightly different contact details across `index.html` and `contact.html`. Both sets are preserved inside the Contact settings so the Owner can keep whichever values are current.

---

## Recommended Firestore Security Rules

Please review and adapt these rules carefully in the Firebase Console before sharing the site broadly or adding multiple staff/student logins.

### 1. Project `djpschool` (Firestore → Rules)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() {
      return request.auth != null;
    }

    function userRole() {
      return isSignedIn() && exists(/databases/$(database)/documents/Users/$(request.auth.uid))
        ? get(/databases/$(database)/documents/Users/$(request.auth.uid)).data.role
        : 'none';
    }

    function isOwner() {
      return userRole() == 'owner';
    }

    function isAdmin() {
      return userRole() in ['owner', 'admin'];
    }

    function isStaff() {
      return userRole() in ['owner', 'admin', 'teacher', 'faculty'];
    }

    // Public site configuration & CMS
    match /SiteConfig/{docId} {
      allow read: if true;
      allow write: if isOwner() || (docId == 'academics' && isAdmin());
    }

    // Public gallery & faculty directory
    match /GalleryItems/{itemId} {
      allow read: if true;
      allow write: if isAdmin();
    }
    match /Faculty/{memberId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    // Public mandatory disclosures + chunked base64 files
    match /MandatoryDisclosure/{docId} {
      allow read: if true;
      allow write: if isAdmin();

      match /chunks/{chunkId} {
        allow read: if true;
        allow write: if isAdmin();
      }
    }

    // Role directory: users can read their own profile; only owner manages roles
    match /Users/{uid} {
      allow read: if isSignedIn() && (request.auth.uid == uid || isAdmin());
      allow create, update, delete: if isOwner();
    }

    // Public submission inboxes (write-only for visitors, read/manage by admin)
    match /Admissions/{id} {
      allow create: if true;
      allow read, update, delete: if isAdmin();
    }
    match /ContactMessages/{id} {
      allow create: if true;
      allow read, update, delete: if isAdmin();
    }

    // Student records & academic operations
    match /Students/{studentId} {
      allow read: if isStaff() || (isSignedIn() && resource.data.uid == request.auth.uid);
      allow write: if isAdmin();
    }
    match /Attendance/{id} {
      allow read: if isSignedIn();
      allow write: if isStaff();
    }
    match /StudyMaterials/{id} {
      allow read: if isSignedIn();
      allow write: if isStaff();
    }
    match /Results/{id} {
      allow read: if isStaff() || (isSignedIn() && resource.data.studentUid == request.auth.uid);
      allow write: if isStaff();
    }
    match /Timetable/{id} {
      allow read: if isSignedIn();
      allow write: if isStaff();
    }
    match /Fees/{id} {
      allow read: if isAdmin() || (isSignedIn() && resource.data.studentUid == request.auth.uid);
      allow write: if isAdmin();
    }
    match /LeaveRequests/{id} {
      allow read: if isStaff() || (isSignedIn() && resource.data.applicantUid == request.auth.uid);
      allow create: if isSignedIn();
      allow update, delete: if isAdmin() || (isSignedIn() && resource.data.applicantUid == request.auth.uid && resource.data.status == 'Pending');
    }
    match /TransportRoutes/{id} {
      allow read: if isSignedIn();
      allow write: if isAdmin();
    }
    match /LibraryBooks/{id} {
      allow read: if isSignedIn();
      allow write: if isStaff();
    }
    match /LibraryIssues/{id} {
      allow read: if isSignedIn();
      allow write: if isStaff();
    }
    match /SchoolEvents/{id} {
      allow read: if true;
      allow write: if isAdmin();
    }

    // Deny everything else by default
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

### 2. Project `djps-website-3a826` (Firestore → Rules)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /Notices/{noticeId} {
      allow read: if true;
      // If you only manage notices from the same trusted admin accounts,
      // tighten this further to match your authorized admin UIDs or emails.
      allow write: if request.auth != null;
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

> **Cross-Project Auth Tip:** Because `Notices` lives in `djps-website-3a826` while login runs on `djpschool`, verify that your `djps-website-3a826` Firestore rules allow your intended notice-posting workflow (for example, signing in on a dedicated secondary auth session or restricting writes by UID/custom rule) before going live with public visitors.

---

## Local Development

```bash
npm install
npm run dev
npm run lint
npm run build
```
