/**
 * nx7 lead webhook: saves "Book a demo" leads from the widget into a Google Sheet
 * and emails you each new lead.
 *
 * Setup:
 * 1. Create a Google Sheet named "nx7 Leads". Extensions > Apps Script. Paste this file.
 * 2. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 * 3. Copy the web app URL into window.nx7Config.leadWebhook on your site.
 */
const NOTIFY_EMAIL = "shuakai15@gmail.com";
const SHEET_NAME = "Leads";

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);
  try {
    const d = JSON.parse(e.postData.contents || "{}");
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) sh.appendRow(["Received", "Name", "Email", "Business / need", "Page", "Source"]);
    const clean = v => String(v || "").slice(0, 500).replace(/^[=+\-@]/, "'$&"); // block formula injection
    sh.appendRow([new Date(), clean(d.name), clean(d.email), clean(d.business || d.need), clean(d.page), clean(d.source)]);
    MailApp.sendEmail(NOTIFY_EMAIL, "New nx7 lead: " + clean(d.name),
      "Name: " + clean(d.name) + "\nEmail: " + clean(d.email) + "\nBusiness: " + clean(d.business) + "\nPage: " + clean(d.page));
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
