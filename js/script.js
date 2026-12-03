const productosBase = [
  {
    id: "dynamo",
    query: "Dynamo Soda Stereo",
    titulo: "Dynamo",
    artista: "Soda Stereo",
    precio: 28900,
    imagen: "dynamo.jpg",
  },
  {
    id: "parte-religion",
    query: "Parte de la religión Charly García",
    titulo: "Parte de la Religión",
    artista: "Charly García",
    precio: 26500,
    imagen: "partedelareligion.jpg",
  },
  {
    id: "peperina",
    query: "Peperina Seru Giran",
    titulo: "Peperina",
    artista: "Serú Girán",
    precio: 24900,
    imagen: "peperina.jpg",
  },
  {
    id: "peluson",
    query: "Peluson of milk Spinetta",
    titulo: "Peluson of Milk",
    artista: "Luis Alberto Spinetta",
    precio: 27900,
    imagen: "pelusonofmilk.jpg",
  },
];
const claveCarrito = "mattea-music-carrito-v1";
const claveUltimoPedido = "mattea-music-ultimo-pedido-v1";
const moneda = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});
let productos = [...productosBase];
let carrito = leerCarrito();
try {
  localStorage.removeItem("mattea-music-ultimo-ticket-v1");
} catch {}

function leerCarrito() {
  try {
    const guardado = JSON.parse(localStorage.getItem(claveCarrito) || "[]");
    if (!Array.isArray(guardado)) return [];
    return guardado.filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        Number.isFinite(item.precio) &&
        Number.isInteger(item.cantidad) &&
        item.cantidad > 0,
    );
  } catch {
    return [];
  }
}
function guardarCarrito() {
  localStorage.setItem(claveCarrito, JSON.stringify(carrito));
  actualizarContadores();
}
function actualizarContadores() {
  const cantidad = carrito.reduce((total, item) => total + item.cantidad, 0);
  document.querySelectorAll(".cart-count").forEach((contador) => {
    contador.textContent = cantidad;
  });
}
function escapar(texto) {
  return String(texto).replace(
    /[&<>"']/g,
    (caracter) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        caracter
      ],
  );
}
function normalizarTexto(texto) {
  return String(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
function cantidadEnCarrito(id) {
  return carrito.find((item) => item.id === id)?.cantidad || 0;
}
function refrescarCatalogos() {
  document.querySelectorAll("[data-product-grid]").forEach(dibujarProductos);
}
async function cargarProductos() {
  const listas = [...document.querySelectorAll("[data-product-grid]")];
  if (!listas.length) return;
  productos = [...productosBase];
  listas.forEach((lista) => dibujarProductos(lista));
  const resultados = await Promise.allSettled(
    productosBase.map(async (base) => {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(base.query)}&entity=album&limit=8&country=AR`;
      const controlador = new AbortController();
      const limiteDeEspera = window.setTimeout(() => controlador.abort(), 7000);
      try {
        const respuesta = await fetch(url, { signal: controlador.signal });
        if (!respuesta.ok) throw new Error("No se pudo consultar el catálogo");
        const datos = await respuesta.json();
        const tituloBuscado = normalizarTexto(base.titulo);
        const artistaBuscado = normalizarTexto(base.artista);
        const coincidencia = (datos.results || []).find((item) => {
          const tituloApi = normalizarTexto(item.collectionName || "");
          const artistaApi = normalizarTexto(item.artistName || "");
          return (
            tituloApi.includes(tituloBuscado) &&
            artistaApi.includes(artistaBuscado)
          );
        });
        if (!coincidencia) throw new Error("No se encontró el disco");
        return {
          ...base,
          artistaApi: coincidencia.artistName,
          anioApi: coincidencia.releaseDate?.slice(0, 4),
        };
      } finally {
        window.clearTimeout(limiteDeEspera);
      }
    }),
  );
  productos = resultados.map((resultado, indice) =>
    resultado.status === "fulfilled" ? resultado.value : productosBase[indice],
  );
  listas.forEach((lista) => dibujarProductos(lista));
}
function dibujarProductos(lista) {
  const limite = Number(lista.dataset.limit) || productos.length;
  const busqueda =
    document
      .querySelector("#product-search")
      ?.value.trim()
      .toLocaleLowerCase("es") || "";
  const visibles = productos
    .filter((producto) =>
      `${producto.titulo} ${producto.artista} ${producto.artistaApi || ""}`
        .toLocaleLowerCase("es")
        .includes(busqueda),
    )
    .slice(0, limite);
  if (!visibles.length) {
    lista.innerHTML =
      '<p class="empty-message">No encontramos discos con esa búsqueda. Probá con otro nombre o artista.</p>';
    return;
  }
  lista.innerHTML = visibles
    .map((producto) => {
      const portada = `${rutaRaiz()}images/${producto.imagen}`;
      const cantidad = cantidadEnCarrito(producto.id);
      const accion = cantidad
        ? `<div class="quantity-control product-quantity" aria-label="Cantidad de ${escapar(producto.titulo)} en el carrito"><button type="button" data-quantity="${escapar(producto.id)}" data-change="-1" aria-label="Quitar una unidad de ${escapar(producto.titulo)}">−</button><output aria-live="polite">${cantidad}</output><button type="button" data-quantity="${escapar(producto.id)}" data-change="1" aria-label="Agregar una unidad de ${escapar(producto.titulo)}">+</button></div>`
        : `<button class="add-button" type="button" data-add="${escapar(producto.id)}" aria-label="Agregar ${escapar(producto.titulo)} al carrito">Agregar</button>`;
      return `<article class="product-card"><img class="product-cover" src="${escapar(portada)}" alt="Portada del álbum ${escapar(producto.titulo)}" loading="lazy" onerror="this.onerror=null;this.src='${rutaRaiz()}images/${escapar(producto.imagen)}'"><p class="product-artist">${escapar(producto.artistaApi || producto.artista)}${producto.anioApi ? ` · ${escapar(producto.anioApi)}` : ""}</p><h3>${escapar(producto.titulo)}</h3><div class="product-bottom"><span class="product-price">${moneda.format(producto.precio)}</span>${accion}</div></article>`;
    })
    .join("");
}
function rutaRaiz() {
  return document.body.dataset.depth === "pages" ? "../" : "";
}
function agregarAlCarrito(id) {
  const producto =
    productos.find((item) => item.id === id) ||
    productosBase.find((item) => item.id === id);
  if (!producto) return;
  const existente = carrito.find((item) => item.id === id);
  if (existente) existente.cantidad += 1;
  else carrito.push({ ...producto, cantidad: 1 });
  guardarCarrito();
  refrescarCatalogos();
}
function cambiarCantidad(id, cambio) {
  const item = carrito.find((producto) => producto.id === id);
  if (!item) return;
  item.cantidad += cambio;
  if (item.cantidad <= 0)
    carrito = carrito.filter((producto) => producto.id !== id);
  guardarCarrito();
  dibujarCarrito();
  refrescarCatalogos();
}
function dibujarTicket(pedido) {
  const ticket = document.querySelector("[data-receipt]");
  if (!ticket || !pedido) return;
  ticket.hidden = false;
  ticket.querySelector("[data-receipt-date]").textContent = pedido.fecha;
  ticket.querySelector("[data-order-number]").textContent = pedido.numero;
  ticket.querySelector("[data-receipt-quantity]").textContent =
    pedido.items.reduce((suma, item) => suma + item.cantidad, 0);
  ticket.querySelector("[data-receipt-total]").textContent = moneda.format(
    pedido.total,
  );
  ticket.querySelector("[data-receipt-lines]").innerHTML =
    `<table class="receipt-table"><thead><tr><th scope="col">Disco</th><th scope="col">Cant.</th><th scope="col">Precio</th><th scope="col">Importe</th></tr></thead><tbody>${pedido.items.map((item) => `<tr><td>${escapar(item.titulo)}<small>${escapar(item.artistaApi || item.artista)}</small></td><td>${item.cantidad}</td><td>${moneda.format(item.precio)}</td><td>${moneda.format(item.precio * item.cantidad)}</td></tr>`).join("")}</tbody></table>`;
}

function confirmarCompra() {
  const mensaje = document.querySelector("[data-checkout-message]");
  if (!carrito.length) {
    mensaje.hidden = false;
    mensaje.textContent =
      "Tu carrito está vacío. Agregá algún disco para continuar.";
    return;
  }
  const items = carrito.map((item) => ({ ...item }));
  const secuencia = Number(localStorage.getItem(claveUltimoPedido) || 0) + 1;
  const pedido = {
    numero: `MM-${String(secuencia).padStart(6, "0")}`,
    fecha: new Date().toLocaleString("es-AR", {
      dateStyle: "long",
      timeStyle: "short",
    }),
    items,
    total: items.reduce((suma, item) => suma + item.precio * item.cantidad, 0),
  };
  localStorage.setItem(claveUltimoPedido, String(secuencia));
  carrito = [];
  guardarCarrito();
  dibujarCarrito();
  dibujarTicket(pedido);
  mensaje.hidden = false;
  mensaje.textContent = `Listo, tu pedido quedó registrado con el número ${pedido.numero}. Podés imprimir el comprobante que aparece abajo.`;
}

function dibujarCarrito() {
  const contenedor = document.querySelector("[data-cart-items]");
  if (!contenedor) return;
  if (!carrito.length) {
    contenedor.innerHTML =
      '<p class="empty-message">Tu carrito todavía está vacío. <a href="productos.html">Explorá el catálogo</a> y encontrá tu próximo disco.</p>';
  } else {
    contenedor.innerHTML = carrito
      .map(
        (item) =>
          `<article class="cart-row"><img src="../images/${escapar(item.imagen)}" alt="Portada de ${escapar(item.titulo)}"><div><h3>${escapar(item.titulo)}</h3><p>${escapar(item.artistaApi || item.artista)}</p><div class="quantity-control" aria-label="Cantidad de ${escapar(item.titulo)}"><button type="button" data-quantity="${escapar(item.id)}" data-change="-1" aria-label="Restar una unidad">−</button><span>${item.cantidad}</span><button type="button" data-quantity="${escapar(item.id)}" data-change="1" aria-label="Sumar una unidad">+</button></div></div><div class="row-price">${moneda.format(item.precio * item.cantidad)}<button class="remove-button" type="button" data-remove="${escapar(item.id)}">Quitar</button></div></article>`,
      )
      .join("");
  }
  const subtotal = carrito.reduce(
    (total, item) => total + item.precio * item.cantidad,
    0,
  );
  document
    .querySelectorAll("[data-cart-subtotal], [data-cart-total]")
    .forEach((elemento) => {
      elemento.textContent = moneda.format(subtotal);
    });
}
document.addEventListener("click", (evento) => {
  const agregar = evento.target.closest("[data-add]");
  if (agregar) agregarAlCarrito(agregar.dataset.add);
  const cantidad = evento.target.closest("[data-quantity]");
  if (cantidad)
    cambiarCantidad(cantidad.dataset.quantity, Number(cantidad.dataset.change));
  const quitar = evento.target.closest("[data-remove]");
  if (quitar) {
    carrito = carrito.filter((item) => item.id !== quitar.dataset.remove);
    guardarCarrito();
    dibujarCarrito();
    refrescarCatalogos();
  }
  if (evento.target.closest("[data-checkout]")) confirmarCompra();
  if (evento.target.closest("[data-print-receipt]")) window.print();
});

function inicializarFormularioContacto() {
  const formulario = document.querySelector(".contact-form");
  if (!formulario) return;
  formulario.noValidate = true;

  const campos = [
    document.querySelector("#nombre"),
    document.querySelector("#email"),
    document.querySelector("#mensaje"),
  ];
  const estado = formulario.querySelector("[data-form-status]");
  const patronCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function validarCampo(campo) {
    const valor = campo.value.trim();
    let error = "";

    if (!valor) {
      error = "Completá este campo.";
    } else if (campo.id === "nombre" && valor.length < 2) {
      error = "Ingresá tu nombre (al menos 2 caracteres).";
    } else if (campo.id === "email" && !patronCorreo.test(valor)) {
      error = "Ingresá un correo electrónico válido.";
    } else if (campo.id === "mensaje" && valor.length < 10) {
      error = "El mensaje debe tener al menos 10 caracteres.";
    }

    const aviso = document.getElementById(`${campo.id}-error`);
    aviso.textContent = error;
    aviso.hidden = !error;
    campo.setAttribute("aria-invalid", String(Boolean(error)));
    return !error;
  }

  campos.forEach((campo) => {
    campo.addEventListener("input", () => {
      if (campo.getAttribute("aria-invalid") === "true") validarCampo(campo);
      estado.textContent = "";
      estado.className = "form-status";
    });
  });

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    estado.textContent = "";
    estado.className = "form-status";

    const camposValidos = campos.map(validarCampo);
    if (camposValidos.includes(false)) {
      campos[camposValidos.indexOf(false)].focus();
      return;
    }

    const boton = formulario.querySelector('[type="submit"]');
    const textoOriginal = boton.textContent;
    boton.disabled = true;
    boton.textContent = "Enviando…";

    try {
      const respuesta = await fetch(formulario.action, {
        method: "POST",
        body: new FormData(formulario),
        headers: { Accept: "application/json" },
      });

      if (!respuesta.ok) throw new Error("No se pudo enviar el mensaje.");

      formulario.reset();
      campos.forEach((campo) => {
        campo.removeAttribute("aria-invalid");
        document.getElementById(`${campo.id}-error`).hidden = true;
      });
      estado.textContent =
        "Mensaje enviado. Te responderemos vía mail a la brevedad.";
      estado.classList.add("is-success");
    } catch {
      estado.textContent =
        "No pudimos enviar el mensaje. Revisá tu conexión e intentá de nuevo.";
      estado.classList.add("is-error");
    } finally {
      boton.disabled = false;
      boton.textContent = textoOriginal;
    }
  });
}

document
  .querySelector("#product-search")
  ?.addEventListener("input", () =>
    document.querySelectorAll("[data-product-grid]").forEach(dibujarProductos),
  );
actualizarContadores();
dibujarCarrito();
inicializarFormularioContacto();
cargarProductos();
