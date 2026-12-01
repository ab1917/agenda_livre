const slots = ['13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00'];
const timeToMinutes = (time) => { const [h, m] = time.split(':').map(Number); return h * 60 + m; };

const blockedSet = new Set(['15:00', '15:30']); // existing 60m appt at 15:00

const selectedServiceDuration = 120; // user wants to book 2 hours

const validSlots = slots.filter(s => {
  if (blockedSet.has(s)) return false; // obviously

  // check if any slot required for the new service is blocked
  const start = timeToMinutes(s);
  const end = start + selectedServiceDuration;

  // are all slots between start and end available?
  // a slot is needed if its time >= start && time < end
  const requiredSlots = slots.filter(slot => {
    const m = timeToMinutes(slot);
    return m >= start && m < end;
  });

  return requiredSlots.every(rs => !blockedSet.has(rs));
});

console.log("All slots:", slots);
console.log("Blocked:", Array.from(blockedSet));
console.log("Valid slots for 120m service:", validSlots);
