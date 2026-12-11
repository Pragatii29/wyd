-- Triage categories for WYD? itself (replaces the class exercise's bakery labels
-- question / complaint / order / spam / job). People use the contact form to reach the WYD? team
-- about the app, so the labels say what the team has to do:
--   how_to   how WYD? works or how to use a feature (posting, audience, requests, chat, alerts)
--   account  their own account: sign-in, verification / pending, profile, photo, delete account
--   safety   a problem with another member: rude or abusive texts, harassment, fake profile,
--            unsafe meetup, under-18 user (always urgent)
--   bug      something in the app is broken or not loading
--   feedback ideas, suggestions, praise
--   spam     promotions, scams, links, price / cost questions, anything not about using WYD?
-- Old labels are cleared so every message is labelled again under the new rules.
update public.contact_messages set category = null, urgent = null;

alter table public.contact_messages drop constraint if exists contact_messages_category_check;
alter table public.contact_messages add constraint contact_messages_category_check
  check (category in ('how_to', 'account', 'safety', 'bug', 'feedback', 'spam'));
