/**
 * Website Masjid Jami' Baitusy Syukur
 * Fitur: Kompas Penunjuk Arah Kiblat Digital & Hero Slider
 */

document.addEventListener('DOMContentLoaded', () => {
    /* ============================================================
       1. HERO SLIDER BANNER MASJID
       ============================================================ */
    initHeroSlider();

    /* ============================================================
       2. KOMPAS PENUNJUK ARAH KIBLAT DIGITAL
       ============================================================ */
    initQiblaCompass();
    initPrayerCountdown();
});

/* Hero Slider beranda*/
function initHeroSlider() {
    const heroSlider = document.getElementById('beranda');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const dots = document.querySelectorAll('.slider-dots .dot');

    if (!heroSlider) return;

    // 1. UBAH DAFTAR FOTO KE FOTO ASLI MASJID
    const sliderImages = [
        'Foto_FasilitasMasjid/Masjid_View.jpeg',
        'Foto_FasilitasMasjid/Masjid_View2.jpeg',
        'Foto_FasilitasMasjid/Masjid_View3.jpeg'
    ];

    let currentSlide = 0;
    let slideTimer = null;

    function showSlide(index) {
        if (index < 0) {
            currentSlide = sliderImages.length - 1;
        } else if (index >= sliderImages.length) {
            currentSlide = 0;
        } else {
            currentSlide = index;
        }

        // 2. UBAH EFEK TRANSISI JADI CROSSFADE & ZOOM HALUS
        heroSlider.style.setProperty('--hero-opacity', '0.15');
        heroSlider.style.setProperty('--hero-scale', '1.04');

        setTimeout(() => {
            heroSlider.style.setProperty('--hero-bg', `url('${sliderImages[currentSlide]}')`);
            heroSlider.style.setProperty('--hero-opacity', '1');
            heroSlider.style.setProperty('--hero-scale', '1');
        }, 350);

        // Update indikator titik (dots)
        dots.forEach((dot, idx) => {
            if (idx === currentSlide) {
                dot.classList.add('active');
            } else {
                dot.classList.remove('active');
            }
        });
    }

    function startAutoSlide() {
        stopAutoSlide();
        slideTimer = setInterval(() => {
            showSlide(currentSlide + 1);
        }, 5000);
    }

    function stopAutoSlide() {
        if (slideTimer) clearInterval(slideTimer);
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            showSlide(currentSlide - 1);
            startAutoSlide();
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            showSlide(currentSlide + 1);
            startAutoSlide();
        });
    }

    dots.forEach((dot, index) => {
        dot.addEventListener('click', () => {
            showSlide(index);
            startAutoSlide();
        });
    });

    // Inisialisasi slide pertama
    showSlide(0);
    startAutoSlide();
}

/* ================================================================
   2. IMPLEMENTASI KOMPAS PENUNJUK ARAH KIBLAT
   ================================================================ */
function initQiblaCompass() {
    // Koordinat Ka'bah di Makkah Al-Mukarramah
    const KAABA_LAT = 21.422487;
    const KAABA_LNG = 39.826206;

    // Koordinat Default: Masjid Jami' Baitusy Syukur, Blotongan, Sidorejo, Kota Salatiga
    const DEFAULT_MOSQUE = {
        name: "Masjid Jami' Baitusy Syukur",
        desc: "Blotongan, Kec. Sidorejo, Kota Salatiga (7.308° S, 110.476° E)",
        lat: -7.30769,
        lng: 110.47639
    };

    // State saat ini
    let currentCoords = { lat: DEFAULT_MOSQUE.lat, lng: DEFAULT_MOSQUE.lng };
    let currentQiblaAngle = 294.6;
    let currentHeading = 0;
    let smoothedHeading = 0;
    let isSensorActive = false;
    let hasVibrated = false;

    // Elemen DOM
    const compassContainer = document.getElementById('compassContainer');
    const compassDisc = document.getElementById('compassDisc');
    const qiblaNeedleLayer = document.getElementById('qiblaNeedleLayer');
    const qiblaAlignedBanner = document.getElementById('qiblaAlignedBanner');
    const statusPulseDot = document.getElementById('statusPulseDot');
    const compassStatusDesc = document.getElementById('compassStatusDesc');

    const activeLocTitle = document.getElementById('activeLocTitle');
    const activeLocCoords = document.getElementById('activeLocCoords');
    const displayQiblaAngle = document.getElementById('displayQiblaAngle');
    const displayQiblaDistance = document.getElementById('displayQiblaDistance');
    const displayDeviceHeading = document.getElementById('displayDeviceHeading');
    const displayHeadingLabel = document.getElementById('displayHeadingLabel');

    const btnCompassSensor = document.getElementById('btnCompassSensor');
    const btnSensorLabel = document.getElementById('btnSensorLabel');
    const btnUseGPS = document.getElementById('btnUseGPS');
    const btnResetMosque = document.getElementById('btnResetMosque');

    const compassRangeSlider = document.getElementById('compassRangeSlider');
    const sliderValDisplay = document.getElementById('sliderValDisplay');

    if (!compassContainer || !compassDisc) return;

    /* ------------------------------------------------------------
       Perhitungan Trigonometri Arah Kiblat (Great Circle Bearing)
       ------------------------------------------------------------ */
    function calculateQiblaBearing(lat, lng) {
        const toRad = deg => (deg * Math.PI) / 180;
        const toDeg = rad => (rad * 180) / Math.PI;

        const phi1 = toRad(lat);
        const lambda1 = toRad(lng);
        const phi2 = toRad(KAABA_LAT);
        const lambda2 = toRad(KAABA_LNG);

        const dLambda = lambda2 - lambda1;
        const y = Math.sin(dLambda);
        const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(dLambda);

        let bearing = toDeg(Math.atan2(y, x));
        return (bearing + 360) % 360;
    }

    /* ------------------------------------------------------------
       Perhitungan Jarak Great-Circle ke Ka'bah (Formula Haversine)
       ------------------------------------------------------------ */
    function calculateDistanceToKaaba(lat, lng) {
        const toRad = deg => (deg * Math.PI) / 180;
        const R = 6371; // Jari-jari bumi dalam km

        const dLat = toRad(KAABA_LAT - lat);
        const dLng = toRad(KAABA_LNG - lng);
        const a = Math.sin(dLat / 2) ** 2 +
                  Math.cos(toRad(lat)) * Math.cos(toRad(KAABA_LAT)) *
                  Math.sin(dLng / 2) ** 2;
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return Math.round(R * c);
    }

    /* ------------------------------------------------------------
       Konversi Derajat ke Nama Arah Mata Angin
       ------------------------------------------------------------ */
    function getDirectionName(deg) {
        const directions = [
            'Utara', 'Utara-Timur Laut', 'Timur Laut', 'Timur-Timur Laut',
            'Timur', 'Timur-Tenggara', 'Tenggara', 'Selatan-Tenggara',
            'Selatan', 'Selatan-Barat Daya', 'Barat Daya', 'Barat-Barat Daya',
            'Barat', 'Barat-Barat Laut', 'Barat Laut', 'Utara-Barat Laut'
        ];
        const index = Math.round(deg / 22.5) % 16;
        return directions[index];
    }

    /* ------------------------------------------------------------
       Update Tampilan Kiblat & Metrik
       ------------------------------------------------------------ */
    function updateQiblaMetrics() {
        currentQiblaAngle = calculateQiblaBearing(currentCoords.lat, currentCoords.lng);
        const distance = calculateDistanceToKaaba(currentCoords.lat, currentCoords.lng);

        if (displayQiblaAngle) {
            displayQiblaAngle.textContent = `${currentQiblaAngle.toFixed(1)}°`;
        }

        if (displayQiblaDistance) {
            displayQiblaDistance.textContent = distance.toLocaleString('id-ID');
        }

        // Posisikan jarum/ikon Ka'bah pada piringan kompas
        if (qiblaNeedleLayer) {
            qiblaNeedleLayer.style.transform = `rotate(${currentQiblaAngle}deg)`;
        }

        // Perbarui rotasi kompas terhadap heading saat ini
        updateCompassRotation(currentHeading);
    }

    /* ------------------------------------------------------------
       Rotasi Piringan Kompas & Pengecekan Kesejajaran (Alignment)
       ------------------------------------------------------------ */
    function updateCompassRotation(heading) {
        currentHeading = (heading + 360) % 360;

        // Piringan kompas berputar berlawanan dengan arah hadap (-heading)
        // sehingga tanda Utara (U) selalu menunjuk ke arah Utara sebenarnya
        compassDisc.style.transform = `rotate(${-currentHeading}deg)`;

        // Update teks arah hadap
        if (displayDeviceHeading) {
            displayDeviceHeading.textContent = `${Math.round(currentHeading)}°`;
        }

        // Selisih antara arah hadap perangkat dengan arah kiblat
        let diff = Math.abs((currentHeading - currentQiblaAngle + 540) % 360 - 180);
        const isAligned = diff <= 4.0; // Toleransi ±4 derajat untuk akurasi optimal

        if (displayHeadingLabel) {
            if (isAligned) {
                displayHeadingLabel.textContent = "Tepat Kiblat! 🕋";
                displayHeadingLabel.style.color = "#10B981";
                displayHeadingLabel.style.fontWeight = "700";
            } else {
                displayHeadingLabel.textContent = getDirectionName(currentHeading);
                displayHeadingLabel.style.color = "";
                displayHeadingLabel.style.fontWeight = "";
            }
        }

        if (isAligned) {
            compassContainer.classList.add('aligned');
            if (!hasVibrated && navigator.vibrate) {
                try {
                    navigator.vibrate(60);
                } catch (e) {}
                hasVibrated = true;
            }
        } else {
            compassContainer.classList.remove('aligned');
            hasVibrated = false;
        }
    }

    /* ------------------------------------------------------------
       Handler Sensor Orientasi Ponsel (Gyroscope / Magnetometer)
       ------------------------------------------------------------ */
    function handleOrientation(event) {
        let heading = null;

        // 1. Prioritas untuk perangkat iOS Safari
        if (typeof event.webkitCompassHeading !== 'undefined' && event.webkitCompassHeading !== null) {
            heading = event.webkitCompassHeading;
        }
        // 2. Android dengan Absolute Orientation
        else if (event.absolute === true && event.alpha !== null) {
            heading = (360 - event.alpha) % 360;
        }
        // 3. Fallback alpha standar
        else if (event.alpha !== null) {
            heading = (360 - event.alpha) % 360;
        }

        if (heading !== null) {
            // Filter perhalus sudut agar jarum tidak bergetar (low-pass smoothing)
            let diff = (heading - smoothedHeading + 540) % 360 - 180;
            smoothedHeading += diff * 0.35;
            smoothedHeading = (smoothedHeading + 360) % 360;

            updateCompassRotation(smoothedHeading);

            // Sinkronkan slider simulasi
            if (compassRangeSlider) {
                compassRangeSlider.value = Math.round(smoothedHeading);
                if (sliderValDisplay) {
                    sliderValDisplay.textContent = `${Math.round(smoothedHeading)}° (${getDirectionName(smoothedHeading)})`;
                }
            }
        }
    }

    function startCompassSensor() {
        // Cek dukungan requestPermission pada iOS 13+
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
            DeviceOrientationEvent.requestPermission()
                .then(response => {
                    if (response === 'granted') {
                        attachOrientationListeners();
                    } else {
                        alert('Izin sensor gerak tidak diberikan. Anda tetap bisa menggunakan simulasi putar arah.');
                    }
                })
                .catch(err => {
                    console.warn('Error requestPermission:', err);
                    attachOrientationListeners();
                });
        } else {
            // Android dan browser modern standar
            attachOrientationListeners();
        }
    }

    function attachOrientationListeners() {
        window.addEventListener('deviceorientationabsolute', handleOrientation, true);
        window.addEventListener('deviceorientation', handleOrientation, true);

        isSensorActive = true;
        if (btnCompassSensor) btnCompassSensor.classList.add('active');
        if (btnSensorLabel) btnSensorLabel.textContent = "Nonaktifkan Sensor Gerak";
        if (statusPulseDot) statusPulseDot.classList.add('active');
        if (compassStatusDesc) compassStatusDesc.textContent = "Sensor Kompas HP Aktif (Real-time)";
    }

    function stopCompassSensor() {
        window.removeEventListener('deviceorientationabsolute', handleOrientation, true);
        window.removeEventListener('deviceorientation', handleOrientation, true);

        isSensorActive = false;
        if (btnCompassSensor) btnCompassSensor.classList.remove('active');
        if (btnSensorLabel) btnSensorLabel.textContent = "Aktifkan Sensor Kompas HP";
        if (statusPulseDot) statusPulseDot.classList.remove('active');
        if (compassStatusDesc) compassStatusDesc.textContent = "Mode Kompas Statis (Arah Utara)";
    }

    if (btnCompassSensor) {
        btnCompassSensor.addEventListener('click', () => {
            if (isSensorActive) {
                stopCompassSensor();
            } else {
                startCompassSensor();
            }
        });
    }

    /* ------------------------------------------------------------
       Handler Lokasi GPS Pengguna
       ------------------------------------------------------------ */
    if (btnUseGPS) {
        btnUseGPS.addEventListener('click', () => {
            if (!navigator.geolocation) {
                alert('Browser Anda tidak mendukung deteksi lokasi otomatis (Geolocation).');
                return;
            }

            btnUseGPS.disabled = true;
            btnUseGPS.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Mendeteksi Lokasi...';

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    btnUseGPS.disabled = false;
                    btnUseGPS.innerHTML = '<i class="fa-solid fa-crosshairs"></i> Deteksi Lokasi GPS Saya';

                    currentCoords = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };

                    if (activeLocTitle) activeLocTitle.textContent = "Lokasi GPS Anda Saat Ini";
                    if (activeLocCoords) {
                        const latFormatted = Math.abs(currentCoords.lat).toFixed(3) + (currentCoords.lat < 0 ? '° S' : '° N');
                        const lngFormatted = Math.abs(currentCoords.lng).toFixed(3) + (currentCoords.lng < 0 ? '° W' : '° E');
                        activeLocCoords.textContent = `Koordinat: ${latFormatted}, ${lngFormatted}`;
                    }

                    if (btnResetMosque) btnResetMosque.style.display = 'inline-flex';

                    updateQiblaMetrics();
                },
                (error) => {
                    btnUseGPS.disabled = false;
                    btnUseGPS.innerHTML = '<i class="fa-solid fa-crosshairs"></i> Deteksi Lokasi GPS Saya';

                    let msg = 'Tidak dapat mengakses lokasi GPS.';
                    if (error.code === 1) msg = 'Izin akses lokasi ditolak oleh pengguna.';
                    else if (error.code === 2) msg = 'Posisi lokasi GPS tidak dapat ditentukan.';
                    else if (error.code === 3) msg = 'Waktu permintaan lokasi habis.';

                    alert(`${msg}\nMenampilkan arah kiblat patokan Masjid Jami' Baitusy Syukur Salatiga.`);
                },
                { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
            );
        });
    }

    /* ------------------------------------------------------------
       Tombol Reset ke Koordinat Masjid Salatiga
       ------------------------------------------------------------ */
    if (btnResetMosque) {
        btnResetMosque.addEventListener('click', () => {
            currentCoords = { lat: DEFAULT_MOSQUE.lat, lng: DEFAULT_MOSQUE.lng };

            if (activeLocTitle) activeLocTitle.textContent = DEFAULT_MOSQUE.name;
            if (activeLocCoords) activeLocCoords.textContent = DEFAULT_MOSQUE.desc;

            btnResetMosque.style.display = 'none';
            updateQiblaMetrics();
        });
    }

    /* ------------------------------------------------------------
       Slider Simulasi Putar Manual (Desktop / Laptop / Manual Test)
       ------------------------------------------------------------ */
    if (compassRangeSlider) {
        compassRangeSlider.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            if (sliderValDisplay) {
                sliderValDisplay.textContent = `${Math.round(val)}° (${getDirectionName(val)})`;
            }

            // Jika sensor sedang aktif, nonaktifkan agar simulasi manual bisa dijalankan
            if (isSensorActive) {
                stopCompassSensor();
            }

            updateCompassRotation(val);
        });
    }

    // Inisialisasi awal nilai kiblat
    updateQiblaMetrics();
}

function initPrayerCountdown() {
    const prayerTimes = [
        { name: 'Subuh', time: '04:34', id: 'card-subuh' },
        { name: 'Dzuhur', time: '11:39', id: 'card-dzuhur' },
        { name: 'Ashar', time: '14:45', id: 'card-ashar' },
        { name: 'Maghrib', time: '17:46', id: 'card-maghrib' },
        { name: 'Isya', time: '18:43', id: 'card-isya' }
    ];
    const titleEl = document.getElementById('next-prayer-title');
    const timerEl = document.getElementById('countdown-timer');

    if (!titleEl || !timerEl) return;

    function updateCountdown() {
        const now = new Date();
        const currentSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
        let nextPrayer = prayerTimes.find(({ time }) => {
            const [hours, minutes] = time.split(':').map(Number);
            return hours * 3600 + minutes * 60 > currentSeconds;
        });
        let secondsUntilPrayer;

        if (nextPrayer) {
            const [hours, minutes] = nextPrayer.time.split(':').map(Number);
            secondsUntilPrayer = hours * 3600 + minutes * 60 - currentSeconds;
        } else {
            nextPrayer = prayerTimes[0];
            const [hours, minutes] = nextPrayer.time.split(':').map(Number);
            secondsUntilPrayer = 24 * 3600 + hours * 3600 + minutes * 60 - currentSeconds;
        }

        const hours = Math.floor(secondsUntilPrayer / 3600);
        const minutes = Math.floor((secondsUntilPrayer % 3600) / 60);
        const seconds = secondsUntilPrayer % 60;
        const formatTwoDigits = value => String(value).padStart(2, '0');

        titleEl.textContent = `Menuju waktu ${nextPrayer.name}:`;
        timerEl.textContent = `${formatTwoDigits(hours)}j : ${formatTwoDigits(minutes)}m : ${formatTwoDigits(seconds)}d`;

        prayerTimes.forEach(prayer => {
            const card = document.getElementById(prayer.id);
            if (card) card.classList.toggle('active', prayer.id === nextPrayer.id);
        });
    }

    updateCountdown();
    window.setInterval(updateCountdown, 1000);
}

/* =========================================================
   TAMBAHAN: Sidebar kiri (buka/tutup) & Fitur Dzikir
   ========================================================= */
document.addEventListener('DOMContentLoaded', () => {
    initSidebar();
    initDzikir();
});

function initSidebar() {
    const body = document.body;
    const toggle = document.getElementById('sideToggle');
    const sidebar = document.getElementById('sidebar');
    if (!toggle || !sidebar) return;

    function setOpen(open) {
        body.classList.toggle('sidebar-open', open);
        toggle.setAttribute('aria-expanded', open);
        sidebar.setAttribute('aria-hidden', !open);
    }
    toggle.addEventListener('click', () => setOpen(!body.classList.contains('sidebar-open')));
    document.getElementById('sideClose').addEventListener('click', () => setOpen(false));
    document.getElementById('sideOverlay').addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    sidebar.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));

    // Tandai menu aktif sesuai bagian yang sedang dilihat
    const links = [...sidebar.querySelectorAll('a')];
    const obs = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if (en.isIntersecting) {
                links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id));
            }
        });
    }, { rootMargin: '-40% 0px -55% 0px' });
    links.forEach(l => { const t = document.querySelector(l.getAttribute('href')); if (t) obs.observe(t); });
}

function initDzikir() {
    const grid = document.getElementById('dzikirGrid');
    if (!grid) return;

    const DZIKIR = [
        { n: 'Tasbih', max: 33, cap: '33\u00d7 setiap selesai shalat', ar: '\u0633\u064f\u0628\u0652\u062d\u064e\u0627\u0646\u064e \u0627\u0644\u0644\u0647\u0650', lt: 'Subh\u0101nall\u0101h', ti: 'Maha Suci Allah' },
        { n: 'Tahmid', max: 33, cap: '33\u00d7 setiap selesai shalat', ar: '\u0627\u064e\u0644\u0652\u062d\u064e\u0645\u0652\u062f\u064f \u0644\u0650\u0644\u0651\u0670\u0647\u0650', lt: 'Alhamdulill\u0101h', ti: 'Segala puji bagi Allah' },
        { n: 'Takbir', max: 33, cap: '33\u00d7 setiap selesai shalat', ar: '\u0627\u064e\u0644\u0644\u0647\u064f \u0623\u064e\u0643\u0652\u0628\u064e\u0631\u064f', lt: 'All\u0101hu Akbar', ti: 'Allah Maha Besar' },
        { n: 'Istighfar', max: 33, cap: 'Minimal 33\u00d7 per hari', ar: '\u0623\u064e\u0633\u0652\u062a\u064e\u063a\u0652\u0641\u0650\u0631\u064f \u0627\u0644\u0644\u0647\u064e', lt: 'Astaghfirull\u0101h', ti: 'Aku memohon ampun kepada Allah' },
        { n: 'Shalawat Nabi', max: 10, cap: 'Minimal 10\u00d7 pagi dan petang', ar: '\u0627\u064e\u0644\u0644\u0651\u064e\u0647\u064f\u0645\u0651\u064e \u0635\u064e\u0644\u0651\u0650 \u0639\u064e\u0644\u064e\u0649 \u0645\u064f\u062d\u064e\u0645\u0651\u064e\u062f\u064d \u0648\u064e\u0639\u064e\u0644\u064e\u0649 \u0622\u0644\u0650 \u0645\u064f\u062d\u064e\u0645\u0651\u064e\u062f\u064d', lt: "All\u0101humma shalli 'al\u0101 Muhammadin wa 'al\u0101 \u0101li Muhammad", ti: 'Ya Allah, limpahkanlah shalawat kepada Nabi Muhammad dan keluarganya' },
        { n: 'Hauqalah', max: 33, cap: 'Dibaca saat menghadapi kesulitan', ar: '\u0644\u064e\u0627 \u062d\u064e\u0648\u0652\u0644\u064e \u0648\u064e\u0644\u064e\u0627 \u0642\u064f\u0648\u0651\u064e\u0629\u064e \u0625\u0650\u0644\u0651\u064e\u0627 \u0628\u0650\u0627\u0644\u0644\u0647\u0650', lt: 'L\u0101 hawla wa l\u0101 quwwata ill\u0101 bill\u0101h', ti: 'Tiada daya dan kekuatan kecuali dengan pertolongan Allah' }
    ];

    const KEY = 'dzikir-' + new Date().toDateString();
    let counters = {};
    try { counters = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(counters)); } catch (e) {} };

    grid.innerHTML = DZIKIR.map((d, i) => `
        <div class="dz-card">
            <h3 class="dz-title"><span class="dz-num">${i + 1}</span>${d.n}</h3>
            <div class="dz-cap">${d.cap}</div>
            <div class="dz-arab">${d.ar}</div>
            <div class="dz-latin">${d.lt}</div>
            <div class="dz-arti">"${d.ti}"</div>
            <div class="dz-bar"><div class="dz-fill" id="dzFill${i}"></div></div>
            <div class="dz-count"><span id="dzCount${i}">0</span> / ${d.max}</div>
            <button type="button" class="dz-tap" data-i="${i}">+1</button>
            <button type="button" class="dz-reset" data-r="${i}">Reset</button>
        </div>`).join('');

    function toast(msg) {
        let t = document.querySelector('.dz-toast');
        if (!t) { t = document.createElement('div'); t.className = 'dz-toast'; document.body.appendChild(t); }
        t.textContent = msg; t.classList.add('show');
        clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200);
    }
    function update(i) {
        const c = counters[i] || 0, m = DZIKIR[i].max;
        document.getElementById('dzCount' + i).textContent = c;
        const f = document.getElementById('dzFill' + i);
        f.style.width = (c / m * 100) + '%';
        f.classList.toggle('done', c >= m);
        document.getElementById('dzTotal').textContent = Object.values(counters).reduce((a, b) => a + b, 0);
    }
    grid.addEventListener('click', e => {
        const tap = e.target.closest('.dz-tap'), rst = e.target.closest('.dz-reset');
        if (tap) {
            const i = +tap.dataset.i, m = DZIKIR[i].max;
            if ((counters[i] || 0) >= m) return toast('Alhamdulillah! Sudah tercapai. Klik Reset untuk mengulang.');
            counters[i] = (counters[i] || 0) + 1; save(); update(i);
            if (navigator.vibrate) navigator.vibrate(15);
            if (counters[i] === m) toast('Alhamdulillah! Dzikir ' + DZIKIR[i].n + ' selesai.');
        } else if (rst) {
            const i = +rst.dataset.r; counters[i] = 0; save(); update(i);
        }
    });
    document.getElementById('dzResetAll').addEventListener('click', () => {
        counters = {}; save(); DZIKIR.forEach((_, i) => update(i));
    });
    DZIKIR.forEach((_, i) => update(i));
}