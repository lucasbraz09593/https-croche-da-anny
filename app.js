const STORAGE_KEY = "croche-da-anny-products";
const ADMIN_EMAIL = "admin@crochedaanny.com";
const ADMIN_PASSWORD = "croche123";

const starterProducts = [
  {
    id: "bolsa-aurora",
    name: "Bolsa Aurora",
    category: "Bolsas",
    price: 149.9,
    description: "Leve, charmosa e feita para acompanhar seus dias.",
    image:
      "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=82",
    badge: "Feito à mão",
  },
  {
    id: "porta-copos-flor",
    name: "Porta-copos Flor",
    category: "Decoração",
    price: 38,
    description: "Um toque delicado de cor para a sua mesa.",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=82",
    badge: "Peça única",
  },
  {
    id: "faixa-luna",
    name: "Faixa Luna",
    category: "Acessórios",
    price: 52,
    description: "Confortável, versátil e feita com fio macio.",
    image:
      "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=82",
    badge: "Feito à mão",
  },
];

const productGrid = document.querySelector("#product-grid");
const productCount = document.querySelector("#product-count");
const emptyState = document.querySelector("#empty-state");
const adminDialog = document.querySelector("#admin-dialog");
const adminContent = document.querySelector("#admin-content");
const toast = document.querySelector("#toast");
let activeFilter = "Todos";
let products = loadProducts();
let toastTimeout;

function loadProducts() {
  try {
    const savedProducts = localStorage.getItem(STORAGE_KEY);
    if (savedProducts === null) {
      return [...starterProducts];
    }

    const parsedProducts = JSON.parse(savedProducts);
    return Array.isArray(parsedProducts) ? parsedProducts : [...starterProducts];
  } catch (error) {
    console.error("Não foi possível carregar os produtos salvos.", error);
    return [...starterProducts];
  }
}

function saveProducts() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
    return true;
  } catch (error) {
    console.error("Não foi possível salvar os produtos.", error);
    showToast(
      "Não foi possível salvar. Remova algumas fotos ou use imagens menores para liberar espaço.",
    );
    return false;
  }
}

function formatPrice(price) {
  return Number(price).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function renderProducts() {
  const visibleProducts =
    activeFilter === "Todos"
      ? products
      : products.filter((product) => product.category === activeFilter);

  productGrid.replaceChildren(
    ...visibleProducts.map((product) => {
      const card = document.createElement("article");
      card.className = "product-card";

      const imageWrapper = document.createElement("div");
      imageWrapper.className = "product-image";

      const image = document.createElement("img");
      image.src = product.image;
      image.alt = product.name;
      image.loading = "lazy";
      imageWrapper.append(image);

      if (product.badge) {
        const badge = document.createElement("span");
        badge.className = "product-badge";
        badge.textContent = product.badge;
        imageWrapper.append(badge);
      }

      const info = document.createElement("div");
      info.className = "product-info";
      const details = document.createElement("div");
      const name = document.createElement("h3");
      name.textContent = product.name;
      const category = document.createElement("span");
      category.className = "product-category";
      category.textContent = product.category;
      details.append(name, category);

      const price = document.createElement("span");
      price.className = "product-price";
      price.textContent = formatPrice(product.price);
      info.append(details, price);

      const description = document.createElement("p");
      description.className = "product-description";
      description.textContent = product.description || "";
      card.append(imageWrapper, info, description);
      return card;
    }),
  );

  productCount.textContent = `${visibleProducts.length} ${
    visibleProducts.length === 1 ? "peça" : "peças"
  }`;
  emptyState.hidden = visibleProducts.length > 0;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 3500);
}

function showLogin() {
  adminContent.innerHTML = `
    <h2 id="admin-title">Olá, artesã!</h2>
    <p class="admin-intro">Entre para cuidar das peças da sua vitrine.</p>
    <form class="login-form" id="login-form">
      <label class="field">
        E-mail
        <input name="email" type="email" autocomplete="username" required />
      </label>
      <label class="field">
        Senha
        <input name="password" type="password" autocomplete="current-password" required />
      </label>
      <p class="login-error" id="login-error" role="alert" hidden>
        E-mail ou senha incorretos. Tente novamente.
      </p>
      <button class="login-submit" type="submit">Entrar na área administrativa</button>
    </form>
    <p class="demo-hint">
      Acesso de demonstração: <strong>admin@crochedaanny.com</strong> /
      <strong>croche123</strong>
    </p>
    <p class="storage-note">
      Esta demonstração salva as peças apenas neste navegador. Para proteger
      informações e administrar a loja em outros dispositivos, conecte um
      serviço de autenticação e banco de dados.
    </p>
  `;

  adminContent.querySelector("#login-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email")).trim();
    const password = String(formData.get("password"));

    if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
      adminContent.querySelector("#login-error").hidden = false;
      return;
    }

    sessionStorage.setItem("croche-da-anny-admin", "true");
    showAdminPanel();
  });
}

function showAdminPanel() {
  adminContent.innerHTML = `
    <div class="admin-heading">
      <div>
        <h2 id="admin-title">Sua vitrine</h2>
        <p class="admin-intro">Adicione uma nova criação à coleção.</p>
      </div>
      <button class="logout-button" id="logout-button" type="button">Sair</button>
    </div>
    <form class="product-form" id="product-form">
      <label class="field">
        Nome da peça
        <input name="name" maxlength="70" placeholder="Ex.: Bolsa Aurora" required />
      </label>
      <div class="form-row">
        <label class="field">
          Categoria
          <select name="category" required>
            <option value="Acessórios">Acessórios</option>
            <option value="Decoração">Decoração</option>
            <option value="Bolsas">Bolsas</option>
          </select>
        </label>
        <label class="field">
          Preço (R$)
          <input name="price" type="number" min="0.01" step="0.01" placeholder="89,90" required />
        </label>
      </div>
      <label class="field">
        Descrição
        <textarea name="description" maxlength="180" placeholder="Conte um pouquinho sobre a peça."></textarea>
      </label>
      <label class="field">
        Foto do produto
        <input name="image" type="file" accept="image/*" />
        <span class="field-hint">Escolha uma foto do seu dispositivo. Também pode cadastrar sem foto.</span>
      </label>
      <button class="save-product" type="submit">Adicionar à vitrine</button>
    </form>
    <div class="admin-products" id="admin-products"></div>
    <p class="storage-note">
      Seus produtos ficam salvos somente neste navegador. Fotos são reduzidas
      para economizar espaço.
    </p>
  `;

  adminContent.querySelector("#logout-button").addEventListener("click", () => {
    sessionStorage.removeItem("croche-da-anny-admin");
    showLogin();
  });

  adminContent.querySelector("#product-form").addEventListener("submit", addProduct);
  renderAdminProducts();
}

function renderAdminProducts() {
  const list = adminContent.querySelector("#admin-products");
  if (!list) return;

  const heading = document.createElement("h3");
  heading.textContent = `Peças cadastradas (${products.length})`;
  list.replaceChildren(heading);

  products.forEach((product) => {
    const row = document.createElement("div");
    row.className = "admin-product-row";

    const image = document.createElement("img");
    image.src = product.image;
    image.alt = "";

    const meta = document.createElement("div");
    meta.className = "admin-product-meta";
    const name = document.createElement("strong");
    name.textContent = product.name;
    const price = document.createElement("span");
    price.textContent = formatPrice(product.price);
    meta.append(name, price);

    const removeButton = document.createElement("button");
    removeButton.className = "delete-product";
    removeButton.type = "button";
    removeButton.textContent = "Remover";
    removeButton.setAttribute("aria-label", `Remover ${product.name}`);
    removeButton.addEventListener("click", () => removeProduct(product.id));

    row.append(image, meta, removeButton);
    list.append(row);
  });
}

async function addProduct(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  const file = formData.get("image");
  let image = "";

  if (file instanceof File && file.size > 0) {
    if (!file.type.startsWith("image/")) {
      showToast("Escolha um arquivo de imagem válido.");
      return;
    }

    try {
      image = await resizeImage(file);
    } catch (error) {
      console.error("Não foi possível processar a foto escolhida.", error);
      showToast("Não foi possível abrir essa foto. Tente outro arquivo.");
      return;
    }
  }

  const newProduct = {
    id: `produto-${Date.now()}`,
    name: String(formData.get("name")).trim(),
    category: String(formData.get("category")),
    price: Number(formData.get("price")),
    description: String(formData.get("description")).trim(),
    image:
      image ||
      "https://images.unsplash.com/photo-1604881988758-f76ad2f7aac1?auto=format&fit=crop&w=900&q=82",
    badge: "Feito à mão",
  };

  if (!newProduct.name || !Number.isFinite(newProduct.price) || newProduct.price <= 0) {
    showToast("Confira o nome e o preço antes de salvar.");
    return;
  }

  products = [newProduct, ...products];
  if (!saveProducts()) {
    products = products.filter((product) => product.id !== newProduct.id);
    return;
  }

  activeFilter = "Todos";
  document.querySelectorAll(".filter-chip").forEach((chip) => {
    chip.classList.toggle("is-active", chip.dataset.filter === "Todos");
  });
  renderProducts();
  renderAdminProducts();
  form.reset();
  showToast("Peça adicionada à sua vitrine!");
}

function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Falha ao ler a imagem."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Arquivo de imagem inválido."));
      image.onload = () => {
        const maxDimension = 1000;
        const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Não foi possível preparar a imagem."));
          return;
        }

        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function removeProduct(id) {
  const removedProduct = products.find((product) => product.id === id);
  if (!removedProduct) return;

  products = products.filter((product) => product.id !== id);
  if (!saveProducts()) {
    products = [removedProduct, ...products];
    return;
  }

  renderProducts();
  renderAdminProducts();
  showToast("Peça removida da vitrine.");
}

document.querySelector("#filter-list").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-filter]");
  if (!button) return;

  activeFilter = button.dataset.filter;
  document.querySelectorAll(".filter-chip").forEach((chip) => {
    chip.classList.toggle("is-active", chip === button);
  });
  renderProducts();
});

document.querySelector("#admin-trigger").addEventListener("click", () => {
  if (sessionStorage.getItem("croche-da-anny-admin") === "true") {
    showAdminPanel();
  } else {
    showLogin();
  }
  adminDialog.showModal();
});

document.querySelector("#close-admin").addEventListener("click", () => {
  adminDialog.close();
});

adminDialog.addEventListener("click", (event) => {
  if (event.target === adminDialog) {
    adminDialog.close();
  }
});

document.querySelector("#current-year").textContent = String(new Date().getFullYear());
renderProducts();
