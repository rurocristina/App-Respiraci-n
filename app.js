// --- Elementos de la página ---
const inputInhala = document.getElementById("inhala");
const inputSosten1 = document.getElementById("sosten1");
const inputExhala = document.getElementById("exhala");
const inputSosten2 = document.getElementById("sosten2");
const inputCiclos = document.getElementById("ciclos");
const selectorForma = document.getElementById("forma");
const svgFigura = document.getElementById("figura");
const textoFase = document.getElementById("fase");
const textoCuenta = document.getElementById("cuenta");
const textoGuia = document.getElementById("guia");
const GUIA_INICIAL = "Siéntate cómodo y pulsa Empezar";
const botonEmpezar = document.getElementById("empezar");
const botonParar = document.getElementById("parar");

const NS = "http://www.w3.org/2000/svg";
let intervalo = null;

// Tamaño provisional del dibujo (en la etapa de CSS lo mejoraremos)
svgFigura.setAttribute("width", "240");
svgFigura.setAttribute("height", "240");

// Esquinas de cada figura, dentro de un lienzo de 200 x 200
const VERTICES = {
  cuadrado: [[40, 160], [40, 40], [160, 40], [160, 160]],
  triangulo: [[30, 160], [100, 40], [170, 160]],
};

// --- Fases ---
function leerFases() {
  const fases = [
    { nombre: "Inhala", tipo: "inhala", guia: "Llena el aire despacio por la nariz", segundos: Number(inputInhala.value) },
    { nombre: "Sostén", tipo: "sosten-lleno", guia: "Mantén el aire, sin tensión", segundos: Number(inputSosten1.value) },
    { nombre: "Exhala", tipo: "exhala", guia: "Suelta el aire poco a poco", segundos: Number(inputExhala.value) },
    { nombre: "Sostén", tipo: "sosten-vacio", guia: "Descansa con los pulmones vacíos", segundos: Number(inputSosten2.value) },
  ];
  return fases.filter(function (fase) {
    return fase.segundos > 0;
  });
}

// --- Figuras ---
function elegirForma(fases) {
  const elegida = selectorForma.value;
  if (elegida !== "auto") {
    return elegida;
  }
  if (fases.length === 4) return "cuadrado";
  if (fases.length === 3) return "triangulo";
  return "circulo";
}

// Crea un elemento SVG con sus atributos
function crear(etiqueta, atributos) {
  const elemento = document.createElementNS(NS, etiqueta);
  for (const nombre in atributos) {
    elemento.setAttribute(nombre, atributos[nombre]);
  }
  return elemento;
}

// Dibuja la figura y devuelve una función "animar" para cada fase
function prepararFigura(fases) {
  const forma = elegirForma(fases);
  svgFigura.innerHTML = "";

  if (forma === "circulo") {
    return prepararCirculo(fases);
  }
  return prepararPoligono(forma);
}

function prepararPoligono(forma) {
  const vertices = VERTICES[forma];

  const contorno = crear("polygon", {
    points: vertices.map(function (v) { return v.join(","); }).join(" "),
    fill: "none",
    stroke: "#b9d3c8",
    "stroke-width": 2,
  });
  const punto = crear("circle", { cx: 0, cy: 0, r: 8, fill: "#6fa896" });
  svgFigura.appendChild(contorno);
  svgFigura.appendChild(punto);

  // Colocamos el punto en la primera esquina, sin animación
  punto.style.transition = "none";
  punto.style.transform = "translate(" + vertices[0][0] + "px, " + vertices[0][1] + "px)";
  punto.getBoundingClientRect(); // obliga al navegador a "fijar" esa posición

  // Cada fase lleva el punto a la siguiente esquina
  return function animar(indiceFase, segundos) {
    const destino = vertices[(indiceFase + 1) % vertices.length];
    punto.style.transition = "transform " + segundos + "s linear";
    punto.style.transform = "translate(" + destino[0] + "px, " + destino[1] + "px)";
  };
}

function prepararCirculo() {
  const ESCALA_MIN = 0.4;
  let escala = ESCALA_MIN;

  const guia = crear("circle", {
    cx: 100, cy: 100, r: 70,
    fill: "none", stroke: "#b9d3c8", "stroke-width": 2,
  });
  const vivo = crear("circle", {
    cx: 100, cy: 100, r: 70,
    fill: "#6fa896", "fill-opacity": 0.5,
  });
  svgFigura.appendChild(guia);
  svgFigura.appendChild(vivo);

  vivo.style.transformBox = "fill-box";
  vivo.style.transformOrigin = "center";
  vivo.style.transition = "none";
  vivo.style.transform = "scale(" + escala + ")";
  vivo.getBoundingClientRect();

  // Inhala: se agranda. Exhala: se encoge. Sostén: se queda como está
  return function animar(indiceFase, segundos, tipo) {
    if (tipo === "inhala") escala = 1;
    if (tipo === "exhala") escala = ESCALA_MIN;
    vivo.style.transition = "transform " + segundos + "s ease-in-out";
    vivo.style.transform = "scale(" + escala + ")";
  };
}

// --- Control ---
function detener() {
  clearInterval(intervalo);
  intervalo = null;
}

function empezar() {
  detener();

  const fases = leerFases();
  const totalCiclos = Number(inputCiclos.value);
  if (fases.length === 0 || totalCiclos < 1) {
    return;
  }

  const animar = prepararFigura(fases);

  let ciclo = 1;
  let indiceFase = 0;
  let restante = fases[0].segundos;

   function mostrar() {
    textoFase.textContent = fases[indiceFase].nombre;
    textoCuenta.textContent = restante;
    textoGuia.textContent = fases[indiceFase].guia;
    document.body.dataset.fase = fases[indiceFase].tipo;
  }

  mostrar();
  animar(indiceFase, restante, fases[indiceFase].tipo);

  intervalo = setInterval(function () {
    restante--;

    if (restante === 0) {
      indiceFase++;

      if (indiceFase === fases.length) {
        indiceFase = 0;
        ciclo++;

        if (ciclo > totalCiclos) {
          detener();
          textoFase.textContent = "Bien hecho";
          textoCuenta.textContent = "";
                    textoGuia.textContent = "Respira con normalidad";
          document.body.dataset.fase = "reposo";
          return;
        }
      }

      restante = fases[indiceFase].segundos;
      animar(indiceFase, restante, fases[indiceFase].tipo);
    }

    mostrar();
  }, 1000);
}

function parar() {
  detener();
  svgFigura.innerHTML = "";
  textoFase.textContent = "Listo";
  textoCuenta.textContent = "";
  textoGuia.textContent = GUIA_INICIAL;
  document.body.dataset.fase = "reposo";
}

botonEmpezar.addEventListener("click", empezar);
botonParar.addEventListener("click", parar);