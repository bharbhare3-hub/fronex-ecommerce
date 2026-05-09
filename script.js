/**
 * Fronex - Main Application Script
 */
window.onerror = function() {
    const splash = document.getElementById('splash-screen');
    if (splash) splash.style.display = 'none';
};

// ==========================================================================
// Mock Data (Multi-Category)
// ==========================================================================
const baseCategories = ["fashion", "electronics", "home", "beauty", "toys", "sports", "books", "automotive", "computers", "groceries"];
const products = [];
let productIdCounter = 1;

baseCategories.forEach(cat => {
    for(let i=0; i<55; i++) {
        const id = productIdCounter++;
        products.push({
            id: id,
            name: `Premium ${cat.charAt(0).toUpperCase() + cat.slice(1)} Item ${i+1} - Limited Edition`,
            price: Math.floor(Math.random() * 5000) + 99,
            category: cat,
            rating: (Math.random() * 1.5 + 3.5).toFixed(1),
            reviewCount: Math.floor(Math.random() * 5000) + 100,
            image: `https://picsum.photos/seed/${cat}-${id}/600/800`,
            description: `This high-performance ${cat} product is designed for durability and style. Crafted with premium materials, it offers exceptional reliability for daily use. Whether you are at home or on the go, this item provides the perfect balance of function and elegance. Featuring state-of-the-art technology and a user-friendly interface, it's the ideal choice for modern consumers.`,
            features: [
                `Premium quality material for long-lasting use`,
                `Sleek and modern design suitable for all ages`,
                `Highly efficient performance with low maintenance`,
                `Available in multiple sizes and color variations`,
                `1-year manufacturer warranty included`
            ],
            gallery: [
                `https://picsum.photos/seed/${cat}-${id}/600/800`,
                `https://picsum.photos/seed/${cat}-${id + 1000}/600/800`,
                `https://picsum.photos/seed/${cat}-${id + 2000}/600/800`,
                `https://picsum.photos/seed/${cat}-${id + 3000}/600/800`,
                `https://picsum.photos/seed/${cat}-${id + 4000}/600/800`
            ],
            reviews: [
                { user: "Rahul S.", rating: 5, date: "April 10, 2026", comment: "Absolutely worth the price! The quality is top-notch." },
                { user: "Anita P.", rating: 4, date: "March 22, 2026", comment: "Great product, but delivery took a day longer than expected." },
                { user: "Vikram K.", rating: 5, date: "February 15, 2026", comment: "Using it for a month now. No complaints at all. Highly recommend!" }
            ]
        });
    }
});

// Load any custom admin-added products
const customProducts = JSON.parse(localStorage.getItem('fronex_custom_products')) || [];
if (customProducts.length > 0) {
    products.push(...customProducts);
}

window.changeMainImage = function(src, element) {
    document.getElementById('main-product-image').src = src;
    document.querySelectorAll('.gallery-thumb').forEach(t => t.classList.remove('active'));
    element.classList.add('active');
};

// Dynamically extract categories for sidebar
const categories = [...new Set(products.map(p => p.category))].sort();

// ==========================================================================
// State Management
// ==========================================================================
let state = {
    cart: JSON.parse(localStorage.getItem('fronex_cart')) || [],
    wishlist: JSON.parse(localStorage.getItem('fronex_wishlist')) || [],
    user: JSON.parse(localStorage.getItem('fronex_user')) || null,
    accounts: JSON.parse(localStorage.getItem('fronex_accounts')) || [
        {
            name: "Saurabh",
            email: "bharbhare3@gmail.com",
            password: "Saurabh@8546",
            phone: "Not provided",
            address: "Not provided"
        }
    ],
    orders: JSON.parse(localStorage.getItem('fronex_orders')) || []
};

function saveState() {
    localStorage.setItem('fronex_cart', JSON.stringify(state.cart));
    localStorage.setItem('fronex_wishlist', JSON.stringify(state.wishlist));
    localStorage.setItem('fronex_user', JSON.stringify(state.user));
    localStorage.setItem('fronex_accounts', JSON.stringify(state.accounts));
    localStorage.setItem('fronex_orders', JSON.stringify(state.orders));
    updateBadges();
}

// Cart Actions
function addToCart(productId, quantity = 1) {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const existingItem = state.cart.find(item => item.id === productId);
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        state.cart.push({ ...product, quantity });
    }
    
    saveState();
    showToast(`Added ${product.name} to cart`);
    
    // If currently on cart page, re-render
    if (window.location.hash === '#cart') renderCart();
}

function updateCartQuantity(productId, quantity) {
    const item = state.cart.find(item => item.id === productId);
    if (item) {
        item.quantity = parseInt(quantity);
        if (item.quantity <= 0) {
            removeFromCart(productId);
        } else {
            saveState();
            if (window.location.hash === '#cart') renderCart();
        }
    }
}

function removeFromCart(productId) {
    state.cart = state.cart.filter(item => item.id !== productId);
    saveState();
    showToast('Item removed from cart');
    if (window.location.hash === '#cart') renderCart();
}

function getCartTotal() {
    return state.cart.reduce((total, item) => total + (item.price * item.quantity), 0);
}

// Wishlist Actions
function toggleWishlist(productId) {
    const index = state.wishlist.indexOf(productId);
    if (index > -1) {
        state.wishlist.splice(index, 1);
        showToast('Removed from wishlist');
    } else {
        state.wishlist.push(productId);
        showToast('Added to wishlist');
    }
    saveState();
    
    // Update active state of button if on product details or shop
    const btn = document.querySelector(`.wishlist-btn[data-id="${productId}"]`);
    if (btn) btn.classList.toggle('active');
}

// ==========================================================================
// DOM Elements & Event Listeners
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    // Set Current Year
    const yearEl = document.getElementById('current-year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    // Splash Screen Sequence - MUST BE ROBUST
    const splashScreen = document.getElementById('splash-screen');
    
    // Fallback: Start App after 1.5s regardless of splash state
    const startApp = () => {
        if (window.appInitialized) return;
        window.appInitialized = true;
        
        console.log("Fronex: Initializing application logic...");
        updateBadges();
        handleRoute();
        setupGlobalListeners();
        window.addEventListener('hashchange', handleRoute);
    };

    if (splashScreen) {
        setTimeout(() => {
            splashScreen.style.opacity = '0';
            setTimeout(() => {
                splashScreen.style.display = 'none';
                startApp();
            }, 600);
        }, 1500);
    } else {
        startApp();
    }
});

function updateBadges() {
    document.getElementById('cart-badge').textContent = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('wishlist-badge').textContent = state.wishlist.length;
}

function setupGlobalListeners() {
    // Search Overlay
    const searchTrigger = document.querySelector('.search-trigger');
    const searchOverlay = document.getElementById('search-overlay');
    const closeSearch = document.getElementById('close-search');
    const searchForm = document.getElementById('global-search-form');
    const searchInput = document.getElementById('global-search-input');

    searchTrigger.addEventListener('click', (e) => {
        e.preventDefault();
        searchOverlay.classList.add('active');
        searchInput.focus();
    });

    closeSearch.addEventListener('click', () => {
        searchOverlay.classList.remove('active');
    });

    searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const query = searchInput.value.trim();
        searchOverlay.classList.remove('active');
        window.location.hash = `#shop?search=${encodeURIComponent(query)}`;
    });

    // Mobile Menu
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('nav-menu');
    const menuOverlay = document.getElementById('menu-overlay');

    function toggleMenu() {
        navMenu.classList.toggle('active');
        menuOverlay.classList.toggle('active');
    }

    hamburger.addEventListener('click', toggleMenu);
    menuOverlay.addEventListener('click', toggleMenu);

    // Close menu when clicking nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            if (navMenu.classList.contains('active')) toggleMenu();
        });
    });

    // Sticky Header Effect
    const header = document.querySelector('.header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.style.boxShadow = 'var(--shadow-sm)';
            header.style.backgroundColor = 'rgba(255, 255, 255, 0.98)';
        } else {
            header.style.boxShadow = 'none';
            header.style.backgroundColor = 'rgba(255, 255, 255, 0.95)';
        }
    });

    // Event Delegation for generated content
    document.getElementById('app-root').addEventListener('click', (e) => {
        // Add to cart from grid
        if (e.target.closest('.add-to-cart-btn')) {
            const btn = e.target.closest('.add-to-cart-btn');
            addToCart(parseInt(btn.dataset.id));
        }
        
        // Toggle wishlist from grid/details
        if (e.target.closest('.wishlist-btn')) {
            const btn = e.target.closest('.wishlist-btn');
            toggleWishlist(parseInt(btn.dataset.id));
        }

        // Product Details Navigation
        if (e.target.closest('.product-image') || e.target.closest('.product-title')) {
            const card = e.target.closest('.product-card');
            if (card) {
                window.location.hash = `#product/${card.dataset.id}`;
            }
        }
    });
}

// ==========================================================================
// Toast Notifications
// ==========================================================================
function showToast(message) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="fas fa-check-circle"></i> <span>${message}</span>`;
    
    container.appendChild(toast);
    
    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 10);
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ==========================================================================
// Router Engine
// ==========================================================================
function handleRoute() {
    let hash = window.location.hash.substring(1) || 'home';
    const appRoot = document.getElementById('app-root');
    
    // Mandatory Authentication Gate
    if (!state.user && hash !== 'auth') {
        window.location.hash = '#auth';
        return;
    }

    // Hide Header/Footer and clear margins on Auth Route
    if (hash === 'auth') {
        document.querySelector('.header').style.display = 'none';
        document.querySelector('.footer').style.display = 'none';
        appRoot.style.marginTop = '0';
    } else {
        document.querySelector('.header').style.display = 'flex';
        document.querySelector('.footer').style.display = 'block';
        appRoot.style.marginTop = '130px';
    }

    // Admin nav link visibility
    const navAdmin = document.getElementById('nav-admin');
    if (navAdmin) {
        navAdmin.style.display = (state.user && state.user.email === 'bharbhare3@gmail.com') ? 'block' : 'none';
    }

    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${hash.split('?')[0]}`) {
            link.classList.add('active');
        }
    });

    // Scroll to top on route change
    window.scrollTo(0, 0);

    // Simple fade transition
    appRoot.innerHTML = '<div class="loader-container"><div class="spinner"></div></div>';

    setTimeout(() => {
        try {
            // Parse Hash Routes
            if (hash === 'home') renderHome(appRoot);
            else if (hash.startsWith('shop')) {
                const urlParams = new URLSearchParams(hash.split('?')[1]);
                renderShop(appRoot, urlParams.get('category'), urlParams.get('search'), urlParams.get('sort'));
            }
            else if (hash.startsWith('product/')) {
                const id = parseInt(hash.split('/')[1]);
                renderProductDetails(appRoot, id);
            }
            else if (hash === 'cart') renderCart(appRoot);
            else if (hash === 'checkout') renderCheckout(appRoot);
            else if (hash === 'auth') renderAuth(appRoot);
            else if (hash === 'profile') renderProfile(appRoot);
            else if (hash === 'wishlist') renderWishlist(appRoot);
            else if (hash === 'contact') renderContact(appRoot);
            else if (hash === 'admin') renderAdmin(appRoot);
            else renderHome(appRoot); // Default
        } catch (error) {
            console.error('Routing Error:', error);
            appRoot.innerHTML = `<div class="container" style="padding: 5rem; text-align: center;"><h2>Something went wrong</h2><p>${error.message}</p><a href="#home" class="btn btn-primary">Return Home</a></div>`;
        }
    }, 300); // Simulate network delay
}

// ==========================================================================
// View Renderers
// ==========================================================================

// Helper to generate product card HTML
function createProductCard(product) {
    const isWishlisted = state.wishlist.includes(product.id);
    return `
        <div class="product-card fade-in" data-id="${product.id}">
            <div class="product-image">
                <img src="${product.image}" alt="${product.name}" loading="lazy">
                <div class="product-actions">
                    <button class="action-btn wishlist-btn ${isWishlisted ? 'active' : ''}" data-id="${product.id}" aria-label="Add to wishlist">
                        <i class="${isWishlisted ? 'fas' : 'far'} fa-heart"></i>
                    </button>
                    <button class="action-btn add-to-cart-btn" data-id="${product.id}" aria-label="Add to cart">
                        <i class="fas fa-shopping-bag"></i>
                    </button>
                </div>
            </div>
            <div class="product-info">
                <div class="product-category">${product.category}</div>
                <h3 class="product-title">${product.name}</h3>
                <div class="product-price">₹${product.price.toFixed(2)}</div>
                <div class="product-rating">
                    ${Array(Math.floor(product.rating)).fill('<i class="fas fa-star"></i>').join('')}
                    ${product.rating % 1 !== 0 ? '<i class="fas fa-star-half-alt"></i>' : ''}
                </div>
            </div>
        </div>
    `;
}

// 1. Home View
function renderHome(container) {
    // Filter out budget products (under ₹500)
    const budgetProducts = products.filter(p => p.price <= 500).sort((a, b) => a.price - b.price);
    
    const html = `
        <section class="container" style="padding-top: 2rem;">
            <div class="promo-banners">
                <div class="promo-banner">
                    <h3>Mega Electronics Sale</h3>
                    <p>Up to 50% off on top tech.</p>
                    <a href="#shop?category=electronics" class="btn btn-primary">Shop Tech</a>
                </div>
                <div class="promo-banner">
                    <h3>Trendy Fashion</h3>
                    <p>Refresh your wardrobe today.</p>
                    <a href="#shop?category=fashion" class="btn btn-outline-gold">Shop Styles</a>
                </div>
                <div class="promo-banner">
                    <h3>Home Essentials</h3>
                    <p>Upgrade your living space.</p>
                    <a href="#shop?category=home" class="btn btn-outline-gold">Shop Home</a>
                </div>
            </div>
        </section>

        <section class="container" style="padding: var(--spacing-sm) var(--spacing-sm) var(--spacing-xl);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                <h2 class="section-title" style="margin-bottom: 0;">Budget Friendly Deals</h2>
                <span style="background: var(--error); color: white; padding: 0.3rem 0.8rem; border-radius: 20px; font-weight: bold;">Starting from ₹99</span>
            </div>
            <div class="product-grid">
                ${budgetProducts.map(p => `
                    <div style="position: relative;">
                        <span class="price-badge">Great Value</span>
                        ${createProductCard(p)}
                    </div>
                `).join('')}
            </div>
            <div style="text-align: center; margin-top: 3rem;">
                <a href="#shop" class="btn btn-primary">Explore All Categories</a>
            </div>
        </section>
    `;
    container.innerHTML = html;
}

// 2. Shop View
function renderShop(container, category, searchQuery, sortType) {
    let filteredProducts = [...products];
    let title = "All Products";

    if (category) {
        filteredProducts = filteredProducts.filter(p => p.category === category);
        title = category.charAt(0).toUpperCase() + category.slice(1);
    }

    if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filteredProducts = filteredProducts.filter(p => 
            p.name.toLowerCase().includes(query) || p.description.toLowerCase().includes(query)
        );
        title = `Search Results for "${searchQuery}"`;
    }

    // Sorting Logic
    if (sortType === 'price-low') {
        filteredProducts.sort((a, b) => a.price - b.price);
    } else if (sortType === 'price-high') {
        filteredProducts.sort((a, b) => b.price - a.price);
    } else if (sortType === 'rating') {
        filteredProducts.sort((a, b) => b.rating - a.rating);
    }

    // Dynamic Category Filters HTML
    const categoryLinksHTML = categories.map(cat => 
        `<li><button onclick="window.location.hash='#shop?category=${cat}'" class="${category === cat ? 'active' : ''}" style="text-transform: capitalize;">${cat}</button></li>`
    ).join('');

    const html = `
        <div class="shop-header">
            <div class="container">
                <h1>${title}</h1>
                <p>Explore millions of products across all categories</p>
            </div>
        </div>
        <div class="container shop-container fade-in">
            <aside class="sidebar">
                <div class="filter-group">
                    <h3 class="filter-title">Categories</h3>
                    <ul class="filter-list">
                        <li><button onclick="window.location.hash='#shop'" class="${!category ? 'active' : ''}">All Products</button></li>
                        ${categoryLinksHTML}
                    </ul>
                </div>
            </aside>
            <main class="shop-content">
                <div class="shop-toolbar">
                    <span>Showing ${filteredProducts.length} results</span>
                    <div>
                        <select class="sort-select" id="sort-select">
                            <option value="featured" ${!sortType || sortType === 'featured' ? 'selected' : ''}>Sort by: Featured</option>
                            <option value="price-low" ${sortType === 'price-low' ? 'selected' : ''}>Price: Low to High</option>
                            <option value="price-high" ${sortType === 'price-high' ? 'selected' : ''}>Price: High to Low</option>
                            <option value="rating" ${sortType === 'rating' ? 'selected' : ''}>Avg. Customer Review</option>
                        </select>
                    </div>
                </div>
                ${filteredProducts.length > 0 
                    ? `<div class="product-grid">${filteredProducts.map(createProductCard).join('')}</div>`
                    : `<div style="text-align:center; padding: 3rem;"><h3>No products found.</h3><a href="#shop" class="btn btn-primary" style="margin-top:1rem;">Clear Filters</a></div>`
                }
            </main>
        </div>
    `;
    container.innerHTML = html;

    // Sorting Event Listener
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            const val = e.target.value;
            let currentHash = window.location.hash;
            
            // Reconstruct URL with new sort param
            const urlParams = new URLSearchParams(currentHash.split('?')[1] || '');
            urlParams.set('sort', val);
            window.location.hash = `#shop?${urlParams.toString()}`;
        });
    }
}

// 3. Product Details View (Amazon Style)
function renderProductDetails(container, id) {
    const product = products.find(p => p.id === id);
    if (!product) {
        container.innerHTML = `<div class="container" style="padding: 5rem; text-align: center;"><h2>Product not found</h2><a href="#shop" class="btn btn-primary">Back to Shop</a></div>`;
        return;
    }

    const isWishlisted = state.wishlist.includes(product.id);

    container.innerHTML = `
        <div class="container fade-in" style="padding-top: 1rem;">
            <!-- Breadcrumbs -->
            <nav style="padding: 10px 0; font-size: 0.85rem; color: #565959;">
                <a href="#home">Home</a> > <a href="#shop?category=${product.category}" style="text-transform:capitalize;">${product.category}</a> > ${product.name}
            </nav>

            <div class="product-details-grid" style="display: grid; grid-template-columns: 450px 1fr 250px; gap: 2rem; margin-top: 1rem; align-items: start;">
                
                <!-- Column 1: Gallery -->
                <div class="product-gallery" style="position: sticky; top: 150px;">
                    <div style="border: 1px solid #e7e7e7; padding: 1rem; margin-bottom: 1rem;">
                        <img src="${product.image}" alt="${product.name}" id="main-product-image" style="width: 100%; height: auto; object-fit: contain;">
                    </div>
                    <div class="gallery-thumbnails" style="display: flex; gap: 10px; overflow-x: auto;">
                        ${product.gallery.map((img, index) => `
                            <img src="${img}" alt="Thumb" class="gallery-thumb ${index === 0 ? 'active' : ''}" onclick="window.changeMainImage('${img}', this)" style="width: 50px; height: 50px; border: 1px solid #ddd; cursor: pointer;">
                        `).join('')}
                    </div>
                </div>

                <!-- Column 2: Info -->
                <div class="product-content">
                    <h1 style="font-size: 1.5rem; font-weight: 500; line-height: 1.3; margin-bottom: 0.5rem;">${product.name}</h1>
                    <div style="border-bottom: 1px solid #e7e7e7; padding-bottom: 1rem; margin-bottom: 1rem;">
                        <div style="display: flex; align-items: center; gap: 10px; color: var(--accent-gold);">
                            <span>${product.rating}</span>
                            <div>
                                ${Array(Math.floor(product.rating)).fill('<i class="fas fa-star"></i>').join('')}
                                ${product.rating % 1 !== 0 ? '<i class="fas fa-star-half-alt"></i>' : ''}
                            </div>
                            <a href="#reviews" style="color: #007185; font-size: 0.9rem;">${product.reviewCount} ratings</a>
                        </div>
                    </div>

                    <div style="margin-bottom: 1.5rem;">
                        <span style="font-size: 1.8rem; font-weight: 400;">₹${product.price.toFixed(2)}</span>
                    </div>

                    <div style="margin-bottom: 1.5rem;">
                        <h3 style="font-size: 1rem; margin-bottom: 0.5rem;">About this item</h3>
                        <ul style="padding-left: 1.2rem; line-height: 1.6; color: #0f1111;">
                            ${product.features.map(f => `<li style="margin-bottom: 0.3rem;">${f}</li>`).join('')}
                        </ul>
                    </div>

                    <div style="margin-bottom: 2rem;">
                        <h3 style="font-size: 1rem; margin-bottom: 0.5rem;">Product Description</h3>
                        <p style="line-height: 1.6; color: #333;">${product.description}</p>
                    </div>
                </div>

                <!-- Column 3: Buy Box -->
                <div class="buy-box" style="border: 1px solid #d5d9d9; border-radius: 8px; padding: 1.5rem; background: white;">
                    <div style="font-size: 1.5rem; font-weight: 400; margin-bottom: 0.5rem;">₹${product.price.toFixed(2)}</div>
                    <p style="color: #007600; font-weight: 500; margin-bottom: 1rem;">In Stock</p>
                    
                    <form id="detail-cart-form">
                        <div class="form-group" style="margin-bottom: 1rem;">
                            <label style="font-size: 0.85rem;">Quantity:</label>
                            <select id="detail-qty" style="width: 100%; padding: 5px; border-radius: 4px; border-color: #d5d9d9;">
                                ${[1,2,3,4,5,6,7,8,9,10].map(n => `<option value="${n}">${n}</option>`).join('')}
                            </select>
                        </div>
                        <button type="submit" class="btn btn-primary btn-full" style="background: #ffd814; border-color: #fcd200; color: #0f1111; margin-bottom: 0.8rem; border-radius: 20px;">Add to Cart</button>
                        <button type="button" class="btn btn-primary btn-full" style="background: #ffa41c; border-color: #ff8f00; color: #0f1111; border-radius: 20px;" onclick="window.location.hash='#checkout'">Buy Now</button>
                    </form>

                    <button class="btn btn-outline-gold btn-full wishlist-btn ${isWishlisted ? 'active' : ''}" data-id="${product.id}" style="margin-top: 1rem; border-radius: 20px;">
                        <i class="${isWishlisted ? 'fas' : 'far'} fa-heart"></i> Add to Wish List
                    </button>
                </div>
            </div>

            <!-- Customer Reviews Section -->
            <div id="reviews" style="margin-top: 4rem; border-top: 1px solid #e7e7e7; padding-top: 2rem;">
                <div style="display: grid; grid-template-columns: 300px 1fr; gap: 4rem;">
                    <div>
                        <h2 style="font-size: 1.4rem; margin-bottom: 1rem;">Customer Reviews</h2>
                        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 1rem;">
                            <div style="color: var(--accent-gold);">
                                <i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star-half-alt"></i>
                            </div>
                            <span style="font-weight: 600;">${product.rating} out of 5</span>
                        </div>
                        <p style="font-size: 0.9rem; color: #565959; margin-bottom: 1.5rem;">${product.reviewCount} global ratings</p>
                        
                        <!-- Star Breakdown (Visual Only) -->
                        ${[5,4,3,2,1].map(s => `
                            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px; font-size: 0.85rem;">
                                <span style="width: 40px; color: #007185;">${s} star</span>
                                <div style="flex-grow: 1; height: 16px; background: #f0f2f2; border: 1px solid #d5d9d9; border-radius: 4px;">
                                    <div style="width: ${s === 5 ? '70%' : s === 4 ? '20%' : '5%'}; height: 100%; background: #ffa41c; border-radius: 3px;"></div>
                                </div>
                                <span style="width: 30px; color: #007185; text-align: right;">${s === 5 ? '70%' : s === 4 ? '20%' : '5%'}</span>
                            </div>
                        `).join('')}
                    </div>

                    <div>
                        <h3 style="font-size: 1.2rem; margin-bottom: 1.5rem;">Top reviews from India</h3>
                        ${product.reviews.map(r => `
                            <div style="margin-bottom: 2rem; border-bottom: 1px solid #f0f2f2; padding-bottom: 1.5rem;">
                                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 0.5rem;">
                                    <div style="width: 34px; height: 34px; background: #d5d9d9; border-radius: 50%; display: flex; align-items: center; justify-content: center;"><i class="fas fa-user" style="color: white;"></i></div>
                                    <span style="font-size: 0.9rem;">${r.user}</span>
                                </div>
                                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 0.3rem;">
                                    <div style="color: var(--accent-gold); font-size: 0.8rem;">
                                        ${Array(r.rating).fill('<i class="fas fa-star"></i>').join('')}
                                    </div>
                                    <span style="font-weight: 700; font-size: 0.9rem;">Verified Purchase</span>
                                </div>
                                <p style="color: #565959; font-size: 0.85rem; margin-bottom: 0.8rem;">Reviewed on ${r.date}</p>
                                <p style="line-height: 1.5;">${r.comment}</p>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        </div>
    `;

    document.getElementById('detail-cart-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const qty = parseInt(document.getElementById('detail-qty').value);
        addToCart(product.id, qty);
    });
}

// 4. Cart View
function renderCart(container = document.getElementById('app-root')) {
    if (state.cart.length === 0) {
        container.innerHTML = `
            <div class="container cart-page fade-in" style="text-align: center; min-height: 40vh; display: flex; flex-direction: column; justify-content: center; align-items: center;">
                <i class="fas fa-shopping-bag" style="font-size: 4rem; color: var(--border-light); margin-bottom: 1rem;"></i>
                <h2>Your cart is empty</h2>
                <p style="margin: 1rem 0 2rem; color: var(--text-gray);">Looks like you haven't added anything yet.</p>
                <a href="#shop" class="btn btn-primary">Continue Shopping</a>
            </div>
        `;
        return;
    }

    const html = `
        <div class="container cart-page fade-in">
            <h1 class="section-title" style="text-align: left;">Shopping Cart</h1>
            <div class="cart-table-wrapper">
                <table class="cart-table">
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Price</th>
                            <th>Quantity</th>
                            <th>Total</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        ${state.cart.map(item => `
                            <tr>
                                <td>
                                    <div class="cart-item-info">
                                        <img src="${item.image}" alt="${item.name}">
                                        <div>
                                            <div class="cart-item-title">${item.name}</div>
                                            <div style="font-size: 0.85rem; color: var(--text-gray); text-transform: capitalize;">${item.category}</div>
                                        </div>
                                    </div>
                                </td>
                                <td>₹${item.price.toFixed(2)}</td>
                                <td>
                                    <div class="quantity-control" style="width: max-content;">
                                        <button type="button" class="quantity-btn update-qty" data-id="${item.id}" data-action="minus">-</button>
                                        <input type="number" class="quantity-input" value="${item.quantity}" readonly>
                                        <button type="button" class="quantity-btn update-qty" data-id="${item.id}" data-action="plus">+</button>
                                    </div>
                                </td>
                                <td style="font-weight: 600;">₹${(item.price * item.quantity).toFixed(2)}</td>
                                <td>
                                    <button class="remove-item" onclick="removeFromCart(${item.id})"><i class="fas fa-trash"></i></button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>

            <div class="cart-summary">
                <h3>Order Summary</h3>
                <div class="summary-row">
                    <span>Subtotal</span>
                    <span>₹${getCartTotal().toFixed(2)}</span>
                </div>
                <div class="summary-row">
                    <span>Shipping</span>
                    <span>Calculated at checkout</span>
                </div>
                <div class="summary-row summary-total">
                    <span>Total</span>
                    <span>₹${getCartTotal().toFixed(2)}</span>
                </div>
                <a href="#checkout" class="btn btn-primary btn-full" style="margin-top: 1.5rem;">Proceed to Checkout</a>
            </div>
        </div>
    `;
    container.innerHTML = html;

    // specific event listeners for cart
    container.querySelectorAll('.update-qty').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.id);
            const action = btn.dataset.action;
            const item = state.cart.find(i => i.id === id);
            if (action === 'minus') {
                updateCartQuantity(id, item.quantity - 1);
            } else {
                updateCartQuantity(id, item.quantity + 1);
            }
        });
    });
}

// 5. Checkout View (Amazon Style)
function renderCheckout(container) {
    if (state.cart.length === 0) {
        window.location.hash = '#cart';
        return;
    }

    const subtotal = getCartTotal();
    const shipping = subtotal > 15000 ? 0 : 150;
    const total = subtotal + shipping;

    const defaultName = state.user ? state.user.name : '';
    const defaultAddress = state.user ? state.user.address : '';
    const defaultPhone = state.user ? state.user.phone : '';

    container.innerHTML = `
        <div class="container fade-in" style="padding: 2rem 0;">
            <h1 style="font-size: 1.8rem; margin-bottom: 2rem; border-bottom: 1px solid #ddd; padding-bottom: 1rem;">Checkout</h1>
            
            <div style="display: grid; grid-template-columns: 1fr 350px; gap: 2rem; align-items: start;">
                <!-- Left: Delivery & Payment -->
                <div>
                    <!-- Section 1: Delivery Address -->
                    <div style="background: white; border: 1px solid #ddd; border-radius: 8px; padding: 1.5rem; margin-bottom: 1.5rem;">
                        <h3 style="margin-bottom: 1rem; display: flex; align-items: center; gap: 10px;">
                            <span style="background: #000; color: #fff; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; font-size: 0.9rem;">1</span>
                            Delivery Address
                        </h3>
                        <div id="checkout-address-view">
                            <p style="font-weight: 600; margin-bottom: 0.3rem;">${defaultName || 'Customer Name'}</p>
                            <p style="color: #333; line-height: 1.4;">${defaultAddress || 'No address provided.'}</p>
                            <p style="color: #333; margin-top: 0.5rem;">Phone: ${defaultPhone || 'Not provided'}</p>
                        </div>
                        <div style="margin-top: 1rem; border-top: 1px solid #eee; padding-top: 1rem;">
                            <p style="font-size: 0.85rem; color: var(--text-gray);">To update details, visit your <a href="#profile" style="color: #007185;">Profile</a>.</p>
                        </div>
                    </div>

                    <!-- Section 2: Payment Method -->
                    <div style="background: white; border: 1px solid #ddd; border-radius: 8px; padding: 1.5rem;">
                        <h3 style="margin-bottom: 1.5rem; display: flex; align-items: center; gap: 10px;">
                            <span style="background: #000; color: #fff; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; font-size: 0.9rem;">2</span>
                            Payment Method
                        </h3>

                        <div class="payment-selection-list">
                            <div style="border: 1px solid #ddd; border-radius: 8px; padding: 1rem; margin-bottom: 1rem;">
                                <label style="display: flex; gap: 12px; cursor: pointer;">
                                    <input type="radio" name="payment-method" value="card" checked onchange="window.togglePaymentDetails('card')">
                                    <strong>Credit or Debit Card</strong>
                                </label>
                                <div id="card-details-box" style="margin-top: 1rem; padding-left: 28px;">
                                    <input type="text" placeholder="Card Number" class="form-control" style="max-width: 300px; margin-bottom: 10px;">
                                    <div style="display: flex; gap: 10px;">
                                        <input type="text" placeholder="MM/YY" class="form-control" style="width: 100px;">
                                        <input type="password" placeholder="CVV" class="form-control" style="width: 80px;">
                                    </div>
                                </div>
                            </div>
                            <div style="border: 1px solid #ddd; border-radius: 8px; padding: 1rem; margin-bottom: 1rem;">
                                <label style="display: flex; gap: 12px; cursor: pointer;">
                                    <input type="radio" name="payment-method" value="phonepe" onchange="window.togglePaymentDetails('phonepe')">
                                    <strong>PhonePe / UPI</strong>
                                </label>
                                <div id="phonepe-details-box" style="display: none; margin-top: 1rem; padding-left: 28px;">
                                    <input type="text" placeholder="user@upi" class="form-control" style="max-width: 300px;">
                                </div>
                            </div>
                            <div style="border: 1px solid #ddd; border-radius: 8px; padding: 1rem; margin-bottom: 1rem;">
                                <label style="display: flex; gap: 12px; cursor: pointer;">
                                    <input type="radio" name="payment-method" value="gpay" onchange="window.togglePaymentDetails('gpay')">
                                    <strong>Google Pay (GPay)</strong>
                                </label>
                                <div id="gpay-details-box" style="display: none; margin-top: 1rem; padding-left: 28px;">
                                    <input type="text" placeholder="user@okaxis" class="form-control" style="max-width: 300px;">
                                </div>
                            </div>
                            <div style="border: 1px solid #ddd; border-radius: 8px; padding: 1rem;">
                                <label style="display: flex; gap: 12px; cursor: pointer;">
                                    <input type="radio" name="payment-method" value="cod" onchange="window.togglePaymentDetails('cod')">
                                    <strong>Cash on Delivery (COD)</strong>
                                </label>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Right: Summary -->
                <div style="position: sticky; top: 150px;">
                    <div style="background: white; border: 1px solid #ddd; border-radius: 8px; padding: 1.5rem;">
                        <button onclick="window.processOrder()" id="place-order-btn" class="btn btn-primary btn-full" style="background: #ffd814; border-color: #fcd200; color: #0f1111; margin-bottom: 1rem; border-radius: 20px; font-weight: 600;">Place Order</button>
                        <div style="border-top: 1px solid #eee; padding-top: 1rem;">
                            <div style="display: flex; justify-content: space-between; font-size: 0.85rem; margin-bottom: 0.5rem;">
                                <span>Items:</span><span>₹${subtotal.toFixed(2)}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; font-size: 0.85rem; margin-bottom: 0.5rem;">
                                <span>Shipping:</span><span>₹${shipping.toFixed(2)}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; font-size: 1.1rem; font-weight: 700; color: #B12704; border-top: 1px solid #eee; padding-top: 1rem; margin-top: 1rem;">
                                <span>Order Total:</span><span>₹${total.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    window.togglePaymentDetails = (method) => {
        document.getElementById('card-details-box').style.display = method === 'card' ? 'block' : 'none';
        document.getElementById('phonepe-details-box').style.display = method === 'phonepe' ? 'block' : 'none';
        document.getElementById('gpay-details-box').style.display = method === 'gpay' ? 'block' : 'none';
    };

    window.processOrder = () => {
        const btn = document.getElementById('place-order-btn');
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        btn.disabled = true;

        setTimeout(() => {
            const orderId = '#FRN-' + (Math.floor(Math.random() * 900000) + 100000);
            const newOrder = {
                id: orderId,
                date: new Date().toLocaleDateString(),
                user: state.user.email,
                total: getCartTotal() + (getCartTotal() > 15000 ? 0 : 150),
                items: [...state.cart]
            };
            state.orders.push(newOrder);
            state.cart = [];
            saveState();
            
            container.innerHTML = `
                <div class="container fade-in" style="padding: 80px 0; text-align: center;">
                    <div style="width: 70px; height: 70px; background: #f0fff4; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.5rem; color: #2ecc71; font-size: 2.5rem;">
                        <i class="fas fa-check"></i>
                    </div>
                    <h1>Order Placed Successfully!</h1>
                    <p style="margin: 1rem 0 2rem;">Order ID: ${orderId}<br>Your order has been saved to your local history.</p>
                    <a href="#home" class="btn btn-primary" style="border-radius: 20px; padding: 0.7rem 2rem;">Return to Shop</a>
                </div>
            `;
            showToast('Order confirmed!');
        }, 1500);
    };
}

// 6. Auth View (Login / Signup)
// 6. Profile View
function renderProfile(container) {
    if (!state.user) {
        window.location.hash = '#auth';
        return;
    }

    // Ensure state.user has default fields
    state.user.phone = state.user.phone || 'Not provided';
    state.user.address = state.user.address || 'Not provided';

    container.innerHTML = `
        <div class="container fade-in" style="max-width: 700px; margin: 4rem auto; background: white; padding: 3rem; border-radius: var(--border-radius); box-shadow: var(--shadow-md);">
            <div style="text-align: center; margin-bottom: 2.5rem;">
                <div style="width: 100px; height: 100px; background: var(--background); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem; font-size: 3.5rem; color: var(--accent-gold); border: 3px solid var(--accent-gold);">
                    <i class="fas fa-user-edit"></i>
                </div>
                <h2 style="font-family: var(--font-heading);">Account Settings</h2>
                <p style="color: var(--text-gray);">Update your personal information and delivery details</p>
            </div>

            <form id="profile-edit-form">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 1.5rem;">
                    <div class="form-group">
                        <label style="display: block; font-size: 0.85rem; font-weight: 600; color: var(--primary-black); margin-bottom: 0.5rem;">Full Name</label>
                        <input type="text" id="edit-name" class="form-control" value="${state.user.name}" required>
                    </div>
                    <div class="form-group">
                        <label style="display: block; font-size: 0.85rem; font-weight: 600; color: var(--primary-black); margin-bottom: 0.5rem;">Email Address</label>
                        <input type="email" class="form-control" value="${state.user.email}" disabled style="background: #f9f9f9; cursor: not-allowed;">
                        <small style="color: var(--text-gray); font-size: 0.75rem;">Email cannot be changed</small>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 1.5rem;">
                    <div class="form-group">
                        <label style="display: block; font-size: 0.85rem; font-weight: 600; color: var(--primary-black); margin-bottom: 0.5rem;">Phone Number</label>
                        <input type="tel" id="edit-phone" class="form-control" value="${state.user.phone}" placeholder="Enter phone number">
                    </div>
                    <div class="form-group">
                        <label style="display: block; font-size: 0.85rem; font-weight: 600; color: var(--primary-black); margin-bottom: 0.5rem;">Account Status</label>
                        <div style="padding: 0.6rem; background: rgba(46, 204, 113, 0.1); color: var(--success); border-radius: var(--border-radius-sm); font-weight: 600; font-size: 0.9rem; text-align: center;">
                            <i class="fas fa-check-circle"></i> Verified User
                        </div>
                    </div>
                </div>

                <div class="form-group" style="margin-bottom: 2rem;">
                    <label style="display: block; font-size: 0.85rem; font-weight: 600; color: var(--primary-black); margin-bottom: 0.5rem;">Shipping Address</label>
                    <textarea id="edit-address" class="form-control" rows="3" placeholder="Enter your full delivery address">${state.user.address}</textarea>
                </div>

                <div style="display: flex; gap: 1rem; border-top: 1px solid var(--border-light); padding-top: 2rem;">
                    <button type="submit" class="btn btn-primary" style="flex: 2;">Save Changes</button>
                    <button type="button" id="logout-btn" class="btn btn-secondary" style="flex: 1;">Logout</button>
                </div>
            </form>
            
            <div style="margin-top: 2rem; text-align: center;">
                <a onclick="window.location.hash='#auth'; window.showForgotPassword();" style="color: var(--text-gray); font-size: 0.9rem; cursor: pointer; text-decoration: underline;">Security: Need to change password?</a>
            </div>
        </div>
    `;

    // Handle Form Submission
    document.getElementById('profile-edit-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button[type="submit"]');
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
        btn.disabled = true;

        setTimeout(() => {
            state.user.name = document.getElementById('edit-name').value;
            state.user.phone = document.getElementById('edit-phone').value;
            state.user.address = document.getElementById('edit-address').value;
            
            saveState();
            showToast('Profile updated successfully!');
            btn.innerHTML = 'Save Changes';
            btn.disabled = false;
        }, 1000);
    });


    // Handle Logout
    document.getElementById('logout-btn').addEventListener('click', () => {
        state.user = null;
        saveState();
        showToast('Logged out successfully');
        window.location.hash = '#auth';
    });
}

function renderAuth(container) {
    if (state.user) {
        window.location.hash = '#home';
        return;
    }

    const html = `
        <div class="auth-container fade-in" style="max-width: 450px; margin: 4rem auto; background: var(--primary-white); padding: 2.5rem; border-radius: var(--border-radius); box-shadow: var(--shadow-md); border: 1px solid var(--border-light);">
            <div style="text-align: center; margin-bottom: 2rem;">
                <h1 class="logo">Fron<span style="color: var(--accent-gold);">ex</span></h1>
                <p style="color: var(--text-gray);">Please sign in to continue</p>
            </div>

            <div class="auth-tabs" id="auth-tabs-container" style="display: flex; border-bottom: 1px solid var(--border-light); margin-bottom: 2rem;">
                <button class="auth-tab active" id="tab-login" onclick="window.switchAuthTab('login')" style="flex: 1; padding: 1rem; background: none; border: none; border-bottom: 2px solid var(--accent-gold); font-size: 1.1rem; font-weight: 600; color: var(--accent-gold); cursor: pointer;">Login</button>
                <button class="auth-tab" id="tab-signup" onclick="window.switchAuthTab('signup')" style="flex: 1; padding: 1rem; background: none; border: none; border-bottom: 2px solid transparent; font-size: 1.1rem; font-weight: 600; color: var(--text-gray); cursor: pointer;">Sign Up</button>
            </div>
            
            <div id="auth-forms-wrapper">
                <form id="auth-form">
                    <div id="signup-fields" style="display: none;">
                        <div class="form-group" style="margin-bottom: 1rem;">
                            <label>Full Name</label>
                            <input type="text" id="auth-name" class="form-control" placeholder="John Doe">
                            <div class="error-message">Name is required.</div>
                        </div>
                    </div>
                    <div class="form-group" style="margin-bottom: 1rem;">
                        <label>Email Address</label>
                        <input type="email" id="auth-email" name="email" autocomplete="email" class="form-control" placeholder="you@example.com" required>
                        <div class="error-message">Valid email is required.</div>
                    </div>
                    <div class="form-group" style="margin-bottom: 1rem;">
                        <label>Password</label>
                        <input type="password" id="auth-password" name="password" autocomplete="current-password" class="form-control" placeholder="••••••••" required>
                        <div class="error-message" id="password-error">Password must be >8 chars with letters & numbers.</div>
                    </div>
                    
                    <div id="forgot-pass-link-wrapper" style="text-align: right; margin-bottom: 1.5rem;">
                        <a style="font-size: 0.85rem; color: var(--text-gray); cursor: pointer;" onclick="window.showForgotPassword()">Forgot Password?</a>
                    </div>
                    
                    <button type="submit" class="btn btn-primary btn-full" id="auth-submit-btn">Login</button>
                </form>
            </div>

            <!-- Forgot Password View -->
            <div id="forgot-password-wrapper" style="display: none;">
                <h3 style="margin-bottom: 0.5rem; text-align: center;">Reset Password</h3>
                <p style="font-size: 0.9rem; color: var(--text-gray); text-align: center; margin-bottom: 1.5rem;">Choose how to receive your reset link.</p>
                
                <div style="display: flex; gap: 1rem; margin-bottom: 1.5rem;">
                    <label id="rec-email-btn" style="flex: 1; text-align: center; padding: 0.5rem; border: 1px solid var(--accent-gold); border-radius: var(--border-radius-sm); cursor: pointer; background: rgba(212, 175, 55, 0.05);" onclick="window.setRecoveryMethod('email')">
                        Email
                    </label>
                    <label id="rec-phone-btn" style="flex: 1; text-align: center; padding: 0.5rem; border: 1px solid var(--border-light); border-radius: var(--border-radius-sm); cursor: pointer;" onclick="window.setRecoveryMethod('phone')">
                        Phone
                    </label>
                </div>

                <div class="form-group" style="margin-bottom: 1.5rem;">
                    <input type="text" id="recovery-input" class="form-control" placeholder="Enter your email address">
                </div>

                <button class="btn btn-primary btn-full" id="send-recovery-btn" onclick="window.sendRecovery()">Send Reset Link</button>
                <button class="btn btn-outline-gold btn-full" style="margin-top: 1rem;" onclick="window.hideForgotPassword()">Back to Login</button>
            </div>
        </div>
    `;
    container.innerHTML = html;

    let isLogin = true;
    let recoveryMethod = 'email';

    // Auto-fill remembered credentials
    let remembered = JSON.parse(localStorage.getItem('fronex_remember')) || null;
    if (remembered && remembered.email) {
        document.getElementById('auth-email').value = remembered.email;
        document.getElementById('auth-password').value = remembered.password;
    }

    window.switchAuthTab = (tab) => {
        isLogin = tab === 'login';
        
        // Tab UI
        const loginTab = document.getElementById('tab-login');
        const signupTab = document.getElementById('tab-signup');
        
        if (isLogin) {
            loginTab.style.color = 'var(--accent-gold)';
            loginTab.style.borderBottomColor = 'var(--accent-gold)';
            signupTab.style.color = 'var(--text-gray)';
            signupTab.style.borderBottomColor = 'transparent';
        } else {
            signupTab.style.color = 'var(--accent-gold)';
            signupTab.style.borderBottomColor = 'var(--accent-gold)';
            loginTab.style.color = 'var(--text-gray)';
            loginTab.style.borderBottomColor = 'transparent';
        }

        // Form Fields
        document.getElementById('signup-fields').style.display = isLogin ? 'none' : 'block';
        document.getElementById('auth-submit-btn').textContent = isLogin ? 'Login' : 'Sign Up';
        document.getElementById('forgot-pass-link-wrapper').style.display = isLogin ? 'block' : 'none';
        
        // Reset inputs
        container.querySelectorAll('.form-control').forEach(input => {
            input.value = '';
            input.classList.remove('error');
            const err = input.nextElementSibling;
            if (err && err.classList.contains('error-message')) err.style.display = 'none';
        });
    };

    window.showForgotPassword = () => {
        document.getElementById('auth-tabs-container').style.display = 'none';
        document.getElementById('auth-forms-wrapper').style.display = 'none';
        document.getElementById('forgot-password-wrapper').style.display = 'block';
    };

    window.hideForgotPassword = () => {
        document.getElementById('auth-tabs-container').style.display = 'flex';
        document.getElementById('auth-forms-wrapper').style.display = 'block';
        document.getElementById('forgot-password-wrapper').style.display = 'none';
    };

    window.setRecoveryMethod = (method) => {
        recoveryMethod = method;
        const emailBtn = document.getElementById('rec-email-btn');
        const phoneBtn = document.getElementById('rec-phone-btn');
        const input = document.getElementById('recovery-input');

        if (method === 'email') {
            emailBtn.style.borderColor = 'var(--accent-gold)';
            emailBtn.style.background = 'rgba(212, 175, 55, 0.05)';
            phoneBtn.style.borderColor = 'var(--border-light)';
            phoneBtn.style.background = 'transparent';
            input.placeholder = 'Enter your email address';
            input.type = 'email';
        } else {
            phoneBtn.style.borderColor = 'var(--accent-gold)';
            phoneBtn.style.background = 'rgba(212, 175, 55, 0.05)';
            emailBtn.style.borderColor = 'var(--border-light)';
            emailBtn.style.background = 'transparent';
            input.placeholder = 'Enter your 10-digit phone number';
            input.type = 'tel';
        }
    };

    window.sendRecovery = () => {
        const input = document.getElementById('recovery-input').value.trim();
        if (!input) {
            showToast('Please enter your details');
            return;
        }

        const btn = document.getElementById('send-recovery-btn');
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
        btn.disabled = true;

        setTimeout(() => {
            btn.innerHTML = 'Send Reset Link';
            btn.disabled = false;
            document.getElementById('recovery-input').value = '';
            showToast(recoveryMethod === 'email' ? 'Recovery email sent!' : 'OTP sent to phone!');
            setTimeout(window.hideForgotPassword, 1500);
        }, 1500);
    };

    const form = document.getElementById('auth-form');
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const emailInput = document.getElementById('auth-email');
        const passwordInput = document.getElementById('auth-password');
        let isValid = true;

        // Basic Email validation
        if (!/\S+@\S+\.\S+/.test(emailInput.value)) {
            emailInput.classList.add('error');
            emailInput.nextElementSibling.style.display = 'block';
            isValid = false;
        }

        // Strong Password Validation for Sign Up
        if (!isLogin) {
            const pass = passwordInput.value;
            // At least one special char, at least one digit, any length
            const strongRegex = /^(?=.*[!@#$%^&*(),.?":{}|<>])(?=.*\d).+$/;
            if (!strongRegex.test(pass)) {
                passwordInput.classList.add('error');
                const passErr = document.getElementById('password-error');
                passErr.innerHTML = 'Password must contain at least 1 special character and 1 digit.';
                passErr.style.display = 'block';
                isValid = false;
            }
            
            const nameInput = document.getElementById('auth-name');
            if (!nameInput.value.trim()) {
                nameInput.classList.add('error');
                nameInput.nextElementSibling.style.display = 'block';
                isValid = false;
            }
        }

        if (isValid) {
            const btn = document.getElementById('auth-submit-btn');
            const originalBtnText = btn.textContent;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Please wait...';
            btn.disabled = true;

            setTimeout(() => {
                const email = emailInput.value.toLowerCase();
                const password = passwordInput.value;

                if (isLogin) {
                    const account = state.accounts.find(a => a.email === email && a.password === password);
                    if (account) {
                        state.user = account;
                        localStorage.setItem('fronex_remember', JSON.stringify({ email, password }));
                        saveState();
                        showToast(`Welcome back, ${state.user.name}!`);
                        window.location.hash = '#home';
                    } else {
                        showToast('Invalid email or password!');
                        btn.innerHTML = originalBtnText;
                        btn.disabled = false;
                        passwordInput.classList.add('error');
                    }
                } else {
                    const existing = state.accounts.find(a => a.email === email);
                    if (existing) {
                        showToast('Account already exists!');
                        btn.innerHTML = originalBtnText;
                        btn.disabled = false;
                    } else {
                        const newUser = {
                            name: document.getElementById('auth-name').value,
                            email: email,
                            password: password,
                            phone: '',
                            address: ''
                        };
                        state.accounts.push(newUser);
                        state.user = newUser;
                        localStorage.setItem('fronex_remember', JSON.stringify({ email, password }));
                        saveState();
                        showToast('Account created!');
                        window.location.hash = '#home';
                    }
                }
            }, 1000);
        }
    });

    // Clear errors
    container.querySelectorAll('.form-control').forEach(input => {
        input.addEventListener('input', () => {
            input.classList.remove('error');
            const err = input.nextElementSibling;
            if (err && err.classList.contains('error-message')) err.style.display = 'none';
        });
    });
}

// 7. Contact View
function renderContact(container) {
    container.innerHTML = `
        <div class="container fade-in" style="padding: var(--spacing-lg) var(--spacing-sm);">
            <h1 class="section-title">Contact Us</h1>
            <div class="contact-container">
                <form id="contact-form">
                    <div class="form-group" style="margin-bottom: 1rem;">
                        <label for="contact-name">Name *</label>
                        <input type="text" id="contact-name" class="form-control" required>
                    </div>
                    <div class="form-group" style="margin-bottom: 1rem;">
                        <label for="contact-email">Email Address *</label>
                        <input type="email" id="contact-email" class="form-control" required>
                    </div>
                    <div class="form-group" style="margin-bottom: 1rem;">
                        <label for="contact-subject">Subject</label>
                        <input type="text" id="contact-subject" class="form-control">
                    </div>
                    <div class="form-group" style="margin-bottom: 1.5rem;">
                        <label for="contact-message">Message *</label>
                        <textarea id="contact-message" class="form-control" rows="5" required></textarea>
                    </div>
                    <button type="submit" class="btn btn-primary btn-full">Send Message</button>
                </form>
            </div>
        </div>
    `;

    document.getElementById('contact-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button');
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
        btn.disabled = true;

        setTimeout(() => {
            showToast('Message sent successfully! We will get back to you soon.');
            e.target.reset();
            btn.innerHTML = 'Send Message';
            btn.disabled = false;
        }, 1000);
    });
}

// 8. Admin View
function renderAdmin(container) {
    if (!state.user || state.user.email !== 'bharbhare3@gmail.com') {
        window.location.hash = '#home';
        return;
    }

    container.innerHTML = `
        <div class="container fade-in" style="padding: var(--spacing-lg) 0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                <h1 class="section-title" style="margin-bottom: 0;">Admin Dashboard</h1>
            </div>
            
            <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 2rem; align-items: start;">
                <!-- Add Product Form -->
                <div style="background: var(--primary-white); padding: 2rem; border-radius: var(--border-radius); box-shadow: var(--shadow-sm); border: 1px solid var(--border-light);">
                    <h2 style="font-size: 1.2rem; margin-bottom: 1.5rem; border-bottom: 1px solid var(--border-light); padding-bottom: 0.5rem;">Add New Product</h2>
                    <form id="admin-add-product-form">
                        <div class="form-group" style="margin-bottom: 1rem;">
                            <label>Product Name</label>
                            <input type="text" id="admin-prod-name" class="form-control" required>
                        </div>
                        <div class="form-group" style="margin-bottom: 1rem;">
                            <label>Category</label>
                            <select id="admin-prod-cat" class="form-control" required>
                                ${categories.map(c => `<option value="${c}">${c}</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group" style="margin-bottom: 1rem;">
                            <label>Price (₹)</label>
                            <input type="number" id="admin-prod-price" class="form-control" min="1" required>
                        </div>
                        <div class="form-group" style="margin-bottom: 1rem;">
                            <label>Image URL</label>
                            <input type="url" id="admin-prod-image" class="form-control" placeholder="https://..." required>
                        </div>
                        <button type="submit" class="btn btn-primary btn-full">Add Product to Shop</button>
                    </form>
                </div>

                <!-- Orders View -->
                <div style="background: var(--primary-white); padding: 2rem; border-radius: var(--border-radius); box-shadow: var(--shadow-sm); border: 1px solid var(--border-light);">
                    <h2 style="font-size: 1.2rem; margin-bottom: 1.5rem; border-bottom: 1px solid var(--border-light); padding-bottom: 0.5rem;">Recent Customer Orders</h2>
                    ${state.orders.length === 0 ? '<p>No orders found in local database.</p>' : `
                        <div style="overflow-x: auto;">
                            <table style="width: 100%; border-collapse: collapse; text-align: left;">
                                <thead>
                                    <tr style="border-bottom: 2px solid var(--border-light);">
                                        <th style="padding: 10px;">Order ID</th>
                                        <th style="padding: 10px;">Date</th>
                                        <th style="padding: 10px;">User Email</th>
                                        <th style="padding: 10px;">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${[...state.orders].reverse().map(o => `
                                        <tr style="border-bottom: 1px solid #f0f2f2;">
                                            <td style="padding: 10px; font-weight: bold; color: var(--accent-gold);">${o.id}</td>
                                            <td style="padding: 10px;">${o.date}</td>
                                            <td style="padding: 10px;">${o.user}</td>
                                            <td style="padding: 10px; font-weight: bold;">₹${o.total.toFixed(2)}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    `}
                </div>
            </div>
        </div>
    `;

    document.getElementById('admin-add-product-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button');
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding...';
        btn.disabled = true;

        setTimeout(() => {
            const newProduct = {
                id: Math.floor(Math.random() * 100000) + 5000,
                name: document.getElementById('admin-prod-name').value,
                category: document.getElementById('admin-prod-cat').value,
                price: parseFloat(document.getElementById('admin-prod-price').value),
                image: document.getElementById('admin-prod-image').value,
                rating: 5.0,
                reviewCount: 0,
                description: 'A new product added by the administrator.',
                features: ['Premium Quality', 'Newly Added'],
                gallery: [document.getElementById('admin-prod-image').value],
                reviews: []
            };

            // Save to custom products
            const customProducts = JSON.parse(localStorage.getItem('fronex_custom_products')) || [];
            customProducts.push(newProduct);
            localStorage.setItem('fronex_custom_products', JSON.stringify(customProducts));
            
            // Push to current session
            products.push(newProduct);

            showToast('Product added successfully!');
            e.target.reset();
            btn.innerHTML = 'Add Product to Shop';
            btn.disabled = false;
        }, 1000);
    });
}

// 9. Wishlist View
function renderWishlist(container) {
    if (state.wishlist.length === 0) {
        container.innerHTML = `
            <div class="container fade-in" style="padding: var(--spacing-xl) var(--spacing-sm); text-align: center; min-height: 50vh; display: flex; flex-direction: column; justify-content: center; align-items: center;">
                <div style="font-size: 4rem; color: var(--border-light); margin-bottom: 1rem;">
                    <i class="far fa-heart"></i>
                </div>
                <h2>Your Wishlist is Empty</h2>
                <p style="color: var(--text-gray); margin-bottom: 2rem;">Explore our shop and find something you love!</p>
                <a href="#shop" class="btn btn-primary" style="border-radius: 20px; padding: 0.7rem 2rem;">Start Shopping</a>
            </div>
        `;
        return;
    }

    const wishlistedProducts = products.filter(p => state.wishlist.includes(p.id));

    container.innerHTML = `
        <div class="container fade-in" style="padding: var(--spacing-lg) var(--spacing-sm);">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-light); padding-bottom: 1rem; margin-bottom: 2rem;">
                <h1 class="section-title" style="margin-bottom: 0;">Your Wishlist</h1>
                <span class="badge" style="background: var(--primary-navy); color: white; padding: 0.3rem 0.8rem; border-radius: 20px;">${wishlistedProducts.length} Items</span>
            </div>
            
            <div class="product-grid">
                ${wishlistedProducts.map(p => createProductCard(p)).join('')}
            </div>
        </div>
    `;
}
