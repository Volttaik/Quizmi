-- Removes the tables that existed only for the retired WhatsApp bot.
--
-- The bot (a separate Baileys service) and its web API are gone, so account
-- links, pending link codes, link-confirmation throttle rows and outgoing card
-- message ids have no reader left. Migrations 0006 and 0007 stay in place as
-- applied history; this migration drops what they created on existing
-- databases as well as on fresh ones.
--
-- Only bot-exclusive tables are touched: users, courses, questions, attempts,
-- payments and purchases are untouched.

DROP INDEX IF EXISTS whatsapp_card_messages_jid_idx;
DROP TABLE IF EXISTS whatsapp_card_messages;

DROP INDEX IF EXISTS whatsapp_link_confirm_failures_user_idx;
DROP TABLE IF EXISTS whatsapp_link_confirm_failures;

DROP INDEX IF EXISTS whatsapp_link_codes_jid_idx;
DROP TABLE IF EXISTS whatsapp_link_codes;

DROP INDEX IF EXISTS whatsapp_links_active_jid;
DROP INDEX IF EXISTS whatsapp_links_active_user;
DROP TABLE IF EXISTS whatsapp_links;
