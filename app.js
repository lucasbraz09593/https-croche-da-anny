const STORAGE_KEY = "croche-da-anny-products";
const ADMIN_EMAIL = "admin@crochedaanny.com";
const ADMIN_PASSWORD = "croche123";
const SUPABASE_URL = "";
const SUPABASE_ANON_KEY = "";
const SUPABASE_BUCKET = "product-images";
const SUPABASE_TABLE = "products";
const SUPABASE_SESSION_KEY = "croche-da-anny-supabase-session";
const supabaseEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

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
let supabaseSession = loadSupabaseSession();
let activeFilter = "Todos";
let products = supabaseEnabled ? [] : loadProducts();
let toastTimeout;

function loadSupabaseSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SUPABASE_SESSION_KEY) || "null");
  } catch (error) {
    console.error("Não foi possível carregar a sessão da artesã.", error);
    return null;
  }
}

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

async function supabaseRequest(path, { method = "GET", body, headers = {} } = {}) {
  if (
    supabaseSession?.refresh_token &&
    supabaseSession.expires_at &&
    supabaseSession.expires_at * 1000 < Date.now() + 60_000
  ) {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refresh_token: supabaseSession.refresh_token }),
    });
    if (!response.ok) {
      supabaseSession = null;
      sessionStorage.removeItem(SUPABASE_SESSION_KEY);
      throw new Error("A sessão expirou. Entre novamente na área da artesã.");
    }
    supabaseSession = await response.json();
    sessionStorage.setItem(SUPABASE_SESSION_KEY, JSON.stringify(supabaseSession));
  }

  const requestHeaders = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${supabaseSession?.access_token || SUPABASE_ANON_KEY}`,
    ...headers,
  };
  if (body && !(body instanceof Blob)) {
    requestHeaders["Content-Type"] = "application/json";
  }

  const response = await fetch(`${SUPABASE_URL}${path}`, {
    method,
    headers: requestHeaders,
    body: body instanceof Blob ? body : body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Supabase respondeu ${response.status}: ${details}`);
  }

  const responseBody = await response.text();
  return responseBody ? JSON.parse(responseBody) : null;
}

async function refreshProducts() {
  const loadedProducts = await supabaseRequest(
    `/rest/v1/${SUPABASE_TABLE}?select=*&order=created_at.desc`,
  );
  products = loadedProducts;
  renderProducts();
  renderAdminProducts();
}

async function uploadProductImage(file) {
  const image = await resizeImage(file, true);
  const imagePath = `${crypto.randomUUID()}.jpg`;
  await supabaseRequest(
    `/storage/v1/object/${SUPABASE_BUCKET}/${imagePath}`,
    {
      method: "POST",
      body: image,
      headers: {
        "Content-Type": "image/jpeg",
        "x-upsert": "false",
      },
    },
  );
  return `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/${imagePath}`;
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
    ${supabaseEnabled ? "" : `<p class="demo-hint">
      Acesso de demonstração: <strong>admin@crochedaanny.com</strong> /
      <strong>croche123</strong>
    </p>`}
    <p class="storage-note">
      ${
        supabaseEnabled
          ? "Entre com a conta da artesã criada no Supabase."
          : "Esta demonstração salva as peças apenas neste navegador. Configure o Supabase no app.js para compartilhar fotos e produtos com todos os visitantes."
      }
    </p>
  `;

  adminContent.querySelector("#login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email")).trim();
    const password = String(formData.get("password"));

    if (supabaseEnabled) {
      const submitButton = event.currentTarget.querySelector("button[type=submit]");
      submitButton.disabled = true;
      try {
        supabaseSession = await supabaseRequest("/auth/v1/token?grant_type=password", {
          method: "POST",
          body: { email, password },
        });
        sessionStorage.setItem(SUPABASE_SESSION_KEY, JSON.stringify(supabaseSession));
        await refreshProducts();
        showAdminPanel();
      } catch (error) {
        console.error("Não foi possível entrar na área da artesã.", error);
        adminContent.querySelector("#login-error").hidden = false;
        submitButton.disabled = false;
      }
      return;
    }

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
      ${
        supabaseEnabled
          ? "Produtos e fotos são compartilhados com os visitantes pelo Supabase."
          : "Os produtos e fotos ficam somente neste navegador até que o Supabase seja configurado."
      }
    </p>
  `;

  adminContent.querySelector("#logout-button").addEventListener("click", () => {
    supabaseSession = null;
    sessionStorage.removeItem(SUPABASE_SESSION_KEY);
    sessionStorage.removeItem("croche-da-anny-admin");
    showLogin();
  });

  adminContent.querySelector("#product-form").addEventListener("submit", addProduct);
  if (!supabaseEnabled) {
    const warning = document.createElement("p");
    warning.className = "storage-note";
    warning.textContent =
      "Para publicar alterações para todos, preencha SUPABASE_URL e SUPABASE_ANON_KEY no início de app.js.";
    adminContent.querySelector("#product-form").before(warning);
  }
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

    const imageInput = document.createElement("input");
    imageInput.type = "file";
    imageInput.accept = "image/*";
    imageInput.hidden = true;
    imageInput.setAttribute("aria-label", `Escolher nova foto para ${product.name}`);
    imageInput.addEventListener("change", (event) => {
      const file = event.currentTarget.files?.[0];
      if (file) replaceProductImage(product.id, file);
    });

    const changeImageButton = document.createElement("button");
    changeImageButton.className = "delete-product";
    changeImageButton.type = "button";
    changeImageButton.textContent = "Trocar foto";
    changeImageButton.addEventListener("click", () => imageInput.click());

    row.append(image, meta, changeImageButton, imageInput, removeButton);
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
      image = supabaseEnabled
        ? await uploadProductImage(file)
        : await resizeImage(file);
    } catch (error) {
      console.error("Não foi possível processar a foto escolhida.", error);
      showToast("Não foi possível abrir essa foto. Tente outro arquivo.");
      return;
    }
  }

  const newProduct = {
    id: supabaseEnabled ? crypto.randomUUID() : `produto-${Date.now()}`,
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

  if (supabaseEnabled) {
    try {
      await supabaseRequest(`/rest/v1/${SUPABASE_TABLE}`, {
        method: "POST",
        body: newProduct,
        headers: { Prefer: "return=minimal" },
      });
    } catch (error) {
      console.error("Não foi possível salvar a peça no Supabase.", error);
      showToast("Não foi possível salvar a peça. Verifique a conexão e as permissões.");
      return;
    }
    products = [newProduct, ...products];
  } else {
    products = [newProduct, ...products];
    if (!saveProducts()) {
      products = products.filter((product) => product.id !== newProduct.id);
      return;
    }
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

async function replaceProductImage(id, file) {
  if (!file.type.startsWith("image/")) {
    showToast("Escolha um arquivo de imagem válido.");
    return;
  }

  try {
    let image;
    if (supabaseEnabled) {
      image = await uploadProductImage(file);
      await supabaseRequest(`/rest/v1/${SUPABASE_TABLE}?id=eq.${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: { image },
        headers: { Prefer: "return=minimal" },
      });
    } else {
      image = await resizeImage(file);
      const originalProducts = products;
      products = products.map((product) =>
        product.id === id ? { ...product, image } : product,
      );
      if (!saveProducts()) {
        products = originalProducts;
        return;
      }
    }
    products = products.map((product) =>
      product.id === id ? { ...product, image } : product,
    );
    renderProducts();
    renderAdminProducts();
    showToast("Foto atualizada na vitrine.");
  } catch (error) {
    console.error("Não foi possível atualizar a foto.", error);
    showToast("Não foi possível atualizar a foto. Verifique a conexão e tente novamente.");
  }
}

function resizeImage(file, returnBlob = false) {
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
        if (returnBlob) {
          canvas.toBlob(
            (blob) => {
              if (blob) resolve(blob);
              else reject(new Error("Não foi possível preparar a imagem."));
            },
            "image/jpeg",
            0.78,
          );
        } else {
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        }
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function removeProduct(id) {
  const removedProduct = products.find((product) => product.id === id);
  if (!removedProduct) return;

  if (supabaseEnabled) {
    supabaseRequest(`/rest/v1/${SUPABASE_TABLE}?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
    })
      .then(() => {
        products = products.filter((product) => product.id !== id);
        renderProducts();
        renderAdminProducts();
        showToast("Peça removida da vitrine.");
      })
      .catch((error) => {
        console.error("Não foi possível remover a peça do Supabase.", error);
        showToast("Não foi possível remover a peça. Verifique a conexão e tente novamente.");
      });
    return;
  }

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
  if (
    supabaseSession?.access_token ||
    sessionStorage.getItem("croche-da-anny-admin") === "true"
  ) {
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
if (supabaseEnabled) {
  refreshProducts().catch((error) => {
    console.error("Não foi possível carregar os produtos do Supabase.", error);
    showToast("Não foi possível carregar a vitrine. Tente atualizar a página.");
  });
}
