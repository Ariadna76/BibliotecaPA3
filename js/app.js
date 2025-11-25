
const PRICE_FALLBACK = {
    "El Principito": 9.5,
    "El Hobbit": 11.5,
    "Harry Potter y la piedra filosofal": 12.0,
    "Las Crónicas de Narnia": 10.0,
    "Cien años de soledad": 14.0,
    "La casa de los espíritus": 13.0,
    "Pedro Páramo": 8.5,
    "El otoño del patriarca": 12.5,
    "Orgullo y prejuicio": 7.5,
    "Romeo y Julieta": 6.5,
    "Bajo la misma estrella": 10.5,
    "Posdata: Te amo": 9.0,
    "La isla del tesoro": 8.0,
    "Los tres mosqueteros": 9.5,
    "Robinson Crusoe": 7.0,
    "Viaje al centro de la Tierra": 8.5,
    "1984": 11.0,
    "Así habló Zaratustra": 10.0,
    "Meditaciones": 9.0,
    "La República": 12.0
};


class Libro {
    constructor(id, title, price = 0) {
    this.id = id;              
    this.title = title;
    this.price = Number(price) || Number(PRICE_FALLBACK[title] || 0);
    }
    descripcion() {
    return `${this.title} — S/ ${this.price.toFixed(2)}`;
    }
    getPrice() {
    return this.price;
    }
}

class BookDiscount extends Libro {
    constructor(id, title, price, discount = 0.15) {
    super(id, title, price);
    this.discount = discount; 
    }
    getPrice() {
    return Number((this.price * (1 - this.discount)).toFixed(2));
    }
}

class BookPremium extends Libro {
    getPrice() {
    return Number((this.price * 1.10).toFixed(2));
    }
}

function makeIdGenerator(prefix = "b") {
    let counter = 0;
    return (step = 1) => {
    counter += step;
    return `${prefix}${counter}`;
    };
}
const genId = makeIdGenerator("L");

class Carrito {
    constructor() {
    this.items = new Map();
    this.load();
    }

    add(libro, qty = 1) {
    if (this.items.has(libro.id)) {
        const entry = this.items.get(libro.id);
        entry.qty += qty;
        this.items.set(libro.id, entry);
    } else {
        this.items.set(libro.id, { libro, qty });
    }
    this.save();
    }

    remove(libroId) {
    this.items.delete(libroId);
    this.save();
    }

    updateQty(libroId, qty) {
    if (!this.items.has(libroId)) return;
    const entry = this.items.get(libroId);
    entry.qty = qty;
    if (entry.qty <= 0) this.items.delete(libroId);
    else this.items.set(libroId, entry);
    this.save();
    }

    clear() {
    this.items.clear();
    this.save();
    }

    total() {
    let sum = 0;
    for (const { libro, qty } of this.items.values()) {
      sum += (typeof libro.getPrice === "function" ? libro.getPrice() : libro.price) * qty;
    }
    return Number(sum.toFixed(2));
    }

    countItems() {
    let c = 0;
    for (const { qty } of this.items.values()) c += qty;
    return c;
    }

    save() {
    const arr = Array.from(this.items.entries()).map(([id, { libro, qty }]) => {
        return [id, { libro: { id: libro.id, title: libro.title, price: libro.price, ctor: libro.constructor.name }, qty }];
    });
    localStorage.setItem("miCarritoAvanzado", JSON.stringify(arr));
    renderCartUI(); 
    }

    load() {
    const raw = localStorage.getItem("miCarritoAvanzado");
    if (!raw) return;
    try {
        const arr = JSON.parse(raw);
        this.items = new Map(arr.map(([id, v]) => {
        let libroObj;
        if (v.libro.ctor === "BookDiscount") libroObj = new BookDiscount(v.libro.id, v.libro.title, v.libro.price);
        else if (v.libro.ctor === "BookPremium") libroObj = new BookPremium(v.libro.id, v.libro.title, v.libro.price);
        else libroObj = new Libro(v.libro.id, v.libro.title, v.libro.price);
        return [id, { libro: libroObj, qty: v.qty }];
        }));
    } catch (e) {
        console.error("Error al cargar carrito:", e);
    }
    }

    groupByGenre(genresLookup) {
    const map = new Map();
    for (const { libro, qty } of this.items.values()) {
        const genre = (genresLookup && genresLookup[libro.title]) || "General";
        if (!map.has(genre)) map.set(genre, 0);
        map.set(genre, map.get(genre) + qty);
    }
    return map;
    }

    recursiveCount(iterator = null, acc = 0) {
    // si no hay items devuelve 0
    const entries = Array.from(this.items.values());
    function recurse(i) {
        if (i >= entries.length) return 0;
        return entries[i].qty + recurse(i + 1);
    }
    return recurse(0);
    }
}

const carrito = new Carrito();

const cartBtn = document.getElementById("cart-btn");
const cartModal = document.getElementById("cart-modal");
const closeCart = document.getElementById("close-cart");
const cartItemsContainer = document.getElementById("cart-items");
const cartCount = document.getElementById("cart-count");
const notifyEl = document.getElementById("notify");

const showNotification = texto => {
    if (!notifyEl) return;
    notifyEl.textContent = texto;
    notifyEl.classList.add("show");
    setTimeout(() => notifyEl.classList.remove("show"), 1600);
};

function renderCartUI() {
    if (!cartItemsContainer || !cartCount) return;
    cartItemsContainer.innerHTML = "";

    if (carrito.items.size === 0) {
    cartItemsContainer.innerHTML = "<p>Tu carrito está vacío.</p>";
    cartCount.textContent = "0";
    return;
    }

    for (const [id, { libro, qty }] of carrito.items.entries()) {
    const row = document.createElement("div");
    row.className = "cart-item";
    row.innerHTML = `
        <div class="cart-item-info">
        <div class="cart-item-title">${libro.title}</div>
        <div class="cart-item-price">S/ ${ (typeof libro.getPrice === "function" ? libro.getPrice() : libro.price).toFixed(2) } x ${qty}</div>
        </div>
        <div class="cart-item-controls">
        <input type="number" min="1" value="${qty}" data-id="${id}" class="cart-qty-input" />
        <button class="btn remove-item" data-id="${id}">Eliminar</button>
        </div>
    `;
    cartItemsContainer.appendChild(row);
    }

    const footer = document.createElement("div");
    footer.className = "cart-footer";
    footer.innerHTML = `
    <div class="cart-total">Total: S/ ${carrito.total().toFixed(2)}</div>
    <div class="cart-actions">
        <button id="vaciar-carrito" class="btn">Vaciar</button>
        <button id="checkout" class="btn">Pagar</button>
    </div>
    `;
    cartItemsContainer.appendChild(footer);

    cartCount.textContent = carrito.countItems();
}

if (cartBtn) {
    cartBtn.addEventListener("click", (e) => {
    e.preventDefault();
    cartModal.style.display = "flex";
    renderCartUI();
    });
}

if (closeCart) {
    closeCart.addEventListener("click", (e) => {
    e.preventDefault();
    cartModal.style.display = "none";
    });
}

if (cartModal) {
    cartModal.addEventListener("click", (e) => {
    if (e.target === cartModal) {
        cartModal.style.display = "none";
    }
    });
}

document.addEventListener("click", (e) => {
    const removeBtn = e.target.closest && e.target.closest(".remove-item");
    if (removeBtn) {
    e.stopPropagation();
    const id = removeBtn.dataset.id;
    carrito.remove(id);
    renderCartUI();
    showNotification("Eliminado del carrito");
    return;
    }

    if (e.target && e.target.id === "vaciar-carrito") {
    carrito.clear();
    renderCartUI();
    showNotification("Carrito vacío");
    return;
    }

    if (e.target && e.target.id === "checkout") {
    alert(`Gracias por tu compra. Total: S/ ${carrito.total().toFixed(2)}`);
    carrito.clear();
    renderCartUI();
    return;
    }
});

document.addEventListener("input", (e) => {
    const input = e.target.closest && e.target.closest(".cart-qty-input");
    if (input) {
    const id = input.dataset.id;
    let val = Number(input.value) || 1;
    if (val < 1) val = 1;
    carrito.updateQty(id, val);
    renderCartUI();
    }
});

const createBookInstance = (title, priceFromAttr) => {
    const id = genId();
    const price = Number(priceFromAttr) || Number(PRICE_FALLBACK[title] || 0);
    if (price > 12) return new BookPremium(id, title, price);
    if (price < 9) return new BookDiscount(id, title, price);
    return new Libro(id, title, price);
};

document.addEventListener("click", (e) => {
    const addBtn = e.target.closest && e.target.closest(".add-cart");
    if (!addBtn) return;

    const title = addBtn.dataset.title;
    const priceAttr = addBtn.dataset.price; 
    const libro = createBookInstance(title, priceAttr);

    carrito.add(libro, 1);
    renderCartUI();

    showNotification(`"${libro.title}" agregado`);

    const clicks = contarClicks(); 
    console.log("Clicks totales añadir:", clicks);

    if (cartCount) {
    cartCount.classList.add("pop");
    setTimeout(() => cartCount.classList.remove("pop"), 350);
    }
});

function makeClickCounter() {
    let c = 0;
    return () => ++c;
}
const contarClicks = makeClickCounter();

function factorial(n) {
    if (n <= 1) return 1;
  return n * factorial(n - 1);
}
console.log("Factorial(5) =", factorial(5)); 
function titlesByFirstLetter() {
    const map = new Map();
    for (const { libro } of carrito.items.values()) {
    const letter = (libro.title || " ").charAt(0).toUpperCase();
    if (!map.has(letter)) map.set(letter, []);
    map.get(letter).push(libro.title);
    }
    return map;
}
console.log("Titles map demo:", titlesByFirstLetter());

document.addEventListener("keydown", (e) => {
    if (e.key === "s" || e.key === "S") {
    if (!cartModal) return;
    cartModal.style.display = (cartModal.style.display === "flex") ? "none" : "flex";
    renderCartUI();
    }
    if (e.key === "c" || e.key === "C") {
    if (confirm("Vaciar carrito?")) {
        carrito.clear();
        renderCartUI();
        showNotification("Carrito vaciado");
    }
    }
});

setTimeout(() => {
    showNotification("Oferta: 10% en libros seleccionados");
}, 8000);

window.__MI_APP__ = {
    carrito,
    Libro,
    BookDiscount,
    BookPremium,
    factorial,
    titlesByFirstLetter
};

document.addEventListener("DOMContentLoaded", () => renderCartUI());
