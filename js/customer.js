// js/customer.js
import { db } from './firebase-config.js';
import {
  collection, addDoc, doc, updateDoc, onSnapshot,
  query, where, serverTimestamp, getDoc, getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const PAYMENT_NUMBERS = {
  bKash: "01316022355",
  Nagad: "01316022355",
  Tap:   "01316022355"
};

const I18N = {
  bn: {
    toggleBtn: "🌐 EN",
    tagline: "নিরাপদ ও সহজ অনলাইন টিকিটিং",
    myTicketsBtn: "🎫 আমার টিকিট",
    searchHeading: "🔍 আপনার গন্তব্য ও তারিখ নির্বাচন করুন",
    fromLabel: "যাত্রা শুরু (From)",
    fromPh: "যেমন: ঢাকা (খালি রাখলে সব দেখাবে)",
    toLabel: "গন্তব্য (To)",
    toPh: "যেমন: যশোর",
    dateLabel: "যাত্রার তারিখ",
    searchBtn: "বাস খুঁজুন",
    searching: "বাস খোঁজা হচ্ছে...",
    coach: "কোচ",
    depTime: "ছাড়ার সময়",
    stoppage: "স্টপেজ",
    availSeats: "খালি সিট",
    seatsUnit: "টি",
    allBooked: "সব সিট বুকড",
    viewSeatsBtn: "সিট দেখুন",
    noBusFound: "এই তারিখ বা রুটে কোনো বাস পাওয়া যায়নি। অন্য তারিখ দিয়ে চেষ্টা করুন।",
    findTicketHeading: "🎫 আপনার বুকিং ও ই-টিকিট খুঁজুন",
    backBtn: "← ফিরে যান",
    lookupPh: "বুকিংয়ের সময় দেওয়া মোবাইল নম্বর লিখুন (যেমন: 017XXXXXXXX)",
    viewTicketBtn: "টিকিট দেখুন",
    seatFree: "খালি",
    seatSelected: "সিলেক্টেড",
    seatPending: "পেন্ডিং",
    seatBooked: "বুকড",
    gateLabel: "🚪 গেট",
    driverLabel: "☸️ ড্রাইভার",
    selectedSeatsTitle: "নির্বাচিত সিটসমূহ:",
    noSeatSelected: "কোনো সিট সিলেক্ট করা হয়নি",
    totalFareTitle: "সর্বমোট ভাড়া:",
    passengerNameLabel: "যাত্রীর পূর্ণ নাম *",
    passengerNamePh: "আপনার নাম লিখুন",
    passengerPhoneLabel: "মোবাইল নম্বর *",
    boardingLabel: "বোর্ডিং পয়েন্ট *",
    droppingLabel: "নামার স্থান (গন্তব্য) *",
    payMethodTitle: "💳 পেমেন্ট মাধ্যম নির্বাচন করুন:",
    sendMoneyInstruction: "নিচের নম্বরে Send Money / Payment করুন:",
    copyBtn: "কপি করুন",
    copiedAlert: "নম্বর কপি হয়েছে: ",
    senderNumberLabel: "যে নম্বর থেকে টাকা পাঠিয়েছেন *",
    confirmBookingBtn: "✓ টিকিট বুকিং নিশ্চিত করুন",
    processingBtn: "বুকিং প্রসেস হচ্ছে...",
    maxSeatsAlert: "একবারে সর্বোচ্চ ৪টি সিট বুক করা যাবে।",
    selectSeatAlert: "দয়া করে বাম পাশের ম্যাপ থেকে অন্তত ১টি সিট সিলেক্ট করুন!",
    duplicateTrxAlert: "দুঃখিত! এই Transaction ID (TrxID) ইতিমধ্যে ব্যবহার করা হয়েছে। একই ট্রাঞ্জেকশন আইডি দিয়ে দ্বিতীয়বার বুকিং করা যাবে না।",
    bookingSuccessAlert: "অভিনন্দন! আপনার বুকিং রিকোয়েস্ট জমা হয়েছে। অ্যাডমিন পেমেন্ট যাচাই করে কনফার্ম করলেই 'আমার টিকিট' অপশন থেকে টিকিট ডাউনলোড করতে পারবেন।",
    statusConfirmed: "✓ কনফার্মড (Confirmed)",
    statusRejected: "✕ বাতিল (Rejected)",
    statusPending: "⏳ পেমেন্ট যাচাই চলছে (Pending)",
    ticketPassenger: "যাত্রীর নাম",
    ticketSeats: "সিট নম্বর",
    ticketBoarding: "বোর্ডিং পয়েন্ট",
    ticketFare: "মোট ভাড়া",
    printTicketBtn: "🖨️ ই-টিকিট প্রিন্ট / PDF সেভ করুন",
    noTicketFound: "এই নম্বরে কোনো বুকিং পাওয়া যায়নি।"
  },
  en: {
    toggleBtn: "🌐 বাংলা",
    tagline: "Safe & Easy Online Bus Ticketing",
    myTicketsBtn: "🎫 My Tickets",
    searchHeading: "🔍 Select Your Destination & Date",
    fromLabel: "From",
    fromPh: "e.g. Dhaka (Leave empty for all)",
    toLabel: "To",
    toPh: "e.g. Jashore",
    dateLabel: "Journey Date",
    searchBtn: "Search Buses",
    searching: "Searching buses...",
    coach: "Coach",
    depTime: "Departure",
    stoppage: "Boarding",
    availSeats: "Available Seats",
    seatsUnit: "seats",
    allBooked: "Sold Out",
    viewSeatsBtn: "View Seats",
    noBusFound: "No buses found for this date or route. Please try another date.",
    findTicketHeading: "🎫 Find Your Booking & E-Ticket",
    backBtn: "← Back",
    lookupPh: "Enter mobile number used during booking (e.g. 017XXXXXXXX)",
    viewTicketBtn: "Find Tickets",
    seatFree: "Free",
    seatSelected: "Selected",
    seatPending: "Pending",
    seatBooked: "Booked",
    gateLabel: "🚪 Gate",
    driverLabel: "☸️ Driver",
    selectedSeatsTitle: "Selected Seats:",
    noSeatSelected: "No seats selected",
    totalFareTitle: "Total Fare:",
    passengerNameLabel: "Passenger Full Name *",
    passengerNamePh: "Enter your full name",
    passengerPhoneLabel: "Mobile Number *",
    boardingLabel: "Boarding Point *",
    droppingLabel: "Dropping Point *",
    payMethodTitle: "💳 Select Payment Method:",
    sendMoneyInstruction: "Send Money / Payment to this number:",
    copyBtn: "Copy",
    copiedAlert: "Number copied: ",
    senderNumberLabel: "Sender Mobile Number *",
    confirmBookingBtn: "✓ Confirm Ticket Booking",
    processingBtn: "Processing Booking...",
    maxSeatsAlert: "Maximum 4 seats can be booked at once.",
    selectSeatAlert: "Please select at least 1 seat from the seat map!",
    duplicateTrxAlert: "Sorry! This Transaction ID (TrxID) has already been used. You cannot use the same TrxID twice.",
    bookingSuccessAlert: "Congratulations! Your booking request is submitted. Once admin verifies payment, you can download your ticket from 'My Tickets'.",
    statusConfirmed: "✓ Confirmed",
    statusRejected: "✕ Rejected",
    statusPending: "⏳ Pending Verification",
    ticketPassenger: "Passenger Name",
    ticketSeats: "Seat No",
    ticketBoarding: "Boarding Point",
    ticketFare: "Total Fare",
    printTicketBtn: "🖨️ Print / Save E-Ticket PDF",
    noTicketFound: "No bookings found for this number."
  }
};

let currentLang = localStorage.getItem('smartbus_lang') || 'bn';

function applyLanguage() {
  const dict = I18N[currentLang];
  document.getElementById('langToggleBtn').textContent = dict.toggleBtn;

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });

  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    const key = el.getAttribute('data-i18n-ph');
    if (dict[key]) el.placeholder = dict[key];
  });

  updateFareSummary();
}

window.toggleLanguage = () => {
  currentLang = currentLang === 'bn' ? 'en' : 'bn';
  localStorage.setItem('smartbus_lang', currentLang);
  applyLanguage();
  loadBusesForDate();
  const phone = document.getElementById('lookupPhone').value.trim();
  if (phone) fetchMyTickets(phone);
};

// From এবং To শহরের অটো-সাজেশন লোড করা
function loadCitySuggestions() {
  const fromSet = new Set();
  const toSet = new Set();

  const updateDatalists = () => {
    const fromList = document.getElementById('fromCitiesList');
    const toList = document.getElementById('toCitiesList');
    if (fromList) {
      fromList.innerHTML = Array.from(fromSet).map(c => `<option value="${c}">`).join('');
    }
    if (toList) {
      toList.innerHTML = Array.from(toSet).map(c => `<option value="${c}">`).join('');
    }
  };

  onSnapshot(collection(db, 'routes_and_buses'), (snap) => {
    snap.forEach(d => {
      const data = d.data();
      if (data.from) fromSet.add(data.from.trim());
      if (data.to) toSet.add(data.to.trim());
    });
    updateDatalists();
  });

  onSnapshot(collection(db, 'trips'), (snap) => {
    snap.forEach(d => {
      const data = d.data();
      if (data.from) fromSet.add(data.from.trim());
      if (data.to) toSet.add(data.to.trim());
    });
    updateDatalists();
  });
}

loadCitySuggestions();

const today = new Date().toISOString().split('T')[0];
document.getElementById('searchDate').value = today;

document.querySelectorAll('input[name="payMethod"]').forEach(radio => {
  radio.addEventListener('change', (e) => {
    document.getElementById('merchantNumberText').textContent = PAYMENT_NUMBERS[e.target.value];
  });
});
document.getElementById('merchantNumberText').textContent = PAYMENT_NUMBERS.bKash;

window.copyMerchantNumber = () => {
  const num = document.getElementById('merchantNumberText').textContent.replace('-', '');
  navigator.clipboard.writeText(num);
  alert(I18N[currentLang].copiedAlert + num);
};

window.showSection = (sec) => {
  document.getElementById('section-search').classList.add('hidden');
  document.getElementById('section-mytickets').classList.add('hidden');
  document.getElementById(`section-${sec}`).classList.remove('hidden');
};

let currentSearchUnsubscribe = null;

document.getElementById('searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  loadBusesForDate();
});

// সরাসরি বাটন ক্লিক ডিটেক্ট করার জন্য ইভেন্ট লিসেনার
document.getElementById('busResultsContainer').addEventListener('click', (e) => {
  const btn = e.target.closest('.open-seat-btn');
  if (btn) {
    const tripId = btn.getAttribute('data-trip-id');
    if (tripId) {
      openSeatModal(tripId);
    }
  }
});

function loadBusesForDate() {
  const dict = I18N[currentLang];
  const fromQuery = document.getElementById('searchFrom').value.trim().toLowerCase();
  const toQuery = document.getElementById('searchTo').value.trim().toLowerCase();
  const dateQuery = document.getElementById('searchDate').value;
  const resultsDiv = document.getElementById('busResultsContainer');

  resultsDiv.innerHTML = `<div class="text-center py-8 text-indigo-600 font-semibold">${dict.searching}</div>`;

  if (currentSearchUnsubscribe) currentSearchUnsubscribe();

  const q = query(collection(db, 'trips'), where('journeyDate', '==', dateQuery));
  currentSearchUnsubscribe = onSnapshot(q, (snapshot) => {
    resultsDiv.innerHTML = '';
    let matchCount = 0;

    snapshot.forEach((docSnap) => {
      const trip = { id: docSnap.id, ...docSnap.data() };
      const matchFrom = !fromQuery || (trip.from && trip.from.toLowerCase().includes(fromQuery));
      const matchTo = !toQuery || (trip.to && trip.to.toLowerCase().includes(toQuery));

      if (matchFrom && matchTo) {
        matchCount++;
        const totalSeats = trip.totalSeats || 36;
        const occupiedSeats = Object.keys(trip.seats || {}).length;
        const availableSeats = totalSeats - occupiedSeats;
        const boardingText = Array.isArray(trip.boardingPoints) ? trip.boardingPoints.join(' • ') : '';

        resultsDiv.innerHTML += `
          <div class="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-indigo-400 transition flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div class="space-y-1.5">
              <div class="flex flex-wrap items-center gap-2">
                <span class="bg-indigo-100 text-indigo-800 text-xs font-bold px-2.5 py-0.5 rounded-full">${trip.busType || 'Bus'}</span>
                <span class="text-xs font-semibold text-slate-500">${dict.coach}: ${trip.coachNo || ''}</span>
              </div>
              <h3 class="text-xl font-bold text-slate-900">${trip.busName}</h3>
              <p class="text-sm font-semibold text-slate-700">
                📍 ${trip.from} ➔ ${trip.to} &nbsp;|&nbsp; ⏰ ${dict.depTime}: <span class="text-indigo-700">${trip.departureTime}</span>
              </p>
              <p class="text-xs text-slate-500">${dict.stoppage}: ${boardingText}</p>
            </div>

            <div class="w-full md:w-auto flex md:flex-col justify-between items-center md:items-end border-t md:border-t-0 pt-3 md:pt-0 gap-2">
              <div class="text-left md:text-right">
                <p class="text-2xl font-bold text-emerald-600">৳${trip.fare}</p>
                <p class="text-xs font-bold ${availableSeats > 0 ? 'text-slate-600' : 'text-red-600'}">
                  ${availableSeats > 0 ? `${dict.availSeats}: ${availableSeats} ${dict.seatsUnit}` : dict.allBooked}
                </p>
              </div>
              <button type="button" data-trip-id="${trip.id}" ${availableSeats <= 0 ? 'disabled' : ''}
                class="open-seat-btn bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold px-5 py-2.5 rounded-xl shadow text-sm transition cursor-pointer">
                ${dict.viewSeatsBtn}
              </button>
            </div>
          </div>
        `;
      }
    });

    if (matchCount === 0) {
      resultsDiv.innerHTML = `
        <div class="text-center py-10 bg-white rounded-2xl border border-slate-200 text-slate-500">
          ${dict.noBusFound}
        </div>
      `;
    }
  });
}

applyLanguage();
loadBusesForDate();

let activeTripId = null;
let activeTripData = null;
let selectedSeats = [];
let modalUnsubscribe = null;

function openSeatModal(tripId) {
  activeTripId = tripId;
  selectedSeats = [];
  updateFareSummary();
  const modal = document.getElementById('seatModal');
  if (modal) modal.classList.remove('hidden');

  if (modalUnsubscribe) modalUnsubscribe();

  modalUnsubscribe = onSnapshot(doc(db, 'trips', tripId), (docSnap) => {
    if (!docSnap.exists()) return;
    activeTripData = { id: docSnap.id, ...docSnap.data() };

    document.getElementById('modalBusTitle').textContent = `${activeTripData.busName} (${activeTripData.coachNo || ''})`;
    document.getElementById('modalBusSub').textContent = `${activeTripData.from} ➔ ${activeTripData.to} | ${activeTripData.journeyDate} | ${activeTripData.departureTime}`;

    const bSelect = document.getElementById('boardingSelect');
    const dSelect = document.getElementById('droppingSelect');
    if (bSelect && bSelect.options.length === 0) {
      const bPoints = Array.isArray(activeTripData.boardingPoints) && activeTripData.boardingPoints.length > 0
        ? activeTripData.boardingPoints : [activeTripData.from];
      const dPoints = Array.isArray(activeTripData.droppingPoints) && activeTripData.droppingPoints.length > 0
        ? activeTripData.droppingPoints : [activeTripData.to];

      bPoints.forEach(p => bSelect.innerHTML += `<option value="${p}">${p}</option>`);
      dPoints.forEach(p => dSelect.innerHTML += `<option value="${p}">${p}</option>`);
    }

    renderSeatGrid();
  });
}

window.openSeatModal = openSeatModal;

window.closeSeatModal = () => {
  document.getElementById('seatModal').classList.add('hidden');
  document.getElementById('boardingSelect').innerHTML = '';
  document.getElementById('droppingSelect').innerHTML = '';
  if (modalUnsubscribe) modalUnsubscribe();
};

function renderSeatGrid() {
  const grid = document.getElementById('seatGridContainer');
  if (!grid || !activeTripData) return;
  grid.innerHTML = '';

  const totalSeats = activeTripData.totalSeats || 36;
  const rows = Math.ceil(totalSeats / 4);
  const rowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const occupiedMap = activeTripData.seats || {};

  selectedSeats = selectedSeats.filter(s => !occupiedMap[s]);
  updateFareSummary();

  for (let r = 0; r < rows; r++) {
    const rowDiv = document.createElement('div');
    rowDiv.className = 'grid grid-cols-5 gap-2 items-center';

    for (let c = 1; c <= 4; c++) {
      if (c === 3) {
        const aisle = document.createElement('div');
        aisle.className = 'text-center text-[10px] text-slate-300';
        rowDiv.appendChild(aisle);
      }

      const seatNo = `${rowLetters[r]}${c}`;
      const seatInfo = occupiedMap[seatNo];
      const isSelected = selectedSeats.includes(seatNo);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = seatNo;
      btn.className = 'py-2 rounded-lg font-bold text-xs border-2 transition shadow-sm ';

      if (seatInfo?.status === 'confirmed') {
        btn.className += 'bg-red-500 border-red-600 text-white cursor-not-allowed opacity-90';
        btn.disabled = true;
      } else if (seatInfo?.status === 'pending') {
        btn.className += 'bg-amber-400 border-amber-500 text-slate-900 cursor-not-allowed';
        btn.disabled = true;
      } else if (isSelected) {
        btn.className += 'bg-emerald-500 border-emerald-600 text-white scale-105';
        btn.onclick = () => toggleSeat(seatNo);
      } else {
        btn.className += 'bg-white border-slate-300 text-slate-700 hover:border-indigo-500';
        btn.onclick = () => toggleSeat(seatNo);
      }

      rowDiv.appendChild(btn);
    }
    grid.appendChild(rowDiv);
  }
}

function toggleSeat(seatNo) {
  if (selectedSeats.includes(seatNo)) {
    selectedSeats = selectedSeats.filter(s => s !== seatNo);
  } else {
    if (selectedSeats.length >= 4) {
      return alert(I18N[currentLang].maxSeatsAlert);
    }
    selectedSeats.push(seatNo);
  }
  renderSeatGrid();
  updateFareSummary();
}

function updateFareSummary() {
  const dict = I18N[currentLang];
  const display = document.getElementById('selectedSeatsDisplay');
  const fareDisplay = document.getElementById('totalFareDisplay');
  if (!display || !fareDisplay) return;

  if (selectedSeats.length === 0) {
    display.textContent = dict.noSeatSelected;
    fareDisplay.textContent = '৳0';
  } else {
    display.textContent = `${selectedSeats.join(', ')} (${selectedSeats.length} ${dict.seatsUnit})`;
    fareDisplay.textContent = `৳${selectedSeats.length * (activeTripData?.fare || 0)}`;
  }
}

document.getElementById('bookingSubmitForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const dict = I18N[currentLang];
  if (selectedSeats.length === 0) {
    return alert(dict.selectSeatAlert);
  }

  const btn = document.getElementById('confirmBookingBtn');
  btn.textContent = dict.processingBtn;
  btn.disabled = true;

  try {
    const cleanTrxId = document.getElementById('trxId').value.trim().toUpperCase();

    const trxQuery = query(collection(db, 'bookings'), where('trxId', '==', cleanTrxId));
    const trxSnap = await getDocs(trxQuery);
    let isDuplicateTrx = false;
    trxSnap.forEach((docItem) => {
      if (docItem.data().status !== 'rejected') {
        isDuplicateTrx = true;
      }
    });

    if (isDuplicateTrx) {
      alert(dict.duplicateTrxAlert);
      btn.textContent = dict.confirmBookingBtn;
      btn.disabled = false;
      return;
    }

    const tripRef = doc(db, 'trips', activeTripId);
    const freshSnap = await getDoc(tripRef);
    const latestSeats = freshSnap.data().seats || {};

    for (const s of selectedSeats) {
      if (latestSeats[s]) {
        alert(`Seat ${s} was just booked by someone else!`);
        btn.textContent = dict.confirmBookingBtn;
        btn.disabled = false;
        return;
      }
    }

    const payMethod = document.querySelector('input[name="payMethod"]:checked').value;
    const passengerPhone = document.getElementById('passengerPhone').value.trim();

    const bookingData = {
      tripId: activeTripId,
      busName: activeTripData.busName,
      coachNo: activeTripData.coachNo,
      journeyDate: activeTripData.journeyDate,
      departureTime: activeTripData.departureTime,
      from: activeTripData.from,
      to: activeTripData.to,
      passengerName: document.getElementById('passengerName').value.trim(),
      passengerPhone: passengerPhone,
      boardingPoint: document.getElementById('boardingSelect').value,
      droppingPoint: document.getElementById('droppingSelect').value,
      selectedSeats: [...selectedSeats],
      totalAmount: selectedSeats.length * activeTripData.fare,
      paymentMethod: payMethod,
      senderNumber: document.getElementById('senderNumber').value.trim(),
      trxId: cleanTrxId,
      status: 'pending',
      createdAt: serverTimestamp()
    };

    const bookingRef = await addDoc(collection(db, 'bookings'), bookingData);

    selectedSeats.forEach(seat => {
      latestSeats[seat] = { status: 'pending', bookingId: bookingRef.id };
    });
    await updateDoc(tripRef, { seats: latestSeats });

    alert(dict.bookingSuccessAlert);
    e.target.reset();
    closeSeatModal();

    document.getElementById('lookupPhone').value = passengerPhone;
    showSection('mytickets');
    fetchMyTickets(passengerPhone);

  } catch (err) {
    console.error(err);
    alert('Error! Check internet connection.');
  } finally {
    btn.textContent = dict.confirmBookingBtn;
    btn.disabled = false;
  }
});

document.getElementById('checkTicketForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const phone = document.getElementById('lookupPhone').value.trim();
  fetchMyTickets(phone);
});

function fetchMyTickets(phone) {
  const dict = I18N[currentLang];
  const listDiv = document.getElementById('myTicketsList');
  listDiv.innerHTML = `<p class="text-center text-slate-500 py-6">Loading...</p>`;

  const q = query(collection(db, 'bookings'), where('passengerPhone', '==', phone));
  onSnapshot(q, (snapshot) => {
    listDiv.innerHTML = '';
    if (snapshot.empty) {
      listDiv.innerHTML = `<div class="bg-white p-6 rounded-2xl text-center text-slate-500 border border-slate-200">${dict.noTicketFound}</div>`;
      return;
    }

    snapshot.forEach((docSnap) => {
      const b = docSnap.data();
      const ticketId = docSnap.id.slice(0, 8).toUpperCase();

      const statusBadge = b.status === 'confirmed'
        ? `<span class="bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full text-xs font-bold">${dict.statusConfirmed}</span>`
        : b.status === 'rejected'
        ? `<span class="bg-red-100 text-red-800 px-3 py-1 rounded-full text-xs font-bold">${dict.statusRejected}</span>`
        : `<span class="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-xs font-bold">${dict.statusPending}</span>`;

      listDiv.innerHTML += `
        <div id="ticketPrintArea" class="bg-white p-6 rounded-2xl shadow-md border-2 ${b.status === 'confirmed' ? 'border-emerald-500' : 'border-slate-200'}">
          <div class="flex flex-wrap justify-between items-start border-b border-dashed border-slate-300 pb-4 mb-4 gap-2">
            <div>
              <span class="text-xs font-bold text-indigo-600 uppercase">E-Ticket #${ticketId}</span>
              <h3 class="text-xl font-bold text-slate-900">${b.busName} <span class="text-sm font-normal text-slate-500">(${b.coachNo})</span></h3>
              <p class="text-sm font-semibold text-slate-700">${b.from} ➔ ${b.to}</p>
            </div>
            <div class="text-right">
              ${statusBadge}
              <p class="text-xs text-slate-500 mt-1"><strong>${b.journeyDate}</strong> | ${b.departureTime}</p>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <p class="text-xs text-slate-500">${dict.ticketPassenger}</p>
              <p class="font-bold text-slate-900">${b.passengerName}</p>
            </div>
            <div>
              <p class="text-xs text-slate-500">${dict.ticketSeats}</p>
              <p class="font-bold text-indigo-700 text-base">${b.selectedSeats.join(', ')}</p>
            </div>
            <div>
              <p class="text-xs text-slate-500">${dict.ticketBoarding}</p>
              <p class="font-semibold text-slate-800">${b.boardingPoint}</p>
            </div>
            <div>
              <p class="text-xs text-slate-500">${dict.ticketFare} (${b.paymentMethod})</p>
              <p class="font-bold text-emerald-700">৳${b.totalAmount} (Trx: ${b.trxId})</p>
            </div>
          </div>

          ${b.status === 'confirmed' ? `
            <div class="mt-4 flex justify-end no-print">
              <button onclick="window.print()" class="bg-slate-900 hover:bg-slate-800 text-white font-bold px-5 py-2.5 rounded-xl text-sm shadow">
                ${dict.printTicketBtn}
              </button>
            </div>
          ` : ''}
        </div>
      `;
    });
  });
}
