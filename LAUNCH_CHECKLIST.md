# Soknadsklar release checklist

**Release candidate, not production sign-off.** The local API reported quote intake unavailable. This does not establish production status. Do not invite real enquiries until the production checks below pass.

## Before publishing

- [ ] Business owner: approve company details, public contact address, team roles, all 13 estimates, VAT treatment, fees and included services. Confirm the mailbox is monitored. Publish customer references only after obtaining permission.
- [ ] Building professional: review current rule outcomes in Norwegian and English against the applicable rules and local limitations. Include unknown facts, load-bearing work and a conflict with the municipal plan. Verify that no demo or AI output suggests official approval.
- [ ] Privacy owner: approve both language versions of /personvern and /vilkar, processing purposes and legal bases, processors, transfers and customer rights. Define and test retention and deletion for uploaded files, cases, logs and backups. Deleting local drafts is not server-side erasure.
- [ ] Operations: complete [case setup](CASE_INTAKE_SETUP.md), including a restore test, restricted staff access and a verified mail sender. Confirm the supported backend model and billing with an authorised test. Exercise provider failure and attachment expiry.
- [ ] Release owner: run the frontend tests, lint and production build, plus backend unittest discovery. Deploy the backend and frontend as a coordinated release. Keep the previous releases available for rollback.

## Staging and production smoke checks

1. Verify HTTPS and routing for soknadsklar.no, www.soknadsklar.no and app.soknadsklar.no. The app root should open /address. Confirm Netlify's NEXT_PUBLIC_API_URL points to the intended HTTPS backend, not localhost.
2. Start in Norwegian and English from a service link. Verify the language and project on arrival, both street and property-number searches, returning to drafts, and the link to any old website drafts. Test phone and desktop, including keyboard-only use.
3. Exercise all 13 visible projects. Include an uncertain wall, basement with unknown dimensions, garage with unchecked plan, privacy screen, attic conversion and a manual request. Check answers survive switching between direct input and the adviser. Print and download an assessment. Verify a ZIP with and without attachments.
4. Confirm demo addresses cannot send enquiries. Confirm GET /api/cases/availability returns available=true on the intended backend. With approval, submit one clearly marked synthetic test case to a controlled inbox. Verify one receipt, one staff record, correct files, staff notification and no duplicate on retry. Remove the test data under the agreed procedure.
5. Check that removing a test property under My projects removes its browser drafts and saved package without affecting another property. Confirm clearing local data is not presented as cancelling a submitted request.

## Pilot gate

Recruit 20-30 homeowners with a mix of projects and devices. Track completion without help, time to a preliminary result, correct understanding of the next action and satisfaction. Use anonymous counts and record blockers, not addresses or application details.

Suggested targets: at least 80% completion, median under three minutes, at least 90% correctly describing the next action, average satisfaction at least 4.5/5 and no unresolved critical issues. These are targets, not measured results.
