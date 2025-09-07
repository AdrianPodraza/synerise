(function () {
  "use strict";

  function initCart() {
    try {
      const cartData = localStorage.getItem("cart");
      if (!cartData) {
        localStorage.setItem("cart", JSON.stringify({ items: [], total: 0 }));
      } else {
        const cart = JSON.parse(cartData);
        if (!cart.items || !Array.isArray(cart.items)) {
          localStorage.setItem("cart", JSON.stringify({ items: [], total: 0 }));
        }
      }
    } catch (e) {
      console.error("Błąd inicjalizacji koszyka:", e);
      localStorage.setItem("cart", JSON.stringify({ items: [], total: 0 }));
    }
  }

  function getCart() {
    try {
      const cartData = localStorage.getItem("cart");
      const cart = JSON.parse(cartData);

      if (!cartData) return { items: [], total: 0 };
      if (!cart.items || !Array.isArray(cart.items))
        return { items: [], total: 0 };

      cart.items = cart.items.filter(
        (item) => item && item.id && item.name && typeof item.price === "number"
      );

      cart.total = cart.items.reduce((sum, item) => {
        const itemTotal = (item.price || 0) * (item.quantity || 1);
        item.total = itemTotal;
        return sum + itemTotal;
      }, 0);
      return cart;
    } catch (e) {
      console.error("Błąd pobierania koszyka:", e);
      return { items: [], total: 0 };
    }
  }

  function saveCart(cart) {
    try {
      if (!cart.items || !Array.isArray(cart.items)) cart.items = [];

      cart.items = cart.items.filter(
        (item) => item && item.id && item.name && typeof item.price === "number"
      );

      cart.total = cart.items.reduce((sum, item) => {
        const itemTotal = (item.price || 0) * (item.quantity || 1);
        item.total = itemTotal;
        return sum + itemTotal;
      }, 0);

      localStorage.setItem("cart", JSON.stringify(cart));
    } catch (e) {
      console.error("Błąd zapisywania koszyka:", e);
    }
  }

  function updateCartPanel() {
    const cart = getCart();
    const panel = document.getElementById("cart-panel");
    if (!panel) return;

    panel.innerHTML = "";

    if (cart.items.length === 0) {
      panel.innerHTML = "<p>Koszyk jest pusty</p>";
      return;
    }

    cart.items.forEach((item, index) => {
      const row = document.createElement("div");
      row.style.cssText = "display:flex;align-items:center;margin-bottom:10px;";

      row.innerHTML = `
        <img src="${item.imageUrl}" alt="${item.name}" 
             style="width:40px;height:40px;object-fit:cover;margin-right:10px;border-radius:5px;">
        <div style="flex:1;">
          <div style="font-weight:bold;font-size:14px;">${item.name}</div>
          <div style="font-size:12px;color:#555;">${item.price.toFixed(
            2
          )} zł</div>
          <div style="display:flex;align-items:center;margin-top:4px;">
            <button data-action="decrease" data-index="${index}" style="padding:2px 6px;">-</button>
            <span style="margin:0 6px;">${item.quantity}</span>
            <button data-action="increase" data-index="${index}" style="padding:2px 6px;">+</button>
          </div>
        </div>
        <div style="text-align:right;">
          <div><b>${item.total.toFixed(2)} zł</b></div>
          <button data-action="remove" data-index="${index}"  onMouseOver="this.style.backgroundColor='#FF7276'" onMouseOut="this.style.backgroundColor='red'"
                  style="background:red;color:white;border:none;padding:2px 6px ;
                         border-radius:4px;cursor:pointer;">❌</button>
        </div>
      `;

      panel.appendChild(row);
    });

    const summary = document.createElement("div");
    summary.style.cssText =
      "margin-top:10px;font-weight:bold;text-align:right;";
    summary.textContent = `Razem: ${cart.total.toFixed(2)} zł`;
    panel.appendChild(summary);

    panel.querySelectorAll("button[data-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-action");
        const idx = parseInt(btn.getAttribute("data-index"));
        handleCartAction(action, idx);
      });
    });
  }

  function ensureCartPanelExists() {
    let panel = document.getElementById("cart-panel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "cart-panel";
      panel.style.cssText = `
        position: fixed ;
        bottom: 80px ;
        right: 20px ;
        width: 320px ;
        max-height: 400px ;
        background: white ;
        border: 1px solid #ccc ;
        border-radius: 10px ;
        box-shadow: 0 4px 10px rgba(0,0,0,0.3) ;
        overflow-y: auto ;
        padding: 10px ;
        display: none ;
        z-index: 10000 ;
        font-family: Arial, sans-serif ;
      `;
      document.body.appendChild(panel);
    }
    updateCartPanel();
  }

  function handleCartAction(action, index) {
    const cart = getCart();
    if (!cart.items[index]) return;

    if (action === "increase") {
      cart.items[index].quantity += 1;
    } else if (action === "decrease") {
      if (cart.items[index].quantity <= 1) return;
      cart.items[index].quantity -= 1;
    } else if (action === "remove") {
      cart.items.splice(index, 1);
    }

    saveCart(cart);
    updateCartIndicator();
    updateCartPanel();
  }
  function extractProductInfo() {
    const selectors = {
      name: [
        "h1.product-title",
        "h1.product-name",
        'h1[itemprop="name"]',
        ".product-details h1",
        "#productTitle",
        ".product-name",
        "h1",
      ],
      price: [
        ".price",
        ".munh_8",
        ".a-price",
        ".product-price",
        '[itemprop="price"]',
        ".current-price",
        ".price-value",
        ".final-price",
        ".sales .value",
        ".money",
        ".x-price-primary",
      ],
      image: [
        "#landingImage",
        "img.product-image",
        'img[itemprop="image"]',
        ".product-image img",
        "#main-image",
        ".gallery img",
        "img.main-image",
        'meta[property="og:image"]',
      ],
    };

    const product = {
      name: "Nieznany produkt",
      price: 0,
      imageUrl: "",
      pageUrl: window.location.href,
      id: window.location.pathname,
    };

    function findFirst(selectorList, extractor) {
      for (let selector of selectorList) {
        const el = document.querySelector(selector);
        if (!el) continue;

        const result = extractor(el);
        if (result !== null && result !== undefined && result !== "") {
          return result;
        }
      }
      return null;
    }

    product.name =
      findFirst(selectors.name, (el) =>
        el.textContent ? el.textContent.trim().substring(0, 50) : null
      ) || product.name;

    product.price =
      findFirst(selectors.price, (el) => {
        let raw =
          el.tagName.toLowerCase() === "meta"
            ? el.getAttribute("content")
            : el.innerText;
        if (!raw) return null;

        const cleaned = raw.replace(/[^\d.,]/g, "");
        const price = parseFloat(cleaned.replace(",", "."));
        return isNaN(price) ? null : price;
      }) || product.price;

    product.imageUrl =
      findFirst(selectors.image, (el) => {
        if (el.tagName.toLowerCase() === "meta")
          return el.getAttribute("content");
        if (el.tagName.toLowerCase() === "img") return el.src;
      }) || product.imageUrl;

    return product;
  }

  function addToCart(product) {
    const cart = getCart();
    const existingIndex = cart.items.findIndex(
      (item) => item.id === product.id
    );

    if (existingIndex !== -1) {
      cart.items[existingIndex].quantity += 1;
      cart.items[existingIndex].total =
        cart.items[existingIndex].quantity * cart.items[existingIndex].price;
    } else {
      cart.items.push({
        ...product,
        quantity: 1,
        total: product.price,
      });
    }

    cart.total = cart.items.reduce((sum, item) => sum + (item.total || 0), 0);
    saveCart(cart);

    showNotification(`Dodano "${product.name}" do koszyka!`);
    updateCartIndicator();
    updateCartPanel();

    return cart;
  }

  function ensureUIExists() {
    let toggleButton = document.getElementById("cart-toggle");
    if (!toggleButton) {
      toggleButton = document.createElement("button");
      toggleButton.id = "cart-toggle";
      toggleButton.textContent = "🛒";
      toggleButton.style.cssText = `
        position: fixed ;
        bottom: 20px ;
        right: 20px ;
        background: #333 ;
        color: white ;
        border: none ;
        border-radius: 50% ;
        width: 50px ;
        height: 50px ;
        font-size: 20px ;
        cursor: pointer ;
        z-index: 10001 ;
        display: flex ;
        align-items: center ;
        justify-content: center ;
      `;

      const badge = document.createElement("span");
      badge.id = "cart-indicator";
      badge.style.cssText = `
        position: absolute ;
        top: -5px ;
        right: -5px ;
        background: red ;
        color: white ;
        font-size: 12px ;
        border-radius: 50% ;
        min-width: 18px ;
        height: 18px ;
        display: none ;
        justify-content: center ;
        align-items: center ;
      `;
      toggleButton.appendChild(badge);

      toggleButton.addEventListener("click", () => {
        const panel = document.getElementById("cart-panel");
        if (!panel) return;
        panel.style.display = panel.style.display === "none" ? "block" : "none";
      });

      document.body.appendChild(toggleButton);
    }
    updateCartIndicator();
  }

  function updateCartIndicator() {
    const cart = getCart();
    const badge = document.getElementById("cart-indicator");
    if (!badge) return;
    const count = cart.items.length;
    if (count > 0) {
      badge.textContent = count;
      badge.style.display = "flex";
    } else {
      badge.style.display = "none";
    }
  }

  function showNotification(message) {
    const existingNotification = document.getElementById("cart-notification");
    if (existingNotification) {
      document.body.removeChild(existingNotification);
    }

    const notification = document.createElement("div");
    notification.id = "cart-notification";
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed ;
      top: 20px ;
      right: 20px ;
      background: #4CAF50 ;
      color: white ;
      padding: 15px 20px ;
      border-radius: 5px ;
      z-index: 10002 ;
      font-family: Arial, sans-serif ;
      box-shadow: 0 4px 10px rgba(0,0,0,0.3) ;
      max-width: 300px ;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
      if (document.body.contains(notification)) {
        document.body.removeChild(notification);
      }
    }, 3000);
  }

  function addCurrentProductToCart() {
    initCart();
    const product = extractProductInfo();
    console.log(product);
    addToCart(product);
    ensureUIExists();
    ensureCartPanelExists();
    console.log(`Dodano produkt: ${product.name} do koszyka.`);
  }

  addCurrentProductToCart();
})();
