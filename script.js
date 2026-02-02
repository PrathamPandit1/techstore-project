// 1. GLOBAL VARIABLES & STATE
let products = [];
const grid = document.getElementById("product-grid");
const cartSidebar = document.getElementById("cart-sidebar");
const cartItems = document.getElementById("cart-items-container");
const cartCount = document.getElementById("cart-count");
const totalPrice = document.getElementById("total-price");
const toast = document.getElementById("toast");

let cart = JSON.parse(localStorage.getItem("cart")) || [];
let wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];
let orderHistory = JSON.parse(localStorage.getItem("orderHistory")) || [];


// 2. DATA LOADING
async function loadProducts() {
    try {
        let storedProducts = localStorage.getItem("techStore_products");

        if (storedProducts) {
            products = JSON.parse(storedProducts);
        } else {
            const response = await fetch('products.json');
            if (!response.ok) throw new Error("File not found");
            products = await response.json();
            localStorage.setItem("techStore_products", JSON.stringify(products));
        }
        renderProducts(products);
    } catch (error) {
        console.error("Error:", error);
        showToast("Failed to load products ❌");
    }
}


// 3. UI UTILITIES
function showToast(msg) {
    toast.innerText = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2500);
}

function randomRating() {
    return (Math.random() * 2 + 3).toFixed(1);
}


// 4. RENDERING PRODUCTS
function renderProducts(list) {
    if (!grid) return;
    grid.innerHTML = "";

    list.forEach(p => {
        const liked = wishlist.includes(Number(p.id)); 
        const rating = randomRating();
        const isOutOfStock = p.stock <= 0;
        const badge = isOutOfStock ? "🚫 Sold Out" : (p.stock < 10 ? "⚠️ Low Stock" : "🔥 Trending");
        const badgeColor = isOutOfStock ? "#ef4444" : (p.stock < 10 ? "#f59e0b" : "");

        grid.innerHTML += `
            <div class="card" style="${isOutOfStock ? 'opacity: 0.8;' : ''}">
                <span class="badge" style="background:${badgeColor}">${badge}</span>
                <img src="${p.img}" onclick="openModal(${p.id})" style="${isOutOfStock ? 'filter: grayscale(1);' : ''}">
                <h3>${p.name}</h3>
                <div class="price">$${p.price}</div>
                <div class="rating">⭐ ${rating} | Stock: ${p.stock}</div>
                <div style="display:flex; gap:10px; margin-top:10px;">
                    <button class="btn-add" 
                            onclick="addToCart(${p.id})" 
                            ${isOutOfStock ? 'disabled style="background:gray; cursor:not-allowed;"' : ''}>
                        ${isOutOfStock ? "Add" : "Add"}
                    </button>
                    <button class="wish-btn" onclick="toggleWishlist(${p.id})">${liked ? "❤️" : "🤍"}</button>
                </div>
            </div>`;
    });
}


// 5. SEARCH, FILTER & SORT
function searchProducts() {
    const val = document.getElementById("searchInput").value.toLowerCase();
    const filtered = products.filter(p => p.name.toLowerCase().includes(val));
    renderProducts(filtered);
}

function filterProducts(cat, btn) {
    document.querySelectorAll(".btn-filter").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    renderProducts(cat === "All" ? products : products.filter(p => p.category === cat));
}

function sortProducts(type) {
    let sorted = [...products];
    if (type === "low") sorted.sort((a, b) => a.price - b.price);
    if (type === "high") sorted.sort((a, b) => b.price - a.price);
    renderProducts(sorted);
}


// 6. CART OPERATIONS
function toggleCart() { 
    cartSidebar.classList.toggle("active"); 
}

function addToCart(id) {
    const product = products.find(p => p.id === id);
    const itemInCart = cart.find(p => p.id === id);

    if (product.stock <= 0) return showToast("Out of stock! 🚫");
    if (itemInCart && itemInCart.qty >= product.stock) return showToast("Limit reached! 📦");

    if (itemInCart) {
        itemInCart.qty++;
    } else {
        cart.push({ ...product, qty: 1 });
    }

    updateCart();
    showToast("Added to Cart 🛒");
}

function updateCart() {
    localStorage.setItem("cart", JSON.stringify(cart));
    const count = cart.reduce((total, item) => total + item.qty, 0);
    if (cartCount) cartCount.innerText = count;

    if (cart.length === 0) {
        cartItems.innerHTML = `<div style="text-align:center; margin-top:50px; color:#64748b;"><p>Your cart is empty!</p></div>`;
        totalPrice.innerText = "0";
        return;
    }

    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item" style="display:flex; align-items:center; gap:15px; padding:10px 0; border-bottom:1px solid #f1f5f9;">
            <img src="${item.img}" style="width:40px; height:40px; object-fit:contain;">
            <div style="flex:1;">
                <h4 style="font-size:0.85rem;">${item.name}</h4>
                <div style="font-size:0.8rem;">$${item.price} x ${item.qty}</div>
            </div>
            <div style="display:flex; align-items:center; gap:5px;">
                <button onclick="changeQty(${item.id}, -1)">-</button>
                <span>${item.qty}</span>
                <button onclick="changeQty(${item.id}, 1)">+</button>
            </div>
        </div>`).join('');

    const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    totalPrice.innerText = total;
}

function changeQty(id, delta) {
    const item = cart.find(p => p.id === id);
    const product = products.find(p => p.id === id);
    if (item) {
        if (delta > 0 && item.qty >= product.stock) return showToast("Stock limit reached!");
        item.qty += delta;
        if (item.qty <= 0) {
            cart = cart.filter(p => p.id !== id);
        }
        updateCart();
    }
}


// 7. AUTH LOGIC (SIGN UP & LOGIN)
function toggleAuth() {
    const authBox = document.getElementById("auth-box");
    authBox.style.display = (authBox.style.display === "flex") ? "none" : "flex";
}

function toggleSignForms() {
    document.getElementById("login-form").classList.toggle("form-hidden");
    document.getElementById("signup-form").classList.toggle("form-hidden");
}

function handleSignUp() {
    const name = document.getElementById("signup-name").value;
    const email = document.getElementById("signup-email").value;
    const pass = document.getElementById("signup-pass").value;

    if (!name || !email || !pass) {
        showToast("Please fill all details! ⚠️");
        return;
    }

    let users = JSON.parse(localStorage.getItem("techStore_users")) || [];
    if (users.some(u => u.email === email)) {
        showToast("Email already exists! ❌");
        return;
    }

    users.push({ name, email, password: pass });
    localStorage.setItem("techStore_users", JSON.stringify(users));

    showToast("Registration Successful! 🎉");
    toggleSignForms();
}

function handleLogin() {
    const email = document.getElementById("login-email").value;
    const pass = document.getElementById("login-pass").value;
    const users = JSON.parse(localStorage.getItem("techStore_users")) || [];

    const user = users.find(u => u.email === email && u.password === pass);

    if (user) {
        showToast(`Welcome, ${user.name}! 🚀`);
        document.getElementById("authBtn").innerText = user.name.split(" ")[0];
        toggleAuth();
    } else {
        showToast("Invalid credentials! ❌");
    }
}


// 8. WISHLIST & MODALS
function toggleWishlist(id) {
    const productId = Number(id);
    const index = wishlist.indexOf(productId);
    index > -1 ? wishlist.splice(index, 1) : wishlist.push(productId);
    localStorage.setItem("wishlist", JSON.stringify(wishlist));
    renderProducts(products);
}

function showWishlist() {
    const likedProducts = products.filter(p => wishlist.includes(Number(p.id)));
    renderProducts(likedProducts);
    if(likedProducts.length === 0) showToast("Wishlist is empty! ❤️");
}

function openModal(id) {
    const p = products.find(x => x.id === id);
    const modal = document.getElementById("product-modal");
    document.getElementById("modal-content").innerHTML = `
        <div style="text-align:left; position:relative;">
            <i class="fas fa-times" onclick="closeModal()" style="position:absolute; right:0; cursor:pointer;"></i>
            <h2>${p.name}</h2>
            <img src="${p.img}" style="width:100%; max-height:200px; object-fit:contain; margin:15px 0;">
            <p>${p.description || 'Premium Gadget'}</p>
            <button class="btn-add" style="width:100%;" onclick="addToCart(${p.id}); closeModal();">Add to Cart</button>
        </div>`;
    modal.style.display = "flex";
}

function closeModal() {
    document.getElementById("product-modal").style.display = "none";
}

function showOrderHistory() {
    grid.innerHTML = `<h2 style="grid-column: 1/-1;">📦 My Orders</h2>`;
    if (orderHistory.length === 0) grid.innerHTML += `<p>No orders yet.</p>`;
    orderHistory.forEach(order => {
        grid.innerHTML += `<div class="card"><strong>Order ID: ${order.orderID}</strong><p>Total: $${order.total}</p></div>`;
    });
}

// 9. PAYMENT MODAL FUNCTIONS
function openPayment() {
    if (cart.length === 0) return showToast("Cart is empty! 🛒");
    document.getElementById("payment-modal").style.display = "flex";
    toggleCart(); // Close sidebar
}

function completePayment() {
    const total = totalPrice.innerText;
    const orderID = "TS" + Math.floor(Math.random() * 1000000);

    // Stock update kara
    cart.forEach(item => {
        const product = products.find(p => p.id === item.id);
        if (product) product.stock -= item.qty;
    });
    localStorage.setItem("techStore_products", JSON.stringify(products));

    // Order history save kara
    orderHistory.push({ orderID, total, date: new Date().toLocaleDateString() });
    localStorage.setItem("orderHistory", JSON.stringify(orderHistory));

    // Reset everything
    cart = [];
    updateCart();
    document.getElementById("payment-modal").style.display = "none";
    showToast("Order Successful! 🎉 ID: " + orderID);
    renderProducts(products); 
}

// Dark Mode Toggle
const darkToggle = document.getElementById("darkToggle");
if (darkToggle) {
    darkToggle.onclick = () => {
        document.body.classList.toggle("dark-mode");
        localStorage.setItem("dark-mode", document.body.classList.contains("dark-mode"));
    };
}
if (localStorage.getItem("dark-mode") === "true") document.body.classList.add("dark-mode");

// Initial Load
window.onload = () => {
    loadProducts();
    updateCart();
};