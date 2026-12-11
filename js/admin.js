// js/admin.js
import { db, auth } from './firebase-config.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  collection, addDoc, doc, updateDoc, deleteDoc,
  onSnapshot, query, orderBy, serverTimestamp, getDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const ADMIN_I18N = {
  bn: {
    toggleBtn: "🌐 EN",
    adminTitle: "অ্যাডমিন ড্যাশবোর্ড",
    adminSub: "ফ্লিট, সিডিউল ও বুকিং কন্ট্রোল",
    logoutBtn: "লগআউট",
    tabBookings: "💳 পেমেন্ট যাচাই",
    tabTrips: "🗓️ সিডিউল তৈরি",
    tabBuses: "🚍 বাস ও রুট",
    tabPrint: "🖨️ ট্রিপ শিট প্রিন্ট",
    bookingRequestsHeading: "বুকিং ও পেমেন্ট রিকোয়েস্ট",
    filterPending: "অপেক্ষমাণ (Pending)",
    filterConfirmed: "কনফার্মড (Confirmed)",
    filterRejected: "বাতিলকৃত (Cancelled)",
    filterAll: "সকল বুকিং",
    addTripHeading: "নতুন বাস সিডিউল (Trip) যোগ করুন",
    selectBusLabel: "বাস সিলেক্ট করুন",
    journeyDateLabel: "যাত্রার তারিখ",
    depTimeLabel: "ছাড়ার সময় (Departure Time)",
    publishTripBtn: "+ সিডিউল পাবলিশ করুন",
    activeTripsHeading: "চলমান সিডিউল তালিকা",
    addBusHeading: "নতুন বাস ও রুট যুক্ত করুন",
    busNameLabel: "বাসের নাম",
    coachNoLabel: "কোচ / গাড়ি নম্বর",
    busCategoryLabel: "বাসের ধরন (AC / Non-AC)",
    manualSeatsLabel: "মোট সিট সংখ্যা (Manual)",
    lastRow5Label: "শেষ সারিতে ৫টি সিট?",
    fromCityLabel: "যাত্রা শুরু (From)",
    toCityLabel: "গন্তব্য (To)",
    seatFareLabel: "প্রতি সিট ভাড়া (টাকা)",
    boardingPointsLabel: "বোর্ডিং পয়েন্ট ও স্টপেজসমূহ (কমা দিয়ে লিখুন)",
    droppingPointsLabel: "নামার স্থান / ড্রপিং পয়েন্ট (কমা দিয়ে লিখুন)",
    saveBusBtn: "✓ বাস ও রুট সেভ করুন",
    savedBusesHeading: "সংরক্ষিত বাসসমূহ",
    printHeading: "বাস অনুযায়ী প্যাসেঞ্জার চার্ট তৈরি ও প্রিন্ট",
    selectDateLabel: "তারিখ নির্বাচন করুন",
    selectTripLabel: "নির্দিষ্ট বাস / ট্রিপ নির্বাচন করুন",
    printA4Btn: "🖨️ A4 শিট প্রিন্ট / PDF সেভ করুন",
    printPlaceholder: "উপরে তারিখ এবং বাস নির্বাচন করলে এখানে প্রিন্ট-রেডি প্যাসেঞ্জার তালিকা চলে আসবে।",
    confirmBtn: "✓ কনফার্ম করুন",
    rejectBtn: "✕ বাতিল করুন",
    cancelConfirmedBtn: "🗑️ টিকিট ক্যান্সেল করুন (সিট খালি হবে)",
    deleteBtn: "মুছুন",
    cancelTripBtn: "সিডিউল বাতিল",
    noBookings: "এই ক্যাটাগরিতে কোনো বুকিং নেই।"
  },
  en: {
    toggleBtn: "🌐 বাংলা",
    adminTitle: "Admin Dashboard",
    adminSub: "Fleet, Schedule & Booking Control",
    logoutBtn: "Logout",
    tabBookings: "💳 Verify Payments",
    tabTrips: "🗓️ Create Schedule",
    tabBuses: "🚍 Buses & Routes",
    tabPrint: "🖨️ Print Trip Sheet",
    bookingRequestsHeading: "Booking & Payment Requests",
    filterPending: "Pending Verification",
    filterConfirmed: "Confirmed Bookings",
    filterRejected: "Cancelled / Rejected",
    filterAll: "All Bookings",
    addTripHeading: "Add New Bus Schedule (Trip)",
    selectBusLabel: "Select Bus",
    journeyDateLabel: "Journey Date",
    depTimeLabel: "Departure Time",
    publishTripBtn: "+ Publish Schedule",
    activeTripsHeading: "Active Schedules List",
    addBusHeading: "Add New Bus & Route",
    busNameLabel: "Bus Name",
    coachNoLabel: "Coach / Vehicle No",
    busCategoryLabel: "Bus Category (AC / Non-AC)",
    manualSeatsLabel: "Total Seats (Manual)",
    lastRow5Label: "5 Seats in Last Row?",
    fromCityLabel: "From City",
    toCityLabel: "To City",
    seatFareLabel: "Fare per Seat (BDT)",
    boardingPointsLabel: "Boarding Points / Stoppages (comma separated)",
    droppingPointsLabel: "Dropping Points (comma separated)",
    saveBusBtn: "✓ Save Bus & Route",
    savedBusesHeading: "Saved Buses & Routes",
    printHeading: "Generate & Print Bus Passenger Manifest",
    selectDateLabel: "Select Date",
    selectTripLabel: "Select Bus / Trip",
    printA4Btn: "🖨️ Print A4 Sheet / Save PDF",
    printPlaceholder: "Select a date and bus above to generate the print-ready passenger manifest.",
    confirmBtn: "✓ Confirm",
    rejectBtn: "✕ Reject",
    cancelConfirmedBtn: "🗑️ Cancel Ticket (Release Seats)",
    deleteBtn: "Delete",
    cancelTripBtn: "Cancel Trip",
    noBookings: "No bookings found in this category."
  }
};

let adminLang = localStorage.getItem('smartbus_admin_lang') || 'bn';

function applyAdminLang() {
  const dict = ADMIN_I18N[adminLang];
  document.getElementById('adminLangBtn').textContent = dict.toggleBtn;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
  renderBookings();
}

window.toggleAdminLang = () => {
  adminLang = adminLang === 'bn' ? 'en' : 'bn';
  localStorage.setItem('smartbus_admin_lang', adminLang);
  applyAdminLang();
};

onAuthStateChanged(auth, (user) => {
  if (!user) window.location.href = 'login.html';
});

document.getElementById('logoutBtn').addEventListener('click', () => signOut(auth));

window.switchTab = (tabName) => {
  document.querySelectorAll('.tab-section').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('border-white', 'text-white');
    btn.classList.add('border-transparent', 'text-indigo-200');
  });
  document.getElementById(`sec-${tabName}`).classList.remove('hidden');
  const activeBtn = document.getElementById(`tab-${tabName}`);
  activeBtn.classList.add('border-white', 'text-white');
  activeBtn.classList.remove('border-transparent', 'text-indigo-200');
};

// সিট লিস্ট জেনারেটর ফাংশন (ম্যানুয়াল সিট ও শেষ সারিতে ৫ সিট সাপোর্টসহ)
function generateSeatNumbers(totalSeats, hasLastRow5) {
  const rowLetters = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P'];
  const seats = [];
  let remaining = totalSeats;
  let r = 0;

  if (hasLastRow5 && totalSeats >= 5) {
    const regularSeats = totalSeats - 5;
    while (remaining > 5) {
      const cols = Math.min(4, remaining - 5);
      for (let c = 1; c <= cols; c++) {
        seats.push(`${rowLetters[r]}${c}`);
        remaining--;
      }
      r++;
    }
    // শেষ সারিতে ৫টি সিট
    for (let c = 1; c <= 5; c++) {
      seats.push(`${rowLetters[r]}${c}`);
    }
  } else {
    while (remaining > 0) {
      const cols = Math.min(4, remaining);
      for (let c = 1; c <= cols; c++) {
        seats.push(`${rowLetters[r]}${c}`);
        remaining--;
      }
      r++;
    }
  }
  return seats;
}

// বাস ও রুট যুক্ত করা
document.getElementById('addBusForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const category = document.getElementById('busCategory').value;
  const totalSeats = parseInt(document.getElementById('manualTotalSeats').value);
  const hasLastRow5 = document.getElementById('hasLastRow5').value === 'yes';
  const busTypeLabel = `${category} (${totalSeats} Seats${hasLastRow5 ? ' + Last 5' : ''})`;

  const busData = {
    busName: document.getElementById('busName').value.trim(),
    coachNo: document.getElementById('coachNo').value.trim(),
    busType: busTypeLabel,
    totalSeats: totalSeats,
    hasLastRow5: hasLastRow5,
    from: document.getElementById('fromCity').value.trim(),
    to: document.getElementById('toCity').value.trim(),
    fare: parseInt(document.getElementById('seatFare').value),
    boardingPoints: document.getElementById('boardingPoints').value.split(',').map(s => s.trim()).filter(Boolean),
    droppingPoints: document.getElementById('droppingPoints').value.split(',').map(s => s.trim()).filter(Boolean),
    createdAt: serverTimestamp()
  };

  await addDoc(collection(db, 'routes_and_buses'), busData);
  e.target.reset();
  document.getElementById('manualTotalSeats').value = 40;
  alert(adminLang === 'bn' ? 'নতুন বাস ও রুট সফলভাবে যুক্ত হয়েছে!' : 'New bus and route added successfully!');
});

let allBuses = {};
onSnapshot(collection(db, 'routes_and_buses'), (snapshot) => {
  const busesList = document.getElementById('busesList');
  const tripBusSelect = document.getElementById('tripBusSelect');
  busesList.innerHTML = '';
  tripBusSelect.innerHTML = '<option value="">-- Select Bus --</option>';
  allBuses = {};

  snapshot.forEach((docSnap) => {
    const bus = docSnap.data();
    const id = docSnap.id;
    allBuses[id] = bus;

    tripBusSelect.innerHTML += `<option value="${id}">${bus.busName} (${bus.coachNo}) - ${bus.from} ➔ ${bus.to} [${bus.totalSeats} Seats]</option>`;

    busesList.innerHTML += `
      <div class="p-4 border border-slate-200 rounded-xl bg-slate-50 flex justify-between items-start">
        <div>
          <div class="flex flex-wrap gap-1.5">
            <span class="text-xs font-bold bg-indigo-100 text-indigo-700 px-2.5 py-0.5 rounded-full">${bus.busType}</span>
            ${bus.hasLastRow5 ? `<span class="text-xs font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">Last Row: 5 Seats</span>` : ''}
          </div>
          <h4 class="font-bold text-slate-800 text-lg mt-1">${bus.busName} <span class="text-sm text-slate-500">(${bus.coachNo})</span></h4>
          <p class="text-sm font-semibold text-slate-700 mt-1">${bus.from} ➔ ${bus.to} | Fare: ৳${bus.fare}</p>
          <p class="text-xs text-slate-500 mt-1">Boarding: ${bus.boardingPoints.join(', ')}</p>
        </div>
        <button onclick="deleteBus('${id}')" class="text-red-500 hover:text-red-700 text-sm font-semibold">${ADMIN_I18N[adminLang].deleteBtn}</button>
      </div>
    `;
  });
});

window.deleteBus = async (id) => {
  if (confirm('Delete this bus?')) {
    await deleteDoc(doc(db, 'routes_and_buses', id));
  }
};

// সিডিউল তৈরি
document.getElementById('createTripForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const busId = document.getElementById('tripBusSelect').value;
  const bus = allBuses[busId];
  if (!bus) return alert('Please select a bus');

  const tripData = {
    busId,
    busName: bus.busName,
    coachNo: bus.coachNo,
    busType: bus.busType,
    totalSeats: bus.totalSeats,
    hasLastRow5: bus.hasLastRow5 || false,
    from: bus.from,
    to: bus.to,
    fare: bus.fare,
    boardingPoints: bus.boardingPoints,
    droppingPoints: bus.droppingPoints,
    journeyDate: document.getElementById('tripDate').value,
    departureTime: document.getElementById('tripTime').value.trim(),
    seats: {},
    createdAt: serverTimestamp()
  };

  await addDoc(collection(db, 'trips'), tripData);
  e.target.reset();
  alert(adminLang === 'bn' ? 'বাসের সিডিউল সফলভাবে তৈরি হয়েছে!' : 'Bus schedule published successfully!');
});

let allTrips = [];
onSnapshot(query(collection(db, 'trips'), orderBy('journeyDate', 'desc')), (snapshot) => {
  const tripsList = document.getElementById('tripsList');
  tripsList.innerHTML = '';
  allTrips = [];

  snapshot.forEach((docSnap) => {
    const t = { id: docSnap.id, ...docSnap.data() };
    allTrips.push(t);
    const bookedCount = Object.values(t.seats || {}).filter(s => s.status === 'confirmed').length;

    tripsList.innerHTML += `
      <div class="p-4 border border-slate-200 rounded-xl flex flex-wrap justify-between items-center gap-3 bg-slate-50">
        <div>
          <div class="flex items-center gap-2">
            <span class="bg-indigo-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg">${t.journeyDate}</span>
            <span class="font-bold text-slate-800">${t.departureTime}</span>
            ${t.hasLastRow5 ? `<span class="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-0.5 rounded">Last 5</span>` : ''}
          </div>
          <h4 class="font-bold text-slate-900 mt-1">${t.busName} (${t.coachNo}) — ${t.from} ➔ ${t.to}</h4>
          <p class="text-xs text-slate-600 mt-0.5">Booked: ${bookedCount} / ${t.totalSeats} | Fare: ৳${t.fare}</p>
        </div>
        <button onclick="deleteTrip('${t.id}')" class="text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg text-sm font-semibold border border-red-200">
          ${ADMIN_I18N[adminLang].cancelTripBtn}
        </button>
      </div>
    `;
  });
});

window.deleteTrip = async (id) => {
  if (confirm('Cancel and delete this schedule?')) {
    await deleteDoc(doc(db, 'trips', id));
  }
};

// বুকিং লিস্ট ও ক্যান্সেল সিস্টেম
let allBookings = [];
onSnapshot(query(collection(db, 'bookings'), orderBy('createdAt', 'desc')), (snapshot) => {
  allBookings = [];
  let pendingCount = 0;

  snapshot.forEach((docSnap) => {
    const b = { id: docSnap.id, ...docSnap.data() };
    allBookings.push(b);
    if (b.status === 'pending') pendingCount++;
  });

  document.getElementById('pendingBadge').textContent = pendingCount;
  renderBookings();
});

document.getElementById('bookingFilter').addEventListener('change', renderBookings);

function renderBookings() {
  const dict = ADMIN_I18N[adminLang];
  const filter = document.getElementById('bookingFilter').value;
  const container = document.getElementById('bookingsList');
  if (!container) return;
  container.innerHTML = '';

  const filtered = allBookings.filter(b => filter === 'all' ? true : b.status === filter);

  if (filtered.length === 0) {
    container.innerHTML = `<p class="text-slate-500 col-span-full bg-white p-6 rounded-xl text-center">${dict.noBookings}</p>`;
    return;
  }

  filtered.forEach(b => {
    const statusBadge = b.status === 'confirmed'
      ? `<span class="bg-emerald-100 text-emerald-700 text-xs font-bold px-2.5 py-1 rounded-full">✓ Confirmed</span>`
      : b.status === 'rejected'
      ? `<span class="bg-red-100 text-red-700 text-xs font-bold px-2.5 py-1 rounded-full">✕ Cancelled</span>`
      : `<span class="bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-1 rounded-full">⏳ Pending</span>`;

    let actionButtons = '';
    if (b.status === 'pending') {
      actionButtons = `
        <div class="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100">
          <button onclick="verifyBooking('${b.id}', '${b.tripId}', '${b.selectedSeats.join(',')}', 'confirmed')"
            class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-xl text-sm">
            ${dict.confirmBtn}
          </button>
          <button onclick="verifyBooking('${b.id}', '${b.tripId}', '${b.selectedSeats.join(',')}', 'rejected')"
            class="bg-red-50 hover:bg-red-100 text-red-600 font-bold py-2 rounded-xl text-sm border border-red-200">
            ${dict.rejectBtn}
          </button>
        </div>
      `;
    } else if (b.status === 'confirmed') {
      actionButtons = `
        <div class="mt-4 pt-3 border-t border-slate-100">
          <button onclick="verifyBooking('${b.id}', '${b.tripId}', '${b.selectedSeats.join(',')}', 'rejected')"
            class="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded-xl text-xs shadow-sm transition">
            ${dict.cancelConfirmedBtn}
          </button>
        </div>
      `;
    }

    container.innerHTML += `
      <div class="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between">
        <div>
          <div class="flex justify-between items-start mb-2">
            <div>
              <h4 class="font-bold text-slate-900">${b.passengerName}</h4>
              <p class="text-sm text-indigo-600 font-semibold">📞 ${b.passengerPhone}</p>
            </div>
            ${statusBadge}
          </div>

          <div class="bg-slate-50 p-3 rounded-xl text-xs space-y-1 border border-slate-200 my-3">
            <p><span class="text-slate-500">Bus:</span> <strong>${b.busName} (${b.coachNo})</strong></p>
            <p><span class="text-slate-500">Date & Time:</span> <strong>${b.journeyDate} | ${b.departureTime}</strong></p>
            <p><span class="text-slate-500">Boarding:</span> ${b.boardingPoint}</p>
            <p><span class="text-slate-500">Seats:</span> <strong class="text-indigo-700 text-sm">${b.selectedSeats.join(', ')}</strong></p>
          </div>

          <div class="bg-amber-50 border border-amber-200 p-3 rounded-xl text-xs space-y-1">
            <p class="font-bold text-amber-900">Method: ${b.paymentMethod} (৳${b.totalAmount})</p>
            <p>Sender: <strong class="select-all text-slate-900">${b.senderNumber}</strong></p>
            <p>TrxID: <strong class="select-all text-red-600 font-mono text-sm">${b.trxId}</strong></p>
          </div>
        </div>
        ${actionButtons}
      </div>
    `;
  });
}

window.verifyBooking = async (bookingId, tripId, seatsStr, action) => {
  if (action === 'rejected') {
    const confirmMsg = adminLang === 'bn'
      ? 'আপনি কি নিশ্চিত এই টিকিটটি বাতিল করতে চান? বাতিল করলে সিটগুলো আবার খালি হয়ে যাবে।'
      : 'Are you sure you want to cancel this ticket? The seats will become available again.';
    if (!confirm(confirmMsg)) return;
  }

  const seats = seatsStr.split(',');
  const tripRef = doc(db, 'trips', tripId);
  const tripSnap = await getDoc(tripRef);

  if (tripSnap.exists()) {
    const currentSeats = tripSnap.data().seats || {};
    seats.forEach(seat => {
      if (action === 'confirmed') {
        currentSeats[seat] = { status: 'confirmed', bookingId };
      } else {
        delete currentSeats[seat];
      }
    });
    await updateDoc(tripRef, { seats: currentSeats });
  }

  await updateDoc(doc(db, 'bookings', bookingId), { status: action });
  alert(action === 'confirmed'
    ? (adminLang === 'bn' ? 'টিকিট কনফার্ম হয়েছে!' : 'Ticket Confirmed!')
    : (adminLang === 'bn' ? 'টিকিট ক্যান্সেল হয়েছে এবং সিটগুলো খালি করা হয়েছে।' : 'Ticket Cancelled & Seats Released.'));
};

// প্রিন্ট ট্রিপ শিট (Last Row 5 Seats সাপোর্টসহ)
document.getElementById('printDateFilter').addEventListener('change', (e) => {
  const selectedDate = e.target.value;
  const select = document.getElementById('printTripSelect');
  const matchingTrips = allTrips.filter(t => t.journeyDate === selectedDate);

  select.innerHTML = '<option value="">-- Select Bus --</option>';
  matchingTrips.forEach(t => {
    select.innerHTML += `<option value="${t.id}">${t.busName} (${t.coachNo}) - ${t.departureTime} (${t.from} ➔ ${t.to})</option>`;
  });
});

document.getElementById('printTripSelect').addEventListener('change', (e) => {
  const tripId = e.target.value;
  const trip = allTrips.find(t => t.id === tripId);
  const manifestDiv = document.getElementById('manifestContent');

  if (!trip) return;

  const confirmedBookings = allBookings.filter(b => b.tripId === tripId && b.status === 'confirmed');
  const seatPassengerMap = {};

  confirmedBookings.forEach(b => {
    b.selectedSeats.forEach(seat => {
      seatPassengerMap[seat] = b;
    });
  });

  const allSeatNos = generateSeatNumbers(trip.totalSeats || 40, trip.hasLastRow5 || false);
  let tableRows = '';
  let totalBooked = 0;
  let totalCollection = 0;

  allSeatNos.forEach(seatNo => {
    const passenger = seatPassengerMap[seatNo];
    if (passenger) {
      totalBooked++;
      totalCollection += trip.fare;
      tableRows += `
        <tr class="border-b border-slate-300 text-left">
          <td class="py-2 px-3 font-bold border-r border-slate-300">${seatNo}</td>
          <td class="py-2 px-3 font-semibold border-r border-slate-300">${passenger.passengerName}</td>
          <td class="py-2 px-3 border-r border-slate-300">${passenger.passengerPhone}</td>
          <td class="py-2 px-3 border-r border-slate-300">${passenger.boardingPoint}</td>
          <td class="py-2 px-3 border-r border-slate-300">${passenger.droppingPoint}</td>
          <td class="py-2 px-3 text-emerald-700 font-bold">PAID (${passenger.paymentMethod})</td>
        </tr>
      `;
    } else {
      tableRows += `
        <tr class="border-b border-slate-300 text-left text-slate-400">
          <td class="py-2 px-3 font-bold border-r border-slate-300 text-slate-700">${seatNo}</td>
          <td class="py-2 px-3 border-r border-slate-300">— Empty —</td>
          <td class="py-2 px-3 border-r border-slate-300"></td>
          <td class="py-2 px-3 border-r border-slate-300"></td>
          <td class="py-2 px-3 border-r border-slate-300"></td>
          <td class="py-2 px-3"></td>
        </tr>
      `;
    }
  });

  manifestDiv.innerHTML = `
    <div class="text-left text-slate-900">
      <div class="border-b-2 border-slate-800 pb-4 mb-4 flex justify-between items-start">
        <div>
          <h1 class="text-2xl font-bold uppercase tracking-wide">${trip.busName}</h1>
          <p class="text-sm font-semibold text-slate-700">Passenger Manifest & Seat Chart</p>
        </div>
        <div class="text-right text-sm">
          <p><strong>Coach No:</strong> ${trip.coachNo} (${trip.busType})</p>
          <p><strong>Date:</strong> ${trip.journeyDate}</p>
          <p><strong>Departure:</strong> ${trip.departureTime}</p>
        </div>
      </div>

      <div class="grid grid-cols-3 gap-4 bg-slate-100 p-3 rounded-lg border border-slate-300 mb-4 text-sm">
        <div><strong>Route:</strong> ${trip.from} ➔ ${trip.to}</div>
        <div><strong>Booked Seats:</strong> ${totalBooked} / ${trip.totalSeats}</div>
        <div><strong>Total Collection:</strong> ৳${totalCollection}</div>
      </div>

      <table class="w-full border-collapse border border-slate-400 text-xs md:text-sm">
        <thead>
          <tr class="bg-slate-200 border-b-2 border-slate-400 text-left">
            <th class="py-2 px-3 border-r border-slate-300 w-16">Seat</th>
            <th class="py-2 px-3 border-r border-slate-300">Passenger Name</th>
            <th class="py-2 px-3 border-r border-slate-300">Mobile</th>
            <th class="py-2 px-3 border-r border-slate-300">Boarding</th>
            <th class="py-2 px-3 border-r border-slate-300">Dropping</th>
            <th class="py-2 px-3">Payment Status</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>

      <div class="mt-10 pt-6 flex justify-between text-xs font-semibold text-slate-700">
        <div class="border-t border-slate-500 pt-1 px-6">Counter Master Signature</div>
        <div class="border-t border-slate-500 pt-1 px-6">Supervisor Signature</div>
      </div>
    </div>
  `;
});

applyAdminLang();
