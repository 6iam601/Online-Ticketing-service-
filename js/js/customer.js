// js/customer.js
import { db } from './firebase-config.js';
import {
  collection, addDoc, doc, updateDoc, onSnapshot,
  query, where, serverTimestamp, getDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const PAYMENT_NUMBERS = {
  bKash: "01316022355",
  Nagad: "01316022355",
  Tap:   "01316022355"
};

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
  alert('নম্বর কপি হয়েছে: ' + num);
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

function loadBusesForDate() {
  const fromQuery = document.getElementById('searchFrom').value.trim().toLowerCase();
  const toQuery = document.getElementById('searchTo').value.trim().toLowerCase();
  const dateQuery = document.getElementById('searchDate').value;
  const resultsDiv = document.getElementById('busResultsContainer');

  resultsDiv.innerHTML = `<div class="text-center py-8 text-indigo-600 font-semibold">বাস খোঁজা হচ্ছে...</div>`;

  if (currentSearchUnsubscribe) currentSearchUnsubscribe();

  const q = query(collection(db, 'trips'), where('journeyDate', '==', dateQuery));
  currentSearchUnsubscribe = onSnapshot(q, (snapshot) => {
    resultsDiv.innerHTML = '';
    let matchCount = 0;

    snapshot.forEach((docSnap) => {
      const trip = { id: docSnap.id, ...docSnap.data() };
      const matchFrom = !fromQuery || trip.from.toLowerCase().includes(fromQuery);
      const matchTo = !toQuery || trip.to.toLowerCase().includes(toQuery);

      if (matchFrom && matchTo) {
        matchCount++;
        const occupiedSeats = Object.keys(trip.seats || {}).length;
        const availableSeats = trip.totalSeats - occupiedSeats;

        resultsDiv.innerHTML += `
          <div class="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-indigo-400 transition flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div class="space-y-1.5">
              <div class="flex flex-wrap items-center gap-2">
                <span class="bg-indigo-100 text-indigo-800 text-xs font-bold px-2.5 py-0.5 rounded-full">${trip.busType}</span>
                <span class="text-xs font-semibold text-slate-500">কোচ: ${trip.coachNo}</span>
              </div>
              <h3 class="text-xl font-bold text-slate-900">${trip.busName}</h3>
              <p class="text-sm font-semibold text-slate-700">
                📍 ${trip.from} ➔ ${trip.to} &nbsp;|&nbsp; ⏰ ছাড়ার সময়: <span class="text-indigo-700">${trip.departureTime}</span>
              </p>
              <p class="text-xs text-slate-500">স্টপেজ: ${trip.boardingPoints.join(' • ')}</p>
            </div>

            <div class="w-full md:w-auto flex md:flex-col justify-between items-center md:items-end border-t md:border-t-0 pt-3 md:pt-0 gap-2">
              <div class="text-left md:text-right">
                <p class="text-2xl font-bold text-emerald-600">৳${trip.fare}</p>
                <p class="text-xs font-bold ${availableSeats > 0 ? 'text-slate-600' : 'text-red-600'}">
                  ${availableSeats > 0 ? `খালি সিট: ${availableSeats} টি` : 'সব সিট বুকড'}
                </p>
              </div>
              <button onclick="openSeatModal('${trip.id}')" ${availableSeats === 0 ? 'disabled' : ''}
                class="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold px-5 py-2.5 rounded-xl shadow text-sm transition">
                সিট দেখুন
              </button>
            </div>
          </div>
        `;
      }
    });

    if (matchCount === 0) {
      resultsDiv.innerHTML = `
        <div class="text-center py-10 bg-white rounded-2xl border border-slate-200 text-slate-500">
          এই তারিখ বা রুটে কোনো বাস পাওয়া যায়নি। অন্য তারিখ দিয়ে চেষ্টা করুন।
        </div>
      `;
    }
  });
}

loadBusesForDate();

let activeTripId = null;
let activeTripData = null;
let selectedSeats = [];
let modalUnsubscribe = null;

window.openSeatModal = (tripId) => {
  activeTripId = tripId;
  selectedSeats = [];
  updateFareSummary();
  document.getElementById('seatModal').classList.remove('hidden');

  if (modalUnsubscribe) modalUnsubscribe();

  modalUnsubscribe = onSnapshot(doc(db, 'trips', tripId), (docSnap) => {
    if (!docSnap.exists()) return;
    activeTripData = { id: docSnap.id, ...docSnap.data() };

    document.getElementById('modalBusTitle').textContent = `${activeTripData.busName} (${activeTripData.coachNo})`;
    document.getElementById('modalBusSub').textContent = `${activeTripData.from} ➔ ${activeTripData.to} | তারিখ: ${activeTripData.journeyDate} | সময়: ${activeTripData.departureTime}`;

    const bSelect = document.getElementById('boardingSelect');
    const dSelect = document.getElementById('droppingSelect');
    if (bSelect.options.length === 0) {
      activeTripData.boardingPoints.forEach(p => bSelect.innerHTML += `<option value="${p}">${p}</option>`);
      activeTripData.droppingPoints.forEach(p => dSelect.innerHTML += `<option value="${p}">${p}</option>`);
    }

    renderSeatGrid();
  });
};

window.closeSeatModal = () => {
  document.getElementById('seatModal').classList.add('hidden');
  document.getElementById('boardingSelect').innerHTML = '';
  document.getElementById('droppingSelect').innerHTML = '';
  if (modalUnsubscribe) modalUnsubscribe();
};

function renderSeatGrid() {
  const grid = document.getElementById('seatGridContainer');
  grid.innerHTML = '';

  const rows = Math.ceil(activeTripData.totalSeats / 4);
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
      return alert('একবারে সর্বোচ্চ ৪টি সিট বুক করা যাবে।');
    }
    selectedSeats.push(seatNo);
  }
  renderSeatGrid();
  updateFareSummary();
}

function updateFareSummary() {
  const display = document.getElementById('selectedSeatsDisplay');
  const fareDisplay = document.getElementById('totalFareDisplay');

  if (selectedSeats.length === 0) {
    display.textContent = 'কোনো সিট সিলেক্ট করা হয়নি';
    fareDisplay.textContent = '৳০';
  } else {
    display.textContent = selectedSeats.join(', ') + ` (${selectedSeats.length} টি)`;
    fareDisplay.textContent = `৳${selectedSeats.length * (activeTripData?.fare || 0)}`;
  }
}

document.getElementById('bookingSubmitForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (selectedSeats.length === 0) {
    return alert('দয়া করে বাম পাশের ম্যাপ থেকে অন্তত ১টি সিট সিলেক্ট করুন!');
  }

  const btn = document.getElementById('confirmBookingBtn');
  btn.textContent = 'বুকিং প্রসেস হচ্ছে...';
  btn.disabled = true;

  try {
    const tripRef = doc(db, 'trips', activeTripId);
    const freshSnap = await getDoc(tripRef);
    const latestSeats = freshSnap.data().seats || {};

    for (const s of selectedSeats) {
      if (latestSeats[s]) {
        alert(`দুঃখিত! ${s} সিটটি এই মুহূর্তে অন্য কেউ বুক করে ফেলেছে। অন্য সিট সিলেক্ট করুন।`);
        btn.textContent = '✓ টিকিট বুকিং নিশ্চিত করুন';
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
      trxId: document.getElementById('trxId').value.trim().toUpperCase(),
      status: 'pending',
      createdAt: serverTimestamp()
    };

    const bookingRef = await addDoc(collection(db, 'bookings'), bookingData);

    selectedSeats.forEach(seat => {
      latestSeats[seat] = { status: 'pending', bookingId: bookingRef.id };
    });
    await updateDoc(tripRef, { seats: latestSeats });

    alert('অভিনন্দন! আপনার বুকিং রিকোয়েস্ট জমা হয়েছে। অ্যাডমিন পেমেন্ট যাচাই করে কনফার্ম করলেই "আমার টিকিট" অপশন থেকে টিকিট ডাউনলোড করতে পারবেন।');
    e.target.reset();
    closeSeatModal();

    document.getElementById('lookupPhone').value = passengerPhone;
    showSection('mytickets');
    fetchMyTickets(passengerPhone);

  } catch (err) {
    console.error(err);
    alert('সমস্যা হয়েছে! ইন্টারনেট সংযোগ চেক করে আবার চেষ্টা করুন।');
  } finally {
    btn.textContent = '✓ টিকিট বুকিং নিশ্চিত করুন';
    btn.disabled = false;
  }
});

document.getElementById('checkTicketForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const phone = document.getElementById('lookupPhone').value.trim();
  fetchMyTickets(phone);
});

function fetchMyTickets(phone) {
  const listDiv = document.getElementById('myTicketsList');
  listDiv.innerHTML = `<p class="text-center text-slate-500 py-6">টিকিট খোঁজা হচ্ছে...</p>`;

  const q = query(collection(db, 'bookings'), where('passengerPhone', '==', phone));
  onSnapshot(q, (snapshot) => {
    listDiv.innerHTML = '';
    if (snapshot.empty) {
      listDiv.innerHTML = `<div class="bg-white p-6 rounded-2xl text-center text-slate-500 border border-slate-200">এই নম্বরে কোনো বুকিং পাওয়া যায়নি।</div>`;
      return;
    }

    snapshot.forEach((docSnap) => {
      const b = docSnap.data();
      const ticketId = docSnap.id.slice(0, 8).toUpperCase();

      const statusBadge = b.status === 'confirmed'
        ? `<span class="bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full text-xs font-bold">✓ কনফার্মড (Confirmed)</span>`
        : b.status === 'rejected'
        ? `<span class="bg-red-100 text-red-800 px-3 py-1 rounded-full text-xs font-bold">✕ বাতিল (Rejected)</span>`
        : `<span class="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-xs font-bold">⏳ পেমেন্ট যাচাই চলছে (Pending)</span>`;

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
              <p class="text-xs text-slate-500 mt-1">তারিখ: <strong>${b.journeyDate}</strong> | ${b.departureTime}</p>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <p class="text-xs text-slate-500">যাত্রীর নাম</p>
              <p class="font-bold text-slate-900">${b.passengerName}</p>
            </div>
            <div>
              <p class="text-xs text-slate-500">সিট নম্বর</p>
              <p class="font-bold text-indigo-700 text-base">${b.selectedSeats.join(', ')}</p>
            </div>
            <div>
              <p class="text-xs text-slate-500">বোর্ডিং পয়েন্ট</p>
              <p class="font-semibold text-slate-800">${b.boardingPoint}</p>
            </div>
            <div>
              <p class="text-xs text-slate-500">মোট ভাড়া (${b.paymentMethod})</p>
              <p class="font-bold text-emerald-700">৳${b.totalAmount} (Trx: ${b.trxId})</p>
            </div>
          </div>

          ${b.status === 'confirmed' ? `
            <div class="mt-4 flex justify-end no-print">
              <button onclick="window.print()" class="bg-slate-900 hover:bg-slate-800 text-white font-bold px-5 py-2.5 rounded-xl text-sm shadow">
                🖨️ ই-টিকিট প্রিন্ট / PDF সেভ করুন
              </button>
            </div>
          ` : ''}
        </div>
      `;
    });
  });
}
