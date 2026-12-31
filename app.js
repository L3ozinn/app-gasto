const $ = (id) => document.getElementById(id),
  brl = (c) =>
    (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const hoje = () => {
  const n = new Date();
  return new Date(n - n.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
let itens = [],
  mes = hoje().slice(0, 7),
  editando = null,
  apagar = null;
try {
  itens = JSON.parse(localStorage.getItem("gastos")) || [];
} catch (e) {}
function gravar() {
  try {
    localStorage.setItem("gastos", JSON.stringify(itens));
  } catch (e) {
    $("msg").textContent = "Não foi possível salvar neste aparelho.";
  }
}
const svg = (d) =>
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONES = {
  editar: svg("M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4"),
  apagar: svg("M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"),
  confirmar: svg("M5 12l5 5L20 7"),
};
function botao(nome, icone, fn) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "icone";
  b.setAttribute("aria-label", nome);
  b.title = nome;
  b.innerHTML = icone;
  b.onclick = fn;
  return b;
}
function ir(t) {
  for (const x of ["home", "form", "hist", "bkp"]) $(x).hidden = x !== t;
  apagar = null;
  document
    .querySelectorAll(".abas button")
    .forEach((b) => b.toggleAttribute("aria-current", b.dataset.t === t));
  $("msg").textContent = "";
  scrollTo(0, 0);
}
function tela() {
  const [a, m] = mes.split("-");
  const nome = (y, n) =>
    new Date(y, n - 1).toLocaleDateString("pt-BR", {
      month: "long",
      year: "numeric",
    });
  const atual = hoje().slice(0, 7);
  $("mes").textContent = nome(...atual.split("-"));
  const doMes = itens.filter((i) => i.data.startsWith(atual));
  $("total").textContent = brl(doMes.reduce((s, i) => s + i.c, 0));
  $("qtd").textContent = doMes.length;
  $("maior").textContent = brl(doMes.reduce((x, i) => Math.max(x, i.c), 0));
  $("ultimos").replaceChildren(
    ...[...itens]
      .sort((x, y) => y.data.localeCompare(x.data) || y.id - x.id)
      .slice(0, 3)
      .map((i) => {
        const li = document.createElement("li"),
          d = document.createElement("div"),
          s = document.createElement("small");
        d.textContent = i.desc;
        s.textContent = i.data.split("-").reverse().join("/");
        d.append(s);
        li.append(d, brl(i.c));
        return li;
      }),
  );
  $("geral").textContent = brl(itens.reduce((s, i) => s + i.c, 0));
  const primeiro = itens.map((i) => i.data).sort()[0];
  $("desde").textContent = primeiro
    ? "Total desde " + primeiro.split("-").reverse().join("/")
    : "Total geral";
  if (!itens.length) $("ultimos").textContent = "Nada anotado ainda.";
  $("hmes").textContent = nome(a, m);
  const l = itens
    .filter((i) => i.data.startsWith(mes))
    .sort((x, y) => y.data.localeCompare(x.data));
  $("htotal").textContent = "Total: " + brl(l.reduce((s, i) => s + i.c, 0));
  $("list").replaceChildren(
    ...l.map((i) => {
      const li = document.createElement("li"),
        div = document.createElement("div"),
        s = document.createElement("small");
      div.textContent = i.desc;
      s.textContent = i.data.split("-").reverse().join("/") + ", " + brl(i.c);
      div.append(s);
      li.append(
        div,
        botao("Editar", ICONES.editar, () => {
          editando = i.id;
          $("v").value = (i.c / 100).toFixed(2).replace(".", ",");
          $("d").value = i.desc;
          $("dt").value = i.data;
          ir("form");
        }),
        botao(
          apagar === i.id ? "Confirmar exclusão" : "Apagar",
          apagar === i.id ? ICONES.confirmar : ICONES.apagar,
          () => {
            if (apagar === i.id) {
              itens = itens.filter((x) => x.id !== i.id);
              apagar = null;
              if (editando === i.id) limpar();
              gravar();
            } else apagar = i.id;
            tela();
          },
        ),
      );
      return li;
    }),
  );
  if (!l.length) {
    const li = document.createElement("li");
    li.textContent = "Nenhum gasto neste mês. ";
    $("list").append(li);
  }
}
function limpar() {
  editando = null;
  $("f").reset();
  $("dt").value = hoje();
}
$("f").onsubmit = (e) => {
  e.preventDefault();
  let t = $("v").value.replace(/[R$\s]/g, "");
  if (t.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(t))
    t = t.replace(/\./g, "").replace(",", ".");
  const c = Math.round(Number(t) * 100);
  if (!(c > 0)) {
    $("msg").textContent = "Digite um valor, como 200,00.";
    return;
  }
  const item = {
    id: editando || Date.now(),
    c,
    desc: $("d").value.trim(),
    data: $("dt").value,
  };
  itens = itens.filter((i) => i.id !== item.id).concat(item);
  mes = item.data.slice(0, 7);
  $("msg").textContent = "Gasto salvo.";
  limpar();
  tela();
  ir("home");
  $("msg").textContent = "Gasto salvo.";
  gravar();
};
function mudar(n) {
  const [a, m] = mes.split("-").map(Number),
    d = new Date(a, m - 1 + n);
  mes = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  apagar = null;
  tela();
}
$("prev").onclick = () => mudar(-1);
$("next").onclick = () => mudar(1);
$("novo").onclick = () => {
  limpar();
  ir("form");
};
$("exp").onclick = async () => {
  const f = new File(
    [JSON.stringify(itens)],
    "backup-gastos-" + hoje() + ".json",
    {
      type: "application/json",
    },
  );
  // no celular usa o compartilhamento; no computador (ou se falhar) baixa o arquivo
  const celular = matchMedia("(pointer: coarse)").matches;
  if (celular && navigator.canShare && navigator.canShare({ files: [f] })) {
    try {
      await navigator.share({ files: [f] });
      return;
    } catch (e) {
      if (e.name === "AbortError") return; // a pessoa fechou o compartilhamento
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(f);
  a.download = f.name;
  document.body.append(a);
  a.click();
  a.remove();
  $("msg").textContent = "Backup baixado: " + f.name;
};
$("imp").onclick = () => $("arq").click();
$("arq").onchange = async () => {
  try {
    const l = JSON.parse(await $("arq").files[0].text());
    if (
      !Array.isArray(l) ||
      !l.every(
        (i) =>
          i &&
          i.id &&
          Number.isInteger(i.c) &&
          typeof i.desc === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(i.data),
      )
    )
      throw 0;
    const ids = new Set(itens.map((i) => i.id));
    itens = itens.concat(l.filter((i) => !ids.has(i.id)));
    tela();
    $("msg").textContent = "Backup restaurado.";
    gravar();
  } catch (e) {
    $("msg").textContent = "Esse arquivo não é um backup válido.";
  }
  $("arq").value = "";
};
document.querySelectorAll(".abas button").forEach(
  (b) =>
    (b.onclick = () => {
      limpar();
      mes = hoje().slice(0, 7);
      tela();
      ir(b.dataset.t);
    }),
);
$("novo").onclick = () => {
  limpar();
  ir("form");
};
limpar();
tela();
ir("home");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");

// Foto do perfil: reduzida para 256px e salva só no aparelho
function mostrarFoto(url) {
  $("foto").style.backgroundImage = `url(${url})`;
  $("foto").textContent = "";
}
try {
  const salva = localStorage.getItem("foto");
  if (salva) mostrarFoto(salva);
} catch (e) {}
$("foto").onclick = () => $("arqfoto").click();
$("arqfoto").onchange = () => {
  const arquivo = $("arqfoto").files[0];
  if (!arquivo) return;
  const img = new Image();
  img.onload = () => {
    const tela = document.createElement("canvas");
    tela.width = tela.height = 256;
    const lado = Math.min(img.width, img.height);
    tela
      .getContext("2d")
      .drawImage(
        img,
        (img.width - lado) / 2,
        (img.height - lado) / 2,
        lado,
        lado,
        0,
        0,
        256,
        256,
      );
    const url = tela.toDataURL("image/jpeg", 0.85);
    URL.revokeObjectURL(img.src);
    mostrarFoto(url);
    try {
      localStorage.setItem("foto", url);
    } catch (e) {
      $("msg").textContent = "Não foi possível salvar a foto.";
    }
  };
  img.onerror = () =>
    ($("msg").textContent = "Não consegui abrir essa imagem.");
  img.src = URL.createObjectURL(arquivo);
  $("arqfoto").value = "";
};

// Nota fiscal: troque pelo endereço do backend depois de publicá-lo
const BACKEND = "https://nota-fiscal-omega.vercel.app";

async function buscarNota(link) {
  $("msg").textContent = "Buscando a nota...";
  try {
    const r = await fetch(BACKEND + "/nota?url=" + encodeURIComponent(link));
    const nota = await r.json();
    if (!r.ok) throw new Error(nota.erro);
    // preenche o formulário para ela conferir antes de salvar
    limpar();
    ir("form");
    if (nota.total) $("v").value = nota.total.toFixed(2).replace(".", ",");
    $("d").value = nota.mercado || "Mercado";
    if (nota.data) $("dt").value = nota.data;
    $("msg").textContent = "Confira os dados e toque em Salvar.";
  } catch (e) {
    $("msg").textContent = "Não consegui ler a nota. Anote o gasto à mão.";
  }
}

$("nota").onclick = () => $("arqnota").click();
$("colar").onclick = () => ($("caixalink").hidden = !$("caixalink").hidden);
$("buscar").onclick = () => buscarNota($("link").value.trim());

// lê o QR Code a partir da foto tirada
$("arqnota").onchange = () => {
  const arquivo = $("arqnota").files[0];
  if (!arquivo) return;
  const img = new Image();
  img.onload = () => {
    let qr = null;
    for (const max of [1600, 1000, 600]) {
      const escala = Math.min(1, max / Math.max(img.width, img.height));
      const tela = document.createElement("canvas");
      tela.width = Math.round(img.width * escala);
      tela.height = Math.round(img.height * escala);
      const ctx = tela.getContext("2d");
      ctx.drawImage(img, 0, 0, tela.width, tela.height);
      const dados = ctx.getImageData(0, 0, tela.width, tela.height);
      qr = window.jsQR && jsQR(dados.data, tela.width, tela.height);
      if (qr) break;
    }
    URL.revokeObjectURL(img.src);
    if (qr) buscarNota(qr.data);
    else
      $("msg").textContent =
        "Não achei o QR Code. Tire a foto mais de perto e com luz.";
  };
  img.src = URL.createObjectURL(arquivo);
  $("arqnota").value = "";
};

// Nome do perfil
function mostrarNome(nome) {
  $("nome").textContent = nome;
  // sem foto, o círculo mostra a primeira letra
  if (!$("foto").style.backgroundImage) $("foto").textContent = nome.charAt(0).toUpperCase();
}
function modoEdicao(ligado) {
  $("nome").hidden = ligado;
  $("novonome").hidden = !ligado;
  $("editnome").innerHTML = ligado ? ICONES.confirmar : ICONES.editar;
  $("editnome").setAttribute("aria-label", ligado ? "Salvar nome" : "Editar nome");
}
$("editnome").onclick = () => {
  if ($("novonome").hidden) {
    $("novonome").value = $("nome").textContent;
    modoEdicao(true);
    $("novonome").focus();
    return;
  }
  const novo = $("novonome").value.trim();
  if (novo) {
    mostrarNome(novo);
    try {
      localStorage.setItem("nome", novo);
    } catch (e) {
      $("msg").textContent = "Não foi possível salvar o nome.";
    }
  }
  modoEdicao(false);
};
$("novonome").onkeydown = (e) => {
  if (e.key === "Enter") $("editnome").click();
  if (e.key === "Escape") modoEdicao(false);
};
modoEdicao(false);
try {
  const salvo = localStorage.getItem("nome");
  if (salvo) mostrarNome(salvo);
} catch (e) {}