export const SHOWROOM_INFO = {
  name: 'Laxmi Abushan Bhandar',
  hindiName: 'लक्ष्मी आभूषण भण्डार',
  addressLine1: 'Johari Bazar, Near Haldiyon Ka Rasta',
  addressLine2: 'Walled City, Pink City',
  cityStatePin: 'Jaipur, Rajasthan 302003',
  phoneDisplay: '+91 94142 48298',
  phoneHref: 'tel:+919414248298',
  mapsUrl: 'https://maps.app.goo.gl/QPpgCnrrPJsQTRoA8',
  coordinates: {
    lat: 26.9206,
    lng: 75.8276,
  },
  hours: {
    monToSat: '11:00 AM – 8:00 PM',
    sunday: '12:00 PM – 5:00 PM',
  },
};

const IST_OFFSET_MINUTES = 330; // UTC+5:30

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function getStoreOpenStatus(now = new Date()) {
  const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const istTotalMinutesRaw = utcMinutes + IST_OFFSET_MINUTES;
  const dayShift = Math.floor(istTotalMinutesRaw / 1440);
  const istMinutesOfDay = ((istTotalMinutesRaw % 1440) + 1440) % 1440;
  const istDay = (((now.getUTCDay() + dayShift) % 7) + 7) % 7;

  const istDayName = DAY_NAMES[istDay];
  const isSunday = istDay === 0;
  const openMinute = isSunday ? 12 * 60 : 11 * 60;
  const closeMinute = isSunday ? 17 * 60 : 20 * 60;

  const isOpen = istMinutesOfDay >= openMinute && istMinutesOfDay < closeMinute;

  if (isOpen) {
    return {
      isOpen: true,
      istDayName,
      statusLabel: 'Open Now',
      scheduleSummary: `Closes today at ${isSunday ? '5:00 PM' : '8:00 PM'} IST`,
    };
  }

  if (istMinutesOfDay < openMinute) {
    return {
      isOpen: false,
      istDayName,
      statusLabel: 'Closed',
      scheduleSummary: `Opens today at ${isSunday ? '12:00 PM' : '11:00 AM'} IST`,
    };
  }

  const nextDayName = DAY_NAMES[(istDay + 1) % 7];
  const nextIsSunday = istDay === 6;

  return {
    isOpen: false,
    istDayName,
    statusLabel: 'Closed',
    scheduleSummary: `Opens ${nextDayName} at ${nextIsSunday ? '12:00 PM' : '11:00 AM'} IST`,
  };
}

export function filterCreations(creations, category, query = '') {
  const q = query.trim().toLowerCase();
  return creations.filter((item) => {
    const matchesCategory = category === 'All' || item.category === category;
    if (!matchesCategory) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.hindiName.includes(q) ||
      item.collection.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.craftTechnique.toLowerCase().includes(q) ||
      item.gemstones.toLowerCase().includes(q) ||
      item.heritageNote.includes(q)
    );
  });
}

export function validateAppointmentForm(input) {
  const errors = {};

  if (!input.fullName || input.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }

  const digits = (input.phone || '').replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 13) {
    errors.phone = 'Enter a valid 10-digit Indian phone number.';
  }

  if (!input.preferredDate || !input.preferredDate.trim()) {
    errors.preferredDate = 'Select a preferred date for your visit.';
  }

  if (!input.preferredSlot || !input.preferredSlot.trim()) {
    errors.preferredSlot = 'Select a viewing time window.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateNewsletterEmail(email) {
  const trimmed = (email || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}
