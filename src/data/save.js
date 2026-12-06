// ---------- save: coins, upgrades and cars, kept in this browser
export const save = {
  coins: 0,
  up: { repel: 0, wipers: 0, glass: 0, magnet: 0, piggy: 0 },
  umb: 0,
  cars: ["red", "jeep"],
  car: "red",
};
try {
  const s = JSON.parse(localStorage.getItem("piccioni-save") || "null");
  if (s) {
    Object.assign(save, s);
    save.up = Object.assign({ repel: 0, wipers: 0, glass: 0, magnet: 0, piggy: 0 }, s.up);
  }
} catch (e) {}
export const storeSave = () => {
  try {
    localStorage.setItem("piccioni-save", JSON.stringify(save));
  } catch (e) {}
};
export const freshSave = () => ({
  coins: 0,
  up: { repel: 0, wipers: 0, glass: 0, magnet: 0, piggy: 0 },
  umb: 0,
  cars: ["red", "jeep"],
  car: "red",
  zone: 0,
  start: 0,
});
