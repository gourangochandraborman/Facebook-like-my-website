`18_Testing.md` ফাইলটি BTLDiT-এর আগের ডকুমেন্টগুলোর ধারাবাহিকতায় তৈরি করছি। এখানে শুধু সাধারণ UI টেস্ট নয়—Admin / Paid Student / User permission, database ও RLS security, regression testing, bug tracking এবং release acceptance criteria-ও থাকবে।

ডকুমেন্টটি তৈরি করার সময় OWASP-এর Web Security Testing Guide, Playwright-এর testing best practices এবং Supabase-এর database/RLS testing নির্দেশনা অনুসরণ করছি।&#x20;

[image](https://www.google.com/s2/favicons?domain=https://owasp.org\&sz=32)

OWASP Foundation

+3



# 18_Testing.md

# BTLDiT — Testing Strategy, Test Cases, Security Testing & Acceptance Criteria

**Project:** Best Time Learn – Digital IT (BTLDiT)\
**Document ID:** BTLDiT-DOC-018\
**Version:** 1.0\
**Status:** Draft Complete — Review Pending\
**Implementation Status:** Not Verified\
**Last Updated:** 2026-10-27

---

## 1. Purpose of This Document

This document defines the testing strategy for the BTLDiT platform. It explains how to verify features, identify defects, protect user data, test role-based permissions, prevent regressions, and determine whether a feature is ready for release.

Testing must verify both the visible user experience and the actual behavior of the backend, database, authentication system, and authorization rules.

**Important:** This document describes the required testing process. It does not mean that the tests have already been executed or passed.

## 2. Testing Objectives

The primary objectives are:

- Verify that each feature works according to its requirements.
- Ensure that Admin, Paid Student, and User permissions are enforced correctly.
- Prevent unauthorized access to private posts, profiles, documents, and other protected data.
- Verify authentication, session handling, validation, and error handling.
- Confirm that the interface works on mobile, tablet, and desktop.
- Protect existing functionality when new features are added.
- Test database constraints, API behavior, and Row Level Security (RLS), where applicable.
- Identify, document, prioritize, and resolve bugs.
- Establish clear acceptance criteria before releasing a feature.
- Maintain a reproducible record of test results.

## 3. Testing Principles

### 3.1 Requirements Before Testing

Every test must be connected to a requirement, feature specification, or documented acceptance criterion.

### 3.2 Test Actual User Behavior

Tests should verify what users can see and do, not only internal implementation details.

### 3.3 Verify Permissions at Every Layer

Hiding a button in the frontend is not sufficient security. Protected actions and data must also be enforced by the backend, database policies, or other trusted server-side controls.

### 3.4 Test Positive and Negative Cases

For every important action, test both the expected successful result and the conditions under which the action must be rejected.

### 3.5 Protect Production Data

Use a dedicated test or staging environment whenever possible. Never perform destructive experiments against production data without an approved procedure.

### 3.6 Prevent Regressions

After changing a feature, test the affected feature and related functionality that could be affected by the change.

### 3.7 Record Evidence

Record the test case, environment, result, date, and any relevant error message or screenshot. Never mark an unexecuted test as passed.

## 4. Testing Scope

### 4.1 In Scope

- Authentication and account management
- User profiles and account settings
- Role-based access control
- Public and private posts
- Rich-text editor and content validation
- Image and file uploads
- Comments and interactions, when implemented
- Courses, learning resources, and related pages
- Search, filtering, pagination, and navigation
- Database operations and RLS policies
- API requests and responses
- Error, loading, empty, and success states
- Responsive layout and accessibility
- Performance and basic reliability
- Deployment configuration and environment variables
- Regression testing and release readiness

### 4.2 Out of Scope Unless Separately Approved

- Formal third-party penetration testing
- Independent security certification
- A guaranteed accessibility or performance certification
- Testing third-party systems beyond the integration points BTLDiT controls
- Features that are not yet implemented or included in the approved requirements

Out-of-scope testing must not be represented as completed.

## 5. Roles and Test Accounts

Use separate test accounts for each role.

| Test role         | Purpose                                                   |
| ----------------- | --------------------------------------------------------- |
| Admin             | Verify administrative access and management actions       |
| Paid Student      | Verify paid-member access and protected learning features |
| User              | Verify ordinary user access and restrictions              |
| Anonymous visitor | Verify public pages and signed-out restrictions           |
| User A / User B   | Verify ownership, privacy, and cross-account isolation    |

Use synthetic test data and non-production accounts. Do not place real passwords, private student records, payment details, or personal information in test reports.

### 5.1 Role-Based Permission Matrix

The matrix below defines intended behavior at a high level. Exact permissions must be confirmed against the approved requirements and implemented authorization rules.

| Action                              | Anonymous                               | User                           | Paid Student                            | Admin                                   |
| ----------------------------------- | --------------------------------------- | ------------------------------ | --------------------------------------- | --------------------------------------- |
| View approved public content        | Allow                                   | Allow                          | Allow                                   | Allow                                   |
| View own profile                    | Deny unless public profile is supported | Allow after login              | Allow after login                       | Allow for own profile                   |
| Edit own profile                    | Deny                                    | Allow after login              | Allow after login                       | Allow for own profile                   |
| Edit another user's private profile | Deny                                    | Deny                           | Deny                                    | Only through authorized admin functions |
| View private content                | Deny                                    | Deny unless explicitly granted | Only when explicitly authorized         | According to admin permissions          |
| Access paid-only features           | Deny                                    | Deny                           | Allow when subscription/access is valid | According to approved admin policy      |
| Change another user's role          | Deny                                    | Deny                           | Deny                                    | Authorized administrators only          |
| Access private student data         | Deny                                    | Deny                           | Own data or explicitly authorized data  | Only when required and authorized       |

**Security rule:** A role label or frontend state must never be the sole basis for granting access. Every protected operation must be authorized by a trusted server-side control.

## 6. Testing Levels

### 6.1 Unit Testing

Test individual functions and components in isolation.

Examples:

- Form validation
- Permission decision helpers
- Content visibility rules
- Input formatting
- Data transformation
- Subscription eligibility calculations

### 6.2 Integration Testing

Verify that connected components work together.

Examples:

- Login form and authentication provider
- Profile form and database
- File uploader and storage service
- Post editor and content API
- Role information and authorization checks
- Database queries and RLS policies

### 6.3 End-to-End Testing

Test complete user journeys through the interface.

Examples:

- User signs up, signs in, edits a profile, and signs out.
- Admin creates content and publishes it.
- A user attempts to access private content and is denied.
- An eligible Paid Student accesses an authorized learning feature.
- An administrator updates a setting and verifies the result.

### 6.4 Security Testing

Test authentication, authorization, session handling, input validation, data isolation, file upload controls, API protection, and database policies.

### 6.5 Regression Testing

Repeat existing tests after code changes, bug fixes, dependency updates, or deployment changes.

### 6.6 Acceptance Testing

Confirm that a feature satisfies its documented requirements and is suitable for its intended users.

## 7. Test Environment and Preparation

Before executing a test suite, document the environment.

| Item                | Required information                      |
| ------------------- | ----------------------------------------- |
| Environment         | Local, staging, or production             |
| Application version | Commit hash, build ID, or release version |
| Browser             | Name and version                          |
| Device              | Desktop, tablet, or mobile                |
| Backend             | API and service environment               |
| Database            | Test database or isolated test schema     |
| Test account        | Synthetic account identifier and role     |
| Test data           | Dataset or fixture identifier             |
| Tester              | Responsible person                        |
| Date                | Execution date and time                   |
| Result              | Pass, Fail, Blocked, or Not Run           |

### 7.1 Environment Safety Rules

- Never use production administrator credentials in automated test scripts.
- Never commit secrets or service-role keys to source control.
- Do not disable RLS merely to make a test pass.
- Reset test data between tests when required.
- Keep automated tests isolated so one test does not depend on another test's side effects.
- Mock or control third-party dependencies when their live behavior is not part of the test objective.
- Confirm that destructive tests target the intended test environment.

## 8. Test Case Format

Every test case should use the following format:

- **Test ID:** Unique identifier
- **Feature:** Feature being tested
- **Priority:** Critical, High, Medium, or Low
- **Preconditions:** Required setup
- **Steps:** Actions performed
- **Expected result:** Required behavior
- **Actual result:** Observed behavior
- **Status:** Not Run, Pass, Fail, or Blocked
- **Evidence:** Screenshot, log, or test report when useful
- **Defect ID:** Related bug identifier, if applicable

## 9. Core Functional Test Cases

The following cases form the initial test inventory. Their status remains **Not Run** until someone executes them and records the evidence.

### 9.1 Authentication

| Test ID  | Test scenario                           | Expected result                                                                     | Priority |
| -------- | --------------------------------------- | ----------------------------------------------------------------------------------- | -------- |
| AUTH-001 | Register with valid data                | Account is created according to the configured registration flow                    | High     |
| AUTH-002 | Register with invalid or missing fields | Invalid input is rejected with useful feedback                                      | High     |
| AUTH-003 | Register with an existing email         | Duplicate registration is handled safely                                            | High     |
| AUTH-004 | Sign in with valid credentials          | User is authenticated and redirected appropriately                                  | Critical |
| AUTH-005 | Sign in with invalid credentials        | Access is denied without exposing sensitive information                             | Critical |
| AUTH-006 | Sign out                                | Session is ended and protected pages are no longer accessible                       | Critical |
| AUTH-007 | Open a protected route while signed out | User is redirected or shown an access-denied response                               | Critical |
| AUTH-008 | Reload a page after sign-in             | Session behavior matches the approved authentication design                         | High     |
| AUTH-009 | Attempt password reset                  | Approved reset flow works without revealing whether an account exists unnecessarily | High     |
| AUTH-010 | Reuse a revoked or expired session      | Protected operations are rejected                                                   | Critical |

### 9.2 User Profile and Account Settings

| Test ID  | Test scenario                            | Expected result                                             | Priority |
| -------- | ---------------------------------------- | ----------------------------------------------------------- | -------- |
| PROF-001 | View own profile                         | Authorized profile information is displayed                 | High     |
| PROF-002 | Update profile fields                    | Valid changes are saved and displayed correctly             | High     |
| PROF-003 | Submit invalid profile data              | Invalid fields are rejected with clear feedback             | Medium   |
| PROF-004 | Upload an allowed profile image          | Valid image is stored and displayed                         | Medium   |
| PROF-005 | Upload an unsupported or oversized file  | Upload is rejected safely                                   | High     |
| PROF-006 | User A attempts to edit User B's profile | Unauthorized change is rejected                             | Critical |
| PROF-007 | Reload after saving a profile            | Persisted data remains correct                              | High     |
| PROF-008 | Attempt account deletion, if supported   | Confirmation and authorized deletion flow work as specified | High     |

### 9.3 Posts and Content Visibility

| Test ID  | Test scenario                                 | Expected result                                             | Priority |
| -------- | --------------------------------------------- | ----------------------------------------------------------- | -------- |
| POST-001 | Create a valid post                           | Post is saved according to the approved publishing workflow | High     |
| POST-002 | Submit an empty required title                | Submission is rejected                                      | Medium   |
| POST-003 | Publish public content                        | Authorized visitors can access the published content        | High     |
| POST-004 | Create private content                        | Only authorized users can access it                         | Critical |
| POST-005 | User A attempts to read User B's private post | Access is denied                                            | Critical |
| POST-006 | Change public content to private              | Unauthorized viewers lose access to the content             | Critical |
| POST-007 | Edit content without permission               | Change is rejected                                          | Critical |
| POST-008 | Delete content without permission             | Deletion is rejected                                        | Critical |
| POST-009 | Refresh after saving content                  | Correct persisted content is displayed                      | High     |
| POST-010 | Submit malformed rich text                    | Invalid or unsafe content is handled safely                 | High     |

### 9.4 Rich-Text Editor

| Test ID  | Test scenario                              | Expected result                                      | Priority |
| -------- | ------------------------------------------ | ---------------------------------------------------- | -------- |
| EDIT-001 | Format headings, paragraphs, and lists     | Supported formatting is saved and rendered correctly | Medium   |
| EDIT-002 | Apply bold, italic, and underline          | Formatting is applied as specified                   | Low      |
| EDIT-003 | Insert a valid link                        | Link is displayed and handled safely                 | High     |
| EDIT-004 | Insert an allowed image                    | Image is displayed and persists after reload         | Medium   |
| EDIT-005 | Submit malicious HTML or script-like input | Unsafe content is rejected or safely sanitized       | Critical |
| EDIT-006 | Edit and resave existing content           | Previous valid content is retained as expected       | High     |

### 9.5 Search, Navigation, and Interface States

| Test ID | Test scenario                       | Expected result                                        | Priority |
| ------- | ----------------------------------- | ------------------------------------------------------ | -------- |
| UI-001  | Open every approved navigation link | Correct page opens without unexpected errors           | Medium   |
| UI-002  | Search for an existing item         | Relevant matching results are shown                    | Medium   |
| UI-003  | Search for a nonexistent item       | A clear empty state is displayed                       | Low      |
| UI-004  | Simulate a slow request             | Loading state appears and the interface remains usable | Medium   |
| UI-005  | Simulate a failed request           | A useful error state appears without exposing secrets  | High     |
| UI-006  | Submit a form twice quickly         | Duplicate actions are prevented when required          | Medium   |
| UI-007  | Open an invalid route               | A suitable not-found or access-denied page appears     | Medium   |

### 9.6 Paid Features and Subscription Access

These tests apply only if the relevant paid-access features have been implemented.

| Test ID  | Test scenario                                   | Expected result                                                | Priority |
| -------- | ----------------------------------------------- | -------------------------------------------------------------- | -------- |
| PAID-001 | Eligible Paid Student opens a protected feature | Access is granted according to the approved rules              | High     |
| PAID-002 | Ordinary User opens a paid-only feature         | Access is denied                                               | Critical |
| PAID-003 | Expired subscription attempts access            | Access follows the documented expiry policy                    | Critical |
| PAID-004 | Client modifies a role or subscription value    | Unauthorized privilege escalation is prevented                 | Critical |
| PAID-005 | Subscription status changes                     | Access updates according to the approved synchronization rules | High     |

## 10. Security Testing Strategy

Security testing must follow a documented scope and use authorized test accounts and environments. The OWASP Web Security Testing Guide provides structured guidance for testing authentication, authorization, sessions, input validation, business logic, and APIs. See the references at the end of this document.

### 10.1 Authentication and Session Security

Verify that:

- Passwords are handled by the approved authentication provider or secure password-hashing implementation.
- Authentication errors do not unnecessarily reveal account existence.
- Protected pages and API endpoints require the appropriate authentication.
- Sign-out and session revocation behave as specified.
- Password reset links or tokens expire according to the provider's configuration.
- Authentication secrets are not exposed in URLs, browser logs, or public responses.
- Session cookies and tokens follow the application's security model.
- Sensitive account changes require the intended verification or reauthentication, where appropriate.

### 10.2 Authorization and Privilege Escalation

Test every role against every protected operation.

- Anonymous visitors cannot perform authenticated actions.
- Users cannot modify another user's private data.
- Paid-only features cannot be unlocked by changing frontend state.
- Ordinary users cannot grant themselves administrative privileges.
- Direct API requests receive the same authorization checks as interface actions.
- Object identifiers cannot be manipulated to access another user's records.
- Administrative operations are restricted to explicitly authorized administrators.

### 10.3 Database and Row Level Security (RLS)

If Supabase/Postgres RLS is used:

- Enable RLS on exposed tables that require it.
- Define policies for each required database operation.
- Verify `SELECT`, `INSERT`, `UPDATE`, and `DELETE` separately where applicable.
- Test anonymous, authenticated, record-owner, non-owner, and authorized-admin access.
- Confirm that grants and RLS policies work together as intended.
- Test policies through the database or API, not only through the frontend.
- Add automated database policy tests when supported by the project setup.
- Verify that private records cannot be accessed through alternate queries or direct API calls.

Example security test:

1. Create two synthetic accounts: User A and User B.
2. Create a private record owned by User A.
3. Authenticate as User B.
4. Attempt to read or modify User A's record using the supported API.
5. Confirm that the operation is denied and the record remains unchanged.
6. Repeat the relevant checks without authentication.

**Acceptance rule:** An unauthorized read or write is a critical failure, even if the normal UI hides the relevant button.

### 10.4 Input Validation and Injection

Test user-controlled inputs such as:

- Titles and descriptions
- Profile fields
- Search queries
- URLs and rich-text content
- File names and metadata
- API parameters and request bodies

Verify that inputs are validated on the server or trusted backend, unsafe output is handled appropriately, database queries use safe parameterization, and unexpected input does not cause data exposure or unauthorized execution.

### 10.5 File Upload Security

Verify that:

- Only approved file types are accepted.
- File size and dimensions, where relevant, respect documented limits.
- File type validation does not rely only on the filename extension.
- Uploaded files receive safe storage and access permissions.
- Private uploads are not unintentionally public.
- Dangerous filenames and malformed file content are handled safely.
- Failed uploads do not leave inconsistent database records.
- Upload limits cannot be bypassed by changing client-side validation.

### 10.6 API Security

For each protected endpoint, test:

- Missing authentication
- Invalid or expired authentication
- Insufficient permissions
- Invalid request fields
- Missing required fields
- Unexpected data types
- Invalid record identifiers
- Excessively large requests
- Repeated requests where rate limiting is required
- Error responses and sensitive data exposure

Confirm that the API returns appropriate status codes and does not disclose stack traces, internal secrets, database credentials, or unnecessary private information.

### 10.7 Cross-Site Scripting (XSS) and Unsafe Content

Use controlled, non-destructive test inputs in the authorized test environment.

Verify that content submitted through posts, profile fields, rich-text editors, and other user input locations cannot execute unintended scripts when rendered.

Do not treat a text field as safe simply because the frontend restricts its format. Validate and encode or sanitize content appropriately at the relevant trust boundaries.

### 10.8 Secrets and Configuration

Check that:

- Private API keys and service-role credentials are not exposed in client bundles.
- Environment variables are configured separately for development, staging, and production.
- Debug mode and verbose error reporting are disabled where inappropriate in production.
- Source control does not contain real secrets.
- Production access is limited to authorized personnel.
- Dependency and configuration issues are reviewed before release.

### 10.9 Security Test Outcome

Any confirmed unauthorized access to private information, privilege escalation, authentication bypass, or unauthorized destructive action must block release until resolved or formally addressed through an approved risk decision.

## 11. Responsive Design and Accessibility Testing

### 11.1 Responsive Testing

Test at minimum:

- Small mobile screen
- Large mobile screen
- Tablet
- Laptop
- Desktop or wide display

Verify:

- No unintended horizontal overflow.
- Navigation works at each supported viewport.
- Forms and buttons remain usable.
- Text is readable without overlapping other content.
- Dialogs and menus fit the viewport.
- Tables and cards remain usable on small screens.
- Images preserve suitable proportions.
- Loading, empty, and error states remain readable.

Exact viewport sizes should be recorded in the test report.

### 11.2 Accessibility Testing

Check:

- Keyboard navigation and visible focus indicators.
- Appropriate labels for form inputs.
- Meaningful headings and page structure.
- Alternative text for meaningful images.
- Sufficient text and interface contrast.
- Accessible names for interactive controls.
- Useful validation messages.
- Appropriate focus handling in dialogs.
- Reduced reliance on color alone to communicate status.

Where appropriate, combine manual checks with automated accessibility tools. An automated scan alone does not establish full accessibility compliance.

## 12. Performance and Reliability Testing

Test performance against measurable targets approved for the project.

Review:

- Initial page rendering and navigation.
- Large content lists and pagination.
- Image loading and optimization.
- Search and database query response time.
- Slow network behavior.
- API timeouts and failed requests.
- Repeated submissions and duplicate requests.
- Error recovery and retry behavior.
- Resource usage on supported devices.

Do not invent performance targets after testing. Define the target, measurement method, test environment, and acceptable result before treating a performance test as passed.

## 13. Regression Testing

Regression testing confirms that changes do not break previously working functionality.

### 13.1 When Regression Tests Are Required

Run relevant regression tests after:

- Adding a new feature.
- Changing authentication or role permissions.
- Modifying database tables or RLS policies.
- Changing shared UI components.
- Updating dependencies.
- Fixing a reported bug.
- Changing environment variables or deployment configuration.
- Releasing a new application version.

### 13.2 Regression Test Checklist

- Authentication and sign-out still work.
- Existing routes still load correctly.
- User profile changes persist.
- Public content remains accessible as intended.
- Private content remains protected.
- Admin and Paid Student permissions remain correct.
- Database operations respect authorization policies.
- Uploads and content rendering still work.
- Search, navigation, and forms remain functional.
- Responsive layouts remain usable.
- Error and loading states remain correct.
- No critical console errors or backend failures remain.
- Previously fixed bugs do not reappear.

### 13.3 Regression Rules

A regression test must be independent and repeatable. Avoid tests that pass only because a previous test left behind data, cookies, or session state.

Automated end-to-end tests should prefer user-visible behavior and resilient locators rather than fragile implementation-specific selectors.

## 14. Bug Reporting and Defect Management

### 14.1 Bug Report Template

Each defect should contain:

- **Bug ID:** BUG-001
- **Title:** Short, specific description
- **Environment:** Local or staging, browser, device, and version
- **Severity:** Critical, High, Medium, or Low
- **Priority:** Immediate, High, Normal, or Low
- **Preconditions:** Required account or data
- **Steps to reproduce:** Numbered steps
- **Expected result:** Correct behavior
- **Actual result:** Observed behavior
- **Evidence:** Screenshot, logs, or sanitized request details
- **Related requirement:** Requirement or test ID
- **Assigned owner:** Responsible person
- **Status:** Open, In Progress, Fixed, Ready for Retest, Verified, or Reopened

Do not include passwords, session tokens, secret keys, or unnecessary personal data in bug reports.

### 14.2 Severity Definitions

| Severity | Meaning                                                                                           |
| -------- | ------------------------------------------------------------------------------------------------- |
| Critical | Authentication bypass, unauthorized private-data access, privilege escalation, or major data loss |
| High     | Core feature failure, serious authorization defect, or major workflow disruption                  |
| Medium   | Important feature defect with a reasonable workaround                                             |
| Low      | Minor visual issue, copy issue, or low-impact inconvenience                                       |

Severity measures impact. Priority determines how urgently the defect should be addressed.

### 14.3 Bug Fix Workflow

1. Report and reproduce the defect.
2. Confirm the expected behavior from the requirements.
3. Assign severity and priority.
4. Identify and implement the fix.
5. Run the original failing test.
6. Run related regression tests.
7. Verify the fix in the intended environment.
8. Record evidence and close the issue only after successful verification.

A developer's statement that a bug is fixed is not the same as a verified test result.

## 15. Acceptance Criteria

A feature is accepted only when its documented requirements have been verified.

### 15.1 Functional Acceptance

- Required user journeys work as specified.
- Valid data is saved correctly.
- Invalid data is rejected safely.
- Loading, success, empty, and error states are handled.
- Required navigation and links work.
- The feature works at supported screen sizes.

### 15.2 Security Acceptance

- Protected operations enforce authentication and authorization.
- Users cannot access another user's private data without explicit authorization.
- Role changes cannot be performed by unauthorized users.
- Relevant RLS policies and database permissions are tested.
- Input validation and file upload controls are verified.
- No unresolved release-blocking security defects remain.

### 15.3 Quality Acceptance

- Relevant automated tests pass.
- Relevant manual tests pass.
- Regression tests pass.
- No unresolved Critical defects remain.
- High-severity defects are resolved or have a documented, approved release decision.
- Deployment configuration and environment variables are checked.
- Test results and known limitations are recorded.
- The feature's implementation status is supported by actual evidence.

### 15.4 Release Decision

Use one of these outcomes:

- **Accepted:** Required tests pass and release criteria are met.
- **Accepted with documented limitations:** Only explicitly approved non-blocking issues remain.
- **Rejected:** One or more required acceptance criteria fail.
- **Blocked:** Testing cannot be completed because of an environment, dependency, access, or setup issue.

Security-critical failures must not be waived informally.

## 16. Test Status Definitions

Use the following status values consistently:

| Status         | Meaning                                             |
| -------------- | --------------------------------------------------- |
| Not Run        | Testing has not started                             |
| In Progress    | Testing is underway                                 |
| Pass           | Actual result meets the expected result             |
| Fail           | Actual result does not meet the expected result     |
| Blocked        | Testing cannot proceed                              |
| Not Applicable | The test does not apply to the approved scope       |
| Needs Retest   | A change has been made and verification is required |

A test can be marked **Pass** only after execution. A written test plan, screenshot of the UI, or successful build alone does not prove that every test has passed.

## 17. Test Tracking and Reporting

Maintain a test register in the repository or approved project tracker.

Suggested summary:

| Metric                | Definition                              |
| --------------------- | --------------------------------------- |
| Total tests           | All tests in the approved scope         |
| Executed tests        | Tests actually run                      |
| Passed tests          | Executed tests that meet expectations   |
| Failed tests          | Executed tests that fail                |
| Blocked tests         | Tests that could not proceed            |
| Pass rate             | Passed ÷ executed × 100                 |
| Open critical defects | Unresolved Critical defects             |
| Open high defects     | Unresolved High defects                 |
| Regression status     | Result of the required regression suite |

**Important:** Report the pass rate alongside the number of executed tests. A high pass rate based on very few tests is not evidence of release readiness.

## 18. Recommended Automation Strategy

Automation should be introduced incrementally according to project complexity and the existing technology stack.

### 18.1 Unit and Component Tests

Use the test framework compatible with the application's framework and build tools.

Prioritize validation functions, reusable components, and important permission-related logic.

### 18.2 API and Database Tests

Use automated API tests and, where Supabase/Postgres is used, database policy tests such as pgTAP through the supported Supabase CLI workflow.

Test both allowed and denied access.

### 18.3 End-to-End Tests

Playwright is a suitable option for browser-based end-to-end tests when compatible with the project.

Prioritize:

1. Authentication
2. Protected route access
3. Role-based permissions
4. Public and private content
5. Profile updates
6. Critical learning workflows

Keep test data controlled and tests isolated. Run relevant tests on each change or pull request when CI/CD is configured.

### 18.4 Continuous Integration

If a CI pipeline is configured, the release workflow should run the appropriate checks before deployment:

1. Dependency and configuration checks.
2. Linting and type checking where supported.
3. Unit and integration tests.
4. Database and authorization tests.
5. Required end-to-end and regression tests.
6. Build verification.
7. Deployment approval and post-deployment smoke tests.

Do not claim that automated CI testing is active until the workflow exists and has been verified.

## 19. Minimum Release Test Suite

Before a production release, execute the following minimum checks where applicable:

- Public pages load correctly.
- Valid sign-in works.
- Invalid sign-in is rejected.
- Sign-out prevents continued protected access.
- User cannot access unauthorized private records.
- Paid-only features enforce the approved eligibility rules.
- Admin-only actions reject unauthorized users.
- Profile updates persist correctly.
- Public/private content rules work.
- File uploads enforce the approved restrictions.
- API and database authorization tests pass.
- Critical workflows work on supported screen sizes.
- Relevant regression tests pass.
- No release-blocking defects remain.
- Deployment and environment settings are reviewed.
- Test results and the release decision are recorded.

## 20. Definition of Done for Testing

Testing is complete for a feature when:

1. The approved requirements and acceptance criteria are clear.
2. Applicable test cases have been identified.
3. Required tests have actually been executed.
4. Results are recorded with the correct status.
5. Failures have been investigated and tracked.
6. Relevant defects have been fixed and retested.
7. Security and authorization checks have been completed where applicable.
8. Relevant regression tests have passed.
9. Known limitations and remaining risks are documented.
10. The release decision has been recorded by the authorized reviewer.

A feature must not be marked fully tested when required security tests remain unexecuted.

## 21. Related Documents

- `16_User_Profile.md` — User Profile, Account Settings, Privacy & Permissions
- `17_Roadmap.md` — Project Roadmap, Phases, Milestones & Implementation Tracking
- `19_Deployment.md` — Deployment, Environment Configuration & Release Process
- `20_Future_Features.md` — Future Features & Enhancement Planning
- `21_Changelog.md` — Change History and Release Notes

## 22. Official References

1. **OWASP Web Security Testing Guide**\
   [https://owasp.org/projects/web-security-testing-guide](https://owasp.org/projects/web-security-testing-guide)
2. **OWASP Web Security Testing — Stable Guide**\
   [https://wstg.owasp.org/stable/4-Web_Application_Security_Testing/](https://wstg.owasp.org/stable/4-Web_Application_Security_Testing/)
3. **Playwright — Best Practices**\
   [https://playwright.dev/docs/best-practices](https://playwright.dev/docs/best-practices)
4. **Supabase — Row Level Security**\
   [https://supabase.com/docs/guides/database/postgres/row-level-security](https://supabase.com/docs/guides/database/postgres/row-level-security)
5. **Supabase — Testing Your Database**\
   [https://supabase.com/docs/guides/database/testing](https://supabase.com/docs/guides/database/testing)

These references provide technical guidance. BTLDiT's final test coverage must be adapted to its actual architecture, requirements, and implemented features.

## 23. Document Maintenance

Update this document whenever:

- A new feature introduces new user journeys.
- Roles or permission rules change.
- Database tables, APIs, or RLS policies change.
- A significant security defect is discovered.
- Release criteria change.
- New automated tests are added or removed.

Every meaningful change should be recorded in `21_Changelog.md`.

## 24. Final Status

- **Document:** `18_Testing.md`
- **Document status:** Draft Complete
- **Review status:** Pending
- **Test execution:** Not Verified
- **Security verification:** Not Verified
- **Regression verification:** Not Verified
- **Release acceptance:** Pending actual test results

**Final rule:** Documentation defines what must be tested; only recorded execution evidence establishes what has passed.

### পরবর্তী ধাপ

পরবর্তী ফাইল হবে `19_Deployment.md` — Deployment Strategy, Environment Variables, Build & Release Process, Production Security এবং Rollback Plan।

এখন পর্যন্ত `18_Testing.md`-এ টেস্টিংয়ের পরিকল্পনা ও গ্রহণযোগ্যতার শর্ত লেখা হয়েছে; বাস্তবে টেস্ট চালিয়ে Pass/Fail ফলাফল যাচাই করা হয়নি।