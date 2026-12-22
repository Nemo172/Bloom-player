(function () {
    const NOME_ARQUIVO_PADRAO = "saves.txt";
    const PREFIXO_GZIP = "GZIP:";
    let handleArquivoTxt = null;

    function bytesParaBase64(bytes) {
        let binario = "";
        const bloco = 0x8000;
        for (let i = 0; i < bytes.length; i += bloco) {
            binario += String.fromCharCode(...bytes.subarray(i, i + bloco));
        }
        return btoa(binario);
    }

    function base64ParaBytes(base64) {
        const binario = atob(base64.replace(/\s+/g, ""));
        const bytes = new Uint8Array(binario.length);
        for (let i = 0; i < binario.length; i++) {
            bytes[i] = binario.charCodeAt(i);
        }
        return bytes;
    }

    async function compactarTexto(texto) {
        const jsonCompacto = JSON.stringify(JSON.parse(texto));

        if (typeof CompressionStream === "function") {
            const stream = new Blob([jsonCompacto], { type: "text/plain;charset=utf-8" })
                .stream()
                .pipeThrough(new CompressionStream("gzip"));
            const buffer = await new Response(stream).arrayBuffer();
            return PREFIXO_GZIP + bytesParaBase64(new Uint8Array(buffer));
        }

        return jsonCompacto;
    }

    async function descomprimirTexto(conteudo) {
        const limpo = (conteudo || "").trim();
        if (!limpo) return "";

        if (limpo.startsWith(PREFIXO_GZIP)) {
            if (typeof DecompressionStream !== "function") {
                throw new Error("Este navegador não suporta descompressão gzip.");
            }
            const bytes = base64ParaBytes(limpo.slice(PREFIXO_GZIP.length));
            const stream = new Blob([bytes])
                .stream()
                .pipeThrough(new DecompressionStream("gzip"));
            return await new Response(stream).text();
        }

        return limpo;
    }

    async function garantirPermissaoManual(handle, modo = "readwrite") {
        if (!handle || typeof handle.queryPermission !== "function") {
            return true;
        }

        const opcoes = { mode: modo };
        const estadoAtual = await handle.queryPermission(opcoes);
        if (estadoAtual === "granted") {
            return true;
        }

        if (typeof handle.requestPermission === "function") {
            const pedido = await handle.requestPermission(opcoes);
            return pedido === "granted";
        }

        return false;
    }

    async function escolherArquivoExistente(onCarregarTexto, fallbackInput) {
        if ("showOpenFilePicker" in window) {
            try {
                const [handle] = await window.showOpenFilePicker({
                    multiple: false,
                    types: [
                        {
                            description: "Arquivo de texto",
                            accept: { "text/plain": [".txt", ".json"] }
                        }
                    ]
                });

                if (!handle) return;

                const permitido = await garantirPermissaoManual(handle, "readwrite");
                if (!permitido) {
                    alert("Permissão de leitura/escrita negada para o arquivo selecionado.");
                    return;
                }

                handleArquivoTxt = handle;
                const arquivo = await handle.getFile();
                const texto = await arquivo.text();
                await onCarregarTexto(texto);
                alert(`Arquivo "${arquivo.name}" carregado com permissão manual!`);
                return;
            } catch (err) {
                if (err && err.name === "AbortError") return;
            }
        }

        if (fallbackInput) {
            fallbackInput.click();
        }
    }

    async function baixarArquivoTxt(textoJson) {
        const conteudo = await compactarTexto(textoJson);
        const blob = new Blob([conteudo], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);

        const a = document.createElement("a");
        a.href = url;
        a.download = NOME_ARQUIVO_PADRAO;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

    async function salvarDiretoNoArquivoTxt(textoJson) {
        const conteudo = await compactarTexto(textoJson);

        if ("showSaveFilePicker" in window) {
            try {
                if (!handleArquivoTxt) {
                    handleArquivoTxt = await window.showSaveFilePicker({
                        suggestedName: NOME_ARQUIVO_PADRAO,
                        types: [
                            {
                                description: "Arquivo de texto",
                                accept: { "text/plain": [".txt"] }
                            }
                        ]
                    });
                }

                const permitido = await garantirPermissaoManual(handleArquivoTxt, "readwrite");
                if (!permitido) {
                    alert("Permissão de escrita negada pelo usuário.");
                    return;
                }

                const writable = await handleArquivoTxt.createWritable();
                await writable.write(conteudo);
                await writable.close();
                alert("Arquivo de texto compactado e salvo com permissão manual!");
                return;
            } catch (err) {
                if (err && err.name === "AbortError") return;
            }
        }

        await baixarArquivoTxt(textoJson);
    }

    window.StorageModulo = {
        descomprimirTexto,
        escolherArquivoExistente,
        baixarArquivoTxt,
        salvarDiretoNoArquivoTxt
    };
})();
