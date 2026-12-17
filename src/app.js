/* ==========================================================================
   IRISH REMOVALS — Interactive Application, Motion & Cloud Persistence Layer
   Firebase Web SDK (Auth Google Sign-In + Named Firestore Enterprise DB)
   ========================================================================== */

import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u ? u.uid : null,
      email: u ? u.email : null,
      emailVerified: u ? u.emailVerified : null,
      isAnonymous: u ? u.isAnonymous : null,
      tenantId: u ? u.tenantId : null,
      providerInfo:
        u && u.providerData
          ? u.providerData.map((p) => ({ providerId: p.providerId, email: p.email }))
          : [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showSignInFallbackLink(containerEl, message) {
  if (!containerEl) return;
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
  }
  containerEl.innerHTML =
    escapeHtml(message) +
    ' <a href="' +
    escapeHtml(standaloneUrl.toString()) +
    '" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;font-weight:700;">Open in Browser to Sign In</a>';
  containerEl.classList.add('is-visible');
}

async function ensureSignedIn(feedbackEl) {
  if (auth.currentUser) return auth.currentUser;

  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return null;
  }

  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err) {
    const code = err && err.code ? err.code : '';
    if (
      window.self !== window.top ||
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain'
    ) {
      showSignInFallbackLink(
        feedbackEl,
        'Sign in with Google is required to save your request. If the sign-in window did not open:'
      );
      return null;
    }
    if (feedbackEl) {
      feedbackEl.textContent = 'Sign-in could not be completed. Please try again.';
      feedbackEl.classList.add('is-visible');
    }
    return null;
  }
}

(function initApp() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     AUTHENTIC IRISH REMOVALS CATALOG DATA
     ------------------------------------------------------------------------ */
  const PRODUCTS = [
    {
      id: 'large-box',
      name: 'Large Box for Moving Home',
      category: 'boxes',
      categoryLabel: 'BOXES',
      spec: 'DOUBLE WALL',
      price: 6.0,
      desc: 'Strong double-walled brown corrugated carton built for bedding, linens and household items.',
    },
    {
      id: 'medium-box',
      name: 'Medium Box for Moving Home',
      category: 'boxes',
      categoryLabel: 'BOXES',
      spec: 'DOUBLE WALL',
      price: 5.5,
      desc: 'Versatile double-walled moving carton ideal for kitchenware, ornaments and daily essentials.',
    },
    {
      id: 'book-box',
      name: 'Book & Heavy Item Box',
      category: 'boxes',
      categoryLabel: 'BOXES',
      spec: '41CM FLATPACK',
      price: 4.5,
      desc: 'Compact reinforced flatpack carton (41cm) designed for books, files, tools and glassware.',
    },
    {
      id: 'wardrobe-box',
      name: 'Wardrobe Box with Hanging Rail',
      category: 'boxes',
      categoryLabel: 'BOXES',
      spec: 'INCLUDES RAIL',
      price: 25.0,
      desc: 'Full-height garment carton with integrated steel rail so suits and dresses travel crease-free.',
    },
    {
      id: 'bubble-100',
      name: 'Bubble Wrap Roll — 100ft',
      category: 'wrap',
      categoryLabel: 'WRAP & TAPE',
      spec: '100FT ROLL',
      price: 24.95,
      desc: 'Protective cushioned air-bubble wrap for mirrors, framed artwork, ceramics and fragile antiques.',
    },
    {
      id: 'bubble-150',
      name: 'Bubble Wrap Roll — 150ft',
      category: 'wrap',
      categoryLabel: 'WRAP & TAPE',
      spec: '150FT ROLL',
      price: 39.95,
      desc: 'Trade-length 150ft cushioning roll suited to full three- or four-bedroom house relocations.',
    },
    {
      id: 'packing-paper',
      name: 'Clean White Packing Paper',
      category: 'wrap',
      categoryLabel: 'WRAP & TAPE',
      spec: 'INK-FREE REAM',
      price: 35.0,
      desc: 'Unprinted export-grade wrapping paper that protects fine china, stemware and porcelain.',
    },
    {
      id: 'tape-dispenser',
      name: 'Heavy-Duty Tape Dispenser',
      category: 'wrap',
      categoryLabel: 'WRAP & TAPE',
      spec: 'METAL GRIP',
      price: 15.0,
      desc: 'Ergonomic handheld packing tape gun for fast, secure sealing across dozens of cartons.',
    },
    {
      id: 'furniture-covers',
      name: 'Sofa & Mattress Covers',
      category: 'covers',
      categoryLabel: 'COVERS',
      spec: 'SINGLE–KING / SOFA',
      price: 5.95,
      desc: 'Heavy-gauge waterproof dust and moisture shields for sofas and Single, Double or Kingsize mattresses.',
    },
  ];

  const INVENTORY_ITEMS = [
    { id: 'boxes', name: 'Moving Boxes (up to 30kg each)', room: 'GENERAL', cuft: 3, qty: 12 },
    { id: 'sofa', name: '3-Seater Sofa / Armchair', room: 'LIVING', cuft: 45, qty: 1 },
    { id: 'dining', name: 'Dining Table & Chairs Set', room: 'LIVING', cuft: 55, qty: 1 },
    { id: 'bed', name: 'Double / Kingsize Bed & Mattress', room: 'BEDROOM', cuft: 60, qty: 2 },
    { id: 'wardrobe', name: 'Double Wardrobe / Chest of Drawers', room: 'BEDROOM', cuft: 42, qty: 2 },
    { id: 'appliance', name: 'Fridge Freezer / Washing Machine', room: 'KITCHEN', cuft: 32, qty: 1 },
    { id: 'piano', name: 'Upright or Baby Grand Piano', room: 'SPECIALIST', cuft: 85, qty: 0 },
    { id: 'garage', name: 'Bikes, Mower or Garden Furniture', room: 'GARAGE / ATTIC', cuft: 35, qty: 0 },
  ];

  const cart = new Map();
  let activeFilter = 'all';
  let latestSurveyCuft = 0;

  /* ------------------------------------------------------------------------
     AUTH STATE & SAVED REQUESTS SYNC (Gated strictly inside onAuthStateChanged)
     ------------------------------------------------------------------------ */
  const authStatusBar = document.getElementById('authStatusBar');
  const savedQuotesEl = document.getElementById('savedQuotesList');
  const savedBookingsEl = document.getElementById('savedBookingsList');
  const savedOrdersEl = document.getElementById('savedOrdersList');
  const savedRequestsCountEl = document.getElementById('savedRequestsCount');

  let unsubQuotes = null;
  let unsubBookings = null;
  let unsubOrders = null;
  let counts = { quotes: 0, bookings: 0, orders: 0 };

  function updateSavedCount() {
    if (!savedRequestsCountEl) return;
    const total = counts.quotes + counts.bookings + counts.orders;
    savedRequestsCountEl.textContent = String(total);
  }

  function renderAuthStatus(user) {
    if (!authStatusBar) return;
    if (user) {
      const label = escapeHtml(user.displayName || user.email || 'Signed in');
      authStatusBar.innerHTML =
        '<div class="auth-pill-row"><span class="mono-meta">SIGNED IN: ' +
        label +
        '</span><button type="button" class="auth-link-btn" id="signOutBtn">Sign out</button></div>';
      const btn = document.getElementById('signOutBtn');
      if (btn) btn.addEventListener('click', () => signOut(auth));

      // Pre-fill email/name gently if empty
      const qName = document.getElementById('qName');
      const qEmail = document.getElementById('qEmail');
      const bName = document.getElementById('bName');
      const bEmail = document.getElementById('bEmail');
      if (qName && !qName.value && user.displayName) qName.value = user.displayName;
      if (qEmail && !qEmail.value && user.email) qEmail.value = user.email;
      if (bName && !bName.value && user.displayName) bName.value = user.displayName;
      if (bEmail && !bEmail.value && user.email) bEmail.value = user.email;
    } else {
      authStatusBar.innerHTML =
        '<div class="auth-pill-row"><span class="mono-meta">SAVE &amp; TRACK YOUR ENQUIRIES</span><button type="button" class="auth-link-btn" id="drawerSignInBtn">Sign in with Google</button></div>';
      const btn = document.getElementById('drawerSignInBtn');
      if (btn) btn.addEventListener('click', () => ensureSignedIn(document.getElementById('qSuccess')));
    }
  }

  function renderSavedList(container, items, collectionName, emptyMsg) {
    if (!container) return;
    if (!items.length) {
      container.innerHTML = '<p class="saved-empty">' + escapeHtml(emptyMsg) + '</p>';
      return;
    }
    container.innerHTML = items
      .map(
        (item) => `
        <div class="saved-card">
          <div>
            <div class="saved-card-title">${escapeHtml(item.title)}</div>
            <div class="saved-card-meta mono-meta">${escapeHtml(item.meta)}</div>
          </div>
          <button type="button" class="saved-del-btn" data-del-col="${collectionName}" data-del-id="${escapeHtml(item.id)}" aria-label="Remove saved request">Remove</button>
        </div>`
      )
      .join('');
  }

  function cleanupListeners() {
    if (unsubQuotes) {
      unsubQuotes();
      unsubQuotes = null;
    }
    if (unsubBookings) {
      unsubBookings();
      unsubBookings = null;
    }
    if (unsubOrders) {
      unsubOrders();
      unsubOrders = null;
    }
    counts = { quotes: 0, bookings: 0, orders: 0 };
    updateSavedCount();
  }

  onAuthStateChanged(auth, (user) => {
    cleanupListeners();
    renderAuthStatus(user);

    if (!user) {
      renderSavedList(savedQuotesEl, [], 'quotes', 'Sign in with Google when submitting to see saved quotes here.');
      renderSavedList(savedBookingsEl, [], 'bookings', 'Your confirmed booking requests appear here after sign-in.');
      renderSavedList(savedOrdersEl, [], 'packaging_orders', 'Your saved packaging orders appear here after sign-in.');
      return;
    }

    unsubQuotes = onSnapshot(
      query(collection(db, 'quotes'), where('ownerId', '==', user.uid)),
      (snap) => {
        const docs = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        counts.quotes = docs.length;
        updateSavedCount();
        renderSavedList(
          savedQuotesEl,
          docs.map((d) => ({
            id: d.id,
            title: `${d.pickup} → ${d.delivery}`,
            meta: `${d.service} · ${String(d.createdAt).slice(0, 10)}`,
          })),
          'quotes',
          'No quote requests saved yet.'
        );
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'quotes');
        } catch {}
      }
    );

    unsubBookings = onSnapshot(
      query(collection(db, 'bookings'), where('ownerId', '==', user.uid)),
      (snap) => {
        const docs = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        counts.bookings = docs.length;
        updateSavedCount();
        renderSavedList(
          savedBookingsEl,
          docs.map((d) => ({
            id: d.id,
            title: `${d.pickup} → ${d.delivery} (${d.requestedDate})`,
            meta: `${d.insurance} · €${Number(d.declaredValueEur || 0).toLocaleString()}`,
          })),
          'bookings',
          'No booking requests saved yet.'
        );
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'bookings');
        } catch {}
      }
    );

    unsubOrders = onSnapshot(
      query(collection(db, 'packaging_orders'), where('ownerId', '==', user.uid)),
      (snap) => {
        const docs = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        counts.orders = docs.length;
        updateSavedCount();
        renderSavedList(
          savedOrdersEl,
          docs.map((d) => ({
            id: d.id,
            title: `${d.itemCount} items · €${Number(d.totalEur || 0).toFixed(2)}`,
            meta: `${String(d.itemsSummary).slice(0, 72)}`,
          })),
          'packaging_orders',
          'No packaging orders saved yet.'
        );
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'packaging_orders');
        } catch {}
      }
    );
  });

  document.addEventListener('click', async (e) => {
    const delBtn = e.target.closest('[data-del-col]');
    if (!delBtn) return;
    const col = delBtn.dataset.delCol;
    const id = delBtn.dataset.delId;
    if (!col || !id || !auth.currentUser) return;
    try {
      await deleteDoc(doc(db, col, id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${col}/${id}`);
    }
  });

  /* ------------------------------------------------------------------------
     1. ADAPTIVE NAVBAR (Theme Switch + Scroll Hide/Reveal)
     ------------------------------------------------------------------------ */
  const header = document.getElementById('siteHeader');
  const heroSection = document.getElementById('heroSection');
  let lastScrollY = window.scrollY;
  let anyDrawerOpen = false;

  function updateHeader() {
    const y = window.scrollY;
    const heroThreshold = (heroSection ? heroSection.offsetHeight : 700) - 96;
    header.classList.toggle('is-light', y > heroThreshold);

    if (anyDrawerOpen || y < 100) {
      header.classList.remove('is-hidden');
    } else if (y > lastScrollY + 6) {
      header.classList.add('is-hidden');
    } else if (y < lastScrollY - 6) {
      header.classList.remove('is-hidden');
    }
    lastScrollY = y;
  }

  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  /* ------------------------------------------------------------------------
     2. HERO FULL-BLEED CAROUSEL
     ------------------------------------------------------------------------ */
  const heroSlides = Array.from(document.querySelectorAll('#heroSlides .hero-slide'));
  const heroDots = Array.from(document.querySelectorAll('#heroDots .hero-dot'));
  const heroLocLabel = document.getElementById('heroLocLabel');
  const heroMetaLabel = document.getElementById('heroMetaLabel');
  let heroIndex = 0;
  let heroTimer = null;

  function goToHero(idx) {
    heroIndex = (idx + heroSlides.length) % heroSlides.length;
    heroSlides.forEach((s, i) => s.classList.toggle('is-active', i === heroIndex));
    heroDots.forEach((d, i) => {
      d.classList.toggle('is-active', i === heroIndex);
      d.setAttribute('aria-selected', String(i === heroIndex));
    });
    const current = heroSlides[heroIndex];
    if (heroLocLabel) heroLocLabel.textContent = current.dataset.loc || '';
    if (heroMetaLabel) heroMetaLabel.textContent = current.dataset.meta || '';
  }

  function startHeroTimer() {
    if (prefersReducedMotion) return;
    clearInterval(heroTimer);
    heroTimer = setInterval(() => goToHero(heroIndex + 1), 6200);
  }

  heroDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      goToHero(Number(dot.dataset.slide));
      startHeroTimer();
    });
  });

  if (heroSection) {
    heroSection.addEventListener('mouseenter', () => clearInterval(heroTimer));
    heroSection.addEventListener('mouseleave', startHeroTimer);
  }
  startHeroTimer();

  /* ------------------------------------------------------------------------
     3. SPLIT FEATURE CAROUSEL
     ------------------------------------------------------------------------ */
  const splitSlides = Array.from(document.querySelectorAll('#splitCarousel .split-slide'));
  const splitDots = Array.from(document.querySelectorAll('#splitCarousel .split-dot'));
  let splitIndex = 0;

  function goToSplit(idx) {
    splitIndex = (idx + splitSlides.length) % splitSlides.length;
    splitSlides.forEach((s, i) => s.classList.toggle('is-active', i === splitIndex));
    splitDots.forEach((d, i) => {
      d.classList.toggle('is-active', i === splitIndex);
      d.setAttribute('aria-selected', String(i === splitIndex));
    });
  }

  splitDots.forEach((dot) => {
    dot.addEventListener('click', () => goToSplit(Number(dot.dataset.split)));
  });

  if (!prefersReducedMotion && splitSlides.length > 1) {
    setInterval(() => goToSplit(splitIndex + 1), 5400);
  }

  /* ------------------------------------------------------------------------
     4. INTERACTIVE FANNED 5-CARD OBSIDIAN SHOWCASE
     ------------------------------------------------------------------------ */
  const fanCards = Array.from(document.querySelectorAll('#fanStage .fan-card'));
  const fanPrev = document.getElementById('fanPrev');
  const fanNext = document.getElementById('fanNext');
  let fanActive = 2;

  function updateFan() {
    const total = fanCards.length;
    fanCards.forEach((card, i) => {
      let diff = i - fanActive;
      if (diff > 2) diff -= total;
      if (diff < -2) diff += total;
      card.setAttribute('data-offset', String(diff));
      card.setAttribute('aria-hidden', diff === 0 ? 'false' : 'true');
    });
  }

  function stepFan(delta) {
    fanActive = (fanActive + delta + fanCards.length) % fanCards.length;
    updateFan();
  }

  fanCards.forEach((card, idx) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      if (idx !== fanActive) {
        fanActive = idx;
        updateFan();
      }
    });
  });

  if (fanPrev) fanPrev.addEventListener('click', () => stepFan(-1));
  if (fanNext) fanNext.addEventListener('click', () => stepFan(1));

  const fanStage = document.getElementById('fanStage');
  let dragStartX = null;
  if (fanStage) {
    fanStage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      dragStartX = e.clientX;
    });
    fanStage.addEventListener('pointerup', (e) => {
      if (dragStartX === null) return;
      const dx = e.clientX - dragStartX;
      dragStartX = null;
      if (Math.abs(dx) > 42) {
        stepFan(dx < 0 ? 1 : -1);
      }
    });
  }
  updateFan();

  /* ------------------------------------------------------------------------
     5. PACKAGING SHOP & LIVE CART ENGINE
     ------------------------------------------------------------------------ */
  const productsGrid = document.getElementById('productsGrid');
  const filterBtns = Array.from(document.querySelectorAll('#shopFilters .filter-pill'));
  const navCartBadge = document.getElementById('navCartBadge');
  const shopCartCount = document.getElementById('shopCartCount');
  const cartItemsList = document.getElementById('cartItemsList');
  const cartTotalVal = document.getElementById('cartTotalVal');

  function formatEuro(val) {
    return '€' + val.toFixed(2);
  }

  function getTotalCartCount() {
    let n = 0;
    cart.forEach((qty) => (n += qty));
    return n;
  }

  function updateCartUI() {
    const count = getTotalCartCount();
    if (navCartBadge) {
      navCartBadge.textContent = String(count);
      navCartBadge.classList.toggle('is-empty', count === 0);
    }
    if (shopCartCount) shopCartCount.textContent = String(count);

    let subtotal = 0;
    if (cartItemsList) {
      if (count === 0) {
        cartItemsList.innerHTML =
          '<div class="cart-empty"><p style="font-weight:700;margin-bottom:6px;">Your packaging order is empty</p><p style="font-size:14px;">Add moving boxes, bubble wrap or furniture covers from the Packaging Shop.</p></div>';
      } else {
        const rows = [];
        cart.forEach((qty, id) => {
          const item = PRODUCTS.find((p) => p.id === id);
          if (!item) return;
          subtotal += item.price * qty;
          rows.push(`
            <div class="inv-row">
              <div>
                <div class="inv-row-name">${escapeHtml(item.name)}</div>
                <div class="inv-row-meta tabular">${formatEuro(item.price)} each · ${formatEuro(item.price * qty)}</div>
              </div>
              <div class="stepper">
                <button type="button" data-cart-dec="${item.id}" aria-label="Decrease ${escapeHtml(item.name)}">−</button>
                <span>${qty}</span>
                <button type="button" data-cart-inc="${item.id}" aria-label="Increase ${escapeHtml(item.name)}">+</button>
              </div>
            </div>
          `);
        });
        cartItemsList.innerHTML = rows.join('');
      }
    }
    if (cartTotalVal) cartTotalVal.textContent = formatEuro(subtotal);
    renderProducts();
  }

  function renderProducts() {
    if (!productsGrid) return;
    const filtered =
      activeFilter === 'all' ? PRODUCTS : PRODUCTS.filter((p) => p.category === activeFilter);

    productsGrid.innerHTML = filtered
      .map((p) => {
        const qty = cart.get(p.id) || 0;
        return `
          <article class="product-card">
            <div>
              <div class="product-top" style="margin-bottom:16px;">
                <span class="mono-meta product-cat-pill">${p.categoryLabel}</span>
                <span class="mono-meta product-spec-pill">${p.spec}</span>
              </div>
              <h3 class="product-name">${p.name}</h3>
              <p class="product-desc">${p.desc}</p>
            </div>
            <div class="product-foot">
              <span class="product-price tabular">${formatEuro(p.price)}</span>
              <button type="button" class="add-btn ${qty > 0 ? 'in-cart' : ''}" data-add-product="${p.id}">
                ${qty > 0 ? `In Order (${qty}) +` : '+ Add to Order'}
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  if (productsGrid) {
    productsGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-add-product]');
      if (!btn) return;
      const id = btn.dataset.addProduct;
      cart.set(id, (cart.get(id) || 0) + 1);
      updateCartUI();
    });
  }

  if (cartItemsList) {
    cartItemsList.addEventListener('click', (e) => {
      const inc = e.target.closest('[data-cart-inc]');
      const dec = e.target.closest('[data-cart-dec]');
      if (inc) {
        const id = inc.dataset.cartInc;
        cart.set(id, (cart.get(id) || 0) + 1);
        updateCartUI();
      } else if (dec) {
        const id = dec.dataset.cartDec;
        const next = (cart.get(id) || 0) - 1;
        if (next <= 0) cart.delete(id);
        else cart.set(id, next);
        updateCartUI();
      }
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const isAct = b === btn;
        b.classList.toggle('is-active', isAct);
        b.setAttribute('aria-selected', String(isAct));
      });
      renderProducts();
    });
  });

  renderProducts();
  updateCartUI();

  /* ------------------------------------------------------------------------
     6. ROOM INVENTORY ESTIMATOR
     ------------------------------------------------------------------------ */
  const inventoryList = document.getElementById('inventoryList');
  const invVolume = document.getElementById('invVolume');
  const invRecommendation = document.getElementById('invRecommendation');

  function renderInventory() {
    if (!inventoryList) return;
    let totalCuft = 0;
    inventoryList.innerHTML = INVENTORY_ITEMS.map((item) => {
      totalCuft += item.cuft * item.qty;
      return `
        <div class="inv-row">
          <div>
            <div class="inv-row-name">${item.name}</div>
            <div class="inv-row-meta tabular">${item.room} · ${item.cuft} FT³ EACH</div>
          </div>
          <div class="stepper">
            <button type="button" data-inv-dec="${item.id}" aria-label="Decrease ${item.name}">−</button>
            <span>${item.qty}</span>
            <button type="button" data-inv-inc="${item.id}" aria-label="Increase ${item.name}">+</button>
          </div>
        </div>
      `;
    }).join('');

    latestSurveyCuft = totalCuft;
    if (invVolume) invVolume.textContent = `${totalCuft} ft³`;
    if (invRecommendation) {
      if (totalCuft === 0) invRecommendation.textContent = 'Add items below';
      else if (totalCuft <= 350) invRecommendation.textContent = 'Weekly Part Load (Best Value)';
      else if (totalCuft <= 850) invRecommendation.textContent = 'Dedicated Medium Direct Truck';
      else invRecommendation.textContent = 'Full Direct Removal Lorry + Crew';
    }
  }

  if (inventoryList) {
    inventoryList.addEventListener('click', (e) => {
      const inc = e.target.closest('[data-inv-inc]');
      const dec = e.target.closest('[data-inv-dec]');
      if (inc) {
        const item = INVENTORY_ITEMS.find((i) => i.id === inc.dataset.invInc);
        if (item) item.qty += 1;
        renderInventory();
      } else if (dec) {
        const item = INVENTORY_ITEMS.find((i) => i.id === dec.dataset.invDec);
        if (item && item.qty > 0) item.qty -= 1;
        renderInventory();
      }
    });
  }
  renderInventory();

  /* ------------------------------------------------------------------------
     7. NAVBAR DROPDOWNS & DRAWER MANAGEMENT (Service / Quote / Cart / Mobile)
     ------------------------------------------------------------------------ */
  const SERVICE_CATALOG = {
    'removals-cork': {
      kicker: 'IRISH REMOVAL SERVICES · CORK',
      title: 'REMOVALS CORK',
      image: 'assets/cork_nationwide.webp',
      lead: 'Local Cork city & county house moves, apartment relocations, self-move trailer hire, and hourly vehicle & driver hire backed by 30+ years of Munster experience.',
      points: [
        'Full or partial packing service — or heavy-duty boxes supplied directly from our Cork depot',
        'Self-move trailer hire (Cork only) and hourly van & experienced driver hire',
        'House clearance across Cork and Munster with personal attention & care',
        'Direct connections to Dublin, Kerry, nationwide Ireland and weekly UK runs',
      ],
      depotLabel: 'CORK OFFICE & STORAGE DEPOT',
      depotAddress: 'Public Storage Centre, Bandon Road Roundabout, Bishopstown, Cork',
      depotPhone: '021-4543976',
      depotTel: '+353214543976',
      prefill: 'Direct Load (Ireland / UK)',
    },
    'removals-dublin': {
      kicker: 'IRISH REMOVAL SERVICES · DUBLIN',
      title: 'REMOVALS DUBLIN',
      image: 'assets/hero_corridor.webp',
      lead: 'Dedicated Georgian townhouse, apartment, and family home removals across Dublin city, Greater Dublin, and nationwide corridors.',
      points: [
        'Experienced urban crews trained for narrow Georgian steps, lifts, and restricted parking',
        'Next-day direct loads between Dublin, Cork, Kerry, and the UK',
        'Full export-grade wrapping for glassware, artwork, and fine furniture',
        'Secure Dublin storage and commercial relocation support from our Tallaght depot',
      ],
      depotLabel: 'DUBLIN OFFICE',
      depotAddress: '17 Hibernian Estate, off Greenhills Road, Tallaght, Dublin 24',
      depotPhone: '01-6722022',
      depotTel: '+35316722022',
      prefill: 'Direct Load (Ireland / UK)',
    },
    'removals-ireland': {
      kicker: 'IRISH REMOVAL SERVICES · NATIONWIDE',
      title: 'REMOVALS IRELAND',
      image: 'assets/home_delivery.webp',
      lead: 'Reliable door-to-door domestic and office moving across all 32 counties — whether you are moving one room or an entire family home.',
      points: [
        'Dedicated direct-load trucks on your preferred collection date',
        'Cost-effective weekly shared part-load runs across Ireland',
        'Optional All Risks or Total Loss transit insurance cover',
        'Coordinated storage in Cork, Ballyvourney/Kerry, and Dublin when move dates overlap',
      ],
      depotLabel: 'NATIONWIDE DESK (CORK & KERRY)',
      depotAddress: 'Cork 021-4543976 · Dublin 01-6722022 · Kerry 064-6694199',
      depotPhone: '021-4543976',
      depotTel: '+353214543976',
      prefill: 'Direct Load (Ireland / UK)',
    },
    'part-loads': {
      kicker: 'IRISH REMOVAL SERVICES · WEEKLY SHARED LOADS',
      title: 'PART LOADS',
      image: 'assets/hero_dublin_pack.webp',
      lead: 'Pay strictly for the truck space you need with our weekly part-load service operating across Ireland, the UK, and mainland Europe.',
      points: [
        'Ideal for single furniture items, studio flats, student moves, or small consignments',
        'Weekly scheduled departures across Ireland, London, UK nationwide, and Europe',
        'Self-contained, blanket-wrapped transit with delivery within up to 7 working days',
        'Full customs clearance guidance included on Ireland–UK shipments',
      ],
      depotLabel: 'WEEKLY PART LOAD BOOKINGS',
      depotAddress: 'Ireland · UK · Europe Weekly Scheduled Corridors',
      depotPhone: '021-4543976',
      depotTel: '+353214543976',
      prefill: 'Weekly Part Load (Ireland / UK / EU)',
    },
    'storage-cork': {
      kicker: '24/7 CCTV STORAGE · FROM €20 / WEEK',
      title: 'HOME REMOVALS STORAGE CORK',
      image: 'assets/service_storage.webp',
      lead: 'Scalable, spotless storage facilities in Cork, Ballyvourney (Kerry border), Dublin, and London — monitored 24/7 by CCTV and central security.',
      points: [
        'Cork & Kerry storage starting from €20.00 per week with flexible terms',
        'Self-storage accessible units, pallet storage, and sealed export crate storage',
        'Outside 20ft container storage plus dedicated car & machinery storage',
        'Direct door-to-vault collection and redelivery by our own removals crew',
      ],
      depotLabel: 'CORK & BALLYVOURNEY STORAGE CENTRES',
      depotAddress: 'Bishopstown, Cork & Unit 2 Údarás Industrial Estate, Ballyvourney, P12 H773',
      depotPhone: '021-4543976',
      depotTel: '+353214543976',
      prefill: '24/7 Storage Enquiry',
    },
    'piano-removals': {
      kicker: 'SPECIALIST CARE · FULLY INSURED',
      title: 'PIANO REMOVALS',
      image: 'assets/hero_piano_move.webp',
      lead: 'Dedicated grand, baby grand, upright, and digital piano removals for homes, music schools, concert venues, and commercial clients.',
      points: [
        'Heavy quilted piano covers, custom dollies, and woven lifting straps on every move',
        'Trained specialist crews experienced with stairs, turns, and delicate finishes',
        'Available locally across Cork, Dublin, Kerry, nationwide Ireland, and the UK',
        'Fully insured with optional All Risks transit cover available on booking',
      ],
      depotLabel: 'PIANO & ANTIQUE SPECIALIST DESK',
      depotAddress: 'Cork 021-4543976 · Dublin 01-6722022 · UK +44 20 7112 8554',
      depotPhone: '021-4543976',
      depotTel: '+353214543976',
      prefill: 'Piano / Antique Removal',
    },
    'business-removals': {
      kicker: 'COMMERCIAL & OFFICE RELOCATIONS',
      title: 'BUSINESS REMOVALS',
      image: 'assets/service_office.webp',
      lead: 'Minimal-downtime office and commercial relocations managed end-to-end by our dedicated Office Move Coordinator, Trevor Mulcahy.',
      points: [
        'Pre-move site survey and tailored relocation plan with a single project manager',
        'After-hours & 7-day moving schedules to keep your team productive',
        'IT equipment packing & unpacking directly to designated desks plus furniture reassembly',
        'Commercial file crate hire and secure off-site document & archive storage',
      ],
      depotLabel: 'OFFICE MOVE COORDINATOR · TREVOR MULCAHY',
      depotAddress: 'Direct commercial line across Cork, Dublin, Ireland & UK',
      depotPhone: '087 2268602',
      depotTel: '+353872268602',
      prefill: 'Business / Office Relocation',
    },
    'london-removals': {
      kicker: 'UK SERVICES · NORTH LONDON DEPOT',
      title: 'LONDON REMOVALS',
      image: 'assets/split_uk_london.webp',
      lead: 'Regular weekly part-load and dedicated next-day direct removals linking Greater London with Cork, Dublin, Kerry, and all of Ireland.',
      points: [
        'Operated directly through our North London Oakleigh depot (London N20 0UA)',
        'Complete customs paperwork guidance for post-Brexit Ireland–UK moves',
        'Full packing, fragile antique care, and short- or long-term London storage',
        'Door-to-door service across Central, Greater London, and the Home Counties',
      ],
      depotLabel: 'LONDON / UK DEPOT',
      depotAddress: 'Unit 184–186 Oakleigh Road North, Oakleigh, London, N20 0UA',
      depotPhone: '+44 20 7112 8554',
      depotTel: '+442071128554',
      prefill: 'UK / London Removal',
    },
    'uk-removals': {
      kicker: 'UK SERVICES · IRELAND ↔ BRITAIN',
      title: 'UK REMOVALS',
      image: 'assets/hero_corridor.webp',
      lead: 'Door-to-door house and commercial removals between Ireland and every UK region — England, Scotland, and Wales.',
      points: [
        'Choose dedicated next-day Direct Load or budget-friendly Weekly Part Load',
        'Customs clearance assistance and Transfer of Residence documentation support',
        'Export-grade packing cartons, wardrobe rails, and protective blankets',
        'Backed by Irish & UK offices so you always speak directly with our own team',
      ],
      depotLabel: 'UK & IRELAND OPERATIONS',
      depotAddress: 'London +44 20 7112 8554 · Cork 021-4543976 · Dublin 01-6722022',
      depotPhone: '+44 20 7112 8554',
      depotTel: '+442071128554',
      prefill: 'UK / London Removal',
    },
    'piano-removals-uk': {
      kicker: 'UK SERVICES · SPECIALIST INSTRUMENT MOVERS',
      title: 'PIANO REMOVALS UK',
      image: 'assets/hero_piano_move.webp',
      lead: 'Specialist insured piano transport between Ireland and London or anywhere across the United Kingdom — upright, digital, baby grand, and concert grand.',
      points: [
        'Dedicated temperature-conscious quilted transit with specialist piano skids & straps',
        'Door-to-door weekly part-load or dedicated direct crossings between Ireland & the UK',
        'Customs documentation guidance for cross-border instrument transport',
        'Fully insured with optional All Risks declared-value cover',
      ],
      depotLabel: 'UK PIANO REMOVALS DESK',
      depotAddress: 'Unit 184–186 Oakleigh Road North, Oakleigh, London, N20 0UA',
      depotPhone: '+44 20 7112 8554',
      depotTel: '+442071128554',
      prefill: 'Piano / Antique Removal',
    },
    gallery: {
      kicker: 'FLEET, CREW & OPERATIONS',
      title: 'GALLERY',
      isGallery: true,
      lead: 'A closer look at our fleet, specialist piano handling, commercial office crates, heavy-duty packing supplies, and 24/7 monitored storage facilities.',
      galleryImages: [
        { src: 'assets/hero_corridor.webp', alt: 'Evening removal truck and crew on Georgian street' },
        { src: 'assets/cork_nationwide.webp', alt: 'Irish Removals truck on Cork & Kerry coastal route' },
        { src: 'assets/split_uk_london.webp', alt: 'London Victorian street loading crew' },
        { src: 'assets/hero_piano_move.webp', alt: 'Specialist baby grand piano move' },
        { src: 'assets/service_office.webp', alt: 'Commercial office relocation crates in Dublin' },
        { src: 'assets/service_storage.webp', alt: '24/7 CCTV emerald self-storage units and export crates' },
        { src: 'assets/hero_dublin_pack.webp', alt: 'Georgian townhouse full packing service' },
        { src: 'assets/boxes_supplies.webp', alt: 'Heavy-duty double-walled boxes, bubble wrap & tape' },
      ],
      depotLabel: 'IRISH REMOVALS SPECIALISTS LTD',
      depotAddress: 'Cork · Dublin · Kerry · London — 30+ Years in Motion',
      depotPhone: '021-4543976',
      depotTel: '+353214543976',
      prefill: 'Direct Load (Ireland / UK)',
    },
  };

  const backdrop = document.getElementById('drawerBackdrop');
  const quoteDrawer = document.getElementById('quoteDrawer');
  const cartDrawer = document.getElementById('cartDrawer');
  const serviceDrawer = document.getElementById('serviceDrawer');
  const mobileNav = document.getElementById('mobileNav');
  const drawerTabs = Array.from(document.querySelectorAll('#quoteDrawer .drawer-tab'));
  const tabPanes = Array.from(document.querySelectorAll('#quoteDrawer .tab-pane'));
  const navDropdowns = Array.from(document.querySelectorAll('[data-dropdown]'));

  function closeAllDropdowns() {
    navDropdowns.forEach((dd) => {
      dd.classList.remove('is-open');
      const btn = dd.querySelector(':scope > .nav-link');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }

  navDropdowns.forEach((dd) => {
    const trigger = dd.querySelector(':scope > .nav-link');
    if (!trigger) return;
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !dd.classList.contains('is-open');
      closeAllDropdowns();
      if (willOpen) {
        dd.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  });

  function closeAllDrawers() {
    anyDrawerOpen = false;
    document.body.classList.remove('drawer-open');
    backdrop.classList.remove('is-open');
    [quoteDrawer, cartDrawer, serviceDrawer, mobileNav].forEach((panel) => {
      if (!panel) return;
      panel.classList.remove('is-open');
      panel.setAttribute('aria-hidden', 'true');
    });
    document.body.style.overflow = '';
    updateHeader();
  }

  function openPanel(panel) {
    closeAllDropdowns();
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    closeAllDrawers();
    anyDrawerOpen = true;
    document.body.classList.add('drawer-open');
    backdrop.classList.add('is-open');
    panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    header.classList.remove('is-hidden');
    const closeBtn = panel.querySelector('.drawer-close');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function openServiceDetail(serviceKey) {
    const data = SERVICE_CATALOG[serviceKey];
    if (!data || !serviceDrawer) return;
    const kickerEl = document.getElementById('serviceDrawerKicker');
    const titleEl = document.getElementById('serviceDrawerTitle');
    const bodyEl = document.getElementById('serviceDrawerBody');
    const quoteBtn = document.getElementById('serviceDrawerQuoteBtn');

    if (kickerEl) kickerEl.textContent = data.kicker;
    if (titleEl) titleEl.textContent = data.title;
    if (quoteBtn) {
      quoteBtn.textContent = `Get a Quote — ${data.title}`;
      quoteBtn.setAttribute('data-open-quote', 'quick');
      quoteBtn.setAttribute('data-prefill', data.prefill);
    }

    if (bodyEl) {
      if (data.isGallery) {
        const imgs = data.galleryImages
          .map((img) => `<img src="${escapeHtml(img.src)}" alt="${escapeHtml(img.alt)}" />`)
          .join('');
        bodyEl.innerHTML = `
          <p class="service-lead">${escapeHtml(data.lead)}</p>
          <div class="service-gallery-grid">${imgs}</div>
          <div class="service-depot-box">
            <span class="mono-meta" style="color: var(--emerald-heritage);">${escapeHtml(data.depotLabel)}</span>
            <p style="font-size: 14px; color: var(--ink-secondary);">${escapeHtml(data.depotAddress)}</p>
            <a href="tel:${escapeHtml(data.depotTel)}" style="font-weight: 700; color: var(--ink-primary);" class="tabular">Call ${escapeHtml(data.depotPhone)}</a>
          </div>
        `;
      } else {
        const pointsHtml = data.points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join('');
        bodyEl.innerHTML = `
          <img class="service-hero-img" src="${escapeHtml(data.image)}" alt="${escapeHtml(data.title)}" />
          <p class="service-lead">${escapeHtml(data.lead)}</p>
          <ul class="service-points">${pointsHtml}</ul>
          <div class="service-depot-box">
            <span class="mono-meta" style="color: var(--emerald-heritage);">${escapeHtml(data.depotLabel)}</span>
            <p style="font-size: 14px; color: var(--ink-secondary);">${escapeHtml(data.depotAddress)}</p>
            <a href="tel:${escapeHtml(data.depotTel)}" style="font-weight: 700; color: var(--ink-primary);" class="tabular">Direct Line: ${escapeHtml(data.depotPhone)}</a>
          </div>
        `;
      }
    }
    openPanel(serviceDrawer);
  }

  function switchQuoteTab(tabName) {
    drawerTabs.forEach((t) => {
      const active = t.dataset.tab === tabName;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    tabPanes.forEach((p) => {
      p.classList.toggle('is-active', p.id === 'tab-' + tabName);
    });
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-dropdown]')) {
      closeAllDropdowns();
    }

    const serviceTrigger = e.target.closest('[data-open-service]');
    if (serviceTrigger) {
      openServiceDetail(serviceTrigger.dataset.openService);
      return;
    }

    const openQuoteTrigger = e.target.closest('[data-open-quote]');
    if (openQuoteTrigger) {
      const targetTab = openQuoteTrigger.dataset.openQuote || 'quick';
      const prefill = openQuoteTrigger.dataset.prefill;
      switchQuoteTab(targetTab);
      if (prefill) {
        const select = document.getElementById('qService');
        if (select) {
          const match = Array.from(select.options).find((o) =>
            o.value.toLowerCase().includes(prefill.split(' ')[0].toLowerCase())
          );
          if (match) select.value = match.value;
        }
      }
      openPanel(quoteDrawer);
      return;
    }

    if (e.target.closest('[data-close-drawers]')) {
      closeAllDrawers();
    }
  });

  drawerTabs.forEach((tab) => {
    tab.addEventListener('click', () => switchQuoteTab(tab.dataset.tab));
  });

  const openCartBtn = document.getElementById('openCartBtn');
  const shopViewCartBtn = document.getElementById('shopViewCartBtn');
  const openMenuBtn = document.getElementById('openMenuBtn');

  if (openCartBtn) openCartBtn.addEventListener('click', () => openPanel(cartDrawer));
  if (shopViewCartBtn) shopViewCartBtn.addEventListener('click', () => openPanel(cartDrawer));
  if (openMenuBtn) openMenuBtn.addEventListener('click', () => openPanel(mobileNav));
  if (backdrop) backdrop.addEventListener('click', closeAllDrawers);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllDropdowns();
      if (anyDrawerOpen) closeAllDrawers();
    }
  });

  const applyInventoryBtn = document.getElementById('applyInventoryBtn');
  if (applyInventoryBtn) {
    applyInventoryBtn.addEventListener('click', () => {
      const lines = INVENTORY_ITEMS.filter((i) => i.qty > 0).map((i) => `${i.qty}× ${i.name}`);
      const totalCuft = INVENTORY_ITEMS.reduce((sum, i) => sum + i.cuft * i.qty, 0);
      latestSurveyCuft = totalCuft;
      const qNotes = document.getElementById('qNotes');
      if (qNotes) {
        qNotes.value =
          `Self-Survey Estimate (~${totalCuft} ft³): ` +
          (lines.length ? lines.join(', ') : 'No items selected');
      }
      switchQuoteTab('quick');
    });
  }

  /* ------------------------------------------------------------------------
     8. PERSISTENT FORM SUBMISSIONS (Google Sign-In on Save + Firestore Write)
     ------------------------------------------------------------------------ */
  const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  // Packaging Cart Order -> packaging_orders collection
  const checkoutCartBtn = document.getElementById('checkoutCartBtn');
  const cartSuccess = document.getElementById('cartSuccess');
  if (checkoutCartBtn) {
    checkoutCartBtn.addEventListener('click', async () => {
      const itemCount = getTotalCartCount();
      if (itemCount === 0) {
        cartSuccess.textContent = 'Add at least one packaging item before requesting delivery.';
        cartSuccess.classList.add('is-visible');
        return;
      }

      const user = await ensureSignedIn(cartSuccess);
      if (!user) return;

      const summary = [];
      let total = 0;
      cart.forEach((qty, id) => {
        const item = PRODUCTS.find((p) => p.id === id);
        if (item) {
          total += item.price * qty;
          summary.push(`${qty}× ${item.name} (${formatEuro(item.price * qty)})`);
        }
      });

      const payload = {
        ownerId: user.uid,
        itemsSummary: summary.join('; ').slice(0, 1500),
        itemCount,
        totalEur: Number(total.toFixed(2)),
        status: 'requested',
        createdAt: new Date().toISOString(),
      };

      checkoutCartBtn.disabled = true;
      try {
        const ref = await addDoc(collection(db, 'packaging_orders'), payload);
        cart.clear();
        updateCartUI();
        cartSuccess.textContent = `Packaging order #${ref.id.slice(0, 6).toUpperCase()} saved (${formatEuro(total)}). Our Southern Ireland depot will contact you to confirm delivery.`;
        cartSuccess.classList.add('is-visible');
      } catch (err) {
        cartSuccess.textContent = 'Could not save your order right now. Please try again.';
        cartSuccess.classList.add('is-visible');
        handleFirestoreError(err, OperationType.CREATE, 'packaging_orders');
      } finally {
        checkoutCartBtn.disabled = false;
      }
    });
  }

  // Inline Quick Quote Strip -> quotes collection
  const inlineQuoteForm = document.getElementById('inlineQuoteForm');
  const qqFeedback = document.getElementById('qqFeedback');
  if (inlineQuoteForm) {
    inlineQuoteForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pickup = document.getElementById('qqPickup').value.trim().slice(0, 240);
      const delivery = document.getElementById('qqDelivery').value.trim().slice(0, 240);
      const contact = document.getElementById('qqContact').value.trim();
      const consent = document.getElementById('qqConsent').checked;

      if (!pickup || !delivery || !contact) {
        qqFeedback.textContent = 'Please enter pickup, destination and your email or phone number.';
        qqFeedback.classList.add('is-visible');
        return;
      }
      if (!consent) {
        qqFeedback.textContent = 'Please tick the privacy consent box so our team can contact you.';
        qqFeedback.classList.add('is-visible');
        return;
      }

      const user = await ensureSignedIn(qqFeedback);
      if (!user) return;

      const isEmail = EMAIL_REGEX.test(contact);
      const resolvedEmail = isEmail ? contact : user.email || 'enquiry@irishremovals.ie';
      const resolvedPhone = isEmail ? 'Callback via email' : contact.slice(0, 40);

      const payload = {
        ownerId: user.uid,
        name: (user.displayName || 'Quick Quote Customer').slice(0, 120),
        phone: resolvedPhone,
        email: resolvedEmail.slice(0, 160),
        service: 'Quick Callback Quote',
        pickup,
        delivery,
        notes: `Submitted via inline Quick Quote strip (${contact})`.slice(0, 2000),
        estimatedCuft: 0,
        status: 'submitted',
        createdAt: new Date().toISOString(),
      };

      try {
        const ref = await addDoc(collection(db, 'quotes'), payload);
        qqFeedback.textContent = `Saved (#${ref.id.slice(0, 6).toUpperCase()})! Route ${pickup} → ${delivery} logged for ${contact}.`;
        qqFeedback.classList.add('is-visible');
        inlineQuoteForm.reset();
      } catch (err) {
        qqFeedback.textContent = 'Could not save your enquiry right now. Please try again.';
        qqFeedback.classList.add('is-visible');
        handleFirestoreError(err, OperationType.CREATE, 'quotes');
      }
    });
  }

  // Drawer Quick Quote -> quotes collection
  const quickForm = document.getElementById('tab-quick');
  const qSuccess = document.getElementById('qSuccess');
  if (quickForm) {
    quickForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('qName').value.trim().slice(0, 120);
      const phone = document.getElementById('qPhone').value.trim().slice(0, 40);
      const email = document.getElementById('qEmail').value.trim().slice(0, 160);
      const service = document.getElementById('qService').value.trim().slice(0, 100);
      const pickup = document.getElementById('qPickup').value.trim().slice(0, 240);
      const delivery = document.getElementById('qDelivery').value.trim().slice(0, 240);
      const notes = document.getElementById('qNotes').value.trim().slice(0, 2000);
      const consent = document.getElementById('qConsent').checked;

      if (!name || !phone || !EMAIL_REGEX.test(email) || !pickup || !delivery || !consent) {
        qSuccess.textContent = 'Please enter a valid email, fill all required fields, and confirm privacy consent.';
        qSuccess.classList.add('is-visible');
        return;
      }

      const user = await ensureSignedIn(qSuccess);
      if (!user) return;

      const payload = {
        ownerId: user.uid,
        name,
        phone,
        email,
        service: service || 'Direct Load (Ireland / UK)',
        pickup,
        delivery,
        notes,
        estimatedCuft: latestSurveyCuft,
        status: 'submitted',
        createdAt: new Date().toISOString(),
      };

      try {
        const ref = await addDoc(collection(db, 'quotes'), payload);
        qSuccess.textContent = `Quote request #${ref.id.slice(0, 6).toUpperCase()} saved for ${name} (${pickup} → ${delivery}). Our Cork/Dublin/London desk will reply to ${email}.`;
        qSuccess.classList.add('is-visible');
      } catch (err) {
        qSuccess.textContent = 'Could not save your quote request. Please check your details and try again.';
        qSuccess.classList.add('is-visible');
        handleFirestoreError(err, OperationType.CREATE, 'quotes');
      }
    });
  }

  // Drawer Booking Form -> bookings collection
  const bookingForm = document.getElementById('tab-booking');
  const bSuccess = document.getElementById('bSuccess');
  if (bookingForm) {
    bookingForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('bName').value.trim().slice(0, 120);
      const requestedDate = document.getElementById('bDate').value;
      const pickup = document.getElementById('bPickup').value.trim().slice(0, 240);
      const delivery = document.getElementById('bDelivery').value.trim().slice(0, 240);
      const phone = document.getElementById('bPhone').value.trim().slice(0, 40);
      const email = document.getElementById('bEmail').value.trim().slice(0, 160);
      const declaredValueEur = Number(document.getElementById('bValue').value);
      const signature = document.getElementById('bSig').value.trim().slice(0, 120);
      const insEl = bookingForm.querySelector('input[name="insurance"]:checked');
      const insurance = insEl ? insEl.value : 'All Risks';

      if (
        !name ||
        !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(requestedDate) ||
        !pickup ||
        !delivery ||
        !phone ||
        !EMAIL_REGEX.test(email) ||
        Number.isNaN(declaredValueEur) ||
        declaredValueEur < 0 ||
        !signature
      ) {
        bSuccess.textContent = 'Please complete all booking fields, a valid email, declared value (€) and typed signature.';
        bSuccess.classList.add('is-visible');
        return;
      }

      const user = await ensureSignedIn(bSuccess);
      if (!user) return;

      const payload = {
        ownerId: user.uid,
        name,
        requestedDate,
        pickup,
        delivery,
        phone,
        email,
        insurance,
        declaredValueEur,
        signature,
        status: 'requested',
        createdAt: new Date().toISOString(),
      };

      try {
        const ref = await addDoc(collection(db, 'bookings'), payload);
        bSuccess.textContent = `Booking #${ref.id.slice(0, 6).toUpperCase()} saved for ${name} on ${requestedDate} (${insurance} cover · €${declaredValueEur.toLocaleString()}).`;
        bSuccess.classList.add('is-visible');
      } catch (err) {
        bSuccess.textContent = 'Could not save your booking request. Please try again.';
        bSuccess.classList.add('is-visible');
        handleFirestoreError(err, OperationType.CREATE, 'bookings');
      }
    });
  }

  /* ------------------------------------------------------------------------
     9. SCROLL REVEALS, COUNT-UP STATS & PRE-FOOTER FLOATING PARALLAX
     ------------------------------------------------------------------------ */
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            revObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.02, rootMargin: '0px 0px 120px 0px' }
    );
    revealEls.forEach((el) => revObs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  const countEls = Array.from(document.querySelectorAll('.count-up'));
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const countObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = Number(el.dataset.target || 0);
          const start = performance.now();
          const duration = 900;
          function tick(now) {
            const p = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = String(Math.round(target * eased));
            if (p < 1) requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
          countObs.unobserve(el);
        });
      },
      { threshold: 0.5 }
    );
    countEls.forEach((el) => countObs.observe(el));
  }

  const parallaxPhotos = Array.from(document.querySelectorAll('.float-photo[data-parallax]'));
  if (parallaxPhotos.length && !prefersReducedMotion) {
    let ticking = false;
    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const vh = window.innerHeight;
          parallaxPhotos.forEach((el) => {
            const rect = el.getBoundingClientRect();
            const delta = rect.top - vh * 0.5;
            const speed = Number(el.dataset.parallax || 0.05);
            el.style.transform = `translate3d(0, ${(delta * speed).toFixed(1)}px, 0)`;
          });
          ticking = false;
        });
      },
      { passive: true }
    );
  }
})();
