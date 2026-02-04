/**
 * Products Dashboard - Main JavaScript
 * Fetches and displays products from Platzi Fake API
 */

// API Configuration
const API_URL = 'https://api.escuelajs.co/api/v1/products';

// DOM Elements
const loadingSpinner = document.getElementById('loadingSpinner');
const errorMessage = document.getElementById('errorMessage');
const errorText = document.getElementById('errorText');
const totalProductsElement = document.getElementById('totalProducts');
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearch');
const searchResults = document.getElementById('searchResults');
const resultCount = document.getElementById('resultCount');
const noResults = document.getElementById('noResults');

// Pagination elements
const paginationContainer = document.getElementById('paginationContainer');
const itemsPerPageSelect = document.getElementById('itemsPerPage');
const showingFromElement = document.getElementById('showingFrom');
const showingToElement = document.getElementById('showingTo');
const totalItemsElement = document.getElementById('totalItems');
const pageNumbersContainer = document.getElementById('pageNumbers');
const firstPageBtn = document.getElementById('firstPage');
const prevPageBtn = document.getElementById('prevPage');
const nextPageBtn = document.getElementById('nextPage');
const lastPageBtn = document.getElementById('lastPage');

// Sorting elements
const activeSortIndicator = document.getElementById('activeSortIndicator');
const activeSortText = document.getElementById('activeSortText');
const resetSortBtn = document.getElementById('resetSort');

// Store all products for filtering
let allProducts = [];
let filteredProducts = []; // Products after search filter
let currentPage = 1;
let itemsPerPage = 10;
let currentSort = null; // { type: 'title-asc' | 'title-desc' | 'price-asc' | 'price-desc', label: string }

/**
 * Fetch products from API
 */
async function fetchProducts() {
    try {
        showLoading();
        hideError();

        console.log('🔄 Fetching products from API...');
        const response = await fetch(API_URL);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const products = await response.json();
        console.log(`✅ Fetched ${products.length} products`);
        
        if (!products || products.length === 0) {
            throw new Error('Không có sản phẩm nào được tìm thấy');
        }
        
        // Store products globally for search
        allProducts = products;
        filteredProducts = products; // Initially show all products
        
        // Debug: Check first product's images
        if (products.length > 0) {
            console.log('🖼️ Sample product images:', {
                id: products[0].id,
                title: products[0].title,
                images: products[0].images,
                validImages: products[0].images.filter(img => isValidImageUrl(img))
            });
        }
        
        // Render with pagination
        renderPaginatedProducts();
        updateProductCount(products.length);
        hideLoading();
        
    } catch (error) {
        console.error('❌ Error fetching products:', error);
        showError(error.message);
        hideLoading();
    }
}

/**
 * Display products in table
 */
function displayProducts(products) {
    const tableBody = document.getElementById('productsTableBody');
    const noResults = document.getElementById('noResults');
    
    if (products.length === 0) {
        tableBody.innerHTML = '';
        noResults.classList.remove('d-none');
        return;
    }
    
    noResults.classList.add('d-none');
    
    tableBody.innerHTML = products.map((product, index) => {
        // Get first valid image or placeholder
        const validImages = product.images
            .filter(img => img && img.trim() !== '')
            .filter(img => isValidImageUrl(img));
        
        const imageUrl = validImages.length > 0 
            ? proxyImageUrl(validImages[0]) 
            : `https://picsum.photos/seed/${product.id}/80/80`;
        
        // Escape HTML for tooltip
        const fullDescription = escapeHtml(product.description);
        
        return `
            <tr data-product-id="${product.id}" 
                onclick="openProductModal(${JSON.stringify(product).replace(/"/g, '&quot;')})"
                class="cursor-pointer"
                data-bs-toggle="tooltip"
                data-bs-placement="top"
                data-bs-html="true"
                title="<div class='text-start'><strong>Mô tả:</strong><br>${fullDescription}</div>">
                <td>
                    <span class="fw-bold text-slate-400">#${product.id}</span>
                </td>
                <td>
                    <div class="product-info-cell">
                        <img src="${imageUrl}" alt="${escapeHtml(product.title)}" class="product-img-modern" 
                             onerror="this.src='https://picsum.photos/seed/${product.id}/80/80'">
                        <div>
                            <div class="product-name-modern">${escapeHtml(product.title)}</div>
                            <div class="text-muted small text-truncate" style="max-width: 300px;">${escapeHtml(product.description)}</div>
                        </div>
                    </div>
                </td>
                <td>
                    <span class="category-pill">${escapeHtml(product.category.name)}</span>
                </td>
                <td>
                    <div class="price-text">$${product.price.toLocaleString()}</div>
                </td>
                <td>
                    <div class="d-flex justify-content-center gap-2">
                        <button class="btn-action-icon" title="Xem chi tiết" onclick="event.stopPropagation(); openProductModal(${JSON.stringify(product).replace(/"/g, '&quot;')})">
                            <i data-lucide="eye" size="16"></i>
                        </button>
                        <button class="btn-action-icon" title="Chỉnh sửa" onclick="event.stopPropagation(); openProductModal(${JSON.stringify(product).replace(/"/g, '&quot;')}); setTimeout(() => document.getElementById('editBtn').click(), 500)">
                            <i data-lucide="edit-3" size="16"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    // Refresh Lucide Icons
    if (window.lucide) {
        lucide.createIcons();
    }
    
    // Initialize Bootstrap tooltips
    initializeTooltips();
}

/**
 * Initialize Bootstrap tooltips
 */
function initializeTooltips() {
    // Dispose old tooltips first
    const oldTooltips = document.querySelectorAll('[data-bs-toggle="tooltip"]');
    oldTooltips.forEach(element => {
        const tooltip = bootstrap.Tooltip.getInstance(element);
        if (tooltip) {
            tooltip.dispose();
        }
    });
    
    // Initialize new tooltips
    const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]');
    [...tooltipTriggerList].map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl, {
        trigger: 'hover',
        delay: { show: 300, hide: 100 }
    }));
}

/**
 * Validate if URL is a valid image URL
 */
function isValidImageUrl(url) {
    if (!url || typeof url !== 'string') {
        console.log('❌ Invalid URL (empty or not string):', url);
        return false;
    }
    
    // Check if it's a valid URL
    try {
        new URL(url);
    } catch {
        console.log('❌ Invalid URL (malformed):', url);
        return false;
    }
    
    // Check if URL ends with common image extensions or contains image hosting domains
    const imageExtensions = /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)(\?.*)?$/i;
    const imageHosts = [
        'imgur.com', 
        'i.imgur.com', 
        'via.placeholder.com', 
        'picsum.photos', 
        'unsplash.com',
        'pngtree.com',
        'pravatar.cc'
    ];
    
    // Must have image extension OR be from trusted image host
    const hasImageExtension = imageExtensions.test(url);
    const isTrustedHost = imageHosts.some(host => url.includes(host));
    
    // For pravatar.cc and similar, check if it's a direct image URL (not just domain)
    if (url.includes('pravatar.cc')) {
        const isValid = url.length > 20;
        console.log(`${isValid ? '✅' : '❌'} pravatar.cc URL:`, url, `(length: ${url.length})`);
        return isValid;
    }
    
    const isValid = hasImageExtension || isTrustedHost;
    if (!isValid) {
        console.log('❌ URL rejected (no extension and not trusted host):', url);
    }
    
    return isValid;
}

/**
 * Proxy image URL through weserv.nl to bypass CORS and 403 errors
 */
function proxyImageUrl(url) {
    if (!url) return url;
    
    // Use images.weserv.nl proxy for imgur and other blocked sources
    // This bypasses CORS and hotlinking restrictions
    return `https://images.weserv.nl/?url=${encodeURIComponent(url)}&w=400&h=250&fit=cover&output=webp`;
}

/**
 * Update product count in header
 */
function updateProductCount(count) {
    totalProductsElement.textContent = count;
    // Re-initialize Lucide for the newly updated element if it has icons (though this one doesn't)
}

/**
 * Show loading spinner
 */
function showLoading() {
    loadingSpinner.classList.remove('d-none');
    const tableBody = document.getElementById('productsTableBody');
    if (tableBody) {
        tableBody.innerHTML = '';
    }
}

/**
 * Hide loading spinner
 */
function hideLoading() {
    loadingSpinner.classList.add('d-none');
}

/**
 * Show error message
 */
function showError(message) {
    errorText.textContent = message;
    errorMessage.classList.remove('d-none');
}

/**
 * Hide error message
 */
function hideError() {
    errorMessage.classList.add('d-none');
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Search products by title
 */
function searchProducts(query) {
    const searchTerm = query.toLowerCase().trim();
    
    if (!searchTerm) {
        // Show all products if search is empty
        filteredProducts = [...allProducts];
        searchResults.classList.add('d-none');
        clearSearchBtn.classList.add('d-none');
    } else {
        // Filter products by title
        filteredProducts = allProducts.filter(product => 
            product.title.toLowerCase().includes(searchTerm)
        );
        
        // Update result count
        resultCount.textContent = filteredProducts.length;
        searchResults.classList.remove('d-none');
        clearSearchBtn.classList.remove('d-none');
        
        console.log(`🔍 Search: "${query}" - Found ${filteredProducts.length} products`);
    }
    
    // Apply current sort if exists
    if (currentSort) {
        applySorting(currentSort.type, false);
    }
    
    // Reset to first page when searching
    currentPage = 1;
    renderPaginatedProducts();
}

/**
 * Clear search
 */
function clearSearch() {
    searchInput.value = '';
    searchProducts('');
    searchInput.focus();
}

/**
 * Sort products
 */
function sortProducts(sortType) {
    const sortLabels = {
        'title-asc': 'Tên: A → Z',
        'title-desc': 'Tên: Z → A',
        'price-asc': 'Giá: Thấp → Cao',
        'price-desc': 'Giá: Cao → Thấp'
    };
    
    currentSort = {
        type: sortType,
        label: sortLabels[sortType]
    };
    
    applySorting(sortType, true);
}

/**
 * Apply sorting to filtered products
 */
function applySorting(sortType, resetPage = true) {
    switch (sortType) {
        case 'title-asc':
            filteredProducts.sort((a, b) => a.title.localeCompare(b.title));
            break;
        case 'title-desc':
            filteredProducts.sort((a, b) => b.title.localeCompare(a.title));
            break;
        case 'price-asc':
            filteredProducts.sort((a, b) => a.price - b.price);
            break;
        case 'price-desc':
            filteredProducts.sort((a, b) => b.price - a.price);
            break;
    }
    
    // Update UI
    updateSortIndicator();
    
    // Reset to first page when sorting
    if (resetPage) {
        currentPage = 1;
    }
    
    renderPaginatedProducts();
    
    console.log(`🔀 Sorted by: ${currentSort.label}`);
}

/**
 * Reset sorting to default
 */
function resetSorting() {
    currentSort = null;
    
    // Re-apply search to get original order
    searchProducts(searchInput.value);
    
    // Hide sort indicator
    activeSortIndicator.classList.add('d-none');
    
    console.log('🔄 Reset to default order');
}

/**
 * Update sort indicator
 */
function updateSortIndicator() {
    if (currentSort) {
        activeSortText.textContent = currentSort.label;
        activeSortIndicator.classList.remove('d-none');
        if (window.lucide) lucide.createIcons();
    } else {
        activeSortIndicator.classList.add('d-none');
    }
}

/**
 * Initialize sorting event listeners
 */
function initSorting() {
    // Sort dropdown items
    document.querySelectorAll('[data-sort]').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const sortType = e.currentTarget.getAttribute('data-sort');
            sortProducts(sortType);
        });
    });
    
    // Reset sort button
    resetSortBtn.addEventListener('click', resetSorting);
}

/**
 * Convert products to CSV format
 */
function convertToCSV(products) {
    if (products.length === 0) {
        return '';
    }
    
    // CSV Headers
    const headers = ['ID', 'Title', 'Price', 'Category', 'Description'];
    
    // CSV Rows
    const rows = products.map(product => {
        return [
            product.id,
            `"${product.title.replace(/"/g, '""')}"`, // Escape quotes
            product.price,
            `"${product.category.name.replace(/"/g, '""')}"`,
            `"${product.description.replace(/"/g, '""').replace(/\n/g, ' ')}"` // Remove newlines
        ].join(',');
    });
    
    // Combine headers and rows
    return [headers.join(','), ...rows].join('\n');
}

/**
 * Download CSV file
 */
function downloadCSV(csvContent, filename) {
    // Add UTF-8 BOM for Excel compatibility
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    
    // Create download link
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up
    URL.revokeObjectURL(url);
}

/**
 * Export current view to CSV
 */
function exportToCSV() {
    if (filteredProducts.length === 0) {
        alert('Không có dữ liệu để export!');
        return;
    }
    
    // Generate CSV content
    const csvContent = convertToCSV(filteredProducts);
    
    // Generate filename with timestamp
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    const filename = `products_export_${timestamp}.csv`;
    
    // Download file
    downloadCSV(csvContent, filename);
    
    console.log(`📥 Exported ${filteredProducts.length} products to ${filename}`);
    
    // Show success message (optional)
    showExportSuccess(filteredProducts.length);
}

/**
 * Show export success message
 */
function showExportSuccess(count) {
    // Create temporary success message
    const message = document.createElement('div');
    message.className = 'alert alert-success export-success-message';
    message.innerHTML = `
        <div class="d-flex align-items-center gap-2">
            <i data-lucide="check-circle" size="18"></i>
            <div><strong>Export thành công!</strong> Đã xuất ${count} sản phẩm ra file CSV.</div>
        </div>
    `;
    
    // Insert at top of main content
    const main = document.querySelector('.content-area');
    main.insertBefore(message, main.firstChild);
    
    if (window.lucide) lucide.createIcons();
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        message.style.opacity = '0';
        setTimeout(() => message.remove(), 300);
    }, 3000);
}

/**
 * Initialize export functionality
 */
function initExport() {
    const exportBtn = document.getElementById('exportCsvBtn');
    exportBtn.addEventListener('click', exportToCSV);
}

// ===== PRODUCT DETAIL MODAL =====

let currentProduct = null;
let productModal = null;

/**
 * Open product detail modal
 */
function openProductModal(product) {
    currentProduct = product;
    
    // Get modal instance
    const modalElement = document.getElementById('productDetailModal');
    productModal = new bootstrap.Modal(modalElement);
    
    // Populate modal with product data
    populateModalData(product);
    
    // Show modal
    productModal.show();
}

/**
 * Populate modal with product data
 */
function populateModalData(product) {
    // Populate images carousel
    const carouselInner = document.getElementById('modalCarouselInner');
    const validImages = product.images
        .filter(img => img && img.trim() !== '')
        .filter(img => isValidImageUrl(img));
    
    const images = validImages.length > 0 ? validImages.map(img => proxyImageUrl(img)) : [
        `https://picsum.photos/seed/modal-${product.id}/800/400`
    ];
    
    carouselInner.innerHTML = images.map((img, i) => `
        <div class="carousel-item ${i === 0 ? 'active' : ''}">
            <img src="${img}" alt="${escapeHtml(product.title)}" class="d-block w-100">
        </div>
    `).join('');
    
    // Populate view mode
    document.getElementById('modalProductId').textContent = product.id;
    document.getElementById('modalProductTitle').textContent = product.title;
    document.getElementById('modalProductPrice').textContent = `$${product.price.toLocaleString()}`;
    document.getElementById('modalProductCategory').textContent = product.category.name;
    document.getElementById('modalProductDescription').textContent = product.description;
    
    // Populate edit mode
    document.getElementById('editProductId').value = product.id;
    document.getElementById('editProductTitle').value = product.title;
    document.getElementById('editProductPrice').value = product.price;
    document.getElementById('editProductDescription').value = product.description;
    
    // Reset to view mode
    showViewMode();
}

/**
 * Show view mode
 */
function showViewMode() {
    document.getElementById('viewMode').classList.remove('d-none');
    document.getElementById('editMode').classList.add('d-none');
    document.getElementById('viewModeButtons').classList.remove('d-none');
    document.getElementById('editModeButtons').classList.add('d-none');
}

/**
 * Show edit mode
 */
function showEditMode() {
    document.getElementById('viewMode').classList.add('d-none');
    document.getElementById('editMode').classList.remove('d-none');
    document.getElementById('viewModeButtons').classList.add('d-none');
    document.getElementById('editModeButtons').classList.remove('d-none');
}

/**
 * Cancel edit and return to view mode
 */
function cancelEdit() {
    // Restore original values
    populateModalData(currentProduct);
    showViewMode();
}

/**
 * Save product changes via API
 */
async function saveProductChanges() {
    const productId = document.getElementById('editProductId').value;
    const title = document.getElementById('editProductTitle').value.trim();
    const price = parseFloat(document.getElementById('editProductPrice').value);
    const description = document.getElementById('editProductDescription').value.trim();
    
    // Validation
    if (!title) {
        alert('Vui lòng nhập tên sản phẩm!');
        return;
    }
    
    if (!price || price <= 0) {
        alert('Vui lòng nhập giá hợp lệ!');
        return;
    }
    
    // Show loading
    const saveBtn = document.getElementById('saveBtn');
    const originalText = saveBtn.innerHTML;
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Đang lưu...';
    
    try {
        // API PUT request
        const response = await fetch(`${API_URL}/${productId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                title: title,
                price: price,
                description: description
            })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const updatedProduct = await response.json();
        
        console.log('✅ Product updated successfully:', updatedProduct);
        
        // Update current product
        currentProduct.title = updatedProduct.title;
        currentProduct.price = updatedProduct.price;
        currentProduct.description = updatedProduct.description;
        
        // Update in allProducts array
        const productIndex = allProducts.findIndex(p => p.id === parseInt(productId));
        if (productIndex !== -1) {
            allProducts[productIndex].title = updatedProduct.title;
            allProducts[productIndex].price = updatedProduct.price;
            allProducts[productIndex].description = updatedProduct.description;
        }
        
        // Update in filteredProducts array
        const filteredIndex = filteredProducts.findIndex(p => p.id === parseInt(productId));
        if (filteredIndex !== -1) {
            filteredProducts[filteredIndex].title = updatedProduct.title;
            filteredProducts[filteredIndex].price = updatedProduct.price;
            filteredProducts[filteredIndex].description = updatedProduct.description;
        }
        
        // Refresh display
        renderPaginatedProducts();
        
        // Update modal view
        populateModalData(currentProduct);
        showViewMode();
        
        // Show success message
        showUpdateSuccess();
        
    } catch (error) {
        console.error('❌ Error updating product:', error);
        alert('Lỗi khi cập nhật sản phẩm: ' + error.message);
    } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalText;
    }
}

/**
 * Show update success message
 */
function showUpdateSuccess() {
    const message = document.createElement('div');
    message.className = 'alert alert-success export-success-message';
    message.innerHTML = `
        <div class="d-flex align-items-center gap-2">
            <i data-lucide="check-circle" size="18"></i>
            <div><strong>Cập nhật thành công!</strong> Sản phẩm đã được cập nhật.</div>
        </div>
    `;
    
    document.body.appendChild(message);
    if (window.lucide) lucide.createIcons();
    
    setTimeout(() => {
        message.style.opacity = '0';
        setTimeout(() => message.remove(), 300);
    }, 3000);
}

/**
 * Initialize modal event listeners
 */
function initModal() {
    // Edit button
    document.getElementById('editBtn').addEventListener('click', showEditMode);
    
    // Cancel edit button
    document.getElementById('cancelEditBtn').addEventListener('click', cancelEdit);
    
    // Save button
    document.getElementById('saveBtn').addEventListener('click', saveProductChanges);
}

// ===== CREATE PRODUCT MODAL =====

let createProductModal = null;

/**
 * Open create product modal
 */
function openCreateProductModal() {
    // Get modal instance
    const modalElement = document.getElementById('createProductModal');
    createProductModal = new bootstrap.Modal(modalElement);
    
    // Reset form
    resetCreateProductForm();
    
    // Show modal
    createProductModal.show();
}

/**
 * Reset create product form
 */
function resetCreateProductForm() {
    document.getElementById('createProductForm').reset();
}

/**
 * Create new product via API
 */
async function createNewProduct() {
    // Get form values
    const title = document.getElementById('newProductTitle').value.trim();
    const price = parseFloat(document.getElementById('newProductPrice').value);
    const description = document.getElementById('newProductDescription').value.trim();
    const categoryId = parseInt(document.getElementById('newProductCategoryId').value);
    const imagesText = document.getElementById('newProductImages').value.trim();
    
    // Validation
    if (!title) {
        alert('Vui lòng nhập tên sản phẩm!');
        return;
    }
    
    if (!price || price <= 0) {
        alert('Vui lòng nhập giá hợp lệ!');
        return;
    }
    
    if (!description) {
        alert('Vui lòng nhập mô tả!');
        return;
    }
    
    if (!categoryId) {
        alert('Vui lòng chọn danh mục!');
        return;
    }
    
    if (!imagesText) {
        alert('Vui lòng nhập ít nhất 1 URL ảnh!');
        return;
    }
    
    // Parse images (split by newline)
    const images = imagesText.split('\n')
        .map(url => url.trim())
        .filter(url => url.length > 0);
    
    if (images.length === 0) {
        alert('Vui lòng nhập ít nhất 1 URL ảnh hợp lệ!');
        return;
    }
    
    // Show loading
    const submitBtn = document.getElementById('createProductSubmitBtn');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Đang tạo...';
    
    try {
        // API POST request
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                title: title,
                price: price,
                description: description,
                categoryId: categoryId,
                images: images
            })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const newProduct = await response.json();
        
        console.log('✅ Product created successfully:', newProduct);
        
        // Add to allProducts array (at beginning)
        allProducts.unshift(newProduct);
        
        // Re-apply search/filter
        if (searchInput.value.trim()) {
            searchProducts(searchInput.value);
        } else {
            filteredProducts = [...allProducts];
            if (currentSort) {
                applySorting(currentSort.type, false);
            }
        }
        
        // Reset to first page and refresh
        currentPage = 1;
        renderPaginatedProducts();
        updateProductCount(allProducts.length);
        
        // Close modal
        createProductModal.hide();
        
        // Reset form
        resetCreateProductForm();
        
        // Show success message
        showCreateSuccess(newProduct);
        
    } catch (error) {
        console.error('❌ Error creating product:', error);
        alert('Lỗi khi tạo sản phẩm: ' + error.message);
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

/**
 * Show create success message
 */
function showCreateSuccess(product) {
    const message = document.createElement('div');
    message.className = 'alert alert-success export-success-message';
    message.innerHTML = `
        <div class="d-flex align-items-center gap-2">
            <i data-lucide="check-circle" size="18"></i>
            <div><strong>Tạo thành công!</strong> Sản phẩm "${escapeHtml(product.title)}" đã được tạo.</div>
        </div>
    `;
    
    document.body.appendChild(message);
    if (window.lucide) lucide.createIcons();
    
    setTimeout(() => {
        message.style.opacity = '0';
        setTimeout(() => message.remove(), 300);
    }, 3000);
}

/**
 * Initialize create product functionality
 */
function initCreateProduct() {
    // Create button
    document.getElementById('createProductBtn').addEventListener('click', openCreateProductModal);
    
    // Submit button
    document.getElementById('createProductSubmitBtn').addEventListener('click', createNewProduct);
}

/**
 * Calculate total pages
 */
function getTotalPages() {
    return Math.ceil(filteredProducts.length / itemsPerPage);
}

/**
 * Get products for current page
 */
function getPageProducts() {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredProducts.slice(startIndex, endIndex);
}

/**
 * Render products for current page
 */
function renderPaginatedProducts() {
    const pageProducts = getPageProducts();
    displayProducts(pageProducts);
    updatePaginationUI();
    
    // Scroll to top smoothly
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Update pagination UI
 */
function updatePaginationUI() {
    const totalPages = getTotalPages();
    const startIndex = (currentPage - 1) * itemsPerPage + 1;
    const endIndex = Math.min(currentPage * itemsPerPage, filteredProducts.length);
    
    // Show/hide pagination
    if (filteredProducts.length > itemsPerPage) {
        paginationContainer.classList.remove('d-none');
    } else {
        paginationContainer.classList.add('d-none');
        return;
    }
    
    // Update page info
    totalItemsElement.textContent = filteredProducts.length;
    showingFromElement.textContent = startIndex;
    showingToElement.textContent = endIndex;
    
    // Update navigation buttons
    if (firstPageBtn) firstPageBtn.disabled = (currentPage === 1);
    if (prevPageBtn) prevPageBtn.disabled = (currentPage === 1);
    if (nextPageBtn) nextPageBtn.disabled = (currentPage === totalPages);
    if (lastPageBtn) lastPageBtn.disabled = (currentPage === totalPages);
    
    // Render page numbers
    renderPageNumbers(totalPages);
}

/**
 * Render page number buttons
 */
function renderPageNumbers(totalPages) {
    pageNumbersContainer.innerHTML = '';
    
    // Show max 5 page numbers
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, startPage + 4);
    
    if (endPage - startPage < 4) {
        startPage = Math.max(1, endPage - 4);
    }
    
    for (let i = startPage; i <= endPage; i++) {
        const button = document.createElement('button');
        button.className = `page-btn ${i === currentPage ? 'active' : ''}`;
        button.textContent = i;
        button.addEventListener('click', () => goToPage(i));
        pageNumbersContainer.appendChild(button);
    }
}

/**
 * Navigate to specific page
 */
function goToPage(page) {
    const totalPages = getTotalPages();
    if (page < 1 || page > totalPages) return;
    
    currentPage = page;
    renderPaginatedProducts();
}

/**
 * Navigate to first page
 */
function goToFirstPage() {
    goToPage(1);
}

/**
 * Navigate to previous page
 */
function goToPrevPage() {
    goToPage(currentPage - 1);
}

/**
 * Navigate to next page
 */
function goToNextPage() {
    goToPage(currentPage + 1);
}

/**
 * Navigate to last page
 */
function goToLastPage() {
    goToPage(getTotalPages());
}

/**
 * Change items per page
 */
function changeItemsPerPage(value) {
    itemsPerPage = parseInt(value);
    currentPage = 1; // Reset to first page
    renderPaginatedProducts();
}

/**
 * Initialize pagination event listeners
 */
function initPagination() {
    // Items per page selector
    itemsPerPageSelect.addEventListener('change', (e) => {
        changeItemsPerPage(e.target.value);
    });
    
    // Navigation buttons
    if (firstPageBtn) firstPageBtn.addEventListener('click', goToFirstPage);
    if (prevPageBtn) prevPageBtn.addEventListener('click', goToPrevPage);
    if (nextPageBtn) nextPageBtn.addEventListener('click', goToNextPage);
    if (lastPageBtn) lastPageBtn.addEventListener('click', goToLastPage);
}

/**
 * Initialize search event listeners
 */
function initSearch() {
    // Real-time search on input change
    searchInput.addEventListener('input', (e) => {
        searchProducts(e.target.value);
    });
    
    // Clear search button
    clearSearchBtn.addEventListener('click', clearSearch);
    
    // Clear on Escape key
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            clearSearch();
        }
    });
}

/**
 * Initialize the application
 */
function init() {
    console.log('🚀 Products Dashboard initialized');
    fetchProducts();
    initSearch();
    initPagination();
    initSorting();
    initExport();
    initModal();
    initCreateProduct();
}

// Start the application when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
