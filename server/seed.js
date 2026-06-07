// Populates data.xlsx with sample caregivers.
// Run with: npm run seed  (while the server is stopped)
const store = require("./store");

const sample = [
  { name: "Ayesha Rahman", age: 34, gender: "Female", type: "Nurse",         location: "Gulshan",   phone: "01710000001", pin: "1234", available: 1 },
  { name: "Karim Uddin",   age: 45, gender: "Male",   type: "Elderly Care",  location: "Gulshan",   phone: "01710000002", pin: "1234", available: 1 },
  { name: "Nadia Islam",   age: 28, gender: "Female", type: "Babysitter",    location: "Dhanmondi", phone: "01710000003", pin: "1234", available: 0 },
  { name: "Rezaul Hoque",  age: 52, gender: "Male",   type: "Physiotherapy", location: "Banani",    phone: "01710000004", pin: "1234", available: 1 },
  { name: "Sumaiya Akter", age: 31, gender: "Female", type: "Nurse",         location: "Banani",    phone: "01710000005", pin: "1234", available: 1 },
  { name: "Tanvir Ahmed",  age: 39, gender: "Male",   type: "Elderly Care",  location: "Dhanmondi", phone: "01710000006", pin: "1234", available: 0 },
  { name: "Farzana Begum", age: 26, gender: "Female", type: "Babysitter",    location: "Gulshan",   phone: "01710000007", pin: "1234", available: 1 },
  { name: "Imran Khan",    age: 41, gender: "Male",   type: "Nurse",         location: "Uttara",    phone: "01710000008", pin: "1234", available: 1 },
];

const n = store.replaceAllCaregivers(sample);
console.log(`Seeded ${n} caregivers into data.xlsx`);
console.log("Caregiver login: phone 01710000001 / pin 1234");
