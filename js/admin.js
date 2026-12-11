// js/admin.js
import { db, auth } from './firebase-config.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  collection, addDoc, doc, updateDoc, deleteDoc,
  onSnapshot, query, orderBy, serverTimestamp, getDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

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

document.getElementById('addBusForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const [busTypeLabel, totalSeats, seatLayout] = document.getElementById('busType').value.split('|');

  const busData = {
    busName: document.getElementById('busName').value.trim(),
    coachNo: document.getElementById('coachNo').value.trim(),
    busType: busTypeLabel,
    totalSeats: parseInt(totalSeats),
    seatLayout: seatLayout,
    from: document.getElementById('fromCity').value.trim(),
    to: document.getElementById('toCity').value.trim(),
    fare: parseInt(document.getElementById('seatFare').value),
    boardingPoints: document.getElementById('boardingPoints').value.split(',').map(s => s.trim()).filter(Boolean),
    droppingPoints: document.getElementById('droppingPoints').value.split(',').map(s => s.trim()).filter(Boolean),
    createdAt: serverTimestamp()
  };

  await addDoc(collection(db, 'routes_and_buses'), busData);
  e.target.reset();
  alert('নতুন বাস ও রুট সফলভাবে যুক্ত হয়েছে!');
});

let allBuses = {};
onSnapshot(collection(db, 'routes_and_buses'), (snapshot) => {
  const busesList = document.getElementById('busesList');
  const tripBusSelect = document.getElementById('tripBusSelect');
  busesList.innerHTML = '';
  tripBusSelect.innerHTML = '<option value="">-- বাস নির্বাচন করুন --</option>';
  allBuses = {};

  snapshot.forEach((docSnap) => {
    const bus = docSnap.data();
    const id = docSnap.id;
    allBuses[id] = bus;

    tripBusSelect.innerHTML += `<option value="${id}">${bus.busName} (${bus.coachNo}) - ${bus.from} ➔ ${bus.to}</option>`;

    busesList.innerHTML += `
      <div class="p-4 border border-slate-200 rounded-xl bg-slate-50 flex justify-between items-start">
        <div>
          <span class="text-xs font-bold bg-indigo-100 text-indigo-700 px-2.5 py-0.5 rounded-full">${bus.busType}</span>
          <h4 class="font-bold text-slate-800 text-lg mt-1">${bus.busName} <span class="text-sm text-slate-500">(${bus.coachNo})</span></h4>
          <p class="text-sm font-semibold text-slate-700 mt-1">রুট: ${bus.from} ➔ ${bus.to} | ভাড়া: ৳${bus.fare}</p>
          <p class="text-xs text-slate-500 mt-1">বোর্ডিং: ${bus.boardingPoints.join(', ')}</p>
        </div>
        <button onclick="deleteBus('${id}')" class="text-red-500 hover:text-red-700 text-sm font-semibold">মুছুন</button>
      </div>
    `;
  });
});

window.deleteBus = async (id) => {
  if (confirm('আপনি কি নিশ্চিত এই বাসটি মুছে ফেলতে চান?')) {
    await deleteDoc(doc(db, 'routes_and_buses', id));
  }
};

document.getElementById('createTripForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const busId = document.getElementById('tripBusSelect').value;
  const bus = allBuses[busId];
  if (!bus) return alert('দয়া করে একটি বাস নির্বাচন করুন');

  const tripData = {
    busId,
    busName: bus.busName,
    coachNo: bus.coachNo,
    busType: bus.busType,
    totalSeats: bus.totalSeats,
    seatLayout: bus.seatLayout,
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
  alert('বাসের সিডিউল সফলভাবে তৈরি হয়েছে!');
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
          </div>
          <h4 class="font-bold text-slate-900 mt-1">${t.busName} (${t.coachNo}) — ${t.from} ➔ ${t.to}</h4>
          <p class="text-xs text-slate-600 mt-0.5">বুকড সিট: ${bookedCount} / ${t.totalSeats} | ভাড়া: ৳${t.fare}</p>
        </div>
        <button onclick="deleteTrip('${t.id}')" class="text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg text-sm font-semibold border border-red-200">
          সিডিউল বাতিল
        </button>
      </div>
    `;
  });
});

window.deleteTrip = async (id) => {
  if (confirm('এই সিডিউলটি মুছে ফেলতে চান?')) {
    await deleteDoc(doc(db, 'trips', id));
  }
};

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
  const filter = document.getElementById('bookingFilter').value;
  const container = document.getElementById('bookingsList');
  container.innerHTML = '';

  const filtered = allBookings.filter(b => filter === 'all' ? true : b.status === filter);

  if (filtered.length === 0) {
    container.innerHTML = `<p class="text-slate-500 col-span-full bg-white p-6 rounded-xl text-center">এই ক্যাটাগরিতে কোনো বুকিং নেই।</p>`;
    return;
  }

  filtered.forEach(b => {
    const statusBadge = b.status === 'confirmed'
      ? `<span class="bg-emerald-100 text-emerald-700 text-xs font-bold px-2.5 py-1 rounded-full">✓ Confirmed</span>`
      : b.status === 'rejected'
      ? `<span class="bg-red-100 text-red-700 text-xs font-bold px-2.5 py-1 rounded-full">✕ Rejected</span>`
      : `<span class="bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-1 rounded-full">⏳ Pending</span>`;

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
            <p><span class="text-slate-500">বাস:</span> <strong>${b.busName} (${b.coachNo})</strong></p>
            <p><span class="text-slate-500">তারিখ ও সময়:</span> <strong>${b.journeyDate} | ${b.departureTime}</strong></p>
            <p><span class="text-slate-500">বোর্ডিং:</span> ${b.boardingPoint}</p>
            <p><span class="text-slate-500">সিট নম্বর:</span> <strong class="text-indigo-700 text-sm">${b.selectedSeats.join(', ')}</strong></p>
          </div>

          <div class="bg-amber-50 border border-amber-200 p-3 rounded-xl text-xs space-y-1">
            <p class="font-bold text-amber-900">পেমেন্ট মাধ্যম: ${b.paymentMethod} (৳${b.totalAmount})</p>
            <p>প্রেরক নম্বর: <strong class="select-all text-slate-900">${b.senderNumber}</strong></p>
            <p>TrxID: <strong class="select-all text-red-600 font-mono text-sm">${b.trxId}</strong></p>
          </div>
        </div>

        ${b.status === 'pending' ? `
          <div class="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100">
            <button onclick="verifyBooking('${b.id}', '${b.tripId}', '${b.selectedSeats.join(',')}', 'confirmed')"
              class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-xl text-sm">
              ✓ কনফার্ম করুন
            </button>
            <button onclick="verifyBooking('${b.id}', '${b.tripId}', '${b.selectedSeats.join(',')}', 'rejected')"
              class="bg-red-50 hover:bg-red-100 text-red-600 font-bold py-2 rounded-xl text-sm border border-red-200">
              ✕ বাতিল করুন
            </button>
          </div>
        ` : ''}
      </div>
    `;
  });
}

window.verifyBooking = async (bookingId, tripId, seatsStr, action) => {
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
  alert(action === 'confirmed' ? 'টিকিট কনফার্ম হয়েছে!' : 'বুকিং বাতিল করা হয়েছে এবং সিট খালি করা হয়েছে।');
};

document.getElementById('printDateFilter').addEventListener('change', (e) => {
  const selectedDate = e.target.value;
  const select = document.getElementById('printTripSelect');
  const matchingTrips = allTrips.filter(t => t.journeyDate === selectedDate);

  select.innerHTML = '<option value="">-- বাস নির্বাচন করুন --</option>';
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

  const rows = Math.ceil(trip.totalSeats / 4);
  const rowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  let tableRows = '';
  let totalBooked = 0;
  let totalCollection = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 1; c <= 4; c++) {
      const seatNo = `${rowLetters[r]}${c}`;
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
            <td class="py-2 px-3 border-r border-slate-300">— খালি —</td>
            <td class="py-2 px-3 border-r border-slate-300"></td>
            <td class="py-2 px-3 border-r border-slate-300"></td>
            <td class="py-2 px-3 border-r border-slate-300"></td>
            <td class="py-2 px-3"></td>
          </tr>
        `;
      }
    }
  }

  manifestDiv.innerHTML = `
    <div class="text-left text-slate-900">
      <div class="border-b-2 border-slate-800 pb-4 mb-4 flex justify-between items-start">
        <div>
          <h1 class="text-2xl font-bold uppercase tracking-wide">${trip.busName}</h1>
          <p class="text-sm font-semibold text-slate-700">প্যাসেঞ্জার ট্রিপ শিট ও সিট চার্ট (Passenger Manifest)</p>
        </div>
        <div class="text-right text-sm">
          <p><strong>কোচ নং:</strong> ${trip.coachNo} (${trip.busType})</p>
          <p><strong>যাত্রার তারিখ:</strong> ${trip.journeyDate}</p>
          <p><strong>ছাড়ার সময়:</strong> ${trip.departureTime}</p>
        </div>
      </div>

      <div class="grid grid-cols-3 gap-4 bg-slate-100 p-3 rounded-lg border border-slate-300 mb-4 text-sm">
        <div><strong>রুট:</strong> ${trip.from} ➔ ${trip.to}</div>
        <div><strong>মোট বুকড সিট:</strong> ${totalBooked} / ${trip.totalSeats}</div>
        <div><strong>মোট আদায়:</strong> ৳${totalCollection}</div>
      </div>

      <table class="w-full border-collapse border border-slate-400 text-xs md:text-sm">
        <thead>
          <tr class="bg-slate-200 border-b-2 border-slate-400 text-left">
            <th class="py-2 px-3 border-r border-slate-300 w-16">সিট</th>
            <th class="py-2 px-3 border-r border-slate-300">যাত্রীর নাম</th>
            <th class="py-2 px-3 border-r border-slate-300">মোবাইল নম্বর</th>
            <th class="py-2 px-3 border-r border-slate-300">বোর্ডিং পয়েন্ট</th>
            <th class="py-2 px-3 border-r border-slate-300">গন্তব্য</th>
            <th class="py-2 px-3">পেমেন্ট স্ট্যাটাস</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>

      <div class="mt-10 pt-6 flex justify-between text-xs font-semibold text-slate-700">
        <div class="border-t border-slate-500 pt-1 px-6">কাউন্টার মাস্টারের স্বাক্ষর</div>
        <div class="border-t border-slate-500 pt-1 px-6">সুপারভাইজারের স্বাক্ষর</div>
      </div>
    </div>
  `;
});
