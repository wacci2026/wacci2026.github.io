const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const base = { fullName: 'Ada Lovelace', email: 'ada@example.com', institution: 'University', country: 'Colombia', authorStatus: 'author', paperIds: '12', position: 'student', travelGrant: 'yes', feeWaiver: 'no', codeOfConduct: 'accept', feeOption: 'advanced' };

for (const filename of ['Code.gs', 'Code.faster.gs']) {
  function backend() {
    const rows = [];
    const files = [];
    const sentEmails = [];
    const settings = { failMail: false, quota: 100, aliases: ['wacci2026@gmail.com'], imageStatus: 200, failBrandedPdf: false };
    const cache = new Map();
    const properties = new Map([['RECEIPT_FOLDER_ID', 'private-folder']]);
    const sheet = {
      getLastColumn: () => rows[0].length,
      getLastRow: () => rows.length,
      getRange: (r, c, nr = 1, nc = 1) => {
        // Faster backend searches an A1 column range for duplicate emails.
        if (typeof r === 'string') { r = 2; c = 4; nr = rows.length - 1; }
        const values = () => rows.slice(r - 1, r - 1 + nr).map(row => row.slice(c - 1, c - 1 + nc).map(v => String(v ?? '')));
        const finder = (needle) => ({ matchEntireCell() { return this; }, matchCase() { return this; }, findAll: () => values().flatMap((row, i) => row[0] === needle ? [{ getRow: () => r + i }] : []), findNext() { return this.findAll()[0] || null; } });
        return { getDisplayValues: values, getDisplayValue: () => values()[0][0], setValue: value => { rows[r - 1][c - 1] = value; }, createTextFinder: finder };
      },
      appendRow: row => rows.push(row),
    };
    const context = vm.createContext({
      ContentService: { MimeType: { JSON: "json" }, createTextOutput: json => ({ setMimeType: () => JSON.parse(json) }) },
      MailApp: { getRemainingDailyQuota: () => settings.quota, sendEmail: options => { if (settings.failMail) throw new Error('Temporary mail failure'); sentEmails.push(options); } },
      Session: { getEffectiveUser: () => ({ getEmail: () => 'deployer@example.test' }) },
      GmailApp: {
        getAliases: () => settings.aliases,
        sendEmail: (to, subject, body, options) => {
          if (settings.failMail) throw new Error('Temporary mail failure');
          sentEmails.push({ to, subject, body, ...options });
        },
      },
      UrlFetchApp: { fetch: () => ({ getResponseCode: () => settings.imageStatus, getBlob: () => ({ getContentType: () => 'image/png', getBytes: () => [137,80,78,71] }) }) },
      HtmlService: { createHtmlOutput: html => ({ getBlob: () => ({ getAs: type => {
        if (settings.failBrandedPdf && html.includes('<img')) throw new Error('Branding conversion failed');
        return { html, type, setName(name) { this.name = name; return this; } };
      } }) }) },
      console: { log() {}, warn() {}, error() {} },
      LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
      CacheService: { getScriptCache: () => ({ get: key => cache.get(key), put: (key, value) => cache.set(key, value) }) },
      PropertiesService: { getScriptProperties: () => ({ getProperty: key => properties.get(key), setProperty: (key, value) => properties.set(key, value), getProperties: () => Object.fromEntries(properties), deleteProperty: key => properties.delete(key) }) },
      SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => sheet }), flush() {} },
      Utilities: { getUuid: () => require('node:crypto').randomUUID(), base64Decode: s => Array.from(Buffer.from(s, 'base64')), base64Encode: bytes => Buffer.from(bytes).toString('base64'), newBlob: (bytes, type, name) => ({ bytes, type, name }) },
      DriveApp: { getFolderById: () => ({
        getFilesByName: name => {
          const matches = files.filter(file => file.blob.name === name);
          return { hasNext: () => matches.length > 0, next: () => matches.shift() };
        },
        createFile: blob => {
          assert.equal(blob.type, 'application/pdf');
          const url = 'https://drive.google.com/file/d/private-receipt-' + files.length + '/view';
          const file = { blob, trashed: false, isTrashed() { return this.trashed; }, getUrl: () => url, getBlob: () => ({ getBytes: () => blob.bytes }) };
          files.push(file);
          return file;
        },
      }) },
    });
    vm.runInContext(fs.readFileSync(`apps-script/registration/${filename}`, 'utf8'), context);
    rows.push(vm.runInContext('COLUMNS.map(c => c.title).concat("Payment Status")', context));
    return { context, rows, sentEmails, settings, files, fileCount: () => files.length, value: name => rows[1][rows[0].indexOf(name)] };
  }

  test(`${filename}: Chile hides only travel grant and clears stale answers`, () => {
    const { context: b } = backend();
    const r = b.validate_({ ...base, country: 'Chile', travelGrant: 'yes' });
    assert.equal(r.ok, true);
    assert.equal(r.data.travelGrant, '');
    assert.equal(r.data.feeWaiver, 'no');
    assert.equal(b.validate_({ ...base, country: 'Chile', travelGrant: '' }).ok, true);
    assert.equal(b.validate_({ ...base, country: 'Chile', feeWaiver: '' }).ok, false);
    assert.equal(b.validate_({ ...base, travelGrant: '' }).ok, false);
    assert.equal(b.validate_({ ...base, country: '' }).ok, false);
    assert.equal(b.validate_({ ...base, position: 'professor', travelGrant: '', feeWaiver: '' }).ok, true);
  });

  test(`${filename}: resume a pending receipt by matching the registered email`, () => {
    const b = backend();
    const registration = b.context.saveRegistration_(base, '');
    const resume = email => post({ action: 'resumeReceiptUpload', email });
    function post(body) {
      return b.context.doPost({ postData: { type: 'text/plain', contents: JSON.stringify(body) } });
    }

    assert.equal(resume('unknown@example.com').code, 'NO_PENDING_RECEIPT');
    const recovered = resume(' ADA@EXAMPLE.COM ');
    assert.equal(recovered.ok, true);
    assert.equal(recovered.submissionId, registration.submissionId);
    assert.notEqual(recovered.receiptToken, registration.receiptToken);
    assert.equal(b.sentEmails.length, 0);

    const uploaded = post({
      action: 'uploadReceipt',
      ...recovered,
      receiptBase64: Buffer.from('%PDF-1.4\nRecovered receipt').toString('base64'),
    });
    assert.equal(uploaded.ok, true);
    assert.equal(b.rows.length, 2);
    assert.equal(b.fileCount(), 1);
    assert.equal(resume(base.email).code, 'NO_PENDING_RECEIPT');
    assert.equal(b.sentEmails.length, 1);
    assert.equal(b.sentEmails[0].to, base.email);
    assert.equal(b.sentEmails[0].attachments[0].type, 'application/pdf');
  });

  test(`${filename}: save registration, authenticate PDF upload, update same row and retry`, () => {
    const b = backend();
    const registration = b.context.saveRegistration_(base, 'registration-token');
    assert.equal(registration.ok, true);
    assert.ok(registration.receiptToken);
    assert.equal(b.value('Receipt Upload Token'), registration.receiptToken);
    const upload = { submissionId: registration.submissionId, receiptToken: registration.receiptToken, receiptBase64: Buffer.from('%PDF-1.4\nReceipt test').toString('base64') };
    assert.equal(b.context.uploadReceipt_({ ...upload, receiptToken: '00000000-0000-0000-0000-000000000000' }).code, 'UNAUTHORIZED');
    assert.equal(b.context.uploadReceipt_({ ...upload, receiptBase64: Buffer.from('not a PDF').toString('base64') }).code, 'INVALID_RECEIPT');
    assert.equal(b.context.uploadReceipt_({ ...upload, receiptBase64: 'a'.repeat(7 * 1024 * 1024) }).code, 'INVALID_RECEIPT');
    assert.equal(b.fileCount(), 0);
    const uploaded = b.context.uploadReceipt_(upload);
    assert.equal(uploaded.ok, true);
    assert.equal(uploaded.confirmationEmailSent, true);
    assert.ok(b.value('Confirmation Email Sent At'));
    assert.equal(b.sentEmails.length, 1);
    assert.equal(b.sentEmails[0].to, base.email);
    assert.equal(b.sentEmails[0].from, 'wacci2026@gmail.com');
    assert.equal(b.sentEmails[0].attachments[0].type, 'application/pdf');
    assert.match(b.sentEmails[0].attachments[0].name, /-registration\.pdf$/);
    const attendeeContent = b.sentEmails[0].body + b.sentEmails[0].attachments[0].html;
    for (const excluded of ['Author Status', 'Travel Grant', 'Code of Conduct', 'Payment Status', 'Registration Fee Waiver', 'Receipt Upload Token', 'Payment Receipt PDF', 'Receipt Uploaded At', registration.receiptToken, 'private-receipt']) {
      assert.ok(!attendeeContent.includes(excluded), excluded + ' must stay internal');
    }
    assert.match(attendeeContent, /Full name/);
    assert.match(attendeeContent, /Ada Lovelace/);
    assert.match(attendeeContent, /WACCI logo/);
    assert.match(attendeeContent, /Pucón waterfront/);
    assert.match(b.value('Payment Receipt PDF'), /^https:\/\/drive.google.com/);
    assert.equal(b.value('Payment Status'), 'Receipt received — pending review');
    assert.ok(b.value('Receipt Uploaded At'));
    assert.equal(b.context.uploadReceipt_(upload).alreadyProcessed, true);
    assert.equal(b.fileCount(), 1);
    assert.equal(b.sentEmails.length, 1);
    assert.equal(b.rows.length, 2);
    assert.equal(b.context.saveRegistration_(base, 'registration-token').receiptToken, registration.receiptToken);
  });
  test(`${filename}: mail failure preserves receipt; retry sends once without another PDF upload`, () => {
    const b = backend();
    const registration = b.context.saveRegistration_(base, 'registration-token');
    const upload = { submissionId: registration.submissionId, receiptToken: registration.receiptToken, receiptBase64: Buffer.from('%PDF-1.4\nReceipt test').toString('base64') };
    b.settings.failMail = true;
    const result = b.context.uploadReceipt_(upload);
    assert.equal(result.ok, true);
    assert.equal(result.receiptSaved, true);
    assert.equal(result.confirmationEmailSent, false);
    assert.ok(b.value('Payment Receipt PDF'));
    assert.equal(b.value('Confirmation Email Sent At'), '');
    assert.equal(b.fileCount(), 1);
    b.settings.failMail = false;
    b.settings.quota = 0;
    const retry = { submissionId: registration.submissionId, receiptToken: registration.receiptToken };
    assert.equal(b.context.uploadReceipt_(retry).confirmationEmailSent, false);
    b.settings.quota = 100;
    assert.equal(b.context.uploadReceipt_(retry).confirmationEmailSent, true);
    assert.equal(b.context.uploadReceipt_(retry).alreadyProcessed, true);
    assert.equal(b.fileCount(), 1);
    assert.equal(b.sentEmails.length, 1);
  });

  test(`${filename}: replaces a deleted receipt before sending confirmation`, () => {
    const b = backend();
    const registration = b.context.saveRegistration_(base, 'registration-token');
    const upload = { ...registration, saveOnly: true, receiptBase64: Buffer.from('%PDF-1.4\nFirst').toString('base64') };
    assert.equal(b.context.uploadReceipt_(upload).confirmationPending, true);
    const previousUrl = b.value('Payment Receipt PDF');
    b.files[0].trashed = true;
    const recovered = b.context.recoverReceipt_({ email: base.email });
    assert.equal(recovered.ok, true);
    const replacement = { ...upload, ...recovered, receiptBase64: Buffer.from('%PDF-1.4\nReplacement').toString('base64') };
    assert.equal(b.context.uploadReceipt_(replacement).confirmationPending, true);
    assert.notEqual(b.value('Payment Receipt PDF'), previousUrl);
    assert.equal(b.sentEmails.length, 0);
    assert.equal(b.context.uploadReceipt_(replacement).ok, true);
    assert.equal(b.fileCount(), 2);
    assert.equal(b.context.uploadReceipt_(upload).ok, true);
    assert.equal(b.fileCount(), 3);
    assert.equal(b.context.uploadReceipt_(recovered).confirmationEmailSent, true);
    assert.equal(b.sentEmails.length, 1);
  });

  test(`${filename}: retries a pending confirmation with no browser request`, () => {
    const b = backend();
    const registration = b.context.saveRegistration_(base, 'registration-token');
    const upload = { ...registration, saveOnly: true, receiptBase64: Buffer.from('%PDF-1.4\nQueued receipt').toString('base64') };
    assert.equal(b.context.uploadReceipt_(upload).confirmationPending, true);
    b.settings.failMail = true;
    b.context.retryPendingReceiptConfirmations();
    assert.equal(b.sentEmails.length, 0);
    b.settings.failMail = false;
    b.context.retryPendingReceiptConfirmations();
    b.context.retryPendingReceiptConfirmations();
    assert.equal(b.sentEmails.length, 1);
    assert.ok(b.value('Confirmation Email Sent At'));
    assert.equal(b.fileCount(), 1);
  });

  test(`${filename}: a previously saved receipt can request its pending email without uploading again`, () => {
    const b = backend();
    const registration = b.context.saveRegistration_(base, '');
    const upload = { ...registration, saveOnly: true, receiptBase64: Buffer.from('%PDF-1.4\nSaved receipt').toString('base64') };
    assert.equal(b.context.uploadReceipt_(upload).receiptSaved, true);
    b.context.PropertiesService.getScriptProperties().deleteProperty('confirmation_pending_' + registration.submissionId);
    function request(email) {
      return b.context.doPost({ postData: { type: 'text/plain', contents: JSON.stringify({ action: 'requestReceiptConfirmation', email }) } });
    }
    const unknown = request('unknown@example.com');
    assert.deepEqual(request(base.email), unknown);
    assert.equal(b.sentEmails.length, 0);
    b.context.retryPendingReceiptConfirmations();
    assert.equal(b.sentEmails.length, 1);
    assert.deepEqual(request(base.email), unknown);
    b.context.retryPendingReceiptConfirmations();
    assert.equal(b.sentEmails.length, 1);
    assert.equal(b.fileCount(), 1);
  });

  test(`${filename}: branding failures still send a confirmation with the PDF`, () => {
    for (const settings of [{ imageStatus: 503 }, { failBrandedPdf: true }]) {
      const b = backend();
      Object.assign(b.settings, settings);
      const registration = b.context.saveRegistration_(base, '');
      const upload = { ...registration, receiptBase64: Buffer.from('%PDF-1.4\nReceipt').toString('base64') };
      assert.equal(b.context.uploadReceipt_(upload).confirmationEmailSent, true);
      const [attachment] = b.sentEmails[0].attachments;
      assert.equal(attachment.type, 'application/pdf');
      assert.match(attachment.html, /Ada Lovelace/);
      assert.doesNotMatch(attachment.html, /<img/);
    }
  });

  test(`${filename}: preflight catches a missing sender alias and a worker retries after it is fixed`, () => {
    const b = backend();
    b.settings.aliases = [];
    assert.throws(() => b.context.authorizeConfirmationEmail(), /verified Gmail send-as/);
    const registration = b.context.saveRegistration_(base, '');
    const upload = { ...registration, receiptBase64: Buffer.from('%PDF-1.4\nReceipt').toString('base64') };
    assert.equal(b.context.uploadReceipt_(upload).confirmationEmailSent, false);
    assert.equal(b.sentEmails.length, 0);
    assert.ok(b.value('Payment Receipt PDF'));
    b.settings.aliases = ['WACCI2026@gmail.com'];
    b.context.retryPendingReceiptConfirmations();
    assert.equal(b.sentEmails.length, 1);
    assert.equal(b.sentEmails[0].from, 'WACCI2026@gmail.com');
  });

  test(`${filename}: attendee HTML escapes supplied names`, () => {
    const b = backend();
    const html = b.context.confirmationPdfHtml_([['Full name', '<script>bad()</script>']], 'logo', 'banner');
    assert.ok(!html.includes('<script>'));
    assert.ok(html.includes('&lt;script&gt;'));
  });
}

test('frontend eligibility matches backend; countries include Chile and all ISO entries', () => {
  function load(path) {
    const context = vm.createContext({
      ContentService: { MimeType: { JSON: "json" }, createTextOutput: json => ({ setMimeType: () => JSON.parse(json) }) }, exports: {}, process: { env: {} } });
    vm.runInContext(ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, context);
    return context.exports;
  }
  const lib = load('src/lib/registration.ts');
  const { COUNTRY_OPTIONS } = load('src/lib/countries.ts');
  assert.equal(COUNTRY_OPTIONS.length, 250);
  assert.equal(new Set(COUNTRY_OPTIONS).size, 250);
  assert.ok(COUNTRY_OPTIONS.includes('Chile'));
  assert.equal(lib.asksTravelGrant('author', 'student', 'Chile'), false);
  assert.equal(lib.asksTravelGrant('author', 'student', 'Colombia'), true);
  assert.equal(lib.asksTravelGrant('not_author', 'student', 'Colombia'), false);
  assert.equal(lib.asksFeeWaiver('author', 'student'), true);
  assert.equal(lib.REGISTRATION_INFO.advancedDeadline, '9 December 2026');
});
