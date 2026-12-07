তোমার দেওয়া `16–21` নম্বরের ছয়টি Markdown ফাইল ধারাবাহিকভাবে তৈরি করব—একসঙ্গে সব না দিয়ে প্রথমে `16_User_Profile.md`, তারপর পরের ফাইলগুলো ধাপে ধাপে।

প্রথমে ফাইলগুলোর দায়িত্ব আলাদা করে নিচ্ছি, যাতে একই বিষয় বারবার লেখা না হয়:

| ফাইল                    | মূল বিষয়                                                                  |
| ----------------------- | ------------------------------------------------------------------------- |
| `16_User_Profile.md`    | User Profile, Profile Editing, Account Settings, Privacy ও Permissions    |
| `17_Roadmap.md`         | Project phases, milestones, dependencies ও development priorities         |
| `18_Testing.md`         | Test strategy, test cases, security checks ও acceptance criteria          |
| `19_Deployment.md`      | Environment setup, configuration, database migrations, release ও rollback |
| `20_Future_Features.md` | প্রস্তাবিত নতুন ফিচার, prioritization ও approval process                  |
| `21_Changelog.md`       | Version history, feature changes, fixes ও release records                 |

`16_User_Profile.md`-এ বিশেষভাবে নিজের প্রোফাইল সম্পাদনা, Admin-এর ক্ষমতা, Paid Student ও সাধারণ User-এর পার্থক্য, password security, privacy, database/RLS এবং profile-related testing রাখব। এগুলো যেন আগের Student Dashboard ডকুমেন্টের সঙ্গে সামঞ্জস্যপূর্ণ থাকে, সেটাও দেখব।

রিসার্চের ভিত্তিতে `16_User_Profile.md` তৈরি করেছি। এখানে Supabase-এর অফিসিয়াল RLS ডকুমেন্টেশন এবং OWASP-এর Authentication ও Session Management নির্দেশনা বিবেচনা করা হয়েছে। বিশেষ করে, শুধু UI-তে permission লুকানো নয়—ডেটাবেসেও অনুমতি যাচাই করতে হবে।&#x20;

[image](https://www.google.com/s2/favicons?domain=https://supabase.com\&sz=32)

Supabase Docs

+2



16_User_Profile.md

নতুন ফাইল · সম্পূর্ণ Markdown ডকুমেন্ট

পরবর্তী ফাইল: `17_Roadmap.md`

# 16 — User Profile, Account Settings, Privacy & Permissions

**Project:** Best Time Learn – Digital IT (BTLDiT)\
**Document File:** `16_User_Profile.md`\
**Module:** User Profile & Account Management\
**Version:** 0.1.0\
**Documentation Status:** Draft Complete\
**Review Status:** Pending\
**Implementation Status:** Not Verified

---

## 1. Purpose

The User Profile module allows users to view and manage their personal profile information, account preferences, and privacy settings.

The module must integrate with the BTLDiT authentication system, Student Dashboard, Admin CMS, Paid Student features, and other relevant project modules.

The main objectives are:

- Provide a consistent profile experience.
- Allow users to update permitted profile information.
- Protect account credentials and private information.
- Enforce permissions based on the authenticated user and assigned role.
- Support Admin, Paid Student, and general User account types.
- Keep profile data consistent across the application.
- Provide appropriate loading, validation, success, and error states.
- Establish testable acceptance criteria for future implementation.

**Important:** This document defines the expected behavior. It does not confirm that these features already exist in the application.

---

## 2. Scope

The User Profile module covers:

1. Profile overview.
2. Profile editing.
3. Profile image and avatar management.
4. Basic personal information.
5. Account information.
6. Email verification status.
7. Password change and account recovery integration.
8. Privacy preferences.
9. Account session and sign-out integration.
10. Account deletion request, where supported.
11. Role and subscription display.
12. Profile validation and error handling.
13. Database and API integration.
14. Row Level Security (RLS).
15. Responsive design and accessibility.
16. Testing, acceptance criteria, and maintenance.

Features outside the approved scope must be documented separately before implementation.

---

## 3. User Roles

BTLDiT currently uses three principal application roles.

| Role         | Description                                                                  |
| ------------ | ---------------------------------------------------------------------------- |
| Admin        | Authorized administrator who manages permitted platform operations           |
| Paid Student | Student with an active or otherwise eligible paid enrollment or subscription |
| User         | General account without the additional privileges assigned to Paid Students  |

The exact permissions must be defined by the approved role and subscription rules.

### 3.1 Admin

An Admin may be permitted to:

- View the Admin Profile page.
- Update their own permitted profile fields.
- Access authorized administrative account settings.
- Manage other users' profiles when required by the approved Admin policy.
- Review account information necessary for legitimate administrative work.
- Suspend or deactivate accounts if the Admin CMS explicitly supports these actions.
- Review appropriate security and administrative audit records.

Administrative privileges must be limited to authorized actions.

An Admin must not automatically receive unrestricted access to passwords, authentication secrets, or private user information without a legitimate, explicitly authorized requirement.

### 3.2 Paid Student

A Paid Student may be permitted to:

- View and edit their own profile.
- Manage permitted personal information.
- Change their password through the authentication system.
- Manage supported privacy preferences.
- View their account and eligible subscription or enrollment status.
- Access Student Dashboard features allowed by their enrollment.
- Sign out of their account.
- Request account deletion where the platform supports it.

Paid status must be determined by trusted server-side or database information, not by a value submitted by the browser.

### 3.3 General User

A general User may be permitted to:

- View their own profile.
- Edit their permitted personal information.
- Manage supported account settings.
- Use available privacy controls.
- Change or recover their password through the authentication system.
- View their own account status.
- Sign out of their account.

General Users must not receive Paid Student-only resources unless an approved enrollment or access rule permits them.

### 3.4 Role Comparison

| Capability                           | Admin                         | Paid Student        | General User                   |
| ------------------------------------ | ----------------------------- | ------------------- | ------------------------------ |
| View own profile                     | Yes                           | Yes                 | Yes                            |
| Edit own permitted fields            | Yes                           | Yes                 | Yes                            |
| Change password securely             | Supported                     | Supported           | Supported                      |
| View own account status              | Yes                           | Yes                 | Yes                            |
| View eligible paid enrollment        | As authorized                 | Yes                 | Not applicable unless enrolled |
| Access Admin CMS                     | Authorized Admin only         | No                  | No                             |
| Manage another user's profile        | Only with explicit permission | No                  | No                             |
| Change own role through profile form | No                            | No                  | No                             |
| Grant own paid access                | No                            | No                  | No                             |
| Request account deletion             | According to policy           | According to policy | According to policy            |

These are the intended access rules. Exact behavior must be aligned with the authentication, subscription, and Admin CMS specifications.

---

## 4. Profile Page Layout

The Profile page should use the existing BTLDiT design system and remain consistent with the rest of the application.

### 4.1 Recommended Sections

1. Profile Header.
2. Personal Information.
3. Account Information.
4. Profile Image.
5. Role and Enrollment Status.
6. Privacy Settings.
7. Security Settings.
8. Account Actions.

### 4.2 Profile Header

The profile header may contain:

- Profile image or default avatar.
- Display name.
- Username, if supported.
- Account role.
- Enrollment or paid status, when applicable.
- Profile editing action.
- Account creation date, if appropriate to display.

The interface must not expose internal authentication identifiers, secret values, or unnecessary personal data.

### 4.3 Navigation

The Profile module should be reachable through the authenticated user's account menu or dashboard navigation.

Recommended routes are illustrative:

- `/profile`
- `/profile/edit`
- `/settings/account`
- `/settings/privacy`
- `/settings/security`

The final routes must follow the actual application architecture. Do not create duplicate pages if equivalent routes already exist.

---

## 5. Profile Data Fields

The following fields are proposed for the profile record.

| Field                | Purpose                                   | Editable by User             |
| -------------------- | ----------------------------------------- | ---------------------------- |
| `id`                 | Unique profile record identifier          | No                           |
| `user_id`            | Link to the authenticated account         | No                           |
| `display_name`       | Name displayed in the application         | Yes                          |
| `username`           | Public or internal username, if supported | According to username policy |
| `avatar_url`         | Reference to the profile image            | Yes                          |
| `bio`                | Optional short profile description        | Yes                          |
| `phone`              | Optional contact number                   | According to privacy policy  |
| `country`            | Optional country information              | Yes                          |
| `preferred_language` | Preferred interface language              | Yes, if supported            |
| `created_at`         | Profile creation timestamp                | No                           |
| `updated_at`         | Last profile update timestamp             | No                           |

This is a proposed logical schema, not a verified representation of the existing database.

### 5.1 Authentication-Managed Fields

Fields such as email address, verified email status, password credentials, and authentication identifiers may belong to the authentication provider rather than the public profile table.

Requirements:

- Do not store plaintext passwords in the profile table.
- Do not allow profile editing to bypass the authentication provider's email-change flow.
- Require the appropriate verification process for sensitive account changes.
- Do not allow users to edit system-managed account identifiers.
- Keep authentication data and public profile data logically separated where appropriate.

The actual field mapping must be confirmed against the selected authentication implementation.

---

## 6. Profile Viewing

When an authenticated user opens the Profile page, the application should:

1. Validate the authenticated session.
2. Retrieve the profile associated with the current user.
3. Apply the relevant authorization rules.
4. Display permitted profile fields.
5. Show the role and applicable account status.
6. Handle missing profile data appropriately.
7. Display a loading state while data is being retrieved.
8. Display a recoverable error message if the request fails.

### Acceptance Criteria

- Users can view their own profile.
- A user cannot retrieve another user's private profile by changing a URL or request parameter.
- Unauthenticated visitors cannot access private profile information.
- Missing optional fields do not break the page.
- Data displayed after an update reflects the saved server-side values.

---

## 7. Profile Editing

Users should be able to edit only the fields permitted by the profile policy.

### 7.1 Editable Information

Depending on the approved schema, editable fields may include:

- Display name.
- Username.
- Avatar.
- Short bio.
- Phone number.
- Country.
- Preferred language.

### 7.2 Non-Editable System Fields

Ordinary profile forms must not allow users to change:

- User ID.
- Authentication ownership.
- Account creation timestamp.
- Role assignment.
- Admin privileges.
- Paid Student entitlement.
- Payment verification status.
- Other system-controlled access fields.

Administrative changes to these fields must use the appropriate trusted workflow.

### 7.3 Save Workflow

1. User opens the profile editing page.
2. The application loads the current permitted values.
3. User edits the supported fields.
4. Client-side validation provides immediate feedback.
5. The server validates the submitted data again.
6. Authorization rules verify that the user may update the target record.
7. The database stores the accepted changes.
8. The application refreshes the displayed profile.
9. A success or error message is shown.

Client-side validation improves usability but must not replace server-side validation.

### Acceptance Criteria

- Valid profile changes can be saved.
- Invalid values are rejected with clear messages.
- Users cannot change ownership or role fields through crafted requests.
- Failed requests do not show a false success message.
- Concurrent changes are handled consistently.
- Only permitted fields are updated.

---

## 8. Profile Image and Avatar Management

If profile images are supported, the upload process must validate the selected file.

### Requirements

- Accept only approved image formats.
- Enforce a configurable maximum file size.
- Validate file type and actual content where possible.
- Generate safe storage names rather than trusting arbitrary filenames.
- Store files in the designated storage service.
- Restrict upload and replacement operations to authorized users.
- Prevent unauthorized users from overwriting another user's image.
- Use a default avatar when no image is available.
- Handle failed uploads without corrupting the existing profile.
- Define whether profile images are public or private.

### Security Considerations

A filename extension alone is not sufficient to establish that a file is safe.

Storage permissions must match the profile visibility policy. Public profile images must not expose private documents or unrelated uploads.

### Acceptance Criteria

- Valid images can be uploaded within configured limits.
- Unsupported or oversized files are rejected.
- Users cannot replace another user's avatar.
- Upload errors are recoverable.
- The profile remains usable when the image is missing or unavailable.

---

## 9. Email and Account Information

Email and authentication-related information must be managed through the configured authentication provider.

### Requirements

- Display only the account information approved for the current user.
- Show email verification status where supported.
- Use the provider's approved email-change workflow.
- Require verification of a replacement email when the provider's security policy requires it.
- Handle duplicate email addresses and failed verification.
- Notify users of important account changes where supported.
- Do not expose authentication tokens or private account metadata in the interface.

Email visibility on a public profile must be controlled separately from the user's ability to view their own account email.

### Acceptance Criteria

- Users can view their own permitted account information.
- Email changes follow the configured authentication flow.
- Unverified changes are not incorrectly presented as verified.
- Other users cannot retrieve private email addresses through profile APIs.

---

## 10. Password and Authentication Security

The Profile module must integrate with the project's authentication system rather than implementing a separate password-storage mechanism.

### 10.1 Password Change

The password change flow should:

1. Confirm the user is authenticated.
2. Require any necessary reauthentication or current-password confirmation supported by the provider.
3. Apply the configured password policy.
4. Submit the change through the authentication provider.
5. Handle failure without displaying a false success message.
6. Notify the user when appropriate.
7. Apply the configured session invalidation or rotation policy after sensitive changes.

### 10.2 Password Reset

Password reset should use the approved account recovery workflow.

- Provide a clear recovery entry point.
- Avoid exposing whether an arbitrary email belongs to an account when that would create an enumeration risk.
- Use secure, time-limited recovery mechanisms provided by the authentication system.
- Never request that users send passwords through support messages.
- Never log plaintext passwords or recovery secrets.

### 10.3 Session Management

The application must use its established authentication session mechanisms.

- Protect authenticated routes.
- Handle expired sessions gracefully.
- Provide a sign-out action.
- Apply appropriate session invalidation after sensitive account events.
- Avoid storing authentication tokens or credentials in insecure client-side storage.
- Never expose server-side secret keys to browser code.

Detailed authentication and session policies should remain in the dedicated Authentication documentation.

---

## 11. Privacy Settings

Privacy settings control which profile information is visible to other users.

### 11.1 Proposed Privacy Controls

If public profiles are supported, consider:

- Profile visibility.
- Bio visibility.
- Avatar visibility.
- Contact information visibility.
- Public username visibility.
- Optional profile discovery settings.

These controls must be approved before implementation.

### 11.2 Privacy Rules

1. Collect only the information required for the intended feature.
2. Make private information inaccessible to unauthorized users.
3. Do not treat hiding an element in the frontend as access control.
4. Apply privacy rules to database queries and API responses.
5. Ensure search and activity features respect the same privacy settings.
6. Avoid exposing private profile data in logs or error messages.
7. Document data retention and deletion behavior.
8. Provide clear explanations for any supported privacy control.

### Acceptance Criteria

- Private fields are not returned to unauthorized clients.
- Changing a privacy setting produces the intended access behavior.
- Profile visibility remains consistent across relevant modules.
- Privacy changes are validated and saved through an authorized workflow.

---

## 12. Account Deletion and Deactivation

Account deletion and account deactivation are separate operations and must not be treated as interchangeable.

### Account Deactivation

Deactivation may temporarily restrict access while preserving account records according to project policy.

### Account Deletion

Deletion may require removing or anonymizing profile data, handling authentication records, and addressing related data such as posts, saved items, comments, and enrollment records.

### Requirements

- Clearly explain the consequences before confirmation.
- Require appropriate confirmation and reauthentication where needed.
- Apply the approved data retention policy.
- Handle dependencies and related records consistently.
- Prevent unauthorized deletion of another user's account.
- Record the result of the operation without storing unnecessary sensitive data.
- Provide a clear result if deletion is pending or cannot be completed immediately.

The project owner must approve the deletion and retention policy before this feature is implemented. Legal, financial, enrollment, or audit records may require separate handling.

---

## 13. Role and Subscription Status

The profile may display the current user's role and applicable subscription or enrollment status.

### Requirements

- Display role information from a trusted source.
- Display paid access only when supported by the approved entitlement logic.
- Distinguish account role from subscription or enrollment status.
- Refresh status after relevant account or enrollment changes.
- Handle expired, pending, suspended, or unavailable statuses where applicable.
- Do not trust a role or paid-status value submitted by the browser.
- Do not allow a profile form to grant additional permissions.

A Paid Student's access must be checked by the relevant authorization logic whenever protected resources are requested.

---

## 14. Database Integration

The profile module may use a profile table linked to the authentication provider.

### Proposed Logical Relationship

- One authenticated account has at most one primary profile.
- A profile belongs to one authenticated account.
- Role assignments are managed through an authorized role system.
- Enrollment or subscription information is maintained by its designated module.
- Profile metadata is separate from authentication credentials.
- Created and updated timestamps are system-managed.

### Proposed Table Responsibilities

| Data Area                    | Responsibility                                                       |
| ---------------------------- | -------------------------------------------------------------------- |
| Authentication Records       | Login identity, credentials, verification, and session-related state |
| Profiles                     | Permitted personal and display information                           |
| Role Assignments             | Authorized role information, if stored separately                    |
| Enrollments or Subscriptions | Paid access and enrollment status                                    |
| Audit Records                | Appropriate records of sensitive administrative actions              |

These are logical responsibilities, not confirmed existing table names.

### Database Rules

- Define primary and foreign key relationships.
- Enforce appropriate uniqueness constraints.
- Validate required fields.
- Use consistent timestamp handling.
- Prevent users from changing profile ownership.
- Review indexes for actual query patterns.
- Apply suitable access grants and RLS policies where supported.
- Use migrations to make schema changes reproducible.

The final schema must be checked against the actual database before any migration is written.

---

## 15. Row Level Security (RLS)

If the project uses Supabase or PostgreSQL RLS, profile access must be restricted at the database level.

### 15.1 Required Security Principles

- Enable RLS on exposed profile tables as appropriate.
- Define the allowed operations for each database role.
- Restrict ordinary users to their own profile records.
- Prevent profile ownership from being reassigned through updates.
- Validate insert and update ownership.
- Define explicit policies for read, insert, update, and delete operations.
- Review table grants as well as RLS policies.
- Keep privileged server-side credentials out of browser code.
- Test both allowed and denied operations.

### 15.2 Policy Intent

For a profile record associated with the authenticated user:

- Read: permit access only to records allowed by the profile visibility policy.
- Insert: permit only the creation of a profile associated with the authenticated identity.
- Update: permit modification of the user's own permitted profile fields.
- Delete: permit only the explicitly approved deletion workflow.

If a public profile is supported, expose only the fields intended for public access. Do not make an entire profile row public merely to display a name or avatar.

### 15.3 Verification

RLS must be tested using the actual database configuration.

Test at least:

- An unauthenticated request.
- A user reading their own profile.
- A user attempting to read another user's private profile.
- A user attempting to update another user's profile.
- A user attempting to change their own `user_id` or role.
- An authorized administrative operation.
- A request with insufficient database grants.

Supabase's official documentation explains that table grants and RLS policies work together and recommends testing permitted and denied operations. See the references in Section 23.

---

## 16. API and Backend Integration

The Profile module must use the project's existing data-access conventions.

### Possible Operations

| Operation                | Purpose                                | Authorization                         |
| ------------------------ | -------------------------------------- | ------------------------------------- |
| Read own profile         | Retrieve permitted profile information | Authenticated user                    |
| Update own profile       | Save permitted profile changes         | Profile owner                         |
| Upload avatar            | Store or replace profile image         | Profile owner                         |
| Change email             | Start the supported email-change flow  | Authenticated user and provider rules |
| Change password          | Update authentication credentials      | Authentication provider               |
| Request account deletion | Begin approved deletion workflow       | Authorized account owner              |
| Admin profile management | Manage other profiles where authorized | Explicit administrative permission    |

These are logical operations, not claims that these API endpoints already exist.

### API Requirements

- Validate authentication on protected operations.
- Validate request fields on the server.
- Derive the current user identity from the trusted authentication context.
- Do not rely on a client-provided user ID as proof of ownership.
- Return only the data needed by the requesting client.
- Use consistent error responses.
- Apply appropriate rate limiting to sensitive operations.
- Avoid returning internal errors, stack traces, or secrets.
- Log relevant security events without logging credentials or unnecessary private data.

If the project uses Supabase client queries directly, database policies and grants must enforce the required access rules.

---

## 17. Validation Rules

Validation must occur on both the client and server where applicable.

| Field        | Proposed Validation                                                   |
| ------------ | --------------------------------------------------------------------- |
| Display Name | Required if defined by the product; enforce a configured length limit |
| Username     | Enforce the approved character, length, and uniqueness rules          |
| Bio          | Optional; enforce a configured maximum length                         |
| Phone        | Optional; validate against the supported input format                 |
| Country      | Validate against the supported country list if one exists             |
| Language     | Accept only supported language options                                |
| Avatar       | Validate allowed image type, content, and file size                   |
| Email        | Use the authentication provider's validation and verification flow    |

Exact length limits and supported formats must be defined by the approved application requirements.

### Validation Behavior

- Show clear field-level error messages.
- Preserve valid form input after recoverable errors.
- Prevent accidental duplicate submissions where necessary.
- Do not expose internal database errors directly to users.
- Normalize input where appropriate.
- Apply output encoding and safe rendering for user-generated text.

---

## 18. UI States and Error Handling

The Profile interface must handle common application states.

### Loading State

Display an appropriate loading indicator while profile information is being retrieved.

### Empty State

If a profile is missing or optional fields are empty, provide a clear recovery or editing path.

### Validation Error

Identify the field requiring correction and explain the expected input.

### Network Error

Display a recoverable message and provide a retry option where appropriate.

### Permission Error

Explain that the requested action is not permitted without exposing private information.

### Session Expired

Redirect the user through the approved authentication flow and preserve a safe return path where supported.

### Save Success

Display confirmation only after the backend confirms the update.

### Save Failure

Retain recoverable form input where appropriate and explain that the changes were not saved.

---

## 19. Responsive Design and Accessibility

The Profile module must follow the BTLDiT design system.

### Responsive Requirements

- Support the project's target desktop, tablet, and mobile screen sizes.
- Use a layout that adapts to narrow screens.
- Prevent forms and action buttons from overflowing.
- Keep important account actions easy to locate.
- Ensure profile images scale without distortion.
- Make error and success messages visible on all supported layouts.

### Accessibility Requirements

- Use descriptive labels for form fields.
- Support keyboard navigation.
- Provide visible focus indicators.
- Use accessible names for icon-only buttons.
- Associate validation messages with the relevant fields.
- Maintain adequate text contrast.
- Provide alternative text where images convey meaningful information.
- Do not communicate status through color alone.
- Ensure dialogs and confirmation actions can be operated accessibly.

### Acceptance Criteria

- Core profile actions work using a keyboard.
- Form labels and error messages are accessible.
- Layout remains usable on supported screen sizes.
- Users can identify validation and save status without relying solely on color.

---

## 20. Testing Requirements

The Profile module must be tested before its implementation is marked Verified.

### Functional Tests

- View the authenticated user's profile.
- Update a valid display name.
- Reject invalid field values.
- Upload a valid profile image, if supported.
- Reject unsupported or oversized image files.
- Handle failed network requests.
- Confirm successful changes persist after reloading.
- Test password and email flows through the configured authentication provider.
- Test sign-out and session-expiration behavior.

### Authorization Tests

- Block access to private profile information while signed out.
- Prevent a general User from editing another user's profile.
- Prevent a Paid Student from granting themselves paid access.
- Prevent a user from assigning themselves the Admin role.
- Verify that profile ownership cannot be changed through crafted requests.
- Verify that administrative operations require the intended permissions.

### Privacy Tests

- Confirm private fields are not returned to unauthorized clients.
- Confirm privacy settings affect the intended access paths.
- Confirm private profile information is not leaked through search or activity responses.
- Confirm error messages do not reveal unnecessary private information.

### Regression Tests

- Existing authentication behavior remains functional.
- Student Dashboard behavior remains functional.
- Admin CMS permissions remain correct.
- Course and enrollment access remain correct.
- Related modules continue to use the correct profile information.

---

## 21. Acceptance Criteria

The User Profile module is ready for release only when its approved requirements and acceptance criteria have been verified.

### Profile Functionality

- Authenticated users can view their own permitted profile information.
- Users can update their permitted profile fields.
- Invalid inputs are rejected safely.
- Profile changes persist correctly.
- Image upload works securely if supported.
- Missing data and network failures are handled.

### Permissions and Security

- User identity is derived from the trusted authentication context.
- Users cannot modify another user's private profile.
- Users cannot change their own role or paid entitlement.
- Database grants and RLS policies have been reviewed where applicable.
- Authentication credentials and secret keys are not exposed.
- Password and email changes use the configured authentication provider.
- Account deletion follows the approved retention policy.

### Quality

- Responsive behavior has been tested.
- Accessibility requirements have been reviewed.
- Relevant functional and authorization tests pass.
- Regression tests pass.
- Known issues are documented.
- Evidence is linked to the implementation status record.

Only check an item when the work has actually been completed and appropriate evidence is available.

---

## 22. Related Documents

The User Profile module must remain consistent with these project documentation areas.

| Related Document          | Relationship                                                |
| ------------------------- | ----------------------------------------------------------- |
| `14_Admin_CMS.md`         | Administrative profile management and permissions           |
| `15_Student_Dashboard.md` | Student account settings, profile, password, and privacy    |
| `17_Roadmap.md`           | Planned implementation phases and dependencies              |
| `18_Testing.md`           | Test strategy, test cases, and verification evidence        |
| `19_Deployment.md`        | Environment configuration, migrations, and releases         |
| `20_Future_Features.md`   | Proposed profile enhancements                               |
| `21_Changelog.md`         | Recorded changes to profile requirements and implementation |

These references follow the proposed file plan. Verify each filename and its contents in the repository before treating it as an existing document.

---

## 23. Technical References

The following official sources informed the security and data-access requirements in this document.

1. **Supabase — Row Level Security**\
   [https://supabase.com/docs/guides/database/postgres/row-level-security](https://supabase.com/docs/guides/database/postgres/row-level-security)\
   Covers database authorization policies, grants, ownership checks, and policy testing.
2. **Supabase — Database Tables**\
   [https://supabase.com/docs/guides/database/tables](https://supabase.com/docs/guides/database/tables)\
   Covers table security and enabling RLS for tables exposed through the Data API.
3. **OWASP — Authentication Cheat Sheet**\
   [https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)\
   Covers authentication design and security practices.
4. **OWASP — Session Management Cheat Sheet**\
   [https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)\
   Covers session protection, secure token handling, and reauthentication after sensitive events.

These references provide general technical guidance. The final implementation must be adapted to BTLDiT's actual architecture and authentication provider.

---

## 24. Document Maintenance

Update this document whenever an approved change affects:

- Profile fields.
- Profile visibility.
- Role or subscription permissions.
- Authentication or account recovery.
- Database schema or RLS policies.
- Profile APIs.
- Image storage.
- Account deletion or retention rules.
- Accessibility requirements.
- Acceptance criteria.

### Change Record Template

**Date:** YYYY-MM-DD\
**Document Version:** X.Y.Z\
**Affected Section:** Section number or heading\
**Change Summary:** Describe the change.\
**Reason:** Explain why the change is required.\
**Implementation Reference:** Actual code or migration reference\
**Test Reference:** Actual test case or test report\
**Review Status:** Pending / Approved / Rejected

Do not invent implementation references, test results, approval status, or release dates.

---

## 25. Final Document Status

| Item                                      | Status       |
| ----------------------------------------- | ------------ |
| Profile Requirements Draft                | Complete     |
| Role Comparison                           | Documented   |
| Profile Editing Requirements              | Documented   |
| Privacy and Security Requirements         | Documented   |
| Database and API Integration Requirements | Documented   |
| RLS Requirements                          | Documented   |
| Acceptance Criteria                       | Documented   |
| Technical References                      | Included     |
| Actual Database Schema                    | Not Verified |
| Actual API Implementation                 | Not Verified |
| Actual RLS Policies                       | Not Verified |
| Test Execution                            | Not Verified |
| Approval                                  | Pending      |

---

## Conclusion

`16_User_Profile.md` defines the expected behavior, access rules, security requirements, integration points, and acceptance criteria for the BTLDiT User Profile module.

The document is ready for technical review as a specification draft. It must be compared with the actual repository, authentication configuration, database schema, and existing profile functionality before implementation status can be updated.

**Documentation Status:** Draft Complete\
**Review Status:** Pending\
**Implementation Status:** Not Verified\
**QA Status:** Not Verified

### ১৬ নম্বর ফাইলের অবস্থা

- Specification: Draft Complete
- Security research: Official Supabase ও OWASP references অন্তর্ভুক্ত
- বাস্তব কোড/ডেটাবেস যাচাই: এখনো করা হয়নি
- পরবর্তী ফাইল: `17_Roadmap.md`

পরের ধাপে `17_Roadmap.md`-এ project phases, milestones, dependencies, priorities এবং implementation tracking সাজানো হবে।


