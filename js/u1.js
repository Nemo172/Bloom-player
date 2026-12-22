const botaoAdicionar = document.getElementById("adds");
const inputNome = document.getElementById("nomeSecao");
const lista = document.getElementById("listaSecoes");
const listaEpisodiosEl = document.getElementById("listaEpisodios");

const inputTituloEp = document.getElementById("tituloEpisodio");
const inputUrlEp = document.getElementById("urlEpisodio");
const botaoAddEp = document.getElementById("addEpisodioBtn");

const btnUploadMp4 = document.getElementById("btnUploadMp4");
const inputUploadMp4 = document.getElementById("inputUploadMp4");

const btnExportarTxt = document.getElementById("btnExportarTxt");
const btnImportarTxt = document.getElementById("btnImportarTxt");
const btnSalvarArquivoDireto = document.getElementById("btnSalvarArquivoDireto");
const inputArquivoTxt = document.getElementById("inputArquivoTxt");

const SECOES_INICIAIS = [];

let secoes = normalizarSecoes(SECOES_INICIAIS);
let secaoSelecionadaIndex = secoes.length > 0 ? 0 : -1;

function garantirListaEpisodiosAberta() {
    if (listaEpisodiosEl) {
        listaEpisodiosEl.style.display = "block";
    }
}

function normalizarSecoes(dados) {
    if (!Array.isArray(dados)) return [];
    return dados.map((item) => {
        if (typeof item === "string") {
            return { nome: item, cor: "#ffffff", episodios: [] };
        }
        return {
            nome: item.nome || "Sem nome",
            cor: item.cor || "#ffffff",
            episodios: Array.isArray(item.episodios) ? item.episodios : []
        };
    });
}

function serializarConfiguracao() {
    return JSON.stringify({
        secaoSelecionadaIndex,
        secoes
    });
}

async function aplicarConfiguracaoTexto(texto) {
    const jsonTexto = await window.StorageModulo.descomprimirTexto(texto);
    const parsed = JSON.parse(jsonTexto);

    if (Array.isArray(parsed)) {
        secoes = normalizarSecoes(parsed);
        secaoSelecionadaIndex = secoes.length > 0 ? 0 : -1;
    } else if (parsed && typeof parsed === "object") {
        secoes = normalizarSecoes(parsed.secoes || []);
        const idx = Number(parsed.secaoSelecionadaIndex);
        if (Number.isInteger(idx) && idx >= 0 && idx < secoes.length) {
            secaoSelecionadaIndex = idx;
        } else {
            secaoSelecionadaIndex = secoes.length > 0 ? 0 : -1;
        }
    } else {
        throw new Error("Formato inválido no arquivo de texto.");
    }

    renderizarLista(secoes);
    renderizarEpisodiosDaSecao();
    garantirListaEpisodiosAberta();
}

function removerEpisodioDaSecao(indiceEp) {
    const secao = secoes[secaoSelecionadaIndex];
    if (!secao || !secao.episodios[indiceEp]) return;

    const ep = secao.episodios[indiceEp];
    if (confirm(`Deseja remover o vídeo "${ep.titulo}" da seção "${secao.nome}"?`)) {
        secao.episodios.splice(indiceEp, 1);
        renderizarEpisodiosDaSecao();
        garantirListaEpisodiosAberta();
    }
}

function renderizarEpisodiosDaSecao() {
    if (!listaEpisodiosEl) return;
    listaEpisodiosEl.innerHTML = "";

    const secao = secoes[secaoSelecionadaIndex];
    if (!secao) {
        const li = document.createElement("li");
        li.textContent = "Escolha ou crie uma seção para ver os episódios.";
        listaEpisodiosEl.appendChild(li);
        garantirListaEpisodiosAberta();
        return;
    }

    if (secao.episodios.length === 0) {
        const li = document.createElement("li");
        li.textContent = `Nenhum episódio na seção "${secao.nome}".`;
        listaEpisodiosEl.appendChild(li);
        garantirListaEpisodiosAberta();
        return;
    }

    secao.episodios.forEach((ep, indiceEp) => {
        const li = document.createElement("li");
        li.style.display = "flex";
        li.style.justifyContent = "space-between";
        li.style.alignItems = "center";
        li.style.gap = "10px";

        const spanTitulo = document.createElement("span");
        spanTitulo.textContent = ep.titulo;
        spanTitulo.style.flex = "1";
        spanTitulo.addEventListener("click", () => window.PlayerModulo.trocarVideo(ep.src));

        const botaoRemover = document.createElement("button");
        botaoRemover.type = "button";
        botaoRemover.textContent = "Remover";
        botaoRemover.style.backgroundColor = "#8b1e24";
        botaoRemover.style.color = "#ffffff";
        botaoRemover.style.border = "none";
        botaoRemover.style.borderRadius = "4px";
        botaoRemover.style.padding = "4px 8px";
        botaoRemover.style.cursor = "pointer";

        botaoRemover.addEventListener("click", (event) => {
            event.stopPropagation();
            removerEpisodioDaSecao(indiceEp);
        });

        li.appendChild(spanTitulo);
        li.appendChild(botaoRemover);
        listaEpisodiosEl.appendChild(li);
    });

    garantirListaEpisodiosAberta();
}

function selecionarSecao(indice) {
    if (indice < 0 || indice >= secoes.length) return;
    secaoSelecionadaIndex = indice;
    renderizarLista(secoes);
    renderizarEpisodiosDaSecao();
    garantirListaEpisodiosAberta();
}

function renomearSecao(indice) {
    const secao = secoes[indice];
    if (!secao) return;

    const novoNome = prompt("Novo nome da seção:", secao.nome);
    if (novoNome === null) return;

    const limpo = novoNome.trim();
    if (!limpo) {
        alert("O nome da seção não pode ficar vazio.");
        return;
    }

    secao.nome = limpo;
    renderizarLista(secoes);
    renderizarEpisodiosDaSecao();
}

function apagarSecao(indice) {
    const secao = secoes[indice];
    if (!secao) return;

    if (confirm("Deseja remover a seção " + secao.nome + "?")) {
        secoes.splice(indice, 1);

        if (secoes.length === 0) {
            secaoSelecionadaIndex = -1;
        } else if (secaoSelecionadaIndex >= secoes.length) {
            secaoSelecionadaIndex = secoes.length - 1;
        } else if (indice < secaoSelecionadaIndex) {
            secaoSelecionadaIndex--;
        }

        renderizarLista(secoes);
        renderizarEpisodiosDaSecao();
    }
}

function mudarCorSecao(indice, novaCor) {
    if (!secoes[indice]) return;
    secoes[indice].cor = novaCor;
}

function renderizarLista(secoes) {
    if (!lista) return;
    lista.innerHTML = "";

    secoes.forEach((secao, indice) => {
        const li = document.createElement("li");
        li.style.color = secao.cor;

        const titulo = document.createElement("span");
        titulo.textContent = secao.nome;
        titulo.style.cursor = "pointer";
        titulo.style.fontWeight = indice === secaoSelecionadaIndex ? "bold" : "normal";
        titulo.style.textDecoration = indice === secaoSelecionadaIndex ? "underline" : "none";
        titulo.addEventListener("click", () => selecionarSecao(indice));

        const botaoMenu = document.createElement("button");
        botaoMenu.type = "button";
        botaoMenu.textContent = "⋮";
        botaoMenu.title = "Opções da seção";
        botaoMenu.style.marginLeft = "8px";

        const menuOpcoes = document.createElement("div");
        menuOpcoes.style.display = "none";
        menuOpcoes.style.marginTop = "4px";

        const labelCor = document.createElement("label");
        labelCor.textContent = "Cor: ";

        const inputCor = document.createElement("input");
        inputCor.type = "color";
        inputCor.value = secao.cor;
        inputCor.addEventListener("input", (event) => {
            const corEscolhida = event.target.value;
            li.style.color = corEscolhida;
            mudarCorSecao(indice, corEscolhida);
        });

        labelCor.appendChild(inputCor);

        const botaoRenomear = document.createElement("button");
        botaoRenomear.type = "button";
        botaoRenomear.textContent = "Renomear";
        botaoRenomear.style.marginLeft = "8px";
        botaoRenomear.addEventListener("click", () => renomearSecao(indice));

        const botaoApagar = document.createElement("button");
        botaoApagar.type = "button";
        botaoApagar.textContent = "Apagar seção";
        botaoApagar.style.marginLeft = "8px";
        botaoApagar.addEventListener("click", () => apagarSecao(indice));

        botaoMenu.addEventListener("click", (event) => {
            event.stopPropagation();
            const estaAberto = menuOpcoes.style.display === "block";
            menuOpcoes.style.display = estaAberto ? "none" : "block";
        });

        menuOpcoes.appendChild(labelCor);
        menuOpcoes.appendChild(botaoRenomear);
        menuOpcoes.appendChild(botaoApagar);

        li.appendChild(titulo);
        li.appendChild(botaoMenu);
        li.appendChild(menuOpcoes);

        lista.appendChild(li);
    });
}

function adicionarSecao() {
    const nome = inputNome
        ? inputNome.value.trim()
        : prompt("Digite o nome da nova seção:")?.trim();

    if (nome) {
        secoes.push({ nome, cor: "#ffffff", episodios: [] });
        secaoSelecionadaIndex = secoes.length - 1;
        renderizarLista(secoes);
        renderizarEpisodiosDaSecao();

        if (inputNome) {
            inputNome.value = "";
            inputNome.focus();
        }
    }
}

function adicionarEpisodioNaSecao() {
    const secao = secoes[secaoSelecionadaIndex];
    if (!secao) {
        alert("Selecione ou crie uma seção primeiro.");
        return;
    }

    const titulo = inputTituloEp ? inputTituloEp.value.trim() : "";
    const src = inputUrlEp ? inputUrlEp.value.trim().replace(/\\/g, "/") : "";

    if (!titulo || !src) {
        alert("Preencha o título e o caminho/URL do vídeo.");
        return;
    }

    secao.episodios.push({ titulo, src });
    renderizarEpisodiosDaSecao();
    garantirListaEpisodiosAberta();

    if (inputTituloEp) inputTituloEp.value = "";
    if (inputUrlEp) inputUrlEp.value = "";
}

// Inicialização
renderizarLista(secoes);
renderizarEpisodiosDaSecao();
garantirListaEpisodiosAberta();

if (botaoAdicionar) {
    botaoAdicionar.addEventListener("click", adicionarSecao);
}

if (inputNome) {
    inputNome.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            adicionarSecao();
        }
    });
}

if (botaoAddEp) {
    botaoAddEp.addEventListener("click", adicionarEpisodioNaSecao);
}

if (inputUrlEp) {
    inputUrlEp.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            adicionarEpisodioNaSecao();
        }
    });
}

if (btnUploadMp4 && inputUploadMp4) {
    btnUploadMp4.addEventListener("click", () => {
        inputUploadMp4.click();
    });

    inputUploadMp4.addEventListener("change", async (event) => {
        const arquivo = event.target.files && event.target.files[0];
        if (!arquivo) return;

        try {
            const caminhoSalvo = await window.PlayerModulo.enviarMp4ParaPastaProjeto(arquivo);

            if (inputTituloEp && !inputTituloEp.value.trim()) {
                inputTituloEp.value = arquivo.name.replace(/\.[^/.]+$/, "");
            }
            if (inputUrlEp) {
                inputUrlEp.value = caminhoSalvo;
            }

            window.PlayerModulo.trocarVideo(caminhoSalvo);
            alert(`Arquivo salvo em "${caminhoSalvo}". Agora clique em "+ Episódio na seção" e salve no .txt.`);
        } catch (err) {
            alert(
                "Não foi possível enviar para a pasta do projeto. Certifique-se de rodar o servidor local e abrir por http://localhost:3000.\n" +
                err.message
            );
        } finally {
            event.target.value = "";
        }
    });
}

if (btnExportarTxt) {
    btnExportarTxt.addEventListener("click", () => {
        window.StorageModulo.baixarArquivoTxt(serializarConfiguracao());
    });
}

if (btnSalvarArquivoDireto) {
    btnSalvarArquivoDireto.addEventListener("click", () => {
        window.StorageModulo.salvarDiretoNoArquivoTxt(serializarConfiguracao());
    });
}

if (btnImportarTxt) {
    btnImportarTxt.addEventListener("click", () => {
        window.StorageModulo.escolherArquivoExistente(aplicarConfiguracaoTexto, inputArquivoTxt);
    });
}

if (inputArquivoTxt) {
    inputArquivoTxt.addEventListener("change", async (event) => {
        const arquivo = event.target.files && event.target.files[0];
        if (!arquivo) return;

        try {
            const texto = await arquivo.text();
            await aplicarConfiguracaoTexto(texto);
            alert("Configurações carregadas do arquivo de texto!");
        } catch (err) {
            alert("Não foi possível ler o arquivo: " + err.message);
        }
        event.target.value = "";
    });
}
