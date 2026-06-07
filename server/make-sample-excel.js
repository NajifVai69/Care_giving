// Generates sample-caregivers.xlsx so you can test the Admin "Upload Excel" feature.
// Run with: npm run sample-excel
const xlsx = require("xlsx");
const path = require("path");

const rows = [
  { name: "Mitu Sultana", age: 29, gender: "Female", type: "Nurse",        location: "Mirpur",   phone: "01810000001", pin: "1234", available: "yes" },
  { name: "Jahangir Alam", age: 48, gender: "Male",   type: "Elderly Care", location: "Mohakhali", phone: "01810000002", pin: "1234", available: "no" },
  { name: "Rumana Haque",  age: 33, gender: "Female", type: "Babysitter",   location: "Bashundhara", phone: "01810000003", pin: "1234", available: "yes" },
];

const ws = xlsx.utils.json_to_sheet(rows);
const wb = xlsx.utils.book_new();
xlsx.utils.book_append_sheet(wb, ws, "Caregivers");
const out = path.join(__dirname, "sample-caregivers.xlsx");
xlsx.writeFile(wb, out);
console.log("Wrote " + out);
