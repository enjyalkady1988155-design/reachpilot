/* Run: node test_reachpilot.js  (no installs) */
const assert = require("assert");
const RP = require("./reachpilot.js");

// Phone normalisation incl. Arabic-Indic digits
assert.strictEqual(RP.cleanPhone("0100 123 4567", "EG").value, "+201001234567");
assert.strictEqual(RP.cleanPhone("٠٠٢٠١٠٠١٢٣٤٥٦٧", "EG").value, "+201001234567");
assert.strictEqual(RP.cleanPhone("0501234567", "AE").value, "+971501234567");
assert.strictEqual(RP.cleanPhone("+966 50 123 4567", "EG").valid, true);
assert.strictEqual(RP.cleanPhone("123", "EG").valid, false);

// End-to-end: duplicate by phone (different formats) + Arabic headers
const csv = "الاسم,رقم الموبايل,الإيميل,الشركة\n" +
  "أحمد علي,01001234567,ahmed@example.com,عيادة النور\n" +
  "Ahmed Ali,+20 100 123 4567,ahmed+ads@example.com,عيادة النور\n" +
  "Sara Omar,0501234567,sara@example.com,Studio Sara\n" +
  "Bad Row,999,not-an-email,\n";
const out = RP.cleanLeads(csv, { defaultCountry: "EG", limit: 50 });
assert.strictEqual(out.summary.input_rows, 4);
assert.strictEqual(out.summary.clean_rows, 3);
assert.strictEqual(out.summary.duplicates_removed, 1);
assert.ok(out.duplicatesCSV.includes("same phone +201001234567"));
assert.ok(out.cleanCSV.includes("+201001234567"));
assert.strictEqual(out.summary.invalid_phone, 1);
assert.strictEqual(out.summary.invalid_email, 1);

// Free-sample limit is enforced and reported, never silent
const many = "name,phone\n" + Array.from({length: 60}, (_, i) => `Lead ${i},0100${String(1000000 + i)}`).join("\n");
const capped = RP.cleanLeads(many, { limit: 50 });
assert.strictEqual(capped.summary.input_rows, 50);
assert.strictEqual(capped.summary.total_rows_in_file, 60);
assert.strictEqual(capped.summary.truncated_to_free_sample, true);

// Quoted CSV cells survive
const q = RP.parseCSV('name,company\n"Ali, Ahmed","Clinic ""One"""\n');
assert.strictEqual(q.records[0].name, "Ali, Ahmed");
assert.strictEqual(q.records[0].company, 'Clinic "One"');

console.log("ReachPilot JS tests: ALL PASS (phone, arabic digits/headers, dedupe+audit, 50-row cap, quoted CSV)");
